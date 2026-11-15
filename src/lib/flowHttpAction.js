'use strict';
const { readText } = require('./flowResponse');
// MORE Flow HTTP connector. Only allowlisted HTTPS destinations and safe methods.
// Never allow arbitrary URL fetches from user-generated workflows (SSRF risk).
const dns = require('node:dns').promises;
const net = require('node:net');

function isPrivate(address) {
  const value = String(address).toLowerCase();
  if (net.isIP(value) === 4) {
    const n = value.split('.').map(Number);
    return n[0] === 0 || n[0] === 10 || n[0] === 127 ||
      (n[0] === 169 && n[1] === 254) || (n[0] === 172 && n[1] >= 16 && n[1] <= 31) ||
      (n[0] === 192 && n[1] === 168) || (n[0] === 100 && n[1] >= 64 && n[1] <= 127) ||
      n[0] >= 224 || (n[0] === 192 && n[1] === 0) || (n[0] === 198 && n[1] >= 18 && n[1] <= 19);
  }
  if (net.isIP(value) === 6) {
    return value === '::' || value === '::1' || value.startsWith('fc') ||
      value.startsWith('fd') || value.startsWith('fe8') || value.startsWith('fe9') ||
      value.startsWith('fea') || value.startsWith('feb') || value.startsWith('::ffff:');
  }
  return true;
}
function allowedUrl(input, allowlist = process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS || '') {
  let url;
  try { url = new URL(input); } catch { throw Error('Invalid HTTPS endpoint URL'); }
  const hosts = allowlist.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash ||
    !hosts.includes(url.hostname.toLowerCase()) || net.isIP(url.hostname))
    throw Error('HTTP endpoint must be an allowlisted HTTPS hostname without credentials or custom port');
  return url;
}
async function httpAction(node, data, interpolate, deps = {}) {
  const cfg = node.config || {};
  const endpoint = allowedUrl(interpolate(cfg.url || '', data), deps.allowlist);
  // This check is defense in depth; deployments must also enforce egress controls
  // because DNS could change between validation and the network connection.
  const lookup = deps.lookup || dns.lookup;
  const addresses = await lookup(endpoint.hostname, { all: true, verbatim: true });
  if (!Array.isArray(addresses) || !addresses.length || addresses.some(a => isPrivate(a.address)))
    throw Error('HTTP destination resolved to a blocked address');
  // Default to POST for workflows saved before method selection existed.
  const method=String(cfg.method || 'POST').toUpperCase();
  if (!['GET','POST','PUT','PATCH'].includes(method))
    throw Error('Unsupported HTTP method');
  const customHeaders=cfg.headers == null || cfg.headers==='' ? '{}' : interpolate(cfg.headers,data);
  if(Buffer.byteLength(customHeaders,'utf8')>4096)throw Error('HTTP request headers exceed 4 KB');
  let parsedHeaders;
  try { parsedHeaders=JSON.parse(customHeaders); }
  catch { throw Error('HTTP headers must contain valid JSON'); }
  if(!parsedHeaders||typeof parsedHeaders!=='object'||Array.isArray(parsedHeaders))
    throw Error('HTTP headers must be a JSON object');
  // Strict header allowlist: do not place secrets in workflow definitions.
  // Never allow Host, Authorization, Cookie or proxy/request-routing headers.
  const permittedHeaders=new Set(['accept','x-request-id','x-correlation-id']);
  const headers={};
  for(const [key,value] of Object.entries(parsedHeaders)){
    const normalized=key.toLowerCase();
    if(!permittedHeaders.has(normalized)||typeof value!=='string'||value.length>256||/[\r\n]/.test(value))
      throw Error('Unsupported HTTP header: '+key);
    headers[normalized]=value;
  }
  // Credentials are resolved only by the worker and bound to the approved host.
  // Their contents never enter workflow state, history, or node configuration.
  if(cfg.credential_id){
    if(typeof deps.authorizationFor!=='function')
      throw Error('Authenticated API requests require cloud execution');
    headers.authorization=await deps.authorizationFor(cfg.credential_id,endpoint.hostname);
  }
  if(cfg.idempotency_mode!==undefined&&!['off','key'].includes(cfg.idempotency_mode))throw Error('Choose a supported HTTP idempotency mode');
  if(cfg.idempotency_mode==='key'){if(typeof deps.idempotencyKey!=='string'||!/^mflow_[a-f0-9]{64}$/.test(deps.idempotencyKey))throw Error('Idempotency keys require checkpoint-enabled cloud execution');headers['idempotency-key']=deps.idempotencyKey;}
  let body;
  if(method!=='GET'){
    const bodyText=interpolate(cfg.body || '{}',data);
    if(Buffer.byteLength(bodyText,'utf8')>16384)throw Error('HTTP request body exceeds 16 KB');
    let payload;
    try { payload=JSON.parse(bodyText); }catch { throw Error('HTTP body must contain valid JSON'); }
    body=JSON.stringify(payload);
    headers['content-type']='application/json';
  }
  const request = deps.fetch || fetch;
  const response = await request(endpoint.href, {
    method, headers,
    ...(body===undefined?{}:{body}), redirect: 'error', signal: AbortSignal.timeout(8000)
  });
  if(cfg.credential_id&&typeof deps.authorizationOutcome==='function')
    await deps.authorizationOutcome(cfg.credential_id,endpoint.hostname,headers.authorization,response.status);
  if (!response.ok) {
    if(response.body)await response.body.cancel().catch(()=>{});
    throw Error('HTTP action returned status ' + response.status);
  }
  const text = await readText(response, 16384, 'HTTP response exceeds 16 KB');
  try { return JSON.parse(text); } catch { return { status: response.status, text }; }
}
module.exports = { httpAction, allowedUrl, isPrivate };
