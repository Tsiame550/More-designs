/* Restore only account-scoped trigger metadata belonging to the selected draft. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowDraftSettings=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function restore(raw,automationId=''){
  let value;try{value=JSON.parse(raw);}catch(_){return null;}
  if(!value||value.automationId!==automationId||!['manual','webhook','schedule','airtable'].includes(value.trigger_kind))return null;
  const rule=value.schedule_rule;
  if(value.trigger_kind==='schedule'){
   if(rule){
    if(!['daily','weekly','monthly'].includes(rule.frequency)||
       typeof rule.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(rule.time)||
       typeof rule.timezone!=='string'||rule.timezone.length>64||
       !Array.isArray(rule.days)||
       (rule.frequency==='weekly'&&(!rule.days.length||rule.days.some(d=>!Number.isInteger(d)||d<0||d>6)))||
       (rule.frequency==='monthly'&&(!Number.isInteger(rule.dayOfMonth)||rule.dayOfMonth<1||rule.dayOfMonth>28)))
      return null;
   }else if(!Number.isInteger(value.schedule_minutes)||value.schedule_minutes<1||value.schedule_minutes>43200)return null;
  }
  return {trigger_kind:value.trigger_kind,
    schedule_minutes:value.trigger_kind==='schedule'&&!rule?value.schedule_minutes:null,
    schedule_rule:value.trigger_kind==='schedule'?rule||null:null};
 }
 return {restore};
});
