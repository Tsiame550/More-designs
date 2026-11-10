/* Guided starters create editable drafts only; they never connect accounts or activate runs. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowGuided=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const goals={notify:'Notify my team',capture:'Save a new enquiry',task:'Create a follow-up task'};
 const destinations={notify:['slack'],capture:['airtable','notion'],task:['github','notion']};
 function build({goal,destination,trigger}){
  if(!goals[goal]||!destinations[goal].includes(destination)||!['manual','webhook'].includes(trigger))
   throw Error('Choose a supported goal, destination and starting event.');
  const actions={
   slack:{type:'slack_message',config:{channel:'',message:'New enquiry from {{name}}: {{message}}',output:'slack_result'}},
   airtable:{type:'airtable_create',config:{credential_id:'',base_id:'',table_id:'',fields:JSON.stringify({Name:'{{name}}',Email:'{{email}}',Message:'{{message}}'}),output:'airtable_record'}},
   notion:{type:'notion_page',config:{credential_id:'',parent_page_id:'',title:'Enquiry from {{name}}',body:'{{message}}',output:'notion_page'}},
   github:{type:'github_issue',config:{credential_id:'',owner:'',repository:'',title:'Follow up with {{name}}',body:'{{message}}',output:'github_issue'}}
  };
  return {definition:{name:goals[goal],nodes:[
   {id:'start',type:'trigger',x:100,y:200,config:{}},
   {id:'action',x:440,y:200,label:goals[goal],...actions[destination]}
  ],edges:[{from:'start',to:'action'}]},trigger,
   input:{name:'Alex',email:'alex@example.invalid',message:'Please send more information.'}};
 }
 return {build,goals,destinations};
});
