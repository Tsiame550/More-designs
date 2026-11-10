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
 function build({goal,destination,trigger,setup={}}){
  if(!goals[goal]||!destinations[goal].includes(destination)||!['manual','webhook'].includes(trigger))
   throw Error('Choose a supported goal, destination and starting event.');
  const actions={
   slack:{type:'slack_message',config:{channel:'',message:'New enquiry from {{name}}: {{message}}',output:'slack_result'}},
   airtable:{type:'airtable_create',config:{credential_id:'',base_id:'',table_id:'',fields:JSON.stringify({Name:'{{name}}',Email:'{{email}}',Message:'{{message}}'}),output:'airtable_record'}},
   notion:{type:'notion_page',config:{credential_id:'',parent_page_id:'',title:'Enquiry from {{name}}',body:'{{message}}',output:'notion_page'}},
   github:{type:'github_issue',config:{credential_id:'',owner:'',repository:'',title:'Follow up with {{name}}',body:'{{message}}',output:'github_issue'}}
  };
  // Copy only destination fields. Wizard input cannot override node type or output keys.
  for(const {key} of fields[destination])
   if(typeof setup[key]==='string')actions[destination].config[key]=setup[key].trim();
  if(hosts[destination]&&typeof setup.credential_id==='string')
   actions[destination].config.credential_id=setup.credential_id;
  return {definition:{name:goals[goal],nodes:[
   {id:'start',type:'trigger',x:100,y:200,config:{}},
   {id:'action',x:440,y:200,label:goals[goal],...actions[destination]}
  ],edges:[{from:'start',to:'action'}]},trigger,
   input:{name:'Alex',email:'alex@example.invalid',message:'Please send more information.'}};
 }
 return {build,goals,destinations,hosts,fields};
});
