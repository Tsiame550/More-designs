/* Guided starters create editable drafts only; they never connect accounts or activate runs. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowGuided=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const goals={notify:'Notify my team',capture:'Save a new enquiry',task:'Create a follow-up task'};
 const destinations={notify:['slack'],capture:['airtable','notion'],task:['github','notion']};
 const hosts={github:'api.github.com',airtable:'api.airtable.com',notion:'api.notion.com'};
 const fields={
  slack:[{key:'channel',label:'Slack channel ID',hint:'Example: C12345678',pattern:'[CGD][A-Z0-9]{7,20}'}],
  github:[{key:'owner',label:'Repository owner',hint:'Your GitHub user or organisation',pattern:'[A-Za-z0-9][A-Za-z0-9-]{0,38}'},
   {key:'repository',label:'Repository name',hint:'The repository where tasks should appear',pattern:'[A-Za-z0-9_.-]{1,100}'}],
  airtable:[{key:'base_id',label:'Airtable base ID',hint:'Starts with app',pattern:'app[A-Za-z0-9]{14}'},
   {key:'table_id',label:'Airtable table ID',hint:'Starts with tbl',pattern:'tbl[A-Za-z0-9]{14}'}],
  notion:[{key:'parent_page_id',label:'Notion parent page ID',hint:'Share this page with your Notion integration',pattern:'(?:[a-fA-F0-9]{32}|[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12})'}]
 };
 const sample={name:'Alex',email:'alex@example.invalid',message:'Please send more information.'};
 /** Restrict mapping paths before building nested sample objects or template expressions. */
 function mappingPaths(mapping={}){
  const paths={};
  for(const key of Object.keys(sample)){
   const path=String(mapping[key]||key).trim();
   const parts=path.split('.');
   if(path.length>160||parts.length>8||!parts.every(part=>/^[A-Za-z_]\w*$/.test(part)&&!['__proto__','prototype','constructor'].includes(part)))
    throw Error('Use a field path such as customer.name for '+key+'.');
   paths[key]=path;
  }
  const values=Object.values(paths);
  if(values.some((path,i)=>values.some((other,j)=>i!==j&&(path===other||path.startsWith(other+'.')))))
   throw Error('Choose separate field paths; one mapped field cannot contain another.');
  return paths;
 }
 function build({goal,destination,trigger,setup={},mapping={},filter=null,additionalActions=[]}){
  if(!Array.isArray(additionalActions)||additionalActions.length>4)throw Error('Choose at most five actions in total.');
  if(!Object.hasOwn(goals,goal)||!destinations[goal].includes(destination)||!['manual','webhook'].includes(trigger))
   throw Error('Choose a supported goal, destination and starting event.');
  const actions={
   slack:{type:'slack_message',config:{channel:'',message:'New enquiry from {{name}}: {{message}}',output:'slack_result'}},
   airtable:{type:'airtable_create',config:{credential_id:'',base_id:'',table_id:'',fields:JSON.stringify({Name:'{{name}}',Email:'{{email}}',Message:'{{message}}'}),output:'airtable_record'}},
   notion:{type:'notion_page',config:{credential_id:'',parent_page_id:'',title:'Enquiry from {{name}}',body:'{{message}}',output:'notion_page'}},
   github:{type:'github_issue',config:{credential_id:'',owner:'',repository:'',title:'Follow up with {{name}}',body:'{{message}}',output:'github_issue'}}
  };
  const paths=mappingPaths(mapping),input=Object.create(null);
  for(const [key,path] of Object.entries(paths)){
   const parts=path.split('.');let parent=input;
   for(const part of parts.slice(0,-1))parent=parent[part]||(parent[part]=Object.create(null));
   parent[parts[parts.length-1]]=sample[key];
  }
  for(const key of ['message','title','body','fields']){
   const value=actions[destination].config[key];
   if(typeof value==='string')actions[destination].config[key]=value.replace(/\{\{(name|email|message)\}\}/g,(_,field)=>'{{'+paths[field]+'}}');
  }
  // Copy only destination fields. Wizard input cannot override node type or output keys.
  for(const {key} of fields[destination])
   if(typeof setup[key]==='string')actions[destination].config[key]=setup[key].trim();
  if(hosts[destination]&&typeof setup.credential_id==='string')
   actions[destination].config.credential_id=setup.credential_id;
  const draft={definition:{name:goals[goal],nodes:[
   {id:'start',type:'trigger',x:100,y:200,config:{}},
   {id:'action',x:440,y:200,label:goals[goal],...actions[destination]}
  ],edges:[{from:'start',to:'action'}]},trigger,
   input,sampleMapping:paths,steps:[{id:'action',goal,destination}]};
  if(filter){
   const field=String(filter.field||'').trim(),operator=filter.operator;
   const parts=field.split('.');
   if(field.length>160||parts.length>8||!parts.every(part=>/^[A-Za-z_]\w*$/.test(part)&&!['__proto__','prototype','constructor'].includes(part)))
    throw Error('Choose a valid incoming field for the rule.');
   if(!['exists','equals','contains'].includes(operator))throw Error('Choose a supported rule.');
   const value=String(filter.value||'');
   if(value.length>500||value.includes('{{')||(operator!=='exists'&&!value.trim()))
    throw Error('Enter a plain comparison value of 1–500 characters.');
   draft.definition.nodes.find(node=>node.id==='action').x=780;
   draft.definition.nodes.push(
    {id:'rule',type:'condition',x:440,y:200,label:'Only continue when',config:{field,operator,value:operator==='exists'?'':value}},
    {id:'skipped',type:'log',x:780,y:400,label:'Rule not matched',config:{message:'Skipped: incoming event did not match the rule.'}}
   );
   draft.definition.edges=[{from:'start',to:'rule'},{from:'rule',to:'action',branch:'true'},{from:'rule',to:'skipped',branch:'false'}];
  }
  for(const [index,choice] of additionalActions.entries()){
   if(!choice||typeof choice!=='object')throw Error('Choose a goal and service for each action.');
   const next=build({goal:choice.goal,destination:choice.destination,setup:choice.setup||{},mapping,trigger});
   const node=next.definition.nodes.find(item=>item.id==='action');
   const id='action_'+(index+2),previous=index===0?'action':'action_'+(index+1);
   node.id=id;node.x=draft.definition.nodes.find(item=>item.id==='action').x+340*(index+1);
   draft.definition.nodes.push(node);draft.definition.edges.push({from:previous,to:id});
   draft.steps.push({id,goal:choice.goal,destination:choice.destination});
  }
  if(additionalActions.length)draft.definition.name=goals[goal]+' and '+additionalActions.length+' more action'+(additionalActions.length===1?'':'s');
  // Keep each result separate, including when an incoming mapped root uses a result's usual name.
  const outputs={slack_message:'slack_result',airtable_create:'airtable_record',notion_page:'notion_page',github_issue:'github_issue'};
  const used=new Set(Object.keys(input));
  for(const [index,step] of draft.steps.entries()){
   const node=draft.definition.nodes.find(item=>item.id===step.id),base=outputs[node.type];
   let key=base+(index?'_'+(index+1):'');
   while(used.has(key))key+='_';
   node.config.output=key;used.add(key);
  }
  return draft;
 }
 /** Preview only generated content with synthetic input; never run a connector. */
 function preview(draft,engine,nodeId='action'){
  const config=draft.definition.nodes.find(node=>node.id===nodeId).config;
  const items=[];
  for(const [key,label] of [['title','Title'],['message','Message'],['body','Content']])
   if(typeof config[key]==='string')items.push({label,value:engine.interpolate(config[key],draft.input)});
  if(config.fields){
   for(const [label,value] of Object.entries(JSON.parse(config.fields)))
    items.push({label,value:engine.interpolate(value,draft.input)});
  }
  return items;
 }
 /** Inspect a bounded JSON sample for selectable scalar paths; return no values. */
 function discover(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).byteLength>16384)
   throw Error('Use a sample event no larger than 16 KB.');
  let value;
  try{value=JSON.parse(text);}catch(_){throw Error('Paste a valid JSON object from a sample event.');}
  if(!value||typeof value!=='object'||Array.isArray(value))
   throw Error('The sample event must be a JSON object.');
  const paths=[];
  function walk(object,prefix=[]){
   if(prefix.length>=8)return;
   for(const [key,item] of Object.entries(object)){
    if(!/^[A-Za-z_]\w*$/.test(key)||['__proto__','constructor','prototype'].includes(key))continue;
    const parts=[...prefix,key],path=parts.join('.');
    if(path.length>160)continue;
    if(item!==null&&typeof item==='object'&&!Array.isArray(item))walk(item,parts);
    else if(item!==null&&!Array.isArray(item))paths.push(path);
    if(paths.length>200)throw Error('Use a smaller sample event with at most 200 scalar fields.');
   }
  }
  walk(value);
  if(!paths.length)throw Error('No supported fields found. Use named text, number or boolean fields; arrays and null values are skipped.');
  return paths.sort();
 }
 /** Recreate only synthetic values, and only for the exact originating draft. */
 function recoverSample(record,definition,publication){
  if(!record?.definition||!record.mapping||!publication.matches(
   {definition:record.definition,trigger_kind:'manual'},definition,{trigger_kind:'manual'}))return null;
  return build({goal:'notify',destination:'slack',trigger:'manual',mapping:record.mapping}).input;
 }
 return {build,goals,destinations,hosts,fields,mappingPaths,preview,discover,recoverSample};
});
