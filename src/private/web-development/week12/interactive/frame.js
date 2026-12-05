// Fixed classroom fixtures. No external requests or personal data.
const fixtures=['success','empty','404','500','network','invalid-json','invalid-shape'];
const tasks=[{id:1,title:'Read lesson',minutes:15,done:true},{id:2,title:'Practice functions',minutes:30,done:false},{id:3,title:'Review notes',minutes:15,done:false},{id:4,title:'Check checklist',minutes:0,done:true}];
function delay(ms,signal){return new Promise((resolve,reject)=>{
 if(signal?.aborted){reject(new DOMException('Cancelled','AbortError'));return;}
 const abort=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);reject(new DOMException('Cancelled','AbortError'));};
 const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},ms);signal?.addEventListener('abort',abort,{once:true});
});}
async function fixtureFetch(scenario='success',{signal,ms=250,ignoreAbort=false,label=''}={}){
 if(!fixtures.includes(scenario))throw new RangeError('Unknown fixture');
 await delay(ms,ignoreAbort?undefined:signal);
 if(scenario==='network')throw new TypeError('Simulated network failure');
 const status=scenario==='404'?404:scenario==='500'?500:200;
 const body=scenario==='invalid-json'?'not JSON':JSON.stringify(status!==200?{message:'Fixture error'}:scenario==='empty'?[]:scenario==='invalid-shape'?{message:'Not a task array'}:tasks.map(t=>({...t,title:label?`${label}: ${t.title}`:t.title})));
 return new Response(body,{status,headers:{'Content-Type':'application/json'}});
}
function validateRecords(data){
 if(!Array.isArray(data)||data.length>100)throw new TypeError('Invalid task array');
 const ids=new Set();for(const t of data){if(!t||!Number.isSafeInteger(t.id)||t.id<=0||t.id>=Number.MAX_SAFE_INTEGER-1000||ids.has(t.id)||typeof t.title!=='string'||!t.title.trim()||t.title.length>100||!Number.isInteger(t.minutes)||t.minutes<0||t.minutes>1440||typeof t.done!=='boolean')throw new TypeError('Invalid task record');ids.add(t.id);}
 return data.map(({id,title,minutes,done})=>({id,title,minutes,done}));
}
async function inspectRequest(request){let response;try{response=await request();}catch(e){return {fetch:'rejected',status:null,ok:null,phase:'error',category:e.name==='AbortError'?'cancelled':'network',tasks:[]};}
 const base={fetch:'fulfilled',status:response.status,ok:response.ok};if(!response.ok)return {...base,phase:'error',category:'http',tasks:[]};
 let parsed;try{parsed=await response.json();}catch{return {...base,phase:'error',category:'json',tasks:[]};}
 try{const records=validateRecords(parsed);return {...base,phase:records.length?'success':'empty',category:null,tasks:records};}catch{return {...base,phase:'error',category:'shape',tasks:[]};}
}
function createLoader(render){let seq=0,controller=null,disposed=false;
 return {async load(request){if(disposed)return;const id=++seq;controller?.abort();const c=new AbortController();controller=c;render({phase:'loading',tasks:[],category:null});const result=await inspectRequest(()=>request(c.signal));if(!disposed&&id===seq){render(result);controller=null;}return {applied:!disposed&&id===seq,result};},cancel(){if(disposed)return;++seq;controller?.abort();controller=null;render({phase:'idle',tasks:[],category:'cancelled'});},destroy(){disposed=true;++seq;controller?.abort();controller=null;}};
}
const KEY='more-w12-classroom-preferences';
const defaults=()=>({version:1,filter:'all'});
function readPreferences(storage){try{const raw=storage.getItem(KEY);if(raw===null)return {value:defaults(),reason:'missing'};const p=JSON.parse(raw);if(p?.version!==1||!['all','open','done'].includes(p.filter))return {value:defaults(),reason:'invalid'};return {value:{version:1,filter:p.filter},reason:'valid'};}catch(e){return {value:defaults(),reason:e instanceof SyntaxError?'corrupt':'unavailable'};}}
function savePreferences(storage,filter){if(!['all','open','done'].includes(filter))return false;try{storage.setItem(KEY,JSON.stringify({version:1,filter}));return true;}catch{return false;}}
function removePreference(storage){try{storage.removeItem(KEY);return true;}catch{return false;}}
function memoryStorage(initial={}){const map=new Map(Object.entries(initial));return {getItem:key=>map.has(key)?map.get(key):null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)};}

'use strict';
const root=document.querySelector('#lab');let id='',state={},cleanup=()=>{},generation=0;
const names={I01:'Promise timeline',I02:'Fixture API request explorer',I03:'Loading and error state machine',I04:'Storage lifecycle'};
function el(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;}
function button(text,fn){const b=el('button',text);b.type='button';b.addEventListener('click',fn);root.append(b);return b;}
function select(label,options,value){const l=el('label',label+' '),s=el('select');for(const [v,t] of options){const o=el('option',t);o.value=v;s.append(o);}s.value=value;s.setAttribute('aria-label',label);l.append(s);root.append(l);return s;}
const cases=fixtures.map(x=>[x,{'success':'Success','empty':'Empty','404':'HTTP 404','500':'HTTP 500','network':'Network failure','invalid-json':'Invalid JSON','invalid-shape':'Invalid shape'}[x]]);
function start(s){cleanup();generation++;root.replaceChildren(el('h2',names[id]));state={};const g=generation;const alive=()=>g===generation;let out,notice;
 const description={I01:'Actual synchronous statements, promise reactions and delayed timer callbacks. Try the probe during a run.',I02:'Controlled mock transport returns native Response objects. No external request is sent.',I03:'Actual asynchronous fixture promises. Observe phases, retry, cancel and compare overlapping requests.',I04:'Memory adapter simulates reloads. Native storage probe tests the opaque sandbox only.'};root.append(el('p',description[id]));
 function display(data,message){if(!alive())return;out.textContent=JSON.stringify(data,null,2);if(message!==undefined)notice.textContent=message;}
 function outputs(){notice=el('p','Ready');notice.setAttribute('role','status');out=el('pre');out.className='wd12-data';root.append(notice,out);}
 function report(){parent.postMessage({type:'wd12-state',id,state},'*');}
 function reset(){start({});}
 if(id==='I01'){
  const d=select('Delay',[['0','0 ms'],['150','150 ms'],['600','600 ms']],['0','150','600'].includes(s.delay)?s.delay:'150');let run=0,log=[],pending=false,timer=null;
  const update=()=>display({order:log,pending},pending?'Waiting for timer.':'Ready / settled');
  button('Run',()=>{clearTimeout(timer);const n=++run;log=['A: start'];pending=true;timer=setTimeout(()=>{if(!alive()||n!==run)return;log.push('D: timer');pending=false;update();},Number(d.value));Promise.resolve().then(()=>{if(alive()&&n===run){log.push('C: promise');update();}});log.push('B: end');update();});
  button('Probe',()=>{if(pending){log.push('Probe: interface responsive');update();}});button('Reset',reset);outputs();update();d.addEventListener('change',()=>{state={delay:d.value};report();});state={delay:d.value};cleanup=()=>clearTimeout(timer);
 }else if(id==='I02'){
  const choice=select('Fixture',cases,fixtures.includes(s.scenario)?s.scenario:'success');let n=0,controller;
  button('Request',async()=>{const current=++n;controller?.abort();controller=new AbortController();display({phase:'loading'},'Loading');const result=await inspectRequest(()=>fixtureFetch(choice.value,{signal:controller.signal}));if(alive()&&current===n)display(result,result.phase==='error'?`Error: ${result.category}`:result.phase==='empty'?'No tasks returned.':'Tasks loaded.');});button('Reset',reset);outputs();display({phase:'idle'});choice.addEventListener('change',()=>{state={scenario:choice.value};report();});state={scenario:choice.value};cleanup=()=>{++n;controller?.abort();};
 }else if(id==='I03'){
  const choice=select('Fixture',cases,fixtures.includes(s.scenario)?s.scenario:'success');const guard=select('Race guard',[['on','On'],['off','Off']],s.guard==='off'?'off':'on');let epoch=0,view={phase:'idle',tasks:[],category:null};const trace=[];let raceController;
  function render(v){view=v;display({phase:v.phase,category:v.category,first:v.tasks[0]?.title??null,count:v.tasks.length,trace:[...trace]},v.phase==='loading'?'Loading…':v.phase==='error'?'Unable to load tasks. Retry.':v.category==='cancelled'?'Cancelled. Load again.':v.phase==='empty'?'No tasks returned.':v.phase==='success'?'Tasks loaded.':'Ready');}
  let loader=createLoader(render);function normal(){++epoch;raceController?.abort();loader.destroy();loader=createLoader(render);trace.length=0;return loader.load(signal=>fixtureFetch(choice.value,{signal,ms:600}));}
  button('Load',normal);button('Retry',normal);button('Cancel',()=>{++epoch;raceController?.abort();loader.cancel();});
  function race(lateError){loader.destroy();loader=createLoader(render);raceController?.abort();raceController=new AbortController();const n=++epoch,guarded=guard.value==='on';trace.length=0;trace.push('A started','B started');render({phase:'loading',tasks:[],category:null});
   const complete=async(label,scenario,ms)=>{const result=await inspectRequest(()=>fixtureFetch(scenario,{ms,label,signal:raceController.signal,ignoreAbort:label==='A'}));if(!alive()||n!==epoch)return;trace.push(label+' finished');if(guarded&&label==='A'){trace.push('A ignored');render(view);}else render(result);};complete('A',lateError?'500':'success',550);complete('B','success',150);}
  button('Race: late success',()=>race(false));button('Race: late error',()=>race(true));button('Reset',reset);outputs();render(view);function changed(){state={scenario:choice.value,guard:guard.value};report();}choice.addEventListener('change',changed);guard.addEventListener('change',changed);changed();cleanup=()=>{++epoch;raceController?.abort();loader.destroy();};
 }else if(id==='I04'){
  const selection=select('Filter',[['all','All'],['open','Open'],['done','Completed']],['all','open','done'].includes(s.filter)?s.filter:'all');const memory=memoryStorage({'unrelated':'preserved'});let denied=false,native='Not tested';const unavailable={getItem(){throw new DOMException('Denied','SecurityError');},setItem(){throw new DOMException('Denied','SecurityError');},removeItem(){throw new DOMException('Denied','SecurityError');}};let saved=readPreferences(memory);
  const adapter=()=>denied?unavailable:memory;function show(message){display({adapter:denied?'denied fixture':'memory only',raw:memory.getItem(KEY),loaded:saved.value,reason:saved.reason,unrelated:memory.getItem('unrelated'),native},message);}
  button('Save',()=>{const ok=savePreferences(adapter(),selection.value);saved=readPreferences(adapter());show(ok?'Preference saved in memory.':'Saving unavailable; live selection still works.');});button('Simulate reload',()=>{saved=readPreferences(adapter());selection.value=saved.value.filter;show('Reloaded from adapter.');});
  button('Inject corrupt JSON',()=>{memory.setItem(KEY,'{bad');saved=readPreferences(adapter());show('Corrupt fixture read.');});button('Inject wrong version',()=>{memory.setItem(KEY,'{"version":9,"filter":"open"}');saved=readPreferences(adapter());show('Wrong version read.');});button('Inject wrong filter',()=>{memory.setItem(KEY,'{"version":1,"filter":"invalid"}');saved=readPreferences(adapter());show('Wrong filter read.');});button('Toggle denied storage',()=>{denied=!denied;saved=readPreferences(adapter());show('Storage access mode changed.');});button('Remove preference',()=>{const ok=removePreference(adapter());saved=readPreferences(adapter());show(ok?'Only classroom key removed.':'Remove unavailable.');});button('Native storage probe',()=>{try{const storage=window.localStorage;storage.getItem(KEY);native='Available (unexpected in opaque frame)';}catch(e){native=e.name;}show('Native probe finished.');});button('Reset',reset);outputs();show('Ready.');selection.addEventListener('change',()=>{state={filter:selection.value};report();});state={filter:selection.value};cleanup=()=>{};
 }
 report();
}
window.addEventListener('message',e=>{if(e.source!==parent||!e.data||e.data.type!=='wd12-init'||!Object.hasOwn(names,e.data.id)|| (id&&e.data.id!==id))return;id=e.data.id;const s=e.data.state&&typeof e.data.state==='object'?e.data.state:{};start(s);});
new ResizeObserver(()=>{if(id)parent.postMessage({type:'wd12-height',id,height:root.scrollHeight},'*');}).observe(root);
