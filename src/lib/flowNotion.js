'use strict';
// Notion child-page creation uses a fixed Notion API endpoint, an allowlisted
// host and a bearer connection resolved server-side. No arbitrary URLs or tokens.
const dns=require('node:dns').promises;
const {allowedUrl,isPrivate}=require('./flowHttpAction');
const credentials=require('./flowApiCredentials');

async function createPage(userId,node,data,interpolate,deps={}){
  const cfg=node.config||{};
  if(!cfg.credential_id)throw Error('Choose a Notion API connection');
  const parent=interpolate(cfg.parent_page_id||'',data).trim();
  if(!/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(parent))
    throw Error('Invalid Notion parent page ID');
  const title=interpolate(cfg.title||'',data).trim();
  const description=interpolate(cfg.body||'',data);
  if(!title||title.length>2000)throw Error('Notion title must contain 1–2000 characters');
  if(description.length>2000)throw Error('Notion paragraph must not exceed 2000 characters');
  const payload={
    parent:{type:'page_id',page_id:parent},
    properties:{title:{type:'title',title:[{type:'text',text:{content:title}}]}}
  };
  if(description)payload.children=[{
    object:'block',type:'paragraph',
    paragraph:{rich_text:[{type:'text',text:{content:description}}]}
  }];
  const endpoint=allowedUrl('https://api.notion.com/v1/pages',deps.allowlist);
  const lookup=deps.lookup||dns.lookup;
  const addresses=await lookup(endpoint.hostname,{all:true,verbatim:true});
  if(!Array.isArray(addresses)||!addresses.length||addresses.some(a=>isPrivate(a.address)))
    throw Error('Notion destination resolved to a blocked address');
  const authorization=await (deps.bearerHeader||credentials.bearerHeader)(
    userId,cfg.credential_id,'api.notion.com');
  const response=await (deps.fetch||fetch)(endpoint.href,{
    method:'POST',
    headers:{
      authorization,
      'notion-version':'2022-06-28',
      'content-type':'application/json',
      accept:'application/json'
    },
    body:JSON.stringify(payload),
    redirect:'error',
    signal:AbortSignal.timeout(10000)
  });
  if(!response.ok)throw Error('Notion page creation failed (HTTP '+response.status+')');
  if(Number(response.headers.get('content-length'))>16384)
    throw Error('Notion response exceeds size limit');
  const raw=await response.text();
  if(Buffer.byteLength(raw,'utf8')>16384)throw Error('Notion response exceeds size limit');
  let page;
  try{page=JSON.parse(raw);}catch{throw Error('Invalid Notion response');}
  if(!page||typeof page.id!=='string'||
     !/^(?:[a-f0-9]{32}|[a-f0-9-]{36})$/i.test(page.id)||
     typeof page.url!=='string'||!/^https:\/\/(?:www\.)?notion\.so\//.test(page.url))
    throw Error('Notion returned an unexpected page');
  return {id:page.id,url:page.url};
}
module.exports={createPage};
