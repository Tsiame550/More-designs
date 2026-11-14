'use strict';
/** Read-only checks use fixed provider endpoints, bounded responses and owner-bound credentials. */
const dns=require('node:dns').promises;
const db=require('./db');
const credentials=require('./flowApiCredentials');
const {allowedUrl,isPrivate}=require('./flowHttpAction');
const {readText}=require('./flowResponse');
const endpoints={
 'api.github.com':{path:'/user',valid:r=>Number.isInteger(r?.id)&&r.id>0},
 'api.airtable.com':{path:'/v0/meta/whoami',valid:r=>typeof r?.id==='string'&&/^usr[A-Za-z0-9]{14}$/.test(r.id)},
 'api.notion.com':{path:'/v1/users/me',valid:r=>r?.object==='user'&&typeof r.id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(r.id)}
};
const result=(ok,status,message)=>({ok,status,message,checked_at:new Date().toISOString()});
/** Never return provider identity, response bodies, tokens or caller-supplied error messages. */
async function requestProbe(hostname,authorization,provider,deps={}){
 if(!provider)return result(false,'unsupported','Automatic checks are available for GitHub, Airtable and Notion connections.');
 try{
  const url=allowedUrl('https://'+hostname+provider.path,deps.allowlist);
  const addresses=await (deps.lookup||dns.lookup)(url.hostname,{all:true,verbatim:true});
  if(!addresses.length||addresses.some(item=>isPrivate(item.address)))
   return result(false,'blocked','The service resolved to a blocked network address.');
  const response=await (deps.fetch||fetch)(url.href,{method:'GET',redirect:'error',signal:AbortSignal.timeout(8000),
   headers:{Authorization:authorization,Accept:'application/json','User-Agent':'MORE-Flow','Notion-Version':'2022-06-28'}});
  if(!response.ok){
   if(deps.onResponse)await deps.onResponse(response.status);
   if(response.body)await response.body.cancel().catch(()=>{});
   if([401,403].includes(response.status))return result(false,'unauthorized','The service rejected this connection. Check the token and its permissions.');
   if(response.status===404)return result(false,'not_found','The destination was not found or is not visible to this connection.');
   if(response.status===429)return result(false,'rate_limited','The service rate limit was reached. Wait before checking again.');
   return result(false,'unavailable','The service could not verify the connection. Try again later.');
  }
  const data=JSON.parse(await readText(response));
  if(!provider.valid(data))return result(false,'invalid_response','The service returned an unexpected response.');
  if(deps.onResponse)await deps.onResponse(response.status);
  return result(true,'accepted',provider.message||'Connection accepted. Access to individual repositories, tables or pages still needs a workflow test.');
 }catch(_){return result(false,'check_failed','Connection check could not finish. Try again, or ask your administrator to check service access.');}
}
async function probe(hostname,authorization,deps={}){
 return requestProbe(hostname,authorization,Object.hasOwn(endpoints,hostname)?endpoints[hostname]:null,deps);
}
function destination(hostname,input){
 if(hostname==='api.github.com'&&input?.type==='github_issue'){
  const owner=String(input.owner||'').trim(),repository=String(input.repository||'').trim();
  if(!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(owner)||! /^[A-Za-z0-9_.-]{1,100}$/.test(repository)||['.','..'].includes(repository))return null;
  return {path:'/repos/'+encodeURIComponent(owner)+'/'+encodeURIComponent(repository),
   valid:r=>typeof r?.full_name==='string'&&r.full_name.toLowerCase()===(owner+'/'+repository).toLowerCase(),
   message:'Repository is visible. Creating issues still requires suitable permissions and enabled issues.'};
 }
 if(hostname==='api.notion.com'&&input?.type==='notion_page'){
  const id=String(input.parent_page_id||'').trim();
  if(!/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(id))return null;
  return {path:'/v1/pages/'+encodeURIComponent(id),
   valid:r=>r?.object==='page'&&typeof r.id==='string'&&r.id.replaceAll('-','').toLowerCase()===id.replaceAll('-','').toLowerCase(),
   message:'Parent page is visible. Creating child pages still requires permission to insert content.'};
 }
 return null;
}
async function probeDestination(hostname,authorization,input,deps={}){
 const provider=destination(hostname,input);
 if(!provider)return result(false,'invalid_config','Choose the matching service connection and a valid static repository or parent page ID.');
 return requestProbe(hostname,authorization,provider,deps);
}
async function checkDestination(userId,id,input,deps={}){
 const row=await db.get('SELECT hostname,auth_kind FROM flow_api_credentials WHERE user_id=? AND id=?',[userId,id]);
 if(!row)return null;
 if(!destination(row.hostname,input))return probeDestination(row.hostname,null,input,deps);
 const authorization=await credentials.bearerHeader(userId,id,row.hostname,deps);
 return probeDestination(row.hostname,authorization,input,deps);
}
async function check(userId,id,deps={}){
 const row=await db.get('SELECT hostname,auth_kind FROM flow_api_credentials WHERE user_id=? AND id=?',[userId,id]);
 if(!row)return null;
 if(!Object.hasOwn(endpoints,row.hostname))return probe(row.hostname,null,deps);
 try{
  const authorization=await credentials.bearerHeader(userId,id,row.hostname,deps);
  const observed=row.auth_kind==='airtable_oauth'?{...deps,onResponse:status=>credentials.recordAccessOutcome(userId,id,authorization,status)}:deps;
  return probe(row.hostname,authorization,observed);
 }catch(err){
  if(row.auth_kind!=='airtable_oauth')throw err;
  return result(false,err.status===401?'unauthorized':err.status===404?'not_connected':'unavailable',
   err.status===401?'Reconnect Airtable to restore this connection.':'Airtable access could not be refreshed. Try again later.');
 }
}
module.exports={check,probe,checkDestination,probeDestination};
