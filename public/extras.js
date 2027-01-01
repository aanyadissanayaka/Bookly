// ══════════ 01. THEME ART, AVATARS AND FILE UPLOADS ══════════
export const themes=['lavender','sage','peach','dark'];
export const art=theme=>'/art/'+(themes.includes(theme)?theme:'lavender')+'.png';
export const avatarNames=['Bunny','Cat','Bear','Chick','Fox','Panda','Frog','Owl','Corgi'];
export const stickers=['','🌸','🌿','✨','🦋','📚','☕','🎀','🌙','⭐','🐻','🐱','🐰','💜','🍓','💌'];
export const moodOptions=[['','Choose'],['Calm','😌 Calm'],['Happy','😊 Happy'],['Inspired','✨ Inspired'],['Curious','🤔 Curious'],['Emotional','🥺 Emotional'],['Tired','😴 Tired'],['Focused','🎯 Focused']];
export async function encodeFile(file,kind){
 if(!file||typeof file.arrayBuffer!=='function'||!file.size)return null;
 const max=(kind==='pdf'?20:3)*1024*1024;if(file.size>max)throw Error('File must be under '+(kind==='pdf'?20:3)+' MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return {kind,name:file.name,data:btoa(binary)};
}
// ══════════ 02. PDF DOWNLOAD / Build a real multi-page PDF from printable canvas pages ══════════
// Raster text uses browser-installed fonts, preserving Sinhala and emoji where supported.
export function makeReportPdf(title,subtitle,rows,accent="#695098"){
 const pages=[];let canvas,ctx,y;
 const start=()=>{canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,1754);ctx.fillStyle=accent;ctx.fillRect(60,48,1120,8);ctx.font='bold 28px sans-serif';ctx.fillText('bookly.',60,95);ctx.font='bold 42px sans-serif';ctx.fillText(title,60,150);ctx.fillStyle='#625e70';ctx.font='24px sans-serif';ctx.fillText(subtitle,60,193);y=255;};
 const finish=()=>{ctx.font='20px sans-serif';ctx.fillStyle='#655d70';ctx.fillRect(60,1662,1120,2);ctx.fillText('Bookly · Personal reading space     |     Page '+(pages.length+1),60,1705);pages.push(Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.87).split(',')[1]),c=>c.charCodeAt(0)));};
 const wrap=(text,width)=>{let line='',lines=[];for(const ch of String(text??'')){if(ch==='\n'||ctx.measureText(line+ch).width>width){lines.push(line);line=ch==='\n'?'':ch;}else line+=ch;}lines.push(line);return lines;};
 start();
 if(rows.length<=1)rows=[rows[0]||['Report'],['No records']];
 for(const row of rows.slice(1)){
  for(let i=0;i<row.length;i++){ctx.font='26px sans-serif';for(const line of wrap(String(rows[0][i]||'')+': '+String(row[i]??''),1100)){if(y>1620){finish();start();ctx.font='26px sans-serif';}ctx.fillStyle='#24212c';ctx.fillText(line,72,y);y+=36;}}
  y+=20;ctx.fillStyle='#ddd6e8';ctx.fillRect(60,y-10,1120,2);
 }
 finish();
 const enc=new TextEncoder(),parts=[],offsets=[0];let length=0;
 const add=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);length+=b.length;};
 const object=(id,body)=>{offsets[id]=length;add(id+' 0 obj\n');body();add('\nendobj\n');};
 add('%PDF-1.4\n');object(1,()=>add('<< /Type /Catalog /Pages 2 0 R >>'));
 object(2,()=>add('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>'));
 pages.forEach((bytes,i)=>{const id=3+i*3;object(id,()=>add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>'));object(id+1,()=>{add('<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');add(bytes);add('\nendstream');});const stream='q 595 0 0 842 0 0 cm /Im Do Q';object(id+2,()=>add('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'));});
 const xref=length;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');return new Blob(parts,{type:'application/pdf'});
}
