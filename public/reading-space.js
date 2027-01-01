// ══════════ 01. PERSONAL READING SPACE / Theme-aware animated original characters ══════════
// Canvas drawings are resolution-independent in layout. The entire illustration is drawn inside
// its fixed logical viewbox, with transparent margins; no cover crop, remote animation or library.
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const companionKinds=[['chick','Little chick'],['bunny','Cozy bunny'],['cat','Bookish cat'],['bear','Teddy reader'],['fox','Little fox'],['owl','Wise owl'],['panda','Little panda'],['penguin','Little penguin'],['dino','Little dinosaur']];
export const accessoryOptions=[['none','None'],['bow','Ribbon'],['glasses','Glasses'],['scarf','Scarf'],['hat','Garden hat'],['crown','Golden crown']];
export const defaultSpace={settings:{kind:'chick',name:'Pip',personality:'encouraging',accessory:'bow',animate:true,messages:true,visible:true,layout:[],notifications:{}},rewards:[],earned:[],accessories:['none','bow'],layout:[]};
export const palette={
 lavender:{accent:'#8665ad',deep:'#5c417d',light:'#e7d6f7',second:'#e9a2bb',ground:'#dbe7c9',leaf:'#74a67a',paper:'#fcf8ff',sky:'#f3ebfb',ink:'#443051'},
 sage:{accent:'#4d886d',deep:'#2d6148',light:'#c7e3cb',second:'#e5b0a3',ground:'#c9e2bf',leaf:'#629b6e',paper:'#fbfff6',sky:'#ecf6e7',ink:'#2b493b'},
 peach:{accent:'#b86c78',deep:'#88424d',light:'#f4c6bd',second:'#e9a482',ground:'#e3e7bc',leaf:'#79a473',paper:'#fff8ef',sky:'#fff0e7',ink:'#633940'},
 dark:{accent:'#bc9de4',deep:'#7d619d',light:'#635279',second:'#cf9da9',ground:'#4a6156',leaf:'#89b797',paper:'#f7edeb',sky:'#332b49',ink:'#ede4f7'}
};
export function companionMood({hour=12,active=false,minutes=0,goal=30,pet=false}={}){
 if(pet)return 'happy';if(active)return 'reading';if(minutes>=goal&&goal>0)return 'celebrate';if(hour>=21||hour<6)return 'sleep';return hour<12?'morning':hour>=17?'evening':'idle';
}
export function companionMessage(name,personality,mood,remaining=0){
 const lines={
  cheerful:{morning:'Good morning! Ready for a lovely chapter?',idle:'A little book time sounds wonderful!',evening:'Let’s end the day with a good story.',reading:'Look at you reading! Keep enjoying it.',celebrate:'Hooray! Your reading goal is complete!',sleep:'Rest well. Your books will be here tomorrow.',happy:'That made my day!'},
  calm:{morning:'A quiet morning, a fresh page.',idle:'Take a breath and read at your own pace.',evening:'A peaceful page before the day ends.',reading:'Take your time. Enjoy the moment.',celebrate:'You made space for yourself today.',sleep:'Time to rest, little reader.',happy:'A lovely little moment.'},
  playful:{morning:'Rise and shine, bookworm!',idle:'What adventure shall we read today?',evening:'One more little adventure?',reading:'Plot twist: you’re doing great!',celebrate:'Book party! You reached your goal!',sleep:'Psst… the bookshelf is sleepy.',happy:'Hehe! Hello, friend!'},
  encouraging:{morning:'A new day, a new little chapter.',idle:remaining?'Just '+remaining+' minutes left to your goal. You can do it!':'Every little page is progress.',evening:'Even a few pages today count.',reading:'You’re making wonderful progress.',celebrate:'You did it! I’m proud of you.',sleep:'Rest well. Tomorrow is another story.',happy:'I’m happy to see you!'}
 };
 return (lines[personality]||lines.encouraging)[mood]||'Every page counts.';
}
export function companionCanvas(settings,theme,mood,extra=''){
 const safe=companionKinds.some(([k])=>k===settings.kind)?settings.kind:'chick';
 return '<canvas width="400" height="320" class="companion-canvas '+escape(extra)+'" data-companion="'+safe+'" data-accessory="'+escape(settings.accessory)+'" data-theme-name="'+escape(theme)+'" data-mood="'+escape(mood)+'" data-animate="'+(settings.animate?'true':'false')+'" role="img" aria-label="'+escape(settings.name)+' the '+safe+', '+escape(mood)+'"></canvas>';
}
// ══════════ 02. DRAWING PRIMITIVES / Original gentle clay-style forms ══════════
const oval=(c,x,y,rx,ry,color,rot=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=color;c.fill();};
const round=(c,x,y,w,h,r,color)=>{c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));c.fillStyle=color;c.fill();};
const stroke=(c,points,color,width=4)=>{c.beginPath();c.moveTo(points[0][0],points[0][1]);for(const [x,y] of points.slice(1))c.lineTo(x,y);c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke();};
const fillPath=(c,color,fn)=>{c.beginPath();fn(c);c.closePath();c.fillStyle=color;c.fill();};
const grad=(c,x,y,r,a,b)=>{const g=c.createRadialGradient(x-r*.25,y-r*.35,r*.05,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
const star=(c,x,y,r,color)=>{fillPath(c,color,p=>{for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,rad=i%2?r*.25:r;const xx=x+Math.cos(a)*rad,yy=y+Math.sin(a)*rad;i?p.lineTo(xx,yy):p.moveTo(xx,yy);}});};
const animals={
 chick:['#fff4bd','#eab85b','#dd9953'],bunny:['#fff9ee','#e3c8b5','#c99e97'],cat:['#fff0d6','#e6ae80','#bd806b'],bear:['#eccaad','#b98968','#9c6751'],fox:['#ffcf9c','#e69263','#b86a50'],owl:['#ece2f8','#b8a4d1','#8971ad'],panda:['#fffaf4','#ded9d5','#45434d'],penguin:['#aabbd4','#7388a7','#43536e'],dino:['#d9efad','#8ebc83','#568c69']
};
export function drawCompanion(canvas,settings,theme,mood,t=0){
 const c=canvas.getContext('2d');if(!c)return;const p=palette[theme]||palette.lavender,[light,base,dark]=animals[settings.kind]||animals.chick;
 const moving=settings.animate,tick=moving?t:0,breath=moving?Math.sin(tick*2.7)*2.4:0,bounce=['celebrate','happy','play','dance','jump','tickle','laugh','wake'].includes(mood)?Math.abs(Math.sin(tick*4))*(mood==='jump'?30:7):0,reading=mood==='reading',sleep=mood==='sleep',yawn=mood==='yawn';
 c.clearRect(0,0,canvas.width,canvas.height);c.save();c.scale(canvas.width/400,canvas.height/320);
 // Soft stage shadow, gentle ambient glow and twinkles remain fully inside the canvas.
 oval(c,200,277,99,13,theme==='dark'?'#100b2060':'#61465319');
 if(mood==='celebrate'||mood==='happy'){for(let i=0;i<5;i++){const a=i*1.4+tick*.25;star(c,200+Math.cos(a)*140,139+Math.sin(a)*100,7+i%2*3,i%2?p.second:'#efc866');}}
 else {star(c,69,81,8,p.accent);star(c,330,117,5,p.second);if(sleep){oval(c,322,51,18,18,'#f0d68d');oval(c,331,44,15,15,p.sky);}}
 c.translate(200+(mood==='walk'?Math.sin(tick*2)*48:0),160+breath-bounce);c.rotate(sleep?-.07:reading?-.015:Math.sin(tick*1.7)*.015);
 // Feet and body. All parts are clipped only by their own rounded paths.
 oval(c,-34,103,25,12,settings.kind==='chick'?'#e5a15c':dark,-.08);oval(c,34,103,25,12,settings.kind==='chick'?'#e5a15c':dark,.08);
 oval(c,0,57,71,65,grad(c,0,46,73,light,base));
 oval(c,0,68,47,43,settings.kind==='fox'?'#fff5dc':settings.kind==='owl'?'#f4edf9':light);
 // Distinct ears and tufts identify every animal; ears are intentionally within the viewbox.
 if(settings.kind==='bunny'){for(const side of [-1,1]){oval(c,side*47,-83,22,55,grad(c,side*47,-83,60,light,base),side*.16);oval(c,side*47,-87,10,38,'#eeb2b4',side*.16);}}
 if(settings.kind==='cat'||settings.kind==='fox'||settings.kind==='owl'){for(const side of [-1,1]){fillPath(c,base,q=>{q.moveTo(side*76,-23);q.quadraticCurveTo(side*91,-104,side*66,-95);q.lineTo(side*20,-54);});fillPath(c,settings.kind==='fox'?'#81484d': '#efb3b7',q=>{q.moveTo(side*66,-38);q.lineTo(side*70,-83);q.lineTo(side*39,-48);});}}
 if(settings.kind==='bear'||settings.kind==='panda'){for(const side of [-1,1]){oval(c,side*66,-59,29,28,settings.kind==='panda'?dark:base);oval(c,side*66,-59,17,17,settings.kind==='panda'?'#77747d':'#e6b29b');}}
 if(settings.kind==='chick'){oval(c,-12,-80,11,24,base,-.35);oval(c,9,-83,11,27,light,.3);}
 if(settings.kind==='dino'){for(let i=0;i<4;i++)oval(c,-70+i*27,-72-i%2*10,14,20,dark,-.3);}
 // Face and species-specific muzzle, blush, eyes and expressive mouth.
 oval(c,0,-11,83,77,grad(c,0,-24,91,light,base));
 if(settings.kind==='fox'){oval(c,-35,15,43,39,'#fff3dd',-.23);oval(c,35,15,43,39,'#fff3dd',.23);}
 if(settings.kind==='panda'){for(const side of [-1,1])oval(c,side*31,-9,22,27,dark,side*.25);}
 if(settings.kind==='penguin'){oval(c,0,3,65,62,'#fff9ed');}
 if(settings.kind==='owl'){oval(c,-32,-11,38,42,'#f6edf8');oval(c,32,-11,38,42,'#f6edf8');}
 if(settings.kind==='bear'||settings.kind==='bunny'||settings.kind==='cat')oval(c,0,23,32,23,'#fff5e6');
 for(const side of [-1,1])oval(c,side*52,24,15,9,'#e98e9a90');
 const blinking=moving&&tick%4.4>4.12,closed=sleep||yawn||blinking||['hug','kiss','tickle','photo','laugh'].includes(mood);
 for(const side of [-1,1]){const x=side*31,y=-9;if(closed){c.beginPath();c.moveTo(x-9,y);c.quadraticCurveTo(x,y+8,x+9,y);c.lineWidth=4;c.strokeStyle='#4e3b40';c.lineCap='round';c.stroke();}else{oval(c,x,y,10,14,'#403540');oval(c,x-2,y-5,3.1,3.8,'#fff');oval(c,x+3,y+5,1.5,1.5,'#f8edf0');}}
 if(yawn||mood==='laugh'){oval(c,0,20,13,18,'#65424d');oval(c,0,28,7,5,'#e7a1a7');}
 else if(settings.kind==='chick'||settings.kind==='owl'||settings.kind==='penguin'){fillPath(c,'#d98a51',q=>{q.moveTo(-15,13);q.quadraticCurveTo(0,3,15,13);q.quadraticCurveTo(0,29,-15,13);});stroke(c,[[-9,15],[9,15]],'#9c5b41',1.5);}
 else {oval(c,0,11,9,6,'#90616b');c.beginPath();c.moveTo(-10,21);c.quadraticCurveTo(0,29,10,21);c.strokeStyle='#79535e';c.lineWidth=2.7;c.lineCap='round';c.stroke();}
 if(settings.kind==='cat'){for(const side of [-1,1]){stroke(c,[[side*52,13],[side*79,8]],dark,2);stroke(c,[[side*52,21],[side*79,25]],dark,2);}}
 // Accessories follow the selected theme; locked accessories are enforced by the backend.
 if(settings.accessory==='bow'){oval(c,-15,46,17,12,p.accent,-.35);oval(c,15,46,17,12,p.accent,.35);oval(c,0,46,7,8,p.deep);}
 if(settings.accessory==='glasses'){c.strokeStyle=p.deep;c.lineWidth=4;for(const side of [-1,1]){c.beginPath();c.arc(side*31,-9,21,0,Math.PI*2);c.stroke();}stroke(c,[[-10,-9],[10,-9]],p.deep,4);}
 if(settings.accessory==='scarf'){round(c,-49,45,98,18,8,p.accent);round(c,20,52,20,45,7,p.accent);stroke(c,[[24,86],[36,86]],p.light,3);}
 if(settings.accessory==='hat'){oval(c,0,-61,87,14,'#c5a371');round(c,-40,-96,80,38,14,'#ddc19b');round(c,-40,-74,80,9,4,p.accent);}
 if(settings.accessory==='crown'){fillPath(c,'#f6ca67',q=>{q.moveTo(-38,-56);q.lineTo(-44,-94);q.lineTo(-21,-77);q.lineTo(0,-99);q.lineTo(21,-77);q.lineTo(44,-94);q.lineTo(38,-56);});oval(c,0,-68,6,6,p.accent);}
 // Independently animated paws and open book. In idle the companion is also holding a story.
 const wave=['happy','celebrate','play','dance','wave','wake','laugh'].includes(mood)?Math.sin(tick*7)*.40:0;
 for(const side of [-1,1]){c.save();c.translate(side*63,58);c.rotate(side*(.27+wave));oval(c,0,7,21,34,grad(c,0,0,38,light,base));c.restore();}
 if(['feed','drink','gift','bath','sing','hug','kiss'].includes(mood)){const props={feed:'🍓',drink:'💧',gift:'🎁',bath:'○',sing:'♪',hug:'♥',kiss:'♥'};c.font='bold 38px sans-serif';c.textAlign='center';c.fillStyle=p.accent;c.fillText(props[mood],0,86);if(mood==='bath'||mood==='sing'){for(let i=0;i<3;i++){c.font='24px sans-serif';c.fillText(props[mood],-105+i*105,-45+Math.sin(tick*3+i)*12);}}}else if(!sleep&&!yawn){
  c.save();c.translate(0,72);if(reading)c.rotate(Math.sin(tick*3)*.025);
  round(c,-55,-16,110,49,8,p.deep);
  fillPath(c,p.paper,q=>{q.moveTo(-50,-13);q.quadraticCurveTo(-29,-22,0,-5);q.lineTo(0,30);q.quadraticCurveTo(-26,12,-50,20);});
  fillPath(c,p.paper,q=>{q.moveTo(50,-13);q.quadraticCurveTo(29,-22,0,-5);q.lineTo(0,30);q.quadraticCurveTo(26,12,50,20);});
  stroke(c,[[0,-5],[0,29]],p.accent,2.5);for(const side of [-1,1])for(let i=0;i<3;i++)stroke(c,[[side*10,2+i*6],[side*38,-3+i*6]],'#b9a6aa',1.5);
  c.restore();
 }else{for(let i=0;i<3;i++){c.globalAlpha=.6-i*.15;c.fillStyle=p.accent;c.font='bold '+(16+i*5)+'px sans-serif';c.fillText('z',90+i*15,-38-i*21);}c.globalAlpha=1;}
 c.restore();
}
let frame=0,lastPaint=0,petUntil=0,petMood="happy",canvases=[];
export function petCompanion(mood="happy",duration=2200){petMood=mood;petUntil=Date.now()+duration;}
export function mountCompanions(root=document){
 if(typeof root.querySelectorAll!=='function')return;canvases=[...root.querySelectorAll('canvas[data-companion]')].filter(c=>typeof c.getContext==='function');
 if(typeof requestAnimationFrame!=='function')return;if(frame)cancelAnimationFrame(frame);lastPaint=0;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const tick=(time)=>{if(time-lastPaint>=42||!lastPaint){lastPaint=time;for(const c of canvases){if(!c.isConnected||c.closest?.('dialog')&&!c.closest('dialog').open)continue;const d=c.dataset;drawCompanion(c,{kind:d.companion,accessory:d.accessory,animate:d.animate==='true'&&!reduced},d.themeName,Date.now()<petUntil?petMood:d.mood,time/1000);}}
 if((!reduced&&canvases.some(c=>c.isConnected&&(!c.closest?.('dialog')||c.closest('dialog').open)&&c.dataset.animate==='true'))||Date.now()<petUntil+100)frame=requestAnimationFrame(tick);else frame=0;};
 frame=requestAnimationFrame(tick);
}
// ══════════ 03. GARDEN / An original illustrated display and exact PNG export ══════════
const petals=(c,x,y,scale,p)=>{for(let i=0;i<6;i++){const a=i*Math.PI/3;oval(c,x+Math.cos(a)*12*scale,y+Math.sin(a)*12*scale,10*scale,8*scale,p.second,a);}oval(c,x,y,8*scale,8*scale,'#edc86c');};
function plant(c,p,flower=false){round(c,-20,17,40,26,8,p.accent);stroke(c,[[0,19],[0,-26]],p.leaf,5);oval(c,-11,-7,13,6,p.leaf,.5);oval(c,12,-15,14,6,p.leaf,-.6);if(flower)petals(c,0,-30,1,p);else oval(c,0,-29,8,17,p.leaf,-.2);}
export const gardenLabels={seedling:'Seedling',flower:'Flower',plant:'Potted plant',butterfly:'Butterfly',tree:'Tree',mushroom:'Mushrooms',cottage:'Cottage',lantern:'Lantern',bench:'Reading bench'};
export function gardenItem(c,key,p,x,y,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);
 oval(c,0,41,40,6,'#46364713');
 if(key==='seedling'){oval(c,0,29,26,12,'#99735d');stroke(c,[[0,28],[0,-8]],p.leaf,5);oval(c,-10,-6,15,8,p.leaf,.5);oval(c,11,-15,15,8,p.leaf,-.55);}
 if(key==='flower'||key==='plant')plant(c,p,key==='flower');
 if(key==='butterfly'){for(const side of [-1,1]){oval(c,side*17,-7,21,25,p.second,side*-.35);oval(c,side*16,17,18,13,p.accent,side*.35);oval(c,side*20,-9,7,8,p.light);}round(c,-4,-20,8,47,4,p.deep);stroke(c,[[-2,-20],[-14,-31]],p.deep,2);stroke(c,[[2,-20],[14,-31]],p.deep,2);}
 if(key==='tree'){round(c,-8,-9,16,52,6,'#9a7159');oval(c,-19,-20,28,30,p.leaf);oval(c,20,-20,28,30,p.leaf);oval(c,0,-40,31,30,'#8fba83');for(const x of [-23,6,21])oval(c,x,-24,5,5,p.second);}
 if(key==='mushroom'){for(const [x,y,s] of [[-15,0,1.05],[20,10,.8]]){c.save();c.translate(x,y);c.scale(s,s);round(c,-7,-3,14,34,6,'#f5e4d6');fillPath(c,p.second,q=>{q.moveTo(-24,0);q.quadraticCurveTo(-22,-35,0,-35);q.quadraticCurveTo(22,-35,24,0);q.closePath();});oval(c,-9,-13,5,4,p.paper);oval(c,9,-22,5,5,p.paper);c.restore();}}
 if(key==='cottage'){round(c,-36,-19,72,59,7,p.paper);fillPath(c,p.accent,q=>{q.moveTo(-45,-17);q.lineTo(0,-54);q.lineTo(45,-17);});round(c,-10,7,20,33,5,p.deep);round(c,-27,-6,15,16,3,p.light);round(c,13,-6,15,16,3,p.light);oval(c,4,25,3,3,'#e6c473');}
 if(key==='lantern'){round(c,-6,-36,12,75,5,p.deep);round(c,-21,-35,42,50,8,p.deep);round(c,-15,-29,30,34,5,'#f6d38b');oval(c,0,-11,7,13,'#fff6c9');round(c,-27,-38,54,8,4,p.accent);}
 if(key==='bench'){for(let i=0;i<3;i++)round(c,-38,-28+i*12,76,9,4,'#c69d7b');round(c,-40,8,80,12,4,'#ad8264');for(const x of [-29,25])round(c,x,19,7,24,3,p.deep);stroke(c,[[-40,8],[-40,-20]],p.deep,5);stroke(c,[[40,8],[40,-20]],p.deep,5);}
 c.restore();
}
export function drawGarden(canvas,layout,theme,name){
 const c=canvas.getContext('2d');if(!c)return;const p=palette[theme]||palette.lavender;
 const w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.save();c.scale(w/900,h/525);
 const bg=c.createLinearGradient(0,0,0,525);bg.addColorStop(0,p.sky);bg.addColorStop(1,p.ground);c.fillStyle=bg;c.fillRect(0,0,900,525);
 c.fillStyle=p.ink;c.font='bold 28px system-ui,sans-serif';c.fillText('My reading garden',34,43);c.font='15px system-ui,sans-serif';c.fillText(String(name||'Bookly').slice(0,40)+' · '+layout.length+' of 9 decorations',35,68);
 // Three rows of rounded garden plots, bordered by tiny leaves. Render empty plots honestly.
 for(let i=0;i<9;i++){const x=155+(i%3)*295,y=141+Math.floor(i/3)*145;
  oval(c,x,y+32,113,49,p.ground);oval(c,x,y+30,102,41,theme==='dark'?'#554b5b':'#e8d7b6');
  if(layout[i]&&gardenLabels[layout[i]])gardenItem(c,layout[i],p,x,y-7,1.05);else {oval(c,x-5,y+18,5,3,p.leaf,-.3);oval(c,x+6,y+15,6,3,p.leaf,.3);c.strokeStyle=p.leaf;c.lineWidth=2;c.beginPath();c.moveTo(x,y+26);c.lineTo(x,y+12);c.stroke();}
  c.fillStyle=p.ink;c.font='bold 14px system-ui,sans-serif';c.textAlign='center';c.fillText(gardenLabels[layout[i]]||'Room to grow',x,y+89);c.textAlign='left';
 }
 c.restore();
}
export function moveDecoration(layout,key,delta){const copy=[...layout],i=copy.indexOf(key),j=i+delta;if(i<0||j<0||j>=copy.length)return copy;[copy[i],copy[j]]=[copy[j],copy[i]];return copy;}
