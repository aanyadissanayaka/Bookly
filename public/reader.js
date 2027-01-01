// ══════════ PDF READER / Local PDF.js, no external service or public file links ══════════
let documentPdf, activeBook, page=1, zoom=1, generation=0, renderTask;
export async function loadReader(book,notify){
 const token=++generation;activeBook=book;page=book.bookmark||1;zoom=1;
 try{
  const pdfjs=await import('./vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.mjs';
  const loaded=await pdfjs.getDocument({url:'/api/files/'+book.pdf_file,cMapUrl:'/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'/vendor/standard_fonts/',wasmUrl:'/vendor/wasm/',isEvalSupported:false,useWasm:false}).promise;
  if(token!==generation){await loaded.destroy();return;}
  documentPdf=loaded;
  page=Math.min(page,documentPdf.numPages);await draw(); 
 }catch(error){if(token===generation){const el=document.querySelector('#pdf-status');if(el)el.textContent='Unable to open this PDF. It may be damaged or password protected.';notify('PDF could not be opened.');}}
}
async function draw(){
 const token=generation,canvas=document.querySelector('#pdf-canvas'),status=document.querySelector('#pdf-status');if(!canvas||!documentPdf)return;
 if(renderTask){renderTask.cancel();try{await renderTask.promise}catch{}}
 const pg=await documentPdf.getPage(page);if(token!==generation||!canvas.isConnected)return;
 const vp=pg.getViewport({scale:zoom*Math.min(1.5,900/pg.getViewport({scale:1}).width)});
 canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
 status.textContent='Page '+page+' of '+documentPdf.numPages;
 const input=document.querySelector('#pdf-page');if(input){input.value=page;input.max=documentPdf.numPages;}
 renderTask=pg.render({canvas,canvasContext:canvas.getContext('2d'),viewport:vp});
 try{await renderTask.promise}catch(error){if(error.name!=='RenderingCancelledException')throw error;}
}
export async function readerAction(action,value){
 if(!documentPdf||!activeBook)throw Error('Wait for the PDF to finish loading.');
 if(action==='prev')page=Math.max(1,page-1);
 if(action==='next')page=Math.min(documentPdf.numPages,page+1);
 if(action==='jump')page=Math.max(1,Math.min(documentPdf.numPages,Math.trunc(Number(value)||1)));
 if(action==='zoom-in')zoom=Math.min(2.5,zoom+.25);
 if(action==='zoom-out')zoom=Math.max(.5,zoom-.25);
 if(action==='bookmark')return {id:activeBook.id,bookmark:page};
 await draw();
}
export function closeReader(){generation++;activeBook=null;if(renderTask)renderTask.cancel();renderTask=null;if(documentPdf)documentPdf.destroy().catch(()=>{});documentPdf=null;}
