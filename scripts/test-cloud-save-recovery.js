'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
 const timers=new Map(),events={},statuses=[];let next=0,value='first',editGeneration=0;
 const box={console,navigator:{onLine:true},setTimeout:(fn,delay)=>{if(!delay){queueMicrotask(fn);return 0;}const id=++next;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),localStorage:{getItem:()=>null,setItem:()=>{}},UI:{setSyncState:s=>statuses.push(s)},State:{getEditGeneration:()=>editGeneration,captureDocument:()=>({elements:{text:{text:value}},pages:[]}),get:()=>null},crypto:require('node:crypto').webcrypto,window:{addEventListener:(name,fn)=>events[name]=fn}};
 vm.createContext(box);vm.runInContext(fs.readFileSync('js/more-api-client.js','utf8'),box);const api=box.window.API;api.cloudSave.init('one',1);
 return {api,timers,events,statuses,box,setValue:v=>{value=v;editGeneration++;},runTimer:async()=>{const [id,t]=timers.entries().next().value;timers.delete(id);await t.fn();}};
}
(async()=>{
 const f=fixture();let resolve,requests=[];
 f.api.files.save=async(id,data)=>{requests.push({id,data});if(requests.length===1)return new Promise(r=>resolve=r);return {revision:3};};
 f.api.cloudSave.markUnsaved();const first=f.api.cloudSave.push();await new Promise(r=>setImmediate(r));
 f.setValue('second');resolve({revision:2});await first;
 assert.equal(f.statuses.at(-1),'pending');assert.equal(f.timers.size,1);await f.runTimer();assert.equal(requests[1].data.elements.text.text,'second');assert.equal(f.statuses.at(-1),'synced');assert.equal(f.api.cloudSave.getRevision(),3);
 const retry=fixture();let calls=0;retry.api.files.save=async()=>{calls++;throw Object.assign(new Error('unavailable'),{status:503});};
 await retry.api.cloudSave.push();while(retry.timers.size)await retry.runTimer();assert.equal(calls,4,'initial save plus three bounded retries');
 retry.box.navigator.onLine=true;retry.events.online();assert.equal(retry.timers.size,1,'reconnect retries unsent work');
 const conflict=fixture();let conflicts=0;conflict.api.files.save=async()=>{conflicts++;throw Object.assign(new Error('changed elsewhere'),{status:409,code:'revision_conflict',revision:7});};
 await conflict.api.cloudSave.push();assert.equal(conflict.api.cloudSave.getRevision(),1,'conflict must not silently advance base revision');assert.equal(conflict.statuses.at(-1),'conflict');assert.equal(conflict.timers.size,0);await conflict.api.cloudSave.push();assert.equal(conflicts,1,'conflicts block further saves until reload');
 const auth=fixture();auth.api.files.save=async()=>{throw Object.assign(new Error('login required'),{status:401});};await auth.api.cloudSave.push();assert.equal(auth.timers.size,0,'authentication failures do not loop');
 const offline=fixture();offline.box.navigator.onLine=false;await offline.api.cloudSave.push();assert.equal(offline.statuses.at(-1),'offline');offline.box.navigator.onLine=true;offline.events.online();assert.equal(offline.timers.size,1);
 const stale=fixture();let finish;stale.api.files.save=async()=>new Promise(r=>finish=r);const pending=stale.api.cloudSave.push();await new Promise(r=>setImmediate(r));stale.api.cloudSave.init('two',10);finish({revision:2});await pending;assert.equal(stale.api.cloudSave.getRevision(),10,'old file save cannot update newly opened file revision');
 console.log('Cloud save: in-flight edits, bounded retries, reconnect, conflicts, authentication and file switching passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
