'use strict';
// Never format raw transport messages: they can contain API-key query strings.
const codes=new Set(['ENOTFOUND','EAI_AGAIN','ECONNREFUSED','ECONNRESET','ETIMEDOUT','ENETUNREACH','EHOSTUNREACH','UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT','CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','DEPTH_ZERO_SELF_SIGNED_CERT','ERR_TLS_CERT_ALTNAME_INVALID']);
function failure(provider,error) {
  const httpStatus=Number.isInteger(error.providerStatus)?error.providerStatus:Number.isInteger(error.status)?error.status:undefined;
  const code=codes.has(error.cause?.code)?error.cause.code:codes.has(error.code)?error.code:undefined;
  const state=['AbortError','TimeoutError'].includes(error.name)?'timeout':error.code==='PHOTO_RESULT_INVALID'?'invalid-response':httpStatus===401||httpStatus===400?'rejected':httpStatus===403?'blocked':httpStatus===429?'rate-limit':code||error instanceof TypeError?'network':'unavailable';
  return {provider,state,...(httpStatus?{httpStatus}:{}),...(code?{code}:{})};
}
function describe(row) {
  const state={ok:'connected',empty:'connected, no matches','not-configured':'not configured','not-selected':'not selected for this search',timeout:'timed out',rejected:'rejected the request or credentials',blocked:'denied access','rate-limit':'rate limit reached',network:'network connection failed','invalid-response':'returned an unreadable response',unavailable:'unavailable'}[row.state] || 'unavailable';
  return row.provider+': '+state+(row.httpStatus?' (HTTP '+row.httpStatus+')':'')+(row.code?' ('+row.code+')':'');
}
function aggregate(sources) {
  const error=Object.assign(Error('Photo search failed. '+sources.map(describe).join('; ')+'.'),{status:503,code:'PHOTO_SOURCES_FAILED',photoSources:sources,retryable:sources.some(row=>['timeout','network','rate-limit','unavailable'].includes(row.state))});
  return error;
}
module.exports={failure,describe,aggregate};
