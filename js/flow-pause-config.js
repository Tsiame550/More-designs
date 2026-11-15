/* Static pause configuration: no expressions, provider requests or runtime values. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.MoreFlowPauseConfig=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function config(node){
  const value=node.config||{},approval=node.type==='approval';
  if(!approval&&node.type!=='wait')throw Error('Unknown pause type');
  const raw=approval?value.deadline_seconds??86400:value.duration_seconds??60;
  if(!['number','string'].includes(typeof raw))throw Error('Pause duration must be a whole number');
  const seconds=Number(raw);
  if(!Number.isInteger(seconds)||seconds<1||seconds>604800)throw Error('Pause duration must be 1–604800 whole seconds');
  if(approval&&value.approver!==undefined&&value.approver!=='owner')throw Error('Approval requires the workflow owner');
  const prompt=value.prompt??'Review and approve this run';
  if(approval&&typeof prompt!=='string')throw Error('Approval prompt must be static text');
  if(approval&&(prompt.length>160||/[\u0000-\u001f\u007f]/.test(prompt)||prompt.includes('{{')))throw Error('Approval prompt must be short static text');
  const rawReminder=value.reminder_seconds??3600;
  if(approval&&!['number','string'].includes(typeof rawReminder))throw Error('Reminder interval must be a whole number');
  const reminder=Number(rawReminder);
  if(approval&&(!Number.isInteger(reminder)||reminder<60||reminder>604800))throw Error('Reminder interval must be 60–604800 whole seconds');
  let fields=value.review_fields??[];
  if(approval&&typeof fields==='string')try{fields=JSON.parse(fields||'[]');}catch{throw Error('Review fields must be JSON paths');}
  if(approval&&(!Array.isArray(fields)||fields.length>10||fields.some(path=>!Array.isArray(path)||!path.length||path.length>8||path.some(key=>typeof key!=='string'||!key||key.length>80||/[\u0000-\u001f\u007f]|token|secret|password|credential|authorization|cookie|api.?key|private.?key|session|jwt/i.test(key)||['__proto__','prototype','constructor'].includes(key)))))throw Error('Choose up to ten safe scalar review paths');
  return {fields:approval?fields:[],kind:approval?'approval':'wait',seconds,prompt:approval?prompt:null,reminder:approval?reminder:null};
 }
 return {config};
});
