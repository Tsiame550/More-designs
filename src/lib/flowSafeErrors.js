/* Privacy-safe failed Flow diagnostics.
 * Provider messages can contain URLs, headers or customer values. Never
 * persist, log, or return their untrusted text in Flow execution history.
 */
'use strict';
const CATEGORIES=[
  [/workflow definition changed/i,'Workflow definition changed before execution'],
  [/worker disconnected|execution interrupted/i,'Worker execution interrupted'],
  [/timeout|timed out|deadline|abort/i,'Step timed out'],
  [/\b(401|403)\b|unauthori[sz]ed|forbidden|permission|credential|token|authenticat/i,
    'Connection authorization failed'],
  [/\b429\b|rate.limit|too many requests/i,'Service rate limit reached'],
  [/\b(400|404|422)\b|bad request|not found|invalid request/i,'Service rejected the request'],
  [/\b(500|502|503|504)\b|unavailable|service error/i,'Connected service unavailable'],
  [/network|fetch failed|dns|enotfound|econnreset/i,'Network request failed']
];
function genericError(raw){
 const text=typeof raw==='string'?raw:'';
 // History can be sanitized more than once; preserve only exact known labels.
 if(CATEGORIES.some(([,label])=>label===text))return text;
 for(const [pattern,label] of CATEGORIES)if(pattern.test(text))return label;
 return 'Step failed. Check its configuration and connection.';
}
function safeTrace(trace){
 return {
  status:'failed',
  events:(Array.isArray(trace?.events)?trace.events:[]).slice(0,300).map(ev=>({
   nodeId:typeof ev?.nodeId==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(ev.nodeId)?ev.nodeId:'unknown',
   type:typeof ev?.type==='string'&&/^[a-z_]{1,40}$/.test(ev.type)?ev.type:'unknown',
   status:ev?.status==='success'?'success':ev?.status==='error'?'error':'running',
   ...(ev?.branch==='true'||ev?.branch==='false'?{branch:ev.branch}:{}),
   ...(ev?.status==='error'?{error:genericError(ev?.error)}:{})
  }))
 };
}
function safeFields(value){
 return (Array.isArray(value)?value:[]).filter(v=>v&&typeof v.field==='string'&&
  /^[A-Za-z_]\w{0,79}$/.test(v.field)&&
  !/token|secret|password|credential|auth|cookie|key|jwt|session/i.test(v.field))
  .slice(0,60).map(v=>({field:v.field,
   type:['string','number','boolean','object','array','null','other'].includes(v.type)?v.type:'other'}));
}
function safeRunResult(result){
 if(!result||typeof result!=='object')return null;
 if(result.status==='failed')return safeTrace(result);
 // Historical records may contain raw snapshots, logs and response data.
 // Rebuild the object from allowlisted metadata rather than deleting keys.
 const events=(Array.isArray(result.events)?result.events:[]).slice(0,300).map(ev=>({
  nodeId:typeof ev?.nodeId==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(ev.nodeId)?ev.nodeId:'unknown',
  type:typeof ev?.type==='string'&&/^[a-z_]{1,40}$/.test(ev.type)?ev.type:'unknown',
  status:ev?.status==='success'?'success':ev?.status==='error'?'error':'running',
  ...(ev?.branch==='true'||ev?.branch==='false'?{branch:ev.branch}:{}),
  ...(ev?.status==='error'?{error:genericError(ev.error)}:{}),
  fields:safeFields(ev?.fields)
 }));
 return {status:result.status==='waiting'?'waiting':'success',events,fields:safeFields(result.fields)};
}
module.exports={genericError,safeTrace,safeRunResult};
