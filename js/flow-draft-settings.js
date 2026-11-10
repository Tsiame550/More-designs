/* Restore only account-scoped trigger metadata belonging to the selected draft. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowDraftSettings=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function restore(raw,automationId=''){
  let value;try{value=JSON.parse(raw);}catch(_){return null;}
  if(!value||value.automationId!==automationId||!['manual','webhook','schedule'].includes(value.trigger_kind))return null;
  if(value.trigger_kind==='schedule'&&(!Number.isInteger(value.schedule_minutes)||value.schedule_minutes<1||value.schedule_minutes>43200))return null;
  return {trigger_kind:value.trigger_kind,schedule_minutes:value.trigger_kind==='schedule'?value.schedule_minutes:null};
 }
 return {restore};
});
