// ══════════ UI RENDER SMOKE AUTOMATION / No browser binary required ══════════
// This tests DOM markup generation and view routing, not CSS or actual interaction.
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
const handlers={};
const stubApp={innerHTML:'',addEventListener(){},querySelector(){return {addEventListener(){}}}};
const stubModal={innerHTML:'',querySelector(){return {addEventListener(){}}},showModal(){},close(){}};
const stubToast={textContent:'',classList:{add(){},remove(){}}};
const state={user:{id:1,name:'<Reader>',email:'reader@example.test'},prefs:{theme:'lavender',daily:30,annual:24,reminder:'',favorite_genre:'Fiction'},books:[{id:1,title:'<script>bad</script>',author:'Reader',genre:'Fiction',language:'English',pages:100,page:20,status:'Reading',cover:'',favorite:0,owned:1,price:100,format:'Physical',shelf:'Home',rating:0,finished:'',purchased:''}],reading_sessions:[{id:1,book_id:1,day:'2027-01-01',minutes:20,pages:20,mood:'Calm'}],journal:[{id:1,book_id:1,type:'Note',title:'Note',content:'<img onerror="alert(1)">',day:'2027-01-01',page:0,mood:''}],goals:[],tasks:[],study_sessions:[],loans:[]};
const original={fetch:globalThis.fetch,setInterval:globalThis.setInterval};
globalThis.document={querySelector(s){return ({'#app':stubApp,'#modal':stubModal,'#toast':stubToast})[s]??null;},documentElement:{dataset:{}},addEventListener(event,cb){handlers[event]=cb}};
globalThis.window={scrollTo(){}};
globalThis.fetch=async url=>({ok:true,json:async()=>url==='/api/community'?{posts:[]}:state});
globalThis.setInterval=()=>0;
before(async()=>{await import('../public/app.js')});
after(()=>{globalThis.fetch=original.fetch;globalThis.setInterval=original.setInterval;delete globalThis.document;delete globalThis.window;});
const nav=async view=>handlers.click({target:{closest:()=>({dataset:{action:'nav',view}})}});
for(const view of ['Home','Library','Discover','Reading','Journal','Goals','Calendar','Study','Collection','Analytics','Community','Companion','Relax','Settings']){
 test('Render '+view,async()=>{await nav(view);assert.match(stubApp.innerHTML,/<main class="main"/);assert.ok(stubApp.innerHTML.includes('aria-current="page"'));assert.ok(stubApp.innerHTML.includes(view));assert.ok(!stubApp.innerHTML.includes('<script>bad</script>'));});
}
test('Escapes journal content and user names',async()=>{await nav('Journal');assert.ok(stubApp.innerHTML.includes('&lt;img onerror=&quot;alert(1)&quot;&gt;'));assert.ok(stubApp.innerHTML.includes('&lt;Reader&gt;'))});
test('Library filter, theme and sections render',async()=>{await nav('Library');assert.ok(stubApp.innerHTML.includes('library-search'));assert.ok(stubApp.innerHTML.includes('Want to read'));assert.ok(stubApp.innerHTML.includes('&lt;script&gt;bad&lt;/script&gt;'));await nav('Settings');assert.ok(stubApp.innerHTML.includes('theme-picker'));assert.ok(stubApp.innerHTML.includes('Save preferences'));});
