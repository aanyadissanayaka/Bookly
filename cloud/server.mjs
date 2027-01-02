import http from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes,scryptSync,timingSafeEqual,createHash } from 'node:crypto';
import { readFile,stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve,extname,dirname,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError,fail,str,int,date,option,bool,bookData,dayNow } from '../backend/validation.mjs';
import {spaceSettings,saveSpace,snapshotSpace,syncRewards,syncReminders,earnedKeys,notify,notificationSnapshot,markRead,rewards} from './reading-space.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const publicDir=resolve(root,'public');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.ico':'image/x-icon','.mjs':'text/javascript; charset=utf-8','.wasm':'application/wasm','.bcmap':'application/octet-stream','.pfb':'application/octet-stream','.ttf':'font/ttf','.jpg':'image/jpeg','.webp':'image/webp'};

// ────────── 01. SECURITY / Password hashing, opaque session tokens ──────────
const hashToken=t=>createHash('sha256').update(t).digest('hex');
function hashPassword(p){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex');}
function matches(p,h){const [salt,key]=h.split(':');return timingSafeEqual(Buffer.from(key,'hex'),scryptSync(p,salt,64));}
function credentials(x){const email=str(x.email,'Email',254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Enter a valid email address.');const password=str(x.password,'Password',128);if(password.length<8)fail('Use at least 8 characters for your password.');return {email,password};}
async function body(req,limit=1024*1024){if(req.body!==undefined){let x;try{x=typeof req.body==='string'||Buffer.isBuffer(req.body)?JSON.parse(req.body.toString()):req.body;}catch{fail('Invalid JSON.');}if(!x||typeof x!=='object'||Array.isArray(x))fail('Invalid data.');if(Buffer.byteLength(JSON.stringify(x))>limit)fail('Request is too large.',413);return x;}let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>limit)fail('Request is too large.',413);chunks.push(c);}try{const x=JSON.parse(Buffer.concat(chunks).toString()||'{}');if(!x||typeof x!=='object'||Array.isArray(x))fail('Invalid data.');return x;}catch(e){if(e instanceof HttpError)throw e;fail('Invalid JSON.');}}
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
const userSafe=u=>({id:u.id,name:u.name,email:u.email,avatar:u.avatar||'',bio:u.bio||''});
const addDays=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};

// ────────── 02. APPLICATION FACTORY / tests වලදී isolated database භාවිතා කරයි ──────────
export function createHandler(db){
 const insert=async (table,uid,data)=>{const keys=Object.keys(data);return Number((await db.prepare(`INSERT INTO ${table}(user_id,${keys.map(k=>'"'+k+'"').join(',')}) VALUES (?,${keys.map(()=>'?').join(',')})`).run(uid,...Object.values(data))).lastInsertRowid);};
 const update=async (table,uid,id,data)=>{const keys=Object.keys(data);(await db.prepare(`UPDATE ${table} SET ${keys.map(k=>'"'+k+'"=?').join(',')} WHERE id=? AND user_id=?`).run(...Object.values(data),id,uid));};
 const own=async (table,uid,id)=>{const row=(await db.prepare(`SELECT * FROM ${table} WHERE id=? AND user_id=?`).get(id,uid));if(!row)fail('Item not found.',404);return row;};
 const list=async (table,uid)=>(await db.prepare(`SELECT * FROM ${table} WHERE user_id=? ORDER BY id DESC`).all(uid));
 const cookie=(res,t,age)=>res.setHeader('Set-Cookie',`bookly_session=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${(process.env.VERCEL==='1'||process.env.BOOKLY_SECURE==='1')?'; Secure':''}`);
 async function login(res,u){const token=randomBytes(32).toString('hex');(await db.prepare('DELETE FROM auth_sessions WHERE expires < ?').run(Date.now()));(await db.prepare('INSERT INTO auth_sessions VALUES(?,?,?)').run(hashToken(token),u.id,Date.now()+7*86400000));cookie(res,token,604800);return userSafe(u);}
 async function auth(req){const token=(req.headers.cookie||'').match(/(?:^|;\s*)bookly_session=([a-f0-9]{64})(?:;|$)/)?.[1];const u=token&&(await db.prepare('SELECT u.* FROM users u JOIN auth_sessions s ON u.id=s.user_id WHERE s.token=? AND s.expires>?').get(hashToken(token),Date.now()));return {u,token};}
 async function transaction(fn){(await db.exec('BEGIN'));try{const v=await fn();(await db.exec('COMMIT'));return v;}catch(e){(await db.exec('ROLLBACK'));throw e;}}
 // ────────── 03. SAMPLE DATA / demo records are created only on request ──────────
 async function seed(uid){if((await list('books',uid)).length)fail('Demo data can only be added to an empty library.',409);const today=dayNow();
  const examples=[['The Midnight Library','Matt Haig','Fiction',304,128,'Reading'],['Atomic Habits','James Clear','Self-development',320,96,'Reading'],['The Alchemist','Paulo Coelho','Fiction',208,208,'Completed'],['The Little Prince','Antoine de Saint-Exupéry','Fantasy',96,0,'Want to read'],['Pride and Prejudice','Jane Austen','Romance',432,0,'Want to read']];
  (await transaction(async()=>{let ids=[];for(const [title,author,genre,pages,page,status] of examples)ids.push(await insert('books',uid,bookData({title,author,genre,pages,page,status,owned:true,favorite:title==='The Alchemist',shelf:'Cozy shelf',finished:status==='Completed'?addDays(today,-3):''})));
  for(const [i,minutes] of [12,18,0,35,22,30,25].entries()){if(minutes)(await insert('reading_sessions',uid,{book_id:ids[0],day:addDays(today,i-6),minutes,pages:Math.round(minutes*.6),mood:'Calm'}));}
  (await insert('journal',uid,{book_id:ids[0],type:'Reflection',title:'A quiet moment',content:'A lovely reminder to appreciate the little things in life.',page:100,mood:'Calm',day:today}));
  (await insert('tasks',uid,{title:'Revise database concepts',subject:'IT',due:addDays(today,3),kind:'Revision',done:0}));}));}
 // ────────── 03B. PRIVATE FILE STORAGE / Files are scoped to their owner ──────────
 async function fileId(uid,value,kind){if(value==null||value==='')return null;const id=int(value,'File',1);if(!(await db.prepare('SELECT id FROM files WHERE id=? AND user_id=? AND kind=?').get(id,uid,kind)))fail('File not found.',404);return id;}
 async function upload(uid,x){
  const kind=option(x.kind,['pdf','avatar','cover','journal','post'],'file kind'),name=str(x.name,'Filename',180);
  if(typeof x.data!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(x.data))fail('Invalid file data.');
  const data=Buffer.from(x.data,'base64'),limit=3*1024*1024;
  if(!data.length||data.length>limit)fail('File exceeds the '+3+' MB limit.',413);
  let mime='';
  if(kind==='pdf'&&data.subarray(0,5).toString()==='%PDF-')mime='application/pdf';
  if(kind!=='pdf'){
   if(data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';
   else if(data[0]===255&&data[1]===216&&data[2]===255)mime='image/jpeg';
   else if(data.subarray(0,4).toString()==='RIFF'&&data.subarray(8,12).toString()==='WEBP')mime='image/webp';
  }
  if(!mime)fail('Choose a valid '+(kind==='pdf'?'PDF':'PNG, JPEG or WebP image')+'.');
  return (await insert('files',uid,{kind,name,mime,data}));
 }
 async function visiblePost(uid,id){if(!(await db.prepare('SELECT id FROM posts WHERE id=? AND user_id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND user_id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?) AND id NOT IN (SELECT post_id FROM reports WHERE user_id=?)').get(id,uid,uid,uid)))fail('Post not found.',404);}
 // ────────── 04. ENTITY VALIDATORS / foreign keys must belong to the signed-in user ──────────
 const bookId=async (uid,value,optional=false)=>{if((value==null||value==='')&&optional)return null;const id=int(value,'Book',1);(await own('books',uid,id));return id;};
 async function resourceData(table,uid,x){
  if(table==='books')return {...bookData(x),pdf_file:(await fileId(uid,x.pdf_file,'pdf')),cover_file:(await fileId(uid,x.cover_file,'cover')),bookmark:int(x.bookmark??1,'Bookmark',1,100000)};
  if(table==='journal')return {book_id:(await bookId(uid,x.book_id,true)),type:option(x.type,['Note','Quote','Review','Reflection','Character','Lesson'],'entry type'),title:str(x.title,'Title'),content:str(x.content,'Entry',10000),page:int(x.page??0,'Page',0,100000),mood:str(x.mood??'','Mood',60,false),day:date(x.day||dayNow(),'date'),sticker:str(x.sticker??'','Sticker',25,false),color:option(x.color||'plain',['plain','lavender','sage','peach'],'journal color'),image_file:(await fileId(uid,x.image_file,'journal'))};
  if(table==='goals'){const start=date(x.start,'start date'),end=date(x.end,'end date');if(end<start)fail('End date must be on or after the start date.');return {title:str(x.title,'Goal'),metric:option(x.metric,['Books','Minutes','Pages'],'metric'),target:int(x.target,'Target',1,1000000),start,end};}
  if(table==='tasks')return {title:str(x.title,'Task'),subject:str(x.subject,'Subject'),due:date(x.due,'due date'),kind:option(x.kind,['Assignment','Exam','Revision','Other'],'task type'),done:bool(x.done),priority:option(x.priority||'Normal',['Low','Normal','High'],'priority')};
  if(table==='study_sessions')return {subject:str(x.subject,'Subject'),day:date(x.day||dayNow(),'date'),minutes:int(x.minutes,'Minutes',1,1440)};
  if(table==='loans'){const day=date(x.day||dayNow(),'date'),due=date(x.due,'due date');if(due<day)fail('Return date must be on or after the loan date.');return {book_id:(await bookId(uid,x.book_id)),person:str(x.person,'Person'),due,direction:option(x.direction,['Lent','Borrowed'],'direction'),returned:bool(x.returned),day};}
  if(table==='posts')return {content:str(x.content,'Post',1500),topic:option(x.topic,['General','Book club','Reading challenge','Review'],'topic'),day:x.id?date(x.day,'post date'):dayNow(),spoiler:bool(x.spoiler),image_file:(await fileId(uid,x.image_file,'post')),book_tag:str(x.book_tag??'','Book tag',200,false),edited:x.id?dayNow():''};
  fail('Unknown resource.',404);
 }
 // ────────── 05. REQUEST HANDLING / REST endpoints ──────────
 return async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self'; worker-src 'self'; font-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'");
  try{
   const url=new URL(req.url,'http://localhost'),p=url.pathname,m=req.method;
   if(!p.startsWith('/api/')){
    if(m!=='GET'&&m!=='HEAD')fail('Method not allowed.',405);
    const route=/^\/(?:login|register|dashboard|library|discover|reading|journal|goals|calendar|study|collection|analytics|community|settings|companion|garden|relax|reader\/\d+|library\/book\/\d+)\/?$/.test(p);const file=resolve(publicDir,'.'+(p==='/'||route?'/index.html':decodeURIComponent(p)));if(!file.startsWith(publicDir+sep))fail('Not found.',404);
    try{if(!(await stat(file)).isFile())fail('Not found.',404);const content=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(m==='HEAD'?undefined:content);}catch{fail('Not found.',404);}return;
   }
   if(m!=='GET'&&req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)fail('Cross-origin request rejected.',403);
   if(p==='/api/health'&&m==='GET'){await db.prepare('SELECT 1 AS ok').get();return json(res,200,{status:'ok',version:'5.0.0',database:'PostgreSQL'});}
   if(p==='/api/register'&&m==='POST'){const x=await body(req),{email,password}=credentials(x),name=str(x.name,'Name',80);if((await db.prepare('SELECT id FROM users WHERE email=?').get(email)))fail('An account with this email already exists.',409);const uid=(await transaction(async ()=>{const id=Number((await db.prepare('INSERT INTO users(name,email,password) VALUES(?,?,?)').run(name,email,hashPassword(password))).lastInsertRowid);(await db.prepare('INSERT INTO preferences(user_id) VALUES(?)').run(id));return id;}));return json(res,201,(await login(res,{id:uid,name,email})));}
   if(p==='/api/login'&&m==='POST'){const x=await body(req),{email,password}=credentials(x),u=(await db.prepare('SELECT * FROM users WHERE email=?').get(email));if(!u||!matches(password,u.password))fail('Incorrect email or password.',401);return json(res,200,(await login(res,u)));}
   const {u,token}=(await auth(req));if(!u)fail('Please sign in first.',401);const uid=u.id;
   if(p==='/api/logout'&&m==='POST'){(await db.prepare('DELETE FROM auth_sessions WHERE token=?').run(hashToken(token)));cookie(res,'',0);return json(res,200,{ok:true});}
   if(p==='/api/me'&&m==='GET')return json(res,200,userSafe(u));
   if(p==='/api/me'&&m==='PATCH'){const x=await body(req),name=str(x.name??u.name,'Name',80),bio=str(x.bio??u.bio??'','Bio',240,false);let avatar=x.avatar??u.avatar??'';if(avatar&&!/^preset:[0-8]$/.test(avatar)){if(!/^file:\d+$/.test(avatar))fail('Invalid avatar.');(await fileId(uid,avatar.slice(5),'avatar'));}(await db.prepare('UPDATE users SET name=?,bio=?,avatar=? WHERE id=?').run(name,bio,avatar,uid));return json(res,200,{...userSafe(u),name,bio,avatar});}
   // ────────── 05B. Private attachments and reader bookmarks ──────────
   if(p==='/api/files'&&m==='POST')return json(res,201,{id:(await upload(uid,await body(req,4*1024*1024+2048)))});
   const attachment=p.match(/^\/api\/files\/(\d+)$/);
   if(attachment&&m==='GET'){const f=(await own('files',uid,Number(attachment[1])));res.writeHead(200,{'Content-Type':f.mime,'Content-Length':f.data.length,'Cache-Control':'private, no-store','Content-Disposition':'inline'});return res.end(f.data);}
   if(p==='/api/password'&&m==='POST'){const x=await body(req);if(!matches(str(x.current,'Current password',128),u.password))fail('Current password is incorrect.',403);const password=str(x.password,'New password',128);if(password.length<8)fail('Use at least 8 characters.');(await transaction(async ()=>{(await db.prepare('UPDATE users SET password=? WHERE id=?').run(hashPassword(password),uid));(await db.prepare('DELETE FROM auth_sessions WHERE user_id=? AND token<>?').run(uid,hashToken(token)));}));return json(res,200,{ok:true});}
   if(p==='/api/me'&&m==='DELETE'){const x=await body(req);if(!matches(str(x.password,'Password',128),u.password))fail('Incorrect password.',403);(await db.prepare('DELETE FROM users WHERE id=?').run(uid));cookie(res,'',0);return json(res,200,{ok:true});}
   if(p==='/api/demo'&&m==='POST'){(await seed(uid));return json(res,201,{ok:true});}
   if(p==='/api/state'&&m==='GET'){const prefs=(await db.prepare('SELECT * FROM preferences WHERE user_id=?').get(uid)),data={user:userSafe(u),prefs,...Object.fromEntries(await Promise.all(['books','reading_sessions','journal','goals','tasks','study_sessions','loans'].map(async t=>[t,(await list(t,uid))])))};const space=(await transaction(async ()=>(await snapshotSpace(db,uid,data))));return json(res,200,{...data,space});}
   // ────────── READING SPACE & NOTIFICATION CENTER / persistent private account state ──────────
   if(p==='/api/reading-space'&&m==='GET')return json(res,200,(await transaction(async ()=>(await snapshotSpace(db,uid)))));
   if(p==='/api/reading-space'&&m==='PATCH'){const x=await body(req);const result=(await transaction(async ()=>{(await syncRewards(db,uid));(await saveSpace(db,uid,x,(await earnedKeys(db,uid))));return (await snapshotSpace(db,uid));}));return json(res,200,result);}
   if(p==='/api/notifications'&&m==='GET'){(await transaction(async ()=>{(await syncRewards(db,uid));(await syncReminders(db,uid));}));return json(res,200,(await notificationSnapshot(db,uid)));}
   if(p==='/api/notifications/read-all'&&m==='POST'){(await markRead(db,uid));return json(res,200,(await notificationSnapshot(db,uid)));}
   const notificationRoute=p.match(/^\/api\/notifications\/(\d+)\/read$/);
   if(notificationRoute&&m==='POST'){(await markRead(db,uid,Number(notificationRoute[1])));return json(res,200,(await notificationSnapshot(db,uid)));}
   // ────────── 05C. Portable account backup / Restore only into an empty library ──────────
   if(p==='/api/backup'&&m==='GET'){
    const size=(await db.prepare('SELECT COALESCE(SUM(length(data)),0) size FROM files WHERE user_id=?').get(uid)).size;
    if(size>2*1024*1024)fail('Backup is too large. Use the local version for larger backups.',413);
    const prefs=(await db.prepare('SELECT * FROM preferences WHERE user_id=?').get(uid));
    return json(res,200,{format:'bookly-backup-v1',readingSpace:(await spaceSettings(db,uid)),earnedRewards:(await earnedKeys(db,uid)),user:{name:u.name,bio:u.bio,avatar:u.avatar},prefs,...Object.fromEntries(await Promise.all(['books','reading_sessions','journal','goals','tasks','study_sessions','loans'].map(async t=>[t,(await list(t,uid))]))),files:(await list('files',uid)).filter(f=>f.kind!=='post').map(f=>({id:f.id,kind:f.kind,name:f.name,data:Buffer.from(f.data).toString('base64')}))});
   }
   if(p==='/api/restore'&&m==='POST'){
    const backup=await body(req,4*1024*1024),tables=['books','reading_sessions','journal','goals','tasks','study_sessions','loans','files'];
    if(backup.format!=='bookly-backup-v1'||tables.some(t=>!Array.isArray(backup[t])||backup[t].length>20000||backup[t].some(r=>!r||typeof r!=='object'||Array.isArray(r))))fail('Not a valid Bookly backup.');
    if((await Promise.all(tables.map(async t=>(await list(t,uid))))).some(rows=>rows.length))fail('Restore requires an empty account. Use a new account or restore a saved data folder.',409);
    const remap=(map,id)=>{if(id==null||id==='')return null;if(!map.has(Number(id)))fail('Backup contains an invalid reference.');return map.get(Number(id));};
    (await transaction(async ()=>{
     const files=new Map(),books=new Map();
     for(const f of backup.files){const old=int(f.id,'File ID',1);if(files.has(old))fail('Duplicate file ID.');files.set(old,(await upload(uid,f)));}
     for(const b of backup.books){const old=int(b.id,'Book ID',1);if(books.has(old))fail('Duplicate book ID.');books.set(old,(await insert('books',uid,(await resourceData('books',uid,{...b,pdf_file:remap(files,b.pdf_file),cover_file:remap(files,b.cover_file)})))));}
     for(const r of backup.reading_sessions)(await insert('reading_sessions',uid,{book_id:(await bookId(uid,remap(books,r.book_id))),day:date(r.day,'date'),minutes:int(r.minutes,'Minutes',1,1440),pages:int(r.pages,'Pages',0,100000),mood:str(r.mood??'','Mood',60,false)}));
     for(const r of backup.journal)(await insert('journal',uid,(await resourceData('journal',uid,{...r,book_id:remap(books,r.book_id),image_file:remap(files,r.image_file)}))));
     for(const r of backup.loans)(await insert('loans',uid,(await resourceData('loans',uid,{...r,book_id:remap(books,r.book_id)}))));
     for(const t of ['goals','tasks','study_sessions'])for(const r of backup[t])(await insert(t,uid,(await resourceData(t,uid,r))));
     const v=backup.prefs||{},theme=option(v.theme,['lavender','sage','peach','dark'],'theme'),daily=int(v.daily,'Daily minutes',1,1440),annual=int(v.annual,'Annual books',1,1000),reminder=str(v.reminder??'','Reminder time',5,false);
     if(reminder&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder))fail('Invalid reminder time.');
     (await db.prepare('UPDATE preferences SET theme=?,daily=?,annual=?,reminder=?,favorite_genre=?,focus_minutes=?,break_minutes=?,budget=? WHERE user_id=?').run(theme,daily,annual,reminder,str(v.favorite_genre??'','Genre',80,false),int(v.focus_minutes??25,'Focus minutes',1,180),int(v.break_minutes??5,'Break minutes',1,60),int(v.budget??0,'Budget',0,100000000),uid));
     let avatar=backup.user?.avatar||'';if(/^file:\d+$/.test(avatar))avatar='file:'+(await fileId(uid,remap(files,avatar.slice(5)),'avatar'));else if(!/^preset:[0-8]$/.test(avatar))avatar='';
     (await db.prepare('UPDATE users SET avatar=?,bio=? WHERE id=?').run(avatar,str(backup.user?.bio??'','Bio',240,false),uid));
     // Restore new optional personal-space data; legacy backups without these keys remain valid.
     if(backup.readingSpace!==undefined){
      const keys=backup.earnedRewards??[];if(!Array.isArray(keys)||keys.length>rewards.length||new Set(keys).size!==keys.length||keys.some(k=>!rewards.some(r=>r.key===k)))fail('Invalid reward backup.');
      for(const key of keys)(await db.prepare('INSERT OR IGNORE INTO earned_rewards(user_id,reward) VALUES(?,?)').run(uid,key));
      (await saveSpace(db,uid,backup.readingSpace,(await earnedKeys(db,uid))));
     }

    }));
    return json(res,200,{ok:true});
   }
   if(p==='/api/preferences'&&m==='PATCH'){const x=await body(req),old=(await db.prepare('SELECT * FROM preferences WHERE user_id=?').get(uid)),v={...old,...x};const theme=option(v.theme,['lavender','sage','peach','dark'],'theme'),daily=int(v.daily,'Daily minutes',1,1440),annual=int(v.annual,'Annual books',1,1000),reminder=str(v.reminder??'','Reminder time',5,false);if(reminder&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder))fail('Choose a valid reminder time.');(await db.prepare('UPDATE preferences SET theme=?,daily=?,annual=?,reminder=?,favorite_genre=?,focus_minutes=?,break_minutes=?,budget=? WHERE user_id=?').run(theme,daily,annual,reminder,str(v.favorite_genre??'','Favorite genre',80,false),int(v.focus_minutes,'Focus minutes',1,180),int(v.break_minutes,'Break minutes',1,60),int(v.budget,'Budget',0,100000000),uid));return json(res,200,{ok:true});}
   if(p==='/api/reading_sessions'&&m==='POST'){const x=await body(req),book_id=(await bookId(uid,x.book_id)),b=(await own('books',uid,book_id)),day=date(x.day||dayNow(),'reading date'),minutes=int(x.minutes,'Minutes',1,1440),page=int(x.page,'Current page',b.page,b.pages),mood=str(x.mood??'','Mood',60,false);const id=(await transaction(async ()=>{const id=(await insert('reading_sessions',uid,{book_id,day,minutes,pages:page-b.page,mood}));(await update('books',uid,book_id,bookData({...b,page,status:page===b.pages&&b.pages>0?'Completed':'Reading',finished:page===b.pages&&b.pages>0?day:b.finished,started:b.started||day})));return id;}));return json(res,201,{id});}
   if(p==='/api/discover'&&m==='GET'){const q=str(url.searchParams.get('q')||'','Search',120);try{const remote=new URL('https://openlibrary.org/search.json');remote.searchParams.set('q',q);remote.searchParams.set('limit','12');remote.searchParams.set('fields','title,author_name,number_of_pages_median,cover_i,isbn,first_publish_year');const r=await fetch(remote,{signal:AbortSignal.timeout(6500)});if(!r.ok)throw Error();const j=await r.json();return json(res,200,{items:j.docs.map(b=>({title:b.title,author:b.author_name?.join(', ')||'Unknown',pages:b.number_of_pages_median||0,cover:b.cover_i?'https://covers.openlibrary.org/b/id/'+b.cover_i+'-M.jpg':'',isbn:b.isbn?.[0]||'',year:b.first_publish_year}))});}catch{return json(res,503,{error:'Book search is unavailable. Try again later or add a book manually.'});}}
   // ────────── 05D. LOCAL COMMUNITY / Public-within-server profiles, scoped media & threaded comments ──────────
   const readerVisible=async id=>(await db.prepare('SELECT id,name,bio,avatar FROM users WHERE id=? AND id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?)').get(id,uid,uid));
   const publicReader=r=>({id:r.id,name:r.name,bio:r.bio,avatar:r.avatar?.startsWith('file:')?'community:'+r.id:r.avatar||''});
   function sendImage(f){if(!f)fail('Image not found.',404);res.writeHead(200,{'Content-Type':f.mime,'Content-Length':f.data.length,'Cache-Control':'private, no-store','Content-Disposition':'inline'});res.end(f.data);}
   const avatarRoute=p.match(/^\/api\/community\/avatar\/(\d+)$/);
   if(avatarRoute&&m==='GET'){const reader=(await readerVisible(Number(avatarRoute[1])));if(!reader||!/^file:\d+$/.test(reader.avatar))fail('Image not found.',404);return sendImage((await db.prepare("SELECT * FROM files WHERE id=? AND user_id=? AND kind='avatar'").get(Number(reader.avatar.slice(5)),reader.id)));}
   const postMedia=p.match(/^\/api\/community\/media\/(\d+)$/);
   if(postMedia&&m==='GET'){const id=Number(postMedia[1]);(await visiblePost(uid,id));return sendImage((await db.prepare("SELECT f.* FROM posts p JOIN files f ON p.image_file=f.id AND p.user_id=f.user_id WHERE p.id=? AND f.kind='post'").get(id)));}
   const profile=p.match(/^\/api\/community\/reader\/(\d+)$/);
   if(profile&&m==='GET'){const id=Number(profile[1]),r=(await readerVisible(id));if(!r)fail('Reader unavailable.',404);
    const people=async (direction)=>(await db.prepare('SELECT u.id,u.name,u.bio,u.avatar FROM follows f JOIN users u ON u.id='+ (direction==='followers'?'f.user_id':'f.reader_id')+' WHERE '+(direction==='followers'?'f.reader_id':'f.user_id')+'=? AND u.id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND u.id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?) ORDER BY u.name').all(id,uid,uid)).map(publicReader);
    return json(res,200,{...publicReader(r),followers:(await people('followers')),following:(await people('following'))});
   }
   if(p==='/api/community'&&m==='GET'){return json(res,200,{posts:await Promise.all((await db.prepare('SELECT p.*,u.name,u.avatar FROM posts p JOIN users u ON p.user_id=u.id WHERE p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND p.user_id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?) AND p.id NOT IN (SELECT post_id FROM reports WHERE user_id=?) ORDER BY p.id DESC LIMIT 100').all(uid,uid,uid)).map(async p=>({...p,avatar:p.avatar?.startsWith('file:')?'community:'+p.user_id:p.avatar||'',reactions:(await db.prepare('SELECT emoji,COUNT(*) AS count FROM reactions WHERE post_id=? GROUP BY emoji').all(p.id)),myReaction:(await db.prepare('SELECT emoji FROM reactions WHERE user_id=? AND post_id=?').get(uid,p.id))?.emoji||'',following:!!(await db.prepare('SELECT 1 FROM follows WHERE user_id=? AND reader_id=?').get(uid,p.user_id)),saved:!!(await db.prepare('SELECT 1 FROM saved_posts WHERE user_id=? AND post_id=?').get(uid,p.id)),comments:(await db.prepare('SELECT c.*,u.name,u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? AND c.user_id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND c.user_id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?) ORDER BY c.id').all(p.id,uid,uid)).map(c=>({...c,avatar:c.avatar?.startsWith('file:')?'community:'+c.user_id:c.avatar||''}))})))});}
   const social=p.match(/^\/api\/community\/(\d+)\/(reaction|comment|save)$/);
   if(social&&m==='POST'){const id=Number(social[1]);(await visiblePost(uid,id));const x=await body(req),post=(await db.prepare('SELECT user_id FROM posts WHERE id=?').get(id));
    (await transaction(async ()=>{
     if(social[2]==='reaction'){const emoji=option(x.emoji,['❤️','✨','📚','😊','💜','😍','👏','🥺',''],'reaction'),key='reaction:'+id+':'+uid;const prior=(await db.prepare('SELECT emoji FROM reactions WHERE user_id=? AND post_id=?').get(uid,id));
      if(!emoji){(await db.prepare('DELETE FROM reactions WHERE user_id=? AND post_id=?').run(uid,id));(await db.prepare("DELETE FROM notifications WHERE user_id=? AND event_key=?").run(post.user_id,key));}
      else{(await db.prepare('INSERT INTO reactions VALUES(?,?,?) ON CONFLICT(user_id,post_id) DO UPDATE SET emoji=excluded.emoji').run(uid,id,emoji));if(!prior)(await notify(db,post.user_id,'reaction',key,{actor:uid,post:id,message:'reacted to your post '+emoji}));else if(prior.emoji!==emoji)(await db.prepare('UPDATE notifications SET message=? WHERE user_id=? AND event_key=?').run('reacted to your post '+emoji,post.user_id,key));}}
     if(social[2]==='comment'){const parent=x.parent_id?int(x.parent_id,'Comment',1):null;const parentRow=parent?(await db.prepare('SELECT id,user_id FROM comments WHERE id=? AND post_id=? AND user_id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND user_id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?)').get(parent,id,uid,uid)):null;if(parent&&!parentRow)fail('Comment not found.',404);
      const comment=(await insert('comments',uid,{post_id:id,content:str(x.content,'Comment',500),day:dayNow(),parent_id:parent}));if(parentRow)(await notify(db,parentRow.user_id,'reply','reply:'+comment,{actor:uid,post:id,comment,message:'replied to your comment.'}));if(!parentRow||parentRow.user_id!==post.user_id)(await notify(db,post.user_id,'comment','comment:'+comment,{actor:uid,post:id,comment,message:'commented on your post.'}));}
     if(social[2]==='save'){if(bool(x.saved))(await db.prepare('INSERT OR IGNORE INTO saved_posts VALUES(?,?)').run(uid,id));else (await db.prepare('DELETE FROM saved_posts WHERE user_id=? AND post_id=?').run(uid,id));}
    }));return json(res,200,{ok:true});
   }
   const commentRoute=p.match(/^\/api\/comments\/(\d+)$/);
   if(commentRoute&&(m==='PATCH'||m==='DELETE')){const id=Number(commentRoute[1]),c=(await own('comments',uid,id));(await visiblePost(uid,c.post_id));if(m==='PATCH'){const x=await body(req);(await update('comments',uid,id,{content:str(x.content,'Comment',500),edited:dayNow()}));}else (await db.prepare('DELETE FROM comments WHERE id=? AND user_id=?').run(id,uid));return json(res,200,{ok:true});}
   if(p==='/api/follow'&&m==='POST'){const x=await body(req),id=int(x.user_id,'Reader',1);if(id===uid||!(await db.prepare('SELECT id FROM users WHERE id=? AND id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?)').get(id,uid,uid)))fail('Reader unavailable.',404);(await transaction(async ()=>{if(bool(x.follow)){const f=(await db.prepare('INSERT OR IGNORE INTO follows VALUES(?,?)').run(uid,id));if(f.changes)(await notify(db,id,'follow','follow:'+uid,{actor:uid,message:'started following you.'}));}else{(await db.prepare('DELETE FROM follows WHERE user_id=? AND reader_id=?').run(uid,id));(await db.prepare('DELETE FROM notifications WHERE user_id=? AND event_key=?').run(id,'follow:'+uid));}}));return json(res,200,{ok:true});}
   if(p==='/api/block'&&m==='POST'){const x=await body(req),id=int(x.user_id,'User',1);if(id===uid||!(await db.prepare('SELECT id FROM users WHERE id=?').get(id)))fail('Invalid user.');(await transaction(async ()=>{(await db.prepare('INSERT OR IGNORE INTO blocks VALUES(?,?)').run(uid,id));(await db.prepare('DELETE FROM follows WHERE (user_id=? AND reader_id=?) OR (user_id=? AND reader_id=?)').run(uid,id,id,uid));}));return json(res,200,{ok:true});}
   if(p==='/api/report'&&m==='POST'){const x=await body(req),id=int(x.post_id,'Post',1);if(!(await db.prepare('SELECT id FROM posts WHERE id=?').get(id)))fail('Post not found.',404);(await db.prepare('INSERT OR IGNORE INTO reports(user_id,post_id,reason) VALUES(?,?,?)').run(uid,id,str(x.reason,'Reason',300)));return json(res,200,{ok:true});}
   const match=p.match(/^\/api\/(books|journal|goals|tasks|study_sessions|loans|posts)(?:\/(\d+))?$/);
   if(match){const [,table,idText]=match,id=idText?Number(idText):null;
    if(m==='GET'&&!id)return json(res,200,(await list(table,uid)));
    if(m==='POST'&&!id){const data=(await resourceData(table,uid,await body(req)));const created=(await transaction(async ()=>{const newId=(await insert(table,uid,data));if(table==='posts')for(const f of (await db.prepare('SELECT user_id FROM follows WHERE reader_id=?').all(uid)))(await notify(db,f.user_id,'post','post:'+newId,{actor:uid,post:newId,message:'shared a new post.'}));return newId;}));return json(res,201,{id:created});}
    if(id&&m==='PATCH'){const old=(await own(table,uid,id));(await update(table,uid,id,(await resourceData(table,uid,{...old,...await body(req)}))));return json(res,200,{ok:true});}
    if(id&&m==='DELETE'){(await own(table,uid,id));(await db.prepare(`DELETE FROM ${table} WHERE user_id=? AND id=?`).run(uid,id));return json(res,200,{ok:true});}
   }
   fail('Not found.',404);
  }catch(e){if(e.code==='23505'&&!res.headersSent)return json(res,409,{error:'A matching record already exists.'});if(!(e instanceof HttpError))console.error('Bookly request failed:',e.code||e.name);if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Something went wrong. Please try again.'});else res.end();}
 };
}
