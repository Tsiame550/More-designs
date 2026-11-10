'use strict';
/** Owner-scoped destination discovery returns only selectable IDs/titles, never provider content or tokens. */
const dns=require('node:dns').promises;
const db=require('./db');
const credentials=require('./flowApiCredentials');
const {allowedUrl,isPrivate}=require('./flowHttpAction');
const {readText}=require('./flowResponse');
const kinds={'api.github.com':'github_issue','api.notion.com':'notion_page'};
const uuid=/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;
const opaque=/^[A-Za-z0-9_-]{1,256}$/;
function failure(message,status=502){const error=Error(message);error.status=status;return error;}
function plan(hostname,input={}){
 if(!Object.hasOwn(kinds,hostname))return null;
 if(input.kind!==kinds[hostname])throw failure('Choose a connection for the selected service.',400);
 const cursor=input.cursor??null;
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
 if(!request)return {supported:false,items:[],nextCursor:null,message:'Browse is available for GitHub repositories and Notion pages. You can enter other destination IDs manually.'};
 const url=allowedUrl('https://'+hostname+request.path,deps.allowlist);
 const addresses=await (deps.lookup||dns.lookup)(hostname,{all:true,verbatim:true});
 if(!addresses.length||addresses.some(item=>isPrivate(item.address)))throw failure('The service resolved to a blocked network address.');
 const response=await (deps.fetch||fetch)(url.href,{method:request.method,redirect:'error',signal:AbortSignal.timeout(8000),
  headers:{authorization:authorization,accept:'application/json','content-type':'application/json','user-agent':'MORE-Flow','notion-version':'2022-06-28'},...(request.body?{body:request.body}:{})});
 if(!response.ok){if(response.body)await response.body.cancel().catch(()=>{});throw failure('The service could not list destinations. Check connection permissions or enter an ID manually.');}
 const data=JSON.parse(await readText(response,256*1024,'Destination response exceeds the size limit'));
 let items=[],nextCursor=null;
 if(hostname==='api.github.com'){
  if(!Array.isArray(data))throw failure('The service returned an unexpected destination list.');
  items=data.slice(0,20).filter(repo=>Number.isSafeInteger(repo.id)&&repo.id>0&&
   /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(repo.owner?.login||'')&&
   /^[A-Za-z0-9_.-]{1,100}$/.test(repo.name||'')&&!['.','..'].includes(repo.name)&&
   !repo.archived&&!repo.disabled&&repo.has_issues!==false)
   .map(repo=>({id:String(repo.id),kind:'github_issue',label:repo.owner.login+'/'+repo.name,owner:repo.owner.login,repository:repo.name}));
  if(request.page<100&&/;\s*rel="next"/.test(response.headers.get('link')||''))nextCursor=String(request.page+1);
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
 return {supported:true,items,nextCursor,message:'Choose a destination. Visibility does not guarantee permission to create content; manual entry remains available.'};
}
async function list(userId,id,input,deps={}){
 const row=await db.get('SELECT hostname FROM flow_api_credentials WHERE user_id=? AND id=?',[userId,id]);
 if(!row)return null;
 const request=plan(row.hostname,input);
 if(!request)return fetchDestinations(row.hostname,null,input,deps);
 const authorization=await credentials.bearerHeader(userId,id,row.hostname);
 return fetchDestinations(row.hostname,authorization,input,deps);
}
module.exports={list,fetchDestinations};
