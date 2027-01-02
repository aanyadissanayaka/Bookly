// ══════════ READING SPACE / Companion preferences, reward ledger and notifications ══════════
// All persisted data is scoped to the authenticated account. The reward ledger is monotonic:
// a reward is earned once and does not disappear if a book is later edited.
import {fail,option,str,dayNow} from '../backend/validation.mjs';
export const kinds=['chick','bunny','cat','bear','fox','owl','panda','penguin','dino'];
export const personalities=['cheerful','calm','playful','encouraging'];
export const accessories=['none','bow','glasses','scarf','hat','crown'];
export const notificationKinds=['reaction','comment','reply','follow','post','reading','task','loan','achievement'];
export const rewards=[
 {key:'seedling',name:'First reading session',item:'First steps badge',description:'Log your first reading session.',accessory:null},
 {key:'flower',name:'Daily goal complete',item:'Glasses',description:'Meet your daily reading goal.',accessory:'glasses'},
 {key:'plant',name:'First book finished',item:'Scarf',description:'Finish your first book.',accessory:'scarf'},
 {key:'butterfly',name:'On a roll',item:'Streak badge',description:'Read on seven consecutive days.',accessory:null},
 {key:'tree',name:'Thirty-day streak',item:'Cozy hat',description:'Read on 30 consecutive days.',accessory:'hat'},
 {key:'mushroom',name:'Journal keeper',item:'Journal badge',description:'Save five journal entries.',accessory:null},
 {key:'cottage',name:'A year of stories',item:'Golden crown',description:'Complete your annual book goal.',accessory:'crown'},
 {key:'lantern',name:'An hour of stories',item:'Hour badge',description:'Log 60 reading minutes.',accessory:null},
 {key:'bench',name:'Bookworm',item:'Bookworm badge',description:'Finish ten books.',accessory:null}
];
const initialNotifications=()=>Object.fromEntries(notificationKinds.map(k=>[k,true]));
const fallback=()=>({kind:'chick',name:'Pip',personality:'encouraging',accessory:'bow',animate:true,messages:true,visible:true,layout:[],notifications:initialNotifications()});
function parse(s,d){try{return JSON.parse(s)}catch{return d}}
export async function spaceSettings(db,uid){
 const r=(await db.prepare('SELECT * FROM reading_space WHERE user_id=?').get(uid));if(!r)return fallback();
 return {kind:r.kind,name:r.name,personality:r.personality,accessory:r.accessory,animate:!!r.animate,messages:!!r.messages,visible:!!r.visible,layout:parse(r.layout,[]),notifications:{...initialNotifications(),...parse(r.notifications,{})}};
}
const boolField=(v,n)=>{if(typeof v!=='boolean'&&v!==0&&v!==1)fail('Invalid '+n+'.');return !!v;};
export async function saveSpace(db,uid,patch,unlocked){
 const current=(await spaceSettings(db,uid)),v={...current,...patch};
 if(!patch||typeof patch!=='object'||Array.isArray(patch))fail('Invalid reading space.');
 const settings={kind:option(v.kind,kinds,'companion'),name:str(v.name,'Companion name',60),personality:option(v.personality,personalities,'personality'),accessory:option(v.accessory,accessories,'accessory'),animate:boolField(v.animate,'animation setting'),messages:boolField(v.messages,'messages setting'),visible:boolField(v.visible,'visibility setting')};
 const allowedAccessories=new Set(['none','bow',...rewards.filter(r=>unlocked.includes(r.key)&&r.accessory).map(r=>r.accessory)]);
 if(!allowedAccessories.has(settings.accessory))fail('Earn this accessory first.',409);
 const known=new Set(rewards.map(x=>x.key));
 if(!Array.isArray(v.layout)||v.layout.length>rewards.length||v.layout.some(x=>typeof x!=='string'||!known.has(x)||!unlocked.includes(x))||new Set(v.layout).size!==v.layout.length)fail('Choose only earned garden decorations without duplicates.');
 if(!v.notifications||typeof v.notifications!=='object'||Array.isArray(v.notifications)||Object.keys(v.notifications).some(k=>!notificationKinds.includes(k)))fail('Invalid notification preferences.');
 const prefs={...current.notifications,...v.notifications};for(const k of notificationKinds)prefs[k]=boolField(prefs[k],k);
 (await db.prepare('INSERT INTO reading_space(user_id,kind,name,personality,accessory,animate,messages,visible,layout,notifications) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET kind=excluded.kind,name=excluded.name,personality=excluded.personality,accessory=excluded.accessory,animate=excluded.animate,messages=excluded.messages,visible=excluded.visible,layout=excluded.layout,notifications=excluded.notifications').run(uid,settings.kind,settings.name,settings.personality,settings.accessory,Number(settings.animate),Number(settings.messages),Number(settings.visible),JSON.stringify(v.layout),JSON.stringify(prefs)));
 return (await spaceSettings(db,uid));
}
// ══════════ REWARD CALCULATIONS / actual activity only; no random or fake progress ══════════
export const dateShift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
export function rewardProgress(s,day=dayNow()){
 const logs=s.reading_sessions.filter(r=>r.day<=day),totals=new Map();for(const r of logs)totals.set(r.day,(totals.get(r.day)||0)+r.minutes);
 const days=[...totals.keys()].sort();let longest=0,run=0,prior='';for(const d of days){run=prior&&dateShift(prior,1)===d?run+1:1;longest=Math.max(longest,run);prior=d;}
 const completed=s.books.filter(b=>b.status==='Completed'&&(!b.finished||b.finished<=day)),annual=completed.filter(b=>b.finished?.startsWith(day.slice(0,4))).length,minutes=logs.reduce((n,r)=>n+r.minutes,0),daily=Math.max(0,...totals.values());
 const journal=s.journal.filter(j=>j.day<=day).length;
 const values=[[logs.length,1],[daily,s.prefs.daily],[completed.length,1],[longest,7],[longest,30],[journal,5],[annual,s.prefs.annual],[minutes,60],[completed.length,10]];
 return rewards.map((r,i)=>({...r,value:values[i][0],target:values[i][1],qualified:values[i][0]>=values[i][1]}));
}
const dataFor=async(db,uid)=>({prefs:(await db.prepare('SELECT * FROM preferences WHERE user_id=?').get(uid)),...Object.fromEntries(await Promise.all(['books','reading_sessions','journal'].map(async t=>[t,(await db.prepare('SELECT * FROM '+t+' WHERE user_id=?').all(uid))])))});
export async function earnedKeys(db,uid){return (await db.prepare('SELECT reward FROM earned_rewards WHERE user_id=? ORDER BY earned_at,reward').all(uid)).map(r=>r.reward)}
// Notification creation respects category settings, actor visibility and stable event identity.
export async function notify(db,uid,kind,key,{actor=null,post=null,comment=null,resource=null,message=''}={}){
 if(!uid||actor===uid||!notificationKinds.includes(kind)||!(await spaceSettings(db,uid)).notifications[kind])return false;
 if(actor&&(await db.prepare('SELECT 1 FROM blocks WHERE (user_id=? AND blocked_id=?) OR (user_id=? AND blocked_id=?)').get(uid,actor,actor,uid)))return false;
 if(post&&(await db.prepare('SELECT 1 FROM reports WHERE user_id=? AND post_id=?').get(uid,post)))return false;
 return (await db.prepare('INSERT OR IGNORE INTO notifications(user_id,kind,event_key,actor_id,post_id,comment_id,resource_id,message) VALUES(?,?,?,?,?,?,?,?)').run(uid,kind,key,actor,post,comment,resource,message)).changes>0;
}
export async function syncRewards(db,uid,s,day=dayNow()){
 s=s??(await dataFor(db,uid));
 const progress=rewardProgress(s,day);
 for(const r of progress)if(r.qualified){const change=(await db.prepare('INSERT OR IGNORE INTO earned_rewards(user_id,reward) VALUES(?,?)').run(uid,r.key));if(change.changes)(await notify(db,uid,'achievement','reward:'+r.key,{message:r.name+' · '+r.item+' unlocked!'}));}
 return progress;
}
export async function snapshotSpace(db,uid,s){const progress=(await syncRewards(db,uid,s)),earned=(await earnedKeys(db,uid)),settings=(await spaceSettings(db,uid));return {settings,rewards:progress.map(r=>({...r,earned:earned.includes(r.key)})),earned,accessories:['none','bow',...rewards.filter(r=>earned.includes(r.key)&&r.accessory).map(r=>r.accessory)],layout:[...settings.layout.filter(k=>earned.includes(k)),...earned.filter(k=>!settings.layout.includes(k))]};}
// ══════════ REMINDERS / one notification per unique event, generated while Bookly is running ══════════
export async function syncReminders(db,uid,day=dayNow(),clock=new Date().toTimeString().slice(0,5)){
 const pref=(await db.prepare('SELECT * FROM preferences WHERE user_id=?').get(uid));if(!pref)return;
 const read=(await db.prepare('SELECT COALESCE(SUM(minutes),0) n FROM reading_sessions WHERE user_id=? AND day=?').get(uid,day)).n;
 if(pref.reminder&&clock>=pref.reminder&&read<pref.daily)(await notify(db,uid,'reading','reading:'+day,{message:'A little reading time? Your daily goal is '+pref.daily+' minutes.'}));
 const boundary=dateShift(day,7);
 for(const t of (await db.prepare('SELECT id,title,due FROM tasks WHERE user_id=? AND done=0 AND due<=?').all(uid,boundary)))(await notify(db,uid,'task','task:'+t.id+':'+t.due+':'+t.title,{resource:t.id,message:t.title+' · Due '+t.due}));
 for(const l of (await db.prepare('SELECT l.id,l.due,b.title FROM loans l JOIN books b ON b.id=l.book_id WHERE l.user_id=? AND returned=0 AND due<=?').all(uid,boundary)))(await notify(db,uid,'loan','loan:'+l.id+':'+l.due+':'+l.title,{resource:l.id,message:l.title+' · Return by '+l.due}));
}
// Blocking/reporting must also hide already-created notification history.
const visibleClause="n.user_id=? AND (n.actor_id IS NULL OR (n.actor_id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND n.actor_id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?))) AND (n.post_id IS NULL OR (n.post_id NOT IN (SELECT post_id FROM reports WHERE user_id=?) AND EXISTS(SELECT 1 FROM posts p WHERE p.id=n.post_id AND p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE user_id=?) AND p.user_id NOT IN (SELECT user_id FROM blocks WHERE blocked_id=?))))";
const args=uid=>[uid,uid,uid,uid,uid,uid];
export async function notificationSnapshot(db,uid,{limit=100}={}){
 const rows=(await db.prepare('SELECT n.*,u.name actor_name,u.avatar actor_avatar FROM notifications n LEFT JOIN users u ON u.id=n.actor_id WHERE '+visibleClause+' ORDER BY n.id DESC LIMIT ?').all(...args(uid),limit));
 const unread=(await db.prepare('SELECT COUNT(*) n FROM notifications n WHERE '+visibleClause+' AND n.read_at IS NULL').get(...args(uid))).n;
 return {unread,items:rows.map(({event_key,actor_avatar,actor_id,...n})=>({...n,actor_id,actor_avatar:actor_avatar?.startsWith('file:')?'community:'+actor_id:actor_avatar||''}))};
}
export async function markRead(db,uid,id=null){if(id===null){(await db.prepare('UPDATE notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP) WHERE user_id=?').run(uid));return;}
 if(!(await db.prepare('SELECT 1 FROM notifications n WHERE '+visibleClause+' AND n.id=?').get(...args(uid),id)))fail('Notification not found.',404);
 (await db.prepare('UPDATE notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP) WHERE id=? AND user_id=?').run(id,uid));}
