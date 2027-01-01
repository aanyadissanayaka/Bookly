// ══════════ SECURITY & BOUNDARY REGRESSION / local test database only ══════════
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../backend/server.mjs';
let server,base,cookie,book;
const user={name:'Security Test',email:'SEC@example.test',password:'TestAccount123'};
const query=async(path,method='GET',value,headers={})=>{
 const r=await fetch(base+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(value!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:value===undefined?undefined:typeof value==='string'?value:JSON.stringify(value)});
 return {status:r.status,json:await r.json(),headers:r.headers};
};
before(async()=>{server=createApp({dbPath:':memory:'});server.listen(0,'127.0.0.1');await once(server,'listening');base='http://127.0.0.1:'+server.address().port;});
after(async()=>{server.close();await once(server,'close')});
test('SEC01 Malformed JSON and array bodies rejected',async()=>{for(const x of ['{"invalid":','[]','null'])assert.equal((await query('register','POST',x)).status,400)});
test('SEC02 Registration cookie attributes and case-insensitive email normalization',async()=>{const r=await query('register','POST',user);assert.equal(r.status,201);const c=r.headers.get('set-cookie');assert.match(c,/HttpOnly/);assert.match(c,/SameSite=Strict/);assert.match(c,/Max-Age=604800/);cookie=c.split(';')[0];assert.equal(r.json.email,'sec@example.test');assert.equal((await query('register','POST',{...user,email:'sec@example.test'})).status,409)});
test('SEC03 Cross-origin write rejected; same-origin request accepted',async()=>{assert.equal((await query('preferences','PATCH',{daily:50},{Origin:'https://untrusted.invalid'})).status,403);assert.equal((await query('preferences','PATCH',{daily:50},{Origin:base})).status,200)});
test('SEC04 Invalid cookie rejected and state never discloses password',async()=>{assert.equal((await query('state','GET',undefined,{Cookie:'bookly_session=invalid'})).status,401);const s=await query('state');assert.equal(s.status,200);assert.equal(s.json.user.password,undefined);assert.equal(s.headers.get('cache-control'),'no-store')});
test('SEC05 Invalid numeric types cannot coerce into integer inputs',async()=>{const b={title:'Boundary Test',author:'Test Writer',pages:100,page:0};for(const v of [[],{},true,' ','1e2',3.5])assert.equal((await query('books','POST',{...b,page:v})).status,400);const r=await query('books','POST',b);assert.equal(r.status,201);book=r.json.id});
test('SEC06 SQL punctuation stays data and cannot modify schema',async()=>{const title="Test'); DROP TABLE books;--";const r=await query('books/'+book,'PATCH',{title});assert.equal(r.status,200);const s=await query('state');assert.equal(s.status,200);assert.equal(s.json.books[0].title,title)});
test('SEC07 Invalid book and invalid return-date ranges rejected',async()=>{const l={book_id:book,person:'Friend',day:'2027-01-10',due:'2027-01-09',direction:'Lent'};assert.equal((await query('loans','POST',l)).status,400);assert.equal((await query('loans','POST',{...l,due:'2027-01-11',book_id:99999})).status,404);assert.equal((await query('loans','POST',{...l,due:'2027-01-11'})).status,201)});
test('SEC08 Static files restrict access outside public directory',async()=>{for(const p of ['/backend/server.mjs','/data/bookly.sqlite','/..%2fbackend%2fserver.mjs'])assert.equal((await fetch(base+p)).status,404)});
test('SEC09 Large request body rejected',async()=>{const r=await query('journal','POST',{content:'z'.repeat(1024*1024+10)});assert.equal(r.status,413)});
test('SEC10 Logout expires cookie; authenticated routes inaccessible afterward',async()=>{const r=await query('logout','POST',{});assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/Max-Age=0/);assert.equal((await query('state')).status,401)});
