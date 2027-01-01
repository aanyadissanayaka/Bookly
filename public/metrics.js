// ══════════ 01. READING STATISTICS / දත්තවලින් වාර්තා ගණනය කරයි ══════════
export const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
export function shift(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export const sum=(rows,key)=>rows.reduce((total,row)=>total+Number(row[key]||0),0);
export const percent=(n,d)=>d?Math.min(100,Math.max(0,Math.round(n/d*100))):0;
export function stats(s,day=today()){
 const sessions=s.reading_sessions,completed=s.books.filter(b=>b.status==='Completed');
 const dates=new Set(sessions.map(x=>x.day));let streak=0,d=dates.has(day)?day:shift(day,-1);while(dates.has(d)){streak++;d=shift(d,-1)}
 let longest=0,run=0,last='';for(const key of [...dates].sort()){run=last&&shift(last,1)===key?run+1:1;longest=Math.max(longest,run);last=key}
 const week=Array.from({length:7},(_,i)=>{const date=shift(day,i-6);return {date,minutes:sum(sessions.filter(x=>x.day===date),'minutes')}});
 const annual=completed.filter(b=>b.finished.startsWith(day.slice(0,4))).length;
 return {completed:completed.length,annual,minutes:sum(sessions,'minutes'),pages:sum(sessions,'pages'),streak,longest,today:sum(sessions.filter(x=>x.day===day),'minutes'),week};
}
export function goalProgress(g,s){
 const sessions=s.reading_sessions.filter(x=>x.day>=g.start&&x.day<=g.end);
 return g.metric==='Books'?s.books.filter(b=>b.finished&&b.finished>=g.start&&b.finished<=g.end&&b.status==='Completed').length:sum(sessions,g.metric==='Minutes'?'minutes':'pages');
}
