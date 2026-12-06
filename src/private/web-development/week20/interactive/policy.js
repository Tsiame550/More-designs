(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Week20Policy = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const memberships = Object.freeze([Object.freeze({user:1,project:1,role:'editor'}),Object.freeze({user:2,project:1,role:'viewer'}),Object.freeze({user:2,project:2,role:'editor'})]);
  function permits(role, action) { return (role==='editor' && ['read','create','update','delete'].includes(action)) || (role==='viewer' && action==='read'); }
  function decide(user, project, action, rows=memberships) {
    if (!Number.isSafeInteger(user) || user<1) return {status:401,reason:'Sign in required'};
    if (!Number.isSafeInteger(project) || project<1) return {status:400,reason:'Invalid project'};
    if (!['read','create','update','delete'].includes(action)) return {status:403,reason:'Unknown operation denied'};
    const member=rows.find(m=>m.user===user&&m.project===project);
    return permits(member?.role,action)?{status:200,reason:'Permitted',role:member.role}:{status:403,reason:'Permission denied'};
  }
  function validateTask(value,partial=false) {
    if (!value || typeof value!=='object' || Array.isArray(value)) return {ok:false,reason:'Expected an object'};
    const keys=Object.keys(value), allowed=['title','minutes','done'];
    if (!keys.length || keys.some(k=>!allowed.includes(k)) || (!partial&&allowed.some(k=>!Object.hasOwn(value,k)))) return {ok:false,reason:'Invalid fields'};
    const out={};
    for(const k of keys){const v=value[k];if(k==='title'){if(typeof v!=='string'||!v.trim()||[...v.trim()].length>80)return {ok:false,reason:'Invalid title'};out.title=v.trim();}else if(k==='minutes'){if(!Number.isInteger(v)||v<0||v>1440)return {ok:false,reason:'Invalid minutes'};out.minutes=v;}else{if(typeof v!=='boolean')return {ok:false,reason:'Invalid done'};out.done=v;}}
    return {ok:true,value:out};
  }
  function sessionStep(state, action) {
    const s={...state};
    if(action==='sign-in' && s.phase==='anonymous'){s.phase='active';s.remaining=3;s.generation++;}
    if(action==='tick'&&s.phase==='active'){s.remaining=Math.max(0,s.remaining-1);if(!s.remaining)s.phase='expired';}
    if(action==='logout'){s.phase='anonymous';s.remaining=0;}
    if(action==='restart'){s.phase='anonymous';s.remaining=0;s.generation=0;}
    return s;
  }
  function protectedAction(state, role, action, originOK, tokenOK, data) {
    if(state.phase!=='active'||state.remaining<=0)return {status:401,reason:'Sign in required'};
    if(!permits(role,action))return {status:403,reason:'Permission denied'};
    if(action==='read')return {status:200,reason:'Read permitted'};
    if(!originOK||!tokenOK)return {status:403,reason:'Request verification failed'};
    if(action==='delete')return {status:204,reason:'Deletion permitted'};
    const result=validateTask(data,action==='update');
    return result.ok?{status:action==='create'?201:200,reason:'Validated and permitted'}:{status:400,reason:result.reason};
  }
  return {memberships,permits,decide,validateTask,sessionStep,protectedAction};
});
