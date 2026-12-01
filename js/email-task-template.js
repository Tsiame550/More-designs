/* Plain-language email rules and examples. No email bodies, scripts or network access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.MoreEmailTaskTemplate=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function clean(value,max=200){return String(value??'').replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);}
 const email=value=>/^[A-Za-z0-9.!#$%&'*+\/?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(value);
 function config(value={}){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['from','to','subject','list_name'].includes(key)))throw Error('Check the email rules and task list name.');
  for(const [key,max] of [['from',254],['to',254],['subject',120],['list_name',80]])if(value[key]!==undefined&&(typeof value[key]!=='string'||value[key].length>max||/[\u0000-\u001f\u007f-\u009f]/.test(value[key])))throw Error('Use a short email address, subject phrase and task list name.');
  const result={from:clean(value.from,254).toLowerCase(),to:clean(value.to,254).toLowerCase(),subject:clean(value.subject,120),list_name:clean(value.list_name||'Customer requests',80)};
  if(result.from&&!(email(result.from)||/^@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(result.from)))throw Error('For the sender, enter an email address or @company.com, or leave it empty for anyone.');
  if(result.to&&!email(result.to))throw Error('Enter the receiving email address, or leave it empty for your whole inbox.');
  if(!result.list_name)throw Error('Give your task list a name.');return result;
 }
 function addresses(value){const text=clean(value,4000),angles=[...text.matchAll(/<([^<>]+)>/g)].map(match=>match[1].trim().toLowerCase());return (angles.length?angles:text.split(',').map(value=>value.trim().toLowerCase())).filter(email);}
 function match(settings,message){const cfg=config(settings),senders=addresses(message.from),recipients=addresses(message.to),sender=senders.length===1?senders[0]:'';
  const matches=(!cfg.from||(cfg.from.startsWith('@')?sender.endsWith(cfg.from):sender===cfg.from))&&(!cfg.to||recipients.includes(cfg.to))&&(!cfg.subject||clean(message.subject,4000).toLowerCase().includes(cfg.subject.toLowerCase()));
  return {matches,title:clean(message.subject,200)||'Email from '+(sender||'an unknown sender'),sender:sender||'Unknown sender',list_name:cfg.list_name};
 }
 return {config,match,clean,addresses};
});
