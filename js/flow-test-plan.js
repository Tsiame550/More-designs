/* Flow test review lists potential provider effects without executing templates or actions. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowTestPlan=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const actions={http:'Send an HTTP request',slack_message:'Send a Slack message',
  approval:'Pause for owner approval',wait:'Pause until the wait is due',github_issue:'Create a GitHub issue',airtable_create:'Create an Airtable record',notion_page:'Create a Notion page'};
 function inspect(flow){
  return (flow.nodes||[]).filter(node=>actions[node.type]).map(node=>({
   id:node.id,label:node.label||actions[node.type],action:node.type==='airtable_create'&&node.config?.write_mode==='batch'?'Create up to 10 Airtable records in one request':actions[node.type]
  }));
 }
 return {inspect};
});
