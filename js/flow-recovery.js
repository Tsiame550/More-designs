/* Privacy-safe recovery guidance derived only from known categories and step status. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowRecovery=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const advice={
  'Workflow definition changed before execution':'This run stopped before executing actions because its saved definition changed or its revision could not be verified. Review the current saved workflow and choose Retry explicitly.',
  'Worker execution interrupted':'The worker stopped before confirming completion. Check the connected services for actions already performed before choosing Retry. The run will not resume automatically.',
  'Step timed out':'Check service availability and its records before retrying. The request may have completed after the timeout.',
  'Connection authorization failed':'Reconnect the service or replace its API connection, then check the required permissions.',
  'Service rate limit reached':'Wait for the service rate limit to reset before retrying. Reduce how frequently this workflow runs.',
  'Service rejected the request':'Check the failed step’s destination, required fields and sample input.',
  'Connected service unavailable':'Check the service status and wait for recovery before retrying.',
  'Network request failed':'Check connectivity and service availability. Verify whether the service received the request.'
 };
 const external=new Set(['http','slack_message','github_issue','airtable_create','notion_page']);
 function inspect(run){
  const events=Array.isArray(run?.result?.events)?run.result.events:[];
  const failed=events.find(event=>event.status==='error');
  const category=advice[failed?.error]?failed.error:advice[run?.error]?run.error:'';
  const completed=events.filter(event=>event.status==='success'&&external.has(event.type)).length;
  return {
   nodeId:typeof failed?.nodeId==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(failed.nodeId)?failed.nodeId:null,
   advice:advice[category]||'Review the failed step’s configuration and connection. Save any corrections before retrying.',
   completedActions:completed,
   risk:completed
    ? completed+' service step(s) completed before failure. Retrying starts from the trigger and can repeat those actions.'
    : 'A failed or timed-out request may still have reached the service. Check for existing messages or records before retrying.'
  };
 }
 return {inspect};
});
