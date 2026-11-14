'use strict';
/** Owner-scoped published-workflow checks. Never executes an action or returns secrets. */
const db=require('./db');
const engine=require('../../js/flow-engine');
const credentials=require('./flowApiCredentials');
const connections=require('./flowConnectionCheck');
const slack=require('./flowSlack');
const versions=require('./flowVersions');
const hosts={github_issue:'api.github.com',airtable_create:'api.airtable.com',notion_page:'api.notion.com'};
const external=new Set(['http','slack_message',...Object.keys(hosts)]);
/** Live probes are read-only and bounded to six actions; all other actions are
 * explicitly marked for review. A successful probe never proves write access. */
async function inspect(userId,id,deps={}){
 const database=deps.db||db;
 const row=await database.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
 if(!row)return null;
 const fingerprint=versions.fingerprint(row);
 try{engine.validate(row.definition);}catch(_){
  return {fingerprint,stale:false,checks:[],blocked:true,graph_valid:false,
   note:'The published workflow has an invalid graph. Fix and publish it before checking connections.'};
 }
 const metadata=await (deps.credentials||credentials).list(userId);
 const actions=row.definition.nodes.filter(node=>external.has(node.type));
 const checks=[];
 if(row.trigger_kind==='airtable'){
  let source;
  try{source=require('../../js/flow-airtable-trigger').config(row.definition);}catch{}
  const saved=metadata.find(item=>item.id===source?.credential_id&&item.hostname==='api.airtable.com');
  const blocked=!source||!saved||saved.reconnect_required||
   saved.auth_type==='oauth'&&!saved.scopes?.includes('data.records:read');
  checks.push({nodeId:row.definition.nodes.find(node=>node.type==='trigger').id,type:'trigger',
   status:blocked?'blocked':'review',message:blocked?'Configure the Airtable trigger and allow record-reading access.':
    'Trigger connection is configured. Polling will verify access to the chosen table; this check does not read records.'});
 }
 const cached=new Map();
 const probe=(key,fn)=>{
  if(!cached.has(key))cached.set(key,Promise.resolve().then(fn).catch(()=>null));
  return cached.get(key);
 };
 async function check(node,index){
  const config=node.config||{};
  const base={nodeId:node.id,type:node.type};
  const result=(status,message)=>({...base,status,message});
  if(node.type!=='slack_message'){
   if(!config.credential_id)return result(node.type==='http'?'review':'blocked',
    node.type==='http'?'No saved credential. Verify whether this endpoint requires authentication.':'Choose a saved connection.');
   const saved=metadata.find(item=>item.id===config.credential_id);
   if(!saved)return result('blocked','Saved connection is unavailable. Choose another connection.');
   let host=hosts[node.type];
   if(node.type==='http'){
    if(config.field_mappings?.some(rule=>rule.target?.field==='url'))return result('review','The endpoint is mapped at runtime. Verify the connection host and the resolved destination in a reviewed test.');
    try{host=new URL(config.url).hostname;}catch(_){return result('review','Resolve the endpoint URL before checking its connection.');}
   }
   if(saved.hostname!==host)return result('blocked','Connection hostname does not match the destination.');
  }
  if(index>=6)return result('review','Live check limit reached. Check this action individually.');
  const service=deps.connections||connections;
  const access=await probe(node.type==='slack_message'?'slack':'credential:'+config.credential_id,
   ()=>node.type==='slack_message'?(deps.slack||slack).checkAccess(userId):service.check(userId,config.credential_id));
  if(!access)return result('review','Connection check could not finish. Try again.');
  if(!access.ok)return result(['not_connected','unauthorized'].includes(access.status)?'blocked':'review',
   ['not_connected','unauthorized'].includes(access.status)?'Connection was rejected or is not connected. Reconnect and check permissions.':'Connection could not be verified. Check service availability and retry.');
  if(['github_issue','notion_page'].includes(node.type)){
   const target=node.type==='github_issue'?{type:node.type,owner:config.owner,repository:config.repository}:
    {type:node.type,parent_page_id:config.parent_page_id};
   const destination=await probe('destination:'+config.credential_id+':'+JSON.stringify(target),
    ()=>service.checkDestination(userId,config.credential_id,target));
   if(!destination?.ok)return result(destination&&['not_found','unauthorized','invalid_config'].includes(destination.status)?'blocked':'review',
    'Destination could not be verified. Check its identifier, visibility and permissions.');
   return result('checked','Connection accepted and destination visible. Write permission remains unverified.');
  }
  return result('review','Connection accepted. Destination and write permission still need a real workflow test.');
 }
 // Process three actions at a time; repeated credentials/destinations share probes.
 for(let i=0;i<actions.length;i+=3)checks.push(...await Promise.all(actions.slice(i,i+3).map((node,j)=>check(node,i+j))));
 const latest=await database.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
 const stale=!latest||versions.fingerprint(latest)!==fingerprint;
 return {fingerprint,stale,graph_valid:true,blocked:stale||checks.some(item=>item.status==='blocked'),
  checks,note:stale?'Published workflow changed during checking. Run the checks again.':
   'Read-only checks do not run actions, verify delivery or guarantee write permissions. Results apply to this published snapshot only.'};
}
module.exports={inspect};
