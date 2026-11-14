/* MORE Flow variable reference diagnostics. Pure analysis only: no runtime effects.
 * Checks declared step outputs and example trigger keys along actual paths.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowVariableChecks=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const outputs={http:'http_result',slack_message:'slack_result',
  github_issue:'github_issue',airtable_create:'airtable_record',notion_page:'notion_page'};
 const expression=/\{\{\s*([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*\}\}/g;
 const safe=/^[A-Za-z_]\w*$/;
 const ignored=new Set(['__proto__','prototype','constructor']);
 const fields={
  set:['value'],condition:['value'],log:['message'],
  http:['url','headers','body'],
  slack_message:['channel','message'],
  github_issue:['owner','repository','title','body'],
  airtable_create:['base_id','table_id','fields','records'],
  notion_page:['parent_page_id','title','body']
 };
 function inspect(flow,input){
  if(!flow||!Array.isArray(flow.nodes)||!Array.isArray(flow.edges))return [];
  const parents=new Map(flow.nodes.map(n=>[n.id,[]]));
  const byId=new Map(flow.nodes.map(n=>[n.id,n]));
  for(const e of flow.edges)if(parents.has(e.to)&&byId.has(e.from))parents.get(e.to).push(e.from);
  const inputValid=input&&typeof input==='object'&&!Array.isArray(input);
  const starting=inputValid?input:{};
  const issues=[];
  for(const target of flow.nodes){
   const prior=new Set(),stack=[target.id];
   while(stack.length){
    const current=stack.pop();
    for(const parent of parents.get(current)||[]){
     if(prior.has(parent))continue;
     prior.add(parent);stack.push(parent);
    }
   }
   const declared=new Set();
   for(const ancestor of prior){
    const node=byId.get(ancestor),key=node.type==='set'?node.config?.key:
     outputs[node.type]?node.config?.output||outputs[node.type]:null;
    if(typeof key==='string'&&safe.test(key)&&!ignored.has(key))declared.add(key);
   }
   const mappings=target.config?.field_mappings?.length?
    (typeof module==='object'&&module.exports?require('./flow-mappings'):globalThis.MoreFlowMappings):null;
   const config=mappings?mappings.unmappedConfig(target):target.config||{};
   const refs=[];
   for(const name of fields[target.type]||[]){
    if(target.type==='airtable_create'&&['fields','records'].includes(name)&&name!==(target.config?.write_mode==='batch'?'records':'fields'))continue;
    if(typeof config[name]!=='string')continue;
    expression.lastIndex=0;
    for(const match of config[name].matchAll(expression)){
     refs.push({path:match[1],field:name});
    }
   }
   // Conditions also read a field directly without {{...}} syntax.
   if(target.type==='condition'&&typeof config.field==='string'&&
      /^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*$/.test(config.field))
    refs.push({path:config.field,field:'field'});
   const seen=new Set();
   for(const ref of refs){
    const identity=ref.field+':'+ref.path;
    if(seen.has(identity))continue;
    seen.add(identity);
    const [root,...tail]=ref.path.split('.');
    if(ignored.has(root)||tail.some(k=>ignored.has(k)))continue;
    if(declared.has(root)){
     // Output payload schemas aren't known statically. Do not claim nested
     // provider keys are missing merely because a sample lacks them.
     continue;
    }
    if(Object.prototype.hasOwnProperty.call(starting,root)){
     let value=starting[root],exists=true;
     for(const segment of tail){
      if(value===null||typeof value!=='object'||
         !Object.prototype.hasOwnProperty.call(value,segment)){exists=false;break;}
      value=value[segment];
     }
     if(exists)continue;
     issues.push({level:'warning',code:'example_field_missing',nodeId:target.id,
      message:'Example trigger input has no '+ref.path+' for '+ref.field+'. Verify the real trigger payload.'});
     continue;
    }
    const producedElsewhere=flow.nodes.some(n=>{
     const key=n.type==='set'?n.config?.key:outputs[n.type]?
       n.config?.output||outputs[n.type]:null;
     return key===root;
    });
    issues.push({level:'warning',code:producedElsewhere?'variable_not_upstream':'variable_unverified',
      nodeId:target.id,
      message:producedElsewhere?
       'Variable '+ref.path+' in '+ref.field+' is not produced earlier on this path.':
       'Variable '+ref.path+' in '+ref.field+' is absent from the example input and upstream outputs.'});
   }
  }
  return issues;
 }
 return {inspect};
});
