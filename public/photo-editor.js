// ══════════ PROFILE PHOTO EDITOR / crop maths and pointer + keyboard controls ══════════
// Coordinates are clamped to cover the square, including after a quarter-turn.
export function cropLayout(w,h,zoom=1,rotation=0,x=0,y=0,size=360){
 const turned=Math.abs(rotation%180)===90,iw=turned?h:w,ih=turned?w:h;
 const scale=Math.max(size/iw,size/ih)*Math.max(1,Math.min(3,zoom));
 const clamp=(v,max)=>Math.max(-max,Math.min(max,v));
 return {scale,x:clamp(x,(iw*scale-size)/2),y:clamp(y,(ih*scale-size)/2)};
}
export const editorMarkup='<div class="wide photo-editor" hidden id="photo-editor"><div class="crop-circle"><canvas id="crop-preview" width="360" height="360" tabindex="0" aria-label="Crop profile photo. Drag or use arrow keys to reposition."></canvas></div><div class="stack"><label for="crop-zoom">Zoom</label><input id="crop-zoom" type="range" min="1" max="3" step=".05" value="1"><div class="row"><button type="button" id="crop-rotate" class="btn secondary tiny">Rotate 90°</button><button type="button" id="crop-reset" class="btn secondary tiny">Reset crop</button></div><small>Drag the photo or use arrow keys to center your face. Adjust zoom and rotate before saving.</small></div></div>';
export function mountPhotoEditor(modal){
 const input=modal.querySelector('#f-avatar_upload'),canvas=modal.querySelector('#crop-preview'),box=modal.querySelector('#photo-editor');
 if(!input?.addEventListener||!canvas?.getContext)return async file=>file;
 let image=null,rotation=0,zoom=1,x=0,y=0,drag=null,loading=Promise.resolve();
 const slider=modal.querySelector('#crop-zoom'),ctx=canvas.getContext('2d');
 function paint(){if(!image)return;const c=cropLayout(image.naturalWidth,image.naturalHeight,zoom,rotation,x,y,canvas.width);x=c.x;y=c.y;ctx.clearRect(0,0,360,360);ctx.fillStyle='#fff';ctx.fillRect(0,0,360,360);ctx.save();ctx.translate(180+x,180+y);ctx.rotate(rotation*Math.PI/180);ctx.scale(c.scale,c.scale);ctx.drawImage(image,-image.naturalWidth/2,-image.naturalHeight/2);ctx.restore();}
 function reset(){rotation=0;zoom=1;x=y=0;slider.value='1';paint();}
 input.addEventListener('change',()=>{image=null;box.hidden=true;const file=input.files?.[0];if(!file||file.size>3*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))return;loading=new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{image=img;box.hidden=false;reset();resolve();};img.onerror=()=>resolve();img.src=reader.result;};reader.onerror=()=>resolve();reader.readAsDataURL(file);});});
 slider.addEventListener('input',()=>{zoom=Number(slider.value);paint();});
 modal.querySelector('#crop-rotate').addEventListener('click',()=>{rotation=(rotation+90)%360;x=y=0;paint();});
 modal.querySelector('#crop-reset').addEventListener('click',reset);
 canvas.addEventListener('pointerdown',ev=>{drag={x:ev.clientX,y:ev.clientY};canvas.setPointerCapture(ev.pointerId);});
 canvas.addEventListener('pointermove',ev=>{if(!drag)return;const factor=360/canvas.getBoundingClientRect().width;x+=(ev.clientX-drag.x)*factor;y+=(ev.clientY-drag.y)*factor;drag={x:ev.clientX,y:ev.clientY};paint();});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;});
 canvas.addEventListener('keydown',ev=>{const delta={ArrowLeft:[-9,0],ArrowRight:[9,0],ArrowUp:[0,-9],ArrowDown:[0,9]}[ev.key];if(delta){ev.preventDefault();x+=delta[0];y+=delta[1];paint();}});
 return async file=>{await loading;if(!file||!file.size)return file;if(file.size>3*1024*1024)throw Error('Choose an image under 3 MB.');if(!image)throw Error('Choose a valid PNG, JPEG or WebP image to crop.');const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));if(!blob)throw Error('Could not crop your image.');return new File([blob],'profile.jpg',{type:'image/jpeg'});};
}
