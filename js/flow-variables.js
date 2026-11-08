/* MORE Flow variable suggestions. No credentials, network, or execution. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowVariables=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const outputs={http:'http_result',slack_message:'slack_result',
  github_issue:'github_issue',airtable_create:'airtable_record',notion_page:'notion_page'};
 const valid=/^[A-Za-z_]\w*$/;
 const blocked=new Set(['__proto__','prototype','constructor']);
 function suggestions(flow,targetId,input={}){
  if(!flow||!Array.isArray(flow.nodes)||!Array.isArray(flow.edges))return [];
  const nodes=new Map(flow.nodes.map(n=>[n.id,n]));
  // Suggest only fields from an earlier step in this node's ancestry.
  // Union across branches is intentional: such fields may be unavailable in
  // a given execution, so descriptions label them as possible values.
  const parents=new Map(flow.nodes.map(n=>[n.id,[]]));
  for(const edge of flow.edges)if(parents.has(edge.to)&&nodes.has(edge.from))
   parents.get(edge.to).push(edge.from);
  const ancestors=new Set(),stack=[targetId];
  while(stack.length){
   const current=stack.pop();
   for(const parent of parents.get(current)||[]){
    if(ancestors.has(parent))continue;
    ancestors.add(parent);stack.push(parent);
   }
  }
  const variables=new Map();
  for(const key of Object.keys(input||{})){
   if(valid.test(key)&&!blocked.has(key))variables.set(key,{path:key,source:'Trigger input'});
  }
  for(const n of flow.nodes){
   if(!ancestors.has(n.id))continue;
   const key=n.type==='set'?n.config?.key:outputs[n.type]?(n.config?.output||outputs[n.type]):null;
   if(typeof key==='string'&&valid.test(key)&&!blocked.has(key))
    variables.set(key,{path:key,source:n.label||n.type+' step'});
  }
  return [...variables.values()].sort((a,b)=>a.path.localeCompare(b.path));
 }
 function insert(text,token,start,end){
  const current=String(text??''),from=Math.max(0,Math.min(current.length,Number(start)||0));
  const to=Math.max(from,Math.min(current.length,Number(end)||from));
  return current.slice(0,from)+token+current.slice(to);
 }
 return {suggestions,insert};
});
