// ────────── INPUT VALIDATION / user input server එකේම පරීක්ෂා කරයි ──────────
export class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
export const fail=(message,status=400)=>{throw new HttpError(status,message)};
export const dayNow=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
export const str=(v,label,max=200,required=true)=>{
  if(v==null&&!required)return '';
  if(typeof v!=='string')fail(label+' must be text.');
  const s=v.trim(); if((required&&!s)||s.length>max)fail(label+' is required or too long.');return s;
};
export const int=(v,label,min=0,max=100000)=>{
  if(!['string','number'].includes(typeof v)||(typeof v==='string'&&!/^[+-]?\d+$/.test(v.trim()))||!Number.isInteger(Number(v))||Number(v)<min||Number(v)>max)fail(label+' must be between '+min+' and '+max+'.');return Number(v);
};
export const option=(v,options,label)=>{if(!options.includes(v))fail('Choose a valid '+label+'.');return v;};
export const date=(v,label,optional=false)=>{
  if(!v&&optional)return '';
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)fail('Enter a valid '+label+'.');return v;
};
export const bool=v=>v===true||v===1||v==='1'?1:0;
export const statuses=['Want to read','Reading','Completed','On hold','Did not finish'];
export function bookData(x){
  const pages=int(x.pages??0,'Total pages',0,100000);
  let page=int(x.page??0,'Current page',0,pages);
  let status=option(x.status??'Want to read',statuses,'reading status');
  if(status==='Completed'&&pages>0)page=pages;
  if(pages>0&&page===pages)status='Completed';
  if(page>0&&status==='Want to read')status='Reading';
  const cover=str(x.cover??'','Cover URL',1000,false);
  if(cover&&!/^https:\/\//i.test(cover))fail('Cover URL must begin with https://.');
  let price=Number(x.price??0);if(!Number.isFinite(price)||price<0||price>100000000)fail('Enter a valid price.');
  return {title:str(x.title,'Title'),author:str(x.author,'Author'),genre:str(x.genre||'Other','Genre',80),language:str(x.language||'English','Language',80),pages,page,status,format:option(x.format??'Physical',['Physical','E-book','Audiobook'],'format'),cover,isbn:str(x.isbn??'','ISBN',30,false),shelf:str(x.shelf??'','Shelf',80,false),favorite:bool(x.favorite),owned:bool(x.owned),price,purchased:date(x.purchased,'purchase date',true),rating:int(x.rating??0,'Rating',0,5),started:date(x.started,'start date',true)||(page>0||status==='Reading'?dayNow():''),finished:status==='Completed'?(date(x.finished,'finish date',true)||dayNow()):''};
}
