/* MORE Flow failed-run retry window. Pure and conservative:
 * absent/invalid timestamps never grant indefinite replay permissions.
 */
'use strict';
const DEFAULT_DAYS=7;
const MIN_DAYS=1;
const MAX_DAYS=30;
function policyDays(value=process.env.MORE_FLOW_RETRY_DAYS){
 if(value==null||value==='')return DEFAULT_DAYS;
 if(!/^(?:[1-9]|[12][0-9]|30)$/.test(String(value)))
  throw Error('MORE_FLOW_RETRY_DAYS must be a whole number from 1 to 30');
 return Number(value);
}
function timestampMs(value){
 if(value instanceof Date)return Number.isFinite(value.getTime())?value.getTime():NaN;
 if(typeof value!=='string'||!value.trim())return NaN;
 // PostgreSQL jobs.finished_at is historically stored as a timestamp-like TEXT.
 // The worker writes UTC, with a space instead of T and no timezone suffix.
 const raw=value.trim();
 if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(raw))
  return Date.parse(raw.replace(' ','T')+'Z');
 return Date.parse(raw);
}
function evaluate(finishedAt,{nowMs=Date.now(),days=policyDays()}={}){
 if(!Number.isInteger(days)||days<MIN_DAYS||days>MAX_DAYS)
  throw Error('Retry days out of range');
 const completedAt=timestampMs(finishedAt),deadline=completedAt+days*86400000;
 if(!Number.isFinite(completedAt)||!Number.isFinite(nowMs)||completedAt>nowMs+60000)
  return {allowed:false,reason:'unavailable',expiresAt:null};
 if(nowMs>=deadline)return {allowed:false,reason:'expired',expiresAt:new Date(deadline).toISOString()};
 return {allowed:true,reason:'within_window',expiresAt:new Date(deadline).toISOString()};
}
module.exports={policyDays,timestampMs,evaluate,DEFAULT_DAYS};
