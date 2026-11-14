/* Typed field mappings shared by the editor, safe simulation and worker. No I/O or evaluation. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowMappings=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const outputs={http:'http_result',slack_message:'slack_result',github_issue:'github_issue',airtable_create:'airtable_record',notion_page:'notion_page'};
 const targets={set:['value'],log:['message'],condition:['condition_input','value'],
  http:['url','headers','body'],slack_message:['channel','message'],github_issue:['owner','repository','title','body'],
  airtable_create:['base_id','table_id','fields','records'],notion_page:['parent_page_id','title','body']};
 const jsonFields=new Set(['body:http','headers:http','fields:airtable_create','records:airtable_create']);
 const transforms=['identity','text','number','boolean','trim','lowercase','uppercase','json','stringify','join'];
 const blocked=new Set(['__proto__','prototype','constructor']);
 const privateKey=/(?:token|secret|password|passphrase|authorization|api.?key|cookie|credential|private.?key|session|jwt|access.?key)/i;
 const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).byteLength;
 function assert(value,message){if(!value)throw Error(message);}
 function safeSegment(value,source=false){return typeof value==='string'&&value.length>0&&value.length<=128&&
  !/[\u0000-\u001f\u007f-\u009f]/.test(value)&&!blocked.has(value)&&(!source||!privateKey.test(value));}
 function path(value,source=false){return Array.isArray(value)&&value.length<=8&&value.every(part=>safeSegment(part,source));}
 function isJson(node,field){return jsonFields.has(field+':'+node.type);}
 function ancestors(flow,id){
  const parents=new Map(flow.nodes.map(node=>[node.id,[]]));
  for(const edge of flow.edges)parents.get(edge.to)?.push(edge.from);
  const result=new Set(),stack=[id];
  while(stack.length)for(const parent of parents.get(stack.pop())||[])if(!result.has(parent)){result.add(parent);stack.push(parent);}
  result.delete(id);return result;
 }
 function output(node){const value=node.type==='set'?node.config?.key:outputs[node.type]?node.config?.output||outputs[node.type]:null;return typeof value==='string'?value.trim():null;}
 function rules(node){return node.config?.field_mappings===undefined?[]:node.config.field_mappings;}
 function validateRule(flow,node,rule){
  assert(rule&&typeof rule==='object'&&!Array.isArray(rule)&&Object.keys(rule).every(key=>
   ['target','source','transform','required','fallback','separator'].includes(key)),'Invalid field mapping');
  assert(rule.target&&Object.keys(rule.target).every(key=>['field','path','expected_type'].includes(key))&&
   (targets[node.type]||[]).includes(rule.target.field)&&path(rule.target.path),'Invalid mapping destination');
  if(node.type==='airtable_create'&&['fields','records'].includes(rule.target.field))assert(rule.target.field===(node.config?.write_mode==='batch'?'records':'fields'),'Mapping targets the inactive Airtable write mode');
  assert(isJson(node,rule.target.field)||rule.target.path.length===0,'Only JSON fields support nested mapping destinations');
  if(rule.target.expected_type!==undefined)assert(['string','number','boolean','array','object','any'].includes(rule.target.expected_type)&&
   (isJson(node,rule.target.field)||node.type==='set'||rule.target.field==='condition_input'),'Invalid destination mapping type');
  assert(rule.source&&Object.keys(rule.source).every(key=>['node_id','path'].includes(key))&&
   typeof rule.source.node_id==='string'&&path(rule.source.path,true),'Invalid or private mapping source');
  const source=flow.nodes.find(item=>item.id===rule.source.node_id);
  assert(source&&source.id!==node.id&&(source.type==='trigger'||output(source)&&ancestors(flow,node.id).has(source.id)),
   'Mapping source must be the trigger or an earlier connected output step');
  assert(transforms.includes(rule.transform||'identity'),'Unsupported mapping transform');
  assert(rule.required===undefined||typeof rule.required==='boolean','Invalid mapping missing-value rule');
  if(own(rule,'fallback'))assert((rule.fallback===null||['string','number','boolean'].includes(typeof rule.fallback))&&
   (typeof rule.fallback!=='string'||rule.fallback.length<=1000)&&
   (typeof rule.fallback!=='number'||Number.isFinite(rule.fallback)),'Mapping fallback must be a short literal scalar');
  if(own(rule,'separator'))assert(rule.transform==='join'&&typeof rule.separator==='string'&&rule.separator.length<=16,'Invalid mapping join separator');
  if(isJson(node,rule.target.field)){
   let value;try{value=JSON.parse(node.config?.[rule.target.field]||'{}');}catch{throw Error('Mapping destination needs valid JSON');}
   assert(!rule.target.path.length||value&&typeof value==='object','Nested mapping destination needs a JSON object or array');
  }
 }
 function validate(flow,nodeId=null){
  for(const node of flow.nodes){
   if(nodeId!==null&&node.id!==nodeId)continue;
   const list=rules(node);assert(Array.isArray(list)&&list.length<=40,'Use at most 40 field mappings per step');
   assert(bytes(list)<=65536,'Field mappings exceed 64 KB');
   for(let i=0;i<list.length;i++){
    const rule=list[i];validateRule(flow,node,rule);
    for(const prior of list.slice(0,i))if(prior.target.field===rule.target.field){
     const a=prior.target.path,b=rule.target.path;
     assert(!a.slice(0,Math.min(a.length,b.length)).every((part,index)=>part===b[index]),'Mapping destinations overlap');
    }
   }
  }
  return true;
 }
 function clone(value,depth=0){
  assert(depth<=16,'Mapped value nesting exceeds the limit');
  if(value===null||typeof value==='string'||typeof value==='boolean')return value;
  if(typeof value==='number'){assert(Number.isFinite(value),'Mapped number must be finite');return value;}
  assert(value&&typeof value==='object','Mapped value must be JSON');
  if(Array.isArray(value))return value.map(item=>clone(item,depth+1));
  const result={};
  for(const [key,item] of Object.entries(value)){
   assert(safeSegment(key,true),'Mapped object contains an unsafe or private field');result[key]=clone(item,depth+1);
  }
  return result;
 }
 function lookup(value,parts){
  for(const part of parts){if(!value||typeof value!=='object'||!own(value,part))return {found:false};value=value[part];}
  return value===undefined?{found:false}:{found:true,value};
 }
 function convert(value,rule){
  value=clone(value);assert(bytes(value)<=65536,'Mapped value exceeds 64 KB');
  switch(rule.transform||'identity'){
   case 'identity':return value;
   case 'text':assert(value===null||typeof value!=='object','Choose JSON text or Join for an object or array');return value===null?'':String(value);
   case 'number':{
    assert(typeof value==='number'||typeof value==='string'&&value.trim()!==''&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()),'Mapping requires a numeric value');
    const number=Number(value);assert(Number.isFinite(number),'Mapping requires a finite number');return number;
   }
   case 'boolean':
    if(typeof value==='boolean')return value;
    if(value===1||value===0)return value===1;
    assert(typeof value==='string'&&/^(true|false)$/i.test(value.trim()),'Mapping requires true or false');return value.trim().toLowerCase()==='true';
   case 'trim':case 'lowercase':case 'uppercase':
    assert(typeof value==='string','Text transform requires a string');
    return rule.transform==='trim'?value.trim():rule.transform==='lowercase'?value.toLowerCase():value.toUpperCase();
   case 'json':
    if(typeof value!=='string')return value;
    try{return clone(JSON.parse(value));}catch{throw Error('Mapping requires valid JSON without private fields');}
   case 'stringify':return JSON.stringify(value);
   case 'join':
    assert(Array.isArray(value)&&value.every(item=>item===null||typeof item!=='object'),'Join requires an array of scalar values');
    return value.map(item=>item===null?'':String(item)).join(rule.separator??', ');
  }
 }
 function resolve(rule,context){
  const has=context.outputs.has(rule.source.node_id),source=context.outputs.get(rule.source.node_id);
  const selected=has?lookup(source,rule.source.path):{found:false};
  let value=selected.value;
  if(!selected.found){
   if(own(rule,'fallback'))return clone(rule.fallback);
   else if(rule.required===false)return null;
   else throw Error('Mapped source is unavailable. Review the input, upstream mock output or fallback.');
  }
  return convert(value,rule);
 }
 function typed(rule,value){
  if(value!==null&&rule.target.expected_type&&rule.target.expected_type!=='any')
   assert(kind(value)===rule.target.expected_type,'Mapped value does not match the destination type');
  return value;
 }
 function assign(root,parts,value){
  if(!parts.length)return value;
  let cursor=root;
  for(let index=0;index<parts.length;index++){
   const part=parts[index];assert(cursor&&typeof cursor==='object','Mapping destination crosses a scalar value');
   if(Array.isArray(cursor))assert(/^(0|[1-9]\d{0,2})$/.test(part)&&Number(part)<=cursor.length,'Choose an existing array item or the next item');
   if(index===parts.length-1)cursor[part]=value;
   else{if(!own(cursor,part))cursor[part]={};cursor=cursor[part];}
  }
  return root;
 }
 function render(value,data,interpolate,depth=0){
  assert(depth<=16,'Mapping template nesting exceeds the limit');
  if(typeof value==='string')return interpolate(value,data);
  if(Array.isArray(value))return value.map(item=>render(item,data,interpolate,depth+1));
  if(value&&typeof value==='object'){
   const result={};for(const [key,item] of Object.entries(value)){
    assert(safeSegment(key),'Unsafe JSON destination field');result[key]=render(item,data,interpolate,depth+1);
   }return result;
  }return value;
 }
 function apply(node,context,interpolate){
  const list=rules(node);if(!list.length)return {node,interpolate,mapped:new Set()};
  const config={...node.config},json={},mapped=new Set();let conditionInput;
  // Render legacy templates once before inserting typed values. Provider
  // callbacks receive an identity renderer so input containing {{...}} stays literal.
  for(const field of targets[node.type]||[]){
   if(node.type==='airtable_create'&&['fields','records'].includes(field)&&field!==(node.config?.write_mode==='batch'?'records':'fields'))continue;
   if(field==='condition_input')continue;
   if(isJson(node,field)){
    let base;try{base=JSON.parse(config[field]||'{}');}catch{throw Error('Mapping destination needs valid JSON');}
    json[field]=render(base,context.data,interpolate);
   }else if(config[field]!==undefined)config[field]=interpolate(config[field],context.data);
  }
  for(const rule of list){
   const value=typed(rule,resolve(rule,context)),field=rule.target.field;mapped.add(field);
   if(field==='condition_input'){conditionInput={value};continue;}
   if(isJson(node,field))json[field]=assign(json[field],rule.target.path,value);
   else{
    if(!(node.type==='set'&&field==='value'))assert(value===null||['string','number','boolean'].includes(typeof value),'Text destination needs a scalar value');
    config[field]=node.type==='set'&&field==='value'?value:value===null?'':String(value);
   }
  }
  for(const [field,value] of Object.entries(json)){
   if(field==='headers'||node.type==='airtable_create'&&field==='fields')assert(value&&typeof value==='object'&&!Array.isArray(value),'Mapping destination requires a JSON object');
   if(node.type==='airtable_create'&&field==='records'&&mapped.has(field))assert(Array.isArray(value),'Batch mapping requires an array of record fields');
   config[field]=JSON.stringify(value);
  }
  assert(bytes(config)<=256*1024,'Resolved mapping configuration exceeds 256 KB');
  return {node:{...node,config},mapped,conditionInput,interpolate:value=>String(value??'')};
 }
 function kind(value){return value===null?'null':Array.isArray(value)?'array':typeof value;}
 function destinationValue(node,field,value){
  if(!node||isJson(node,field)||node.type==='set'&&field==='value'||field==='condition_input')return value;
  assert(value===null||['string','number','boolean'].includes(typeof value),'Text destination needs a scalar value');
  return value===null?'':String(value);
 }
 function preview(rule,sample,node){
  try{
   const value=destinationValue(node,rule.target.field,typed(rule,resolve(rule,{outputs:new Map([[rule.source.node_id,sample]])})));
   if(node&&isJson(node,rule.target.field)&&!rule.target.path.length&&(rule.target.field==='headers'||node.type==='airtable_create'&&rule.target.field==='fields'))
    assert(value&&typeof value==='object'&&!Array.isArray(value),'Mapping destination requires a JSON object');
   if(node?.type==='airtable_create'&&rule.target.field==='records'&&!rule.target.path.length)assert(Array.isArray(value),'Batch mapping requires an array of record fields');
   // Previews are explicit and bounded; callers must render this as text only.
   return {ok:true,type:kind(value),value:JSON.stringify(value).slice(0,240)};
  }catch(error){return {ok:false,message:error.message};}
 }
 function sources(flow,targetId){
  const prior=ancestors(flow,targetId);
  return flow.nodes.filter(node=>node.id!==targetId&&(node.type==='trigger'||prior.has(node.id)&&output(node)))
   .map(node=>({id:node.id,label:node.label||node.type,kind:node.type,output:output(node)}));
 }
 const providerSchemas={github_issue:[['number','number'],['url','string']],airtable_create:[['id','string'],['base_id','string'],['table_id','string']],
  notion_page:[['id','string'],['url','string']],slack_message:[['ok','boolean'],['channel','string'],['ts','string']]};
 function schema(node){return node.type==='airtable_create'&&node.config?.write_mode==='batch'?[['records','array'],['count','number'],['base_id','string'],['table_id','string']]:providerSchemas[node.type]||[];}
 function catalog(flow,sourceId,sample,labels={}){
  const node=flow.nodes.find(item=>item.id===sourceId);if(!node)return [];
  const entries=new Map();
  const add=(parts,type,origin)=>{if(path(parts,true))entries.set(JSON.stringify(parts),{path:parts,type,origin,label:labels[parts.join('.')]||parts.join(' → ')||'Whole value'});};
  let visited=0;
  function walk(value,parts,depth){
   if(++visited>200||depth>6)return;add(parts,kind(value),'sample');
   if(!value||typeof value!=='object')return;
   for(const [key,item] of Object.entries(value).slice(0,100))if(safeSegment(key,true))walk(item,[...parts,key],depth+1);
  }
  if(sample!==undefined)walk(sample,[],0);
  if(node.type==='trigger'){
   const source=node.config?.airtable_source;
   if(source){for(const field of ['record_id','base_id','table_id','created_time'])if(!entries.has(JSON.stringify(['airtable',field])))add(['airtable',field],'string','declared');
    for(const id of source.field_ids||[])if(!entries.has(JSON.stringify(['airtable','fields',id])))add(['airtable','fields',id],'unknown','declared');}
  }else{
   if(!entries.has('[]')){
    const mapped=rules(node)?.find(rule=>rule.target?.field==='value');
    const inferred=mapped?.target?.expected_type||({number:'number',boolean:'boolean',text:'string',trim:'string',lowercase:'string',uppercase:'string',stringify:'string',join:'string'}[mapped?.transform]);
    add([],node.type==='set'?(mapped?inferred||'unknown':'string'):'object','declared');
   }
   for(const [field,type] of schema(node))if(!entries.has(JSON.stringify([field])))add([field],type,'declared');
  }
  return [...entries.values()].slice(0,200);
 }
 function inspect(flow,triggerInput){
  const issues=[];
  try{validate(flow);}catch(error){return [{level:'error',code:'mapping_invalid',message:error.message}];}
  for(const node of flow.nodes)for(const rule of rules(node)){
   const source=flow.nodes.find(item=>item.id===rule.source.node_id);
   if(source?.type==='trigger'){
    const result=preview(rule,triggerInput,node);
    if(!result.ok)issues.push({level:'warning',code:'mapping_example',nodeId:node.id,message:'Mapping example needs review: '+result.message});
   }else{
    const known=catalog(flow,source.id,undefined).find(item=>JSON.stringify(item.path)===JSON.stringify(rule.source.path));
    const transformed={number:'number',boolean:'boolean',text:'string',trim:'string',lowercase:'string',uppercase:'string',stringify:'string',join:'string'}[rule.transform]||
      (rule.transform==='identity'||!rule.transform?known?.type:null);
    if(rule.target.expected_type&&rule.target.expected_type!=='any'&&transformed&&transformed!=='unknown'&&transformed!==rule.target.expected_type)
     issues.push({level:'warning',code:'mapping_type',nodeId:node.id,message:'Mapping output type differs from the chosen destination type. Review its transform or fallback.'});
    if(providerSchemas[source.type]&&rule.source.path.length&&!schema(source).some(([key])=>key===rule.source.path[0]))
     issues.push({level:'warning',code:'mapping_output_field',nodeId:node.id,message:'Mapping source is not a declared output field for this action. Review the source or add a fallback.'});
   }
  }
  return issues;
 }
 function unmappedConfig(node){
  const config={...node.config};
  if(node.type==='airtable_create')delete config[node.config?.write_mode==='batch'?'fields':'records'];
  for(const rule of rules(node)){
   const field=rule.target.field;
   if(field==='condition_input'){config.field='';continue;}
   if(isJson(node,field)){
    try{config[field]=JSON.stringify(assign(JSON.parse(config[field]||'{}'),rule.target.path,null));}catch{}
   }else config[field]='';
  }
  return config;
 }
 return {validate,validateRule,apply,preview,sources,catalog,inspect,targets,isJson,transforms,output,lookup,kind,unmappedConfig};
});
