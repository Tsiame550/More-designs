'use strict';
// Provider-only image requests become verified native asset IDs before a draft
// leaves the server. The browser/planner never accept queries or arbitrary URLs.
function inspect(input, context) {
  const plan=JSON.parse(JSON.stringify(input)),requests=[];
  const targets=new Map((context.elements || []).map(row=>[row.id,row.type]));
  let count=0;
  function props(value,type) {
    if(!value || !Object.hasOwn(value,'assetQuery'))return;
    const query=value.assetQuery;
    if(type!=='image' || value.assetId!==undefined || !query || typeof query!=='object' || Array.isArray(query) || !['photos','logos','uploads'].includes(query.source) || typeof query.query!=='string' || !query.query.trim() || query.query.length>120 || query.index!==undefined && (!Number.isInteger(query.index) || query.index<0 || query.index>7) || Object.keys(query).some(key=>!['source','query','index'].includes(key)))throw Error('Use assetQuery only on an image, with source photos/logos/uploads, a short subject query and optional result index 0–7; do not also set assetId.');
    if(requests.length>=6)throw Error('Use at most six automatic image placements in one proposal.');
    requests.push({props:value,tool:{name:'search_assets',source:query.source,query:query.query.trim()},index:query.index || 0});
    delete value.assetQuery;
    value.assetId='local:auto-image-pending'; // Shape validation only; never emitted.
  }
  function layer(raw,depth=0) {
    if(++count>120 || depth>6 || !raw || typeof raw!=='object')throw Error('This composition contains unsupported or too many layers.');
    props(raw.props,raw.type);
    if(Array.isArray(raw.children))raw.children.forEach(child=>layer(child,depth+1));
  }
  for(const step of plan.operation==='batch'?(Array.isArray(plan.steps)?plan.steps:[]):[plan]) {
    if(!step || typeof step!=='object')continue;
    if(Array.isArray(step.updates))step.updates.forEach(update=>{if(update)props(update.props,targets.get(update.id));});
    if(Array.isArray(step.elements))step.elements.forEach(raw=>layer(raw));
  }
  return {plan,requests};
}
const key=tool=>JSON.stringify([tool.source,tool.query.trim().toLowerCase()]);
async function resolve(requests, search, signal) {
  signal?.throwIfAborted();
  const tools=new Map(requests.map(request=>[key(request.tool),request.tool]));
  const entries=[...tools],results=await Promise.allSettled(entries.map(async([id,tool])=>[id,await search(tool)]));
  signal?.throwIfAborted();
  const found=new Map();let failure;
  for(const result of results) {
    if(result.status==='fulfilled')found.set(...result.value);
    else failure ||= result.reason;
  }
  if(failure)throw failure;
  const assignments=requests.map(request=>{
    const match=found.get(key(request.tool))?.[request.index];
    if(!match?.id)throw Error('No matching automatic image was available for '+request.tool.source+' query “'+request.tool.query+'” at result '+(request.index+1)+'. Use a different query or an available upload; do not invent an image.');
    return [request.props,match.id];
  });
  assignments.forEach(([props,id])=>{props.assetId=id;});
}
module.exports={inspect,resolve,key};
