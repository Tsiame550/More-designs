import type {Task,Filter} from './tasks';
export type Draft={title:string;minutes:number};
export type Validation={ok:true;value:Draft}|{ok:false;error:string};
export function validateDraft(title:string,minutes:string):Validation {
  const trimmed=title.trim();
  if(!trimmed||trimmed.length>80)return {ok:false,error:'Enter a title of 1–80 characters.'};
  const n=Number(minutes);
  if(!minutes.trim()||!Number.isInteger(n)||n<0||n>1440)return {ok:false,error:'Enter whole minutes from 0 to 1440.'};
  return {ok:true,value:{title:trimmed,minutes:n}};
}
export function editTask(tasks:readonly Task[],id:number,draft:Draft):Task[]{return tasks.map(t=>t.id===id?{...t,...draft}:t);}
export function toggleTask(tasks:readonly Task[],id:number):Task[]{return tasks.map(t=>t.id===id?{...t,done:!t.done}:t);}
export function visibleTasks(tasks:readonly Task[],filter:Filter,search:string):Task[]{return tasks.filter(t=>(filter==='all'||t.done===(filter==='done'))&&t.title.toLowerCase().includes(search.trim().toLowerCase()));}
export function parseId(raw:string|undefined):number|undefined{if(!raw||!/^\d+$/.test(raw))return undefined;const id=Number(raw);return Number.isSafeInteger(id)&&id>0? id:undefined;}
export function createSource(){
  const subscriptions=new Map<number,{room:string;callback:()=>void}>();let next=1;
  return {subscribe(room:string,callback:()=>void){if(subscriptions.size>=20)throw new Error('Fixture subscription limit');const id=next++;subscriptions.set(id,{room,callback});return ()=>{subscriptions.delete(id);};},pulse(room:string){for(const s of [...subscriptions.values()])if(s.room===room)s.callback();},count(){return subscriptions.size;},clear(){subscriptions.clear();}};
}
