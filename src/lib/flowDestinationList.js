'use strict';
/** Owner-scoped destination discovery returns only selectable IDs/titles, never provider content or tokens. */
const dns=require('node:dns').promises;
const db=require('./db');
const credentials=require('./flowApiCredentials');
const {allowedUrl,isPrivate}=require('./flowHttpAction');
const {readText}=require('./flowResponse');
const kinds={'api.github.com':'github_issue','api.notion.com':'notion_page','api.airtable.com':'airtable_create'};
const uuid=/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;
const opaque=/^[A-Za-z0-9_-]{1,256}$/;
function failure(message,status=502){const error=Error(message);error.status=status;return error;}
function plan(hostname,input={}){
 if(!Object.hasOwn(kinds,hostname))return null;
 if(input.kind!==kinds[hostname])throw failure('Choose a connection for the selected service.',400);
 const cursor=input.cursor??null;
 if(hostname==='api.airtable.com'){
  const base=input.baseId||'';
  if(base){
   if(typeof base!=='string'||!/^app[A-Za-z0-9]{14}$/.test(base)||cursor!==null)throw failure('Choose a valid Airtable base ID.',400);
   return {path:'/v0/meta/bases/'+base+'/tables',method:'GET',base};
  }
  if(cursor!==null&&(typeof cursor!=='string'||! /^[A-Za-z0-9_\/=+-]{1,256}$/.test(cursor)))throw failure('Invalid Airtable destination cursor.',400);
  return {path:'/v0/meta/bases'+(cursor?'?offset='+encodeURIComponent(cursor):''),method:'GET'};
 }
 if(hostname==='api.github.com'){
  if(cursor!==null&&(typeof cursor!=='string'||! /^(?:[1-9]|[1-9][0-9]|100)$/.test(cursor)))throw failure('Invalid destination page.',400);
  const page=Number(cursor||1);
  return {path:'/user/repos?per_page=20&sort=full_name&direction=asc&page='+page,method:'GET',page};
 }
 if(cursor!==null&&(typeof cursor!=='string'||!opaque.test(cursor)))throw failure('Invalid destination cursor.',400);
 return {path:'/v1/search',method:'POST',body:JSON.stringify({filter:{value:'page',property:'object'},page_size:20,...(cursor?{start_cursor:cursor}:{})})};
}
/** Fixed API paths and bounded reads apply to each user-requested page; provider pagination URLs are never followed. */
async function fetchDestinations(hostname,authorization,input={},deps={}){
 const request=plan(hostname,input);
 if(!request)return {supported:false,items:[],nextCursor:null,message:'Browse is available for GitHub repositories, Notion pages and Airtable bases/tables. You can enter other destination IDs manually.'};
 const url=allowedUrl('https://'+hostname+request.path,deps.allowlist);
 const addresses=await (deps.lookup||dns.lookup)(hostname,{all:true,verbatim:true});
 if(!addresses.length||addresses.some(item=>isPrivate(item.address)))throw failure('The service resolved to a blocked network address.');
 const response=await (deps.fetch||fetch)(url.href,{method:request.method,redirect:'error',signal:AbortSignal.timeout(8000),
  headers:{authorization:authorization,accept:'application/json','content-type':'application/json','user-agent':'MORE-Flow','notion-version':'2022-06-28'},...(request.body?{body:request.body}:{})});
 if(!response.ok){if(response.body)await response.body.cancel().catch(()=>{});if(deps.onResponse)await deps.onResponse(response.status);throw failure('The service could not list destinations. Check connection permissions or enter an ID manually.');}
 const data=JSON.parse(await readText(response,256*1024,'Destination response exceeds the size limit'));
 let items=[],nextCursor=null,truncated=false;
 if(hostname==='api.github.com'){
  if(!Array.isArray(data))throw failure('The service returned an unexpected destination list.');
  items=data.slice(0,20).filter(repo=>Number.isSafeInteger(repo.id)&&repo.id>0&&
   /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(repo.owner?.login||'')&&
   /^[A-Za-z0-9_.-]{1,100}$/.test(repo.name||'')&&!['.','..'].includes(repo.name)&&
   !repo.archived&&!repo.disabled&&repo.has_issues!==false)
   .map(repo=>({id:String(repo.id),kind:'github_issue',label:repo.owner.login+'/'+repo.name,owner:repo.owner.login,repository:repo.name}));
  if(request.page<100&&/;\s*rel="next"/.test(response.headers.get('link')||''))nextCursor=String(request.page+1);
 }else if(hostname==='api.airtable.com'){
  const rows=request.base?data.tables:data.bases;
  if(!Array.isArray(rows))throw failure('The service returned an unexpected Airtable list.');
  truncated=rows.length>100;
  items=rows.slice(0,100).filter(row=>typeof row.id==='string'&&(request.base?/^tbl[A-Za-z0-9]{14}$/:/^app[A-Za-z0-9]{14}$/).test(row.id)).map(row=>({
   id:row.id,kind:'airtable_create',label:typeof row.name==='string'?row.name.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,160)||row.id:row.id,
   base_id:request.base||row.id,...(request.base?{table_id:row.id}:{})
  }));
  if(!request.base&&data.offset){
   if(typeof data.offset!=='string'||! /^[A-Za-z0-9_\/=+-]{1,256}$/.test(data.offset))throw failure('The service returned an invalid Airtable cursor.');
   nextCursor=data.offset;
  }
 }else{
  if(!Array.isArray(data.results))throw failure('The service returned an unexpected destination list.');
  items=data.results.slice(0,20).filter(page=>page?.object==='page'&&uuid.test(page.id||'')&&!page.archived&&!page.in_trash).map(page=>{
   const title=Object.values(page.properties||{}).find(property=>property?.type==='title')?.title;
   const label=(Array.isArray(title)?title.slice(0,20).map(part=>typeof part.plain_text==='string'?part.plain_text:typeof part.text?.content==='string'?part.text.content:'').join(''):'')
    .replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,160)||'Untitled page ('+page.id.slice(0,8)+')';
   return {id:page.id,kind:'notion_page',label,parent_page_id:page.id};
  });
  if(data.has_more){if(typeof data.next_cursor!=='string'||!opaque.test(data.next_cursor))throw failure('The service returned an invalid destination cursor.');nextCursor=data.next_cursor;}
 }
 items=items.filter((item,index)=>items.findIndex(other=>other.id===item.id)===index);
 if(deps.onResponse)await deps.onResponse(response.status);
 return {supported:true,items,nextCursor,truncated,message:truncated?'Only the first 100 destinations are shown. Enter other IDs manually.':'Choose a destination. Visibility does not guarantee permission to create content; manual entry remains available.'};
}
async function list(userId,id,input,deps={}){
 const row=await db.get('SELECT hostname,auth_kind FROM flow_api_credentials WHERE user_id=? AND id=?',[userId,id]);
 if(!row)return null;
 const request=plan(row.hostname,input);
 if(!request)return fetchDestinations(row.hostname,null,input,deps);
 const authorization=await credentials.bearerHeader(userId,id,row.hostname,deps);
 const observed=row.auth_kind==='airtable_oauth'?{...deps,onResponse:status=>credentials.recordAccessOutcome(userId,id,authorization,status)}:deps;
 return fetchDestinations(row.hostname,authorization,input,observed);
}
module.exports={list,fetchDestinations};
