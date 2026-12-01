'use strict';
const { readText } = require('./flowResponse');
// Dedicated Airtable Create Record action.
// Auth is resolved by the worker and bound to api.airtable.com.
// Writes are never automatically replayed because retries may duplicate records.
const dns=require('node:dns').promises;
const {allowedUrl,isPrivate}=require('./flowHttpAction');
const credentials=require('./flowApiCredentials');

async function createRecord(userId,node,data,interpolate,deps={}){
  const cfg=node.config||{};
  if(!cfg.credential_id)throw Error('Choose an Airtable API connection');
  const baseId=interpolate(cfg.base_id||'',data).trim();
  const tableId=interpolate(cfg.table_id||'',data).trim();
  // Use immutable Airtable IDs instead of user-supplied paths or table names.
  if(!/^app[A-Za-z0-9]{14}$/.test(baseId))throw Error('Invalid Airtable base ID');
  if(!/^tbl[A-Za-z0-9]{14}$/.test(tableId))throw Error('Invalid Airtable table ID');
  // Parse the JSON template *before* substituting workflow values. Injecting raw
  // text into JSON can break quoting (e.g. a customer name containing a quote).
  if(cfg.write_mode!==undefined&&!['single','batch'].includes(cfg.write_mode))throw Error('Choose single or batch Airtable writes');
  const batch=cfg.write_mode==='batch';
  const template=String(batch?cfg.records||'[]':cfg.fields||'{}');
  if(Buffer.byteLength(template,'utf8')>12000)throw Error('Airtable fields exceed 12 KB');
  let parsed;try{parsed=JSON.parse(template);}catch{throw Error('Airtable fields must be valid JSON');}
  const rawRecords=batch?parsed:[parsed];
  if(!Array.isArray(rawRecords)||!rawRecords.length||rawRecords.length>10)throw Error('Airtable batch needs 1–10 record field objects');
  function render(value,depth=0){
    if(depth>12)throw Error('Airtable field nesting exceeds the limit');
    if(typeof value==='number'&&!Number.isFinite(value))throw Error('Airtable numbers must be finite');
    if(typeof value==='string')return interpolate(value,data);
    if(Array.isArray(value))return value.map(v=>render(v,depth+1));
    if(value&&typeof value==='object'){
      const output=Object.create(null);
      for(const [key,item] of Object.entries(value)){
        if(['__proto__','prototype','constructor'].includes(key))throw Error('Unsafe nested Airtable field name');
        output[key]=render(item,depth+1);
      }
      return output;
    }
    return value;
  }
  const records=rawRecords.map(fields=>{
    if(!fields||typeof fields!=='object'||Array.isArray(fields)||!Object.keys(fields).length||Object.keys(fields).length>60)
      throw Error('Airtable fields must be a non-empty JSON object with at most 60 fields');
    if(Object.keys(fields).some(k=>!k||k.length>150||['__proto__','prototype','constructor'].includes(k)))throw Error('Airtable field name is invalid');
    return {fields:render(fields)};
  });
  const payload=batch?{records}:{fields:records[0].fields};
  if(Buffer.byteLength(JSON.stringify(payload),'utf8')>12000)throw Error('Airtable rendered fields exceed 12 KB');
  const endpoint=allowedUrl('https://api.airtable.com/v0/'+baseId+'/'+tableId,deps.allowlist);
  const lookup=deps.lookup||dns.lookup;
  const addresses=await lookup(endpoint.hostname,{all:true,verbatim:true});
  if(!Array.isArray(addresses)||!addresses.length||addresses.some(a=>isPrivate(a.address)))
    throw Error('Airtable destination resolved to a blocked address');
  const bearer=deps.bearerHeader||credentials.bearerHeader;
  const authorization=await bearer(userId,cfg.credential_id,'api.airtable.com',deps);
  const limiter=deps.rateLimiter||require('./flowProviderLimits');
  await limiter.acquire(userId,baseId);
  const response=await (deps.fetch||fetch)(endpoint.href,{
    method:'POST',
    headers:{'authorization':authorization,'content-type':'application/json','accept':'application/json'},
    body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(10000)
  });
  const observe=deps.recordAccessOutcome||(!deps.bearerHeader?credentials.recordAccessOutcome:async()=>{});
  if(response.status===429)await limiter.cooldown(userId,baseId,response.headers.get('retry-after'));
  if(!response.ok){
    if(response.body)await response.body.cancel().catch(()=>{});
    await observe(userId,cfg.credential_id,authorization,response.status);
    throw Error(response.status===401?'Connection authorization failed. Reconnect Airtable.':
      'Airtable record creation failed (HTTP '+response.status+')');
  }
  const raw = await readText(response, batch?65536:16384, 'Airtable response exceeds size limit');
  let record;
  try{record=JSON.parse(raw);}catch{throw Error('Invalid Airtable response');}
  if(batch){
    if(!Array.isArray(record?.records)||record.records.length!==records.length||record.records.some(item=>typeof item?.id!=='string'||!/^rec[A-Za-z0-9]{14}$/.test(item.id))||new Set(record.records.map(item=>item.id)).size!==records.length)throw Error('Airtable batch response could not be verified. Records may already have been created; review before retrying.');
    await observe(userId,cfg.credential_id,authorization,response.status);
    return {records:record.records.map((item,index)=>({id:item.id,index})),count:record.records.length,base_id:baseId,table_id:tableId};
  }
  if(!record||typeof record.id!=='string'||!/^rec[A-Za-z0-9]{14}$/.test(record.id))
    throw Error('Airtable returned an unexpected record');
  await observe(userId,cfg.credential_id,authorization,response.status);
  return {id:record.id,base_id:baseId,table_id:tableId};
}
module.exports={createRecord};
