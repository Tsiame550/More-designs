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
async function probe(hostname,authorization,deps={}){
 const provider=Object.hasOwn(endpoints,hostname)?endpoints[hostname]:null;
 if(!provider)return result(false,'unsupported','Automatic checks are available for GitHub, Airtable and Notion connections.');
 try{
  const url=allowedUrl('https://'+hostname+provider.path,deps.allowlist);
  const addresses=await (deps.lookup||dns.lookup)(url.hostname,{all:true,verbatim:true});
  if(!addresses.length||addresses.some(item=>isPrivate(item.address)))
   return result(false,'blocked','The service resolved to a blocked network address.');
  const response=await (deps.fetch||fetch)(url.href,{method:'GET',redirect:'error',signal:AbortSignal.timeout(8000),
   headers:{Authorization:authorization,Accept:'application/json','User-Agent':'MORE-Flow','Notion-Version':'2022-06-28'}});
  if(!response.ok){
   if(response.body)await response.body.cancel().catch(()=>{});
   if([401,403].includes(response.status))return result(false,'unauthorized','The service rejected this connection. Check the token and its permissions.');
   if(response.status===429)return result(false,'rate_limited','The service rate limit was reached. Wait before checking again.');
   return result(false,'unavailable','The service could not verify the connection. Try again later.');
  }
  const data=JSON.parse(await readText(response));
  if(!provider.valid(data))return result(false,'invalid_response','The service returned an unexpected response.');
  return result(true,'accepted','Connection accepted. Access to individual repositories, tables or pages still needs a workflow test.');
 }catch(_){return result(false,'check_failed','Connection check could not finish. Try again, or ask your administrator to check service access.');}
}
async function check(userId,id,deps={}){
 const row=await db.get('SELECT hostname FROM flow_api_credentials WHERE user_id=? AND id=?',[userId,id]);
 if(!row)return null;
 if(!Object.hasOwn(endpoints,row.hostname))return probe(row.hostname,null,deps);
 const authorization=await credentials.bearerHeader(userId,id,row.hostname);
 return probe(row.hostname,authorization,deps);
}
module.exports={check,probe};
