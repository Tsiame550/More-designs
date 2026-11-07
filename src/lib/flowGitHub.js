'use strict';
// Dedicated GitHub issue action. Uses a stored host-bound credential, never a
// token in workflow definitions, and never accepts a user-provided URL.
// This action creates a new issue; replaying it may create duplicates.
const dns=require('node:dns').promises;
const {allowedUrl,isPrivate}=require('./flowHttpAction');
const credentials=require('./flowApiCredentials');

async function createIssue(userId,node,data,interpolate,deps={}){
  const cfg=node.config||{};
  const credentialId=String(cfg.credential_id||'');
  if(!credentialId)throw Error('Select a GitHub API connection before running');
  const owner=interpolate(cfg.owner||'',data).trim();
  const repository=interpolate(cfg.repository||'',data).trim();
  // Restrict URL components to GitHub owner/repository path segments.
  if(!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner) ||
     !/^[A-Za-z0-9_.-]{1,100}$/.test(repository) ||
     repository==='.' || repository==='..')
    throw Error('Invalid GitHub repository owner or name');
  const title=interpolate(cfg.title||'',data).trim();
  const body=interpolate(cfg.body||'',data);
  if(!title||title.length>256)throw Error('GitHub issue title must contain 1–256 characters');
  if(body.length>10000)throw Error('GitHub issue description exceeds 10000 characters');

  const endpoint=allowedUrl('https://api.github.com/repos/'+
    encodeURIComponent(owner)+'/'+encodeURIComponent(repository)+'/issues',deps.allowlist);
  const lookup=deps.lookup||dns.lookup;
  const addresses=await lookup(endpoint.hostname,{all:true,verbatim:true});
  if(!Array.isArray(addresses)||!addresses.length||addresses.some(a=>isPrivate(a.address)))
    throw Error('GitHub destination resolved to a blocked address');
  const bearer=deps.bearerHeader || credentials.bearerHeader;
  const authorization=await bearer(userId,credentialId,'api.github.com');
  const request=deps.fetch||fetch;
  const response=await request(endpoint.href,{
    method:'POST',
    headers:{
      'accept':'application/vnd.github+json',
      'authorization':authorization,
      'content-type':'application/json',
      'x-github-api-version':'2022-11-28',
      'user-agent':'MORE-Flow'
    },
    body:JSON.stringify({title,body}),
    redirect:'error',
    signal:AbortSignal.timeout(10000)
  });
  // Do not expose provider response bodies; they can contain sensitive metadata.
  if(!response.ok)throw Error('GitHub issue creation failed (HTTP '+response.status+')');
  if(Number(response.headers.get('content-length'))>16384)
    throw Error('GitHub issue response exceeds the size limit');
  const raw=await response.text();
  if(Buffer.byteLength(raw,'utf8')>16384)
    throw Error('GitHub issue response exceeds the size limit');
  let result;
  try{result=JSON.parse(raw);}catch{throw Error('Invalid GitHub response');}
  // Validate the exact origin and expected repository path, not a string prefix.
  // A malicious lookalike such as github.com.evil.example must never be accepted.
  let issueUrl;
  try{issueUrl=new URL(result.html_url);}catch{throw Error('GitHub returned an unexpected issue record');}
  const expectedPath='/'+owner+'/'+repository+'/issues/'+result.number;
  if(!Number.isSafeInteger(result.number)||result.number<1||
     issueUrl.origin!=='https://github.com'||issueUrl.pathname!==expectedPath||
     issueUrl.search||issueUrl.hash)
    throw Error('GitHub returned an unexpected issue record');
  return {number:result.number,url:issueUrl.href};
}
module.exports={createIssue};
