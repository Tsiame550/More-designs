'use strict';
const assert = require('assert');
const names = ['AI_ENABLE_GROQ','GEMINI_API_KEY', 'GROQ_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'AI_PROVIDER_TIMEOUT_MS', 'AI_REQUEST_TIMEOUT_MS', 'AI_PROVIDER_COOLDOWN_MS', 'GROQ_MAX_OUTPUT_TOKENS'];
const saved = Object.fromEntries(names.map(/** Build a result tuple. */ name => [name, process.env[name]]));
const originalFetch = global.fetch;
/** Compute router. Returns the result of require. */
function router() {
  delete require.cache[require.resolve('../src/lib/aiRouter')];
  return require('../src/lib/aiRouter');
}
const request = { messages: [{ role: 'user', content: 'Design a login page' }] };
const success = /** Compute success. Returns an object containing ok, json. */ () => ({ ok: true, json: /** Compute json. Returns an object containing choices. */ async () => ({ choices: [{ message: { content: 'Ready' } }] }) });
(/** Initialize the test ai timeouts module in its private scope. */ async () => {
  process.env.AI_ENABLE_GROQ = '1';
  process.env.GEMINI_API_KEY = 'test';
  process.env.GROQ_API_KEY = 'test';
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  delete process.env.CLOUDFLARE_API_TOKEN;
  process.env.AI_PROVIDER_TIMEOUT_MS = '30';
  process.env.AI_REQUEST_TIMEOUT_MS = '100';
  process.env.AI_PROVIDER_COOLDOWN_MS = '60000';
  let calls = [];
  let aborted = false;
  global.fetch = /** Compute global.fetch. Returns the result of success. */ async (url, opts) => {
    calls.push(url);
    if (url.includes('googleapis')) {
      return new Promise(/** Connect completion and rejection for the test ai timeouts promise. */ (resolve, reject) => opts.signal.addEventListener('abort', /** Handle abort for opts.signal; run reject. */ () => { aborted = true; reject(opts.signal.reason); }, { once: true }));
    }
    return success();
  };
  let ai = router();
  assert.strictEqual((await ai.complete(request)).provider, 'groq');
  assert.ok(aborted, 'timed-out upstream is aborted');
  calls = [];
  await ai.complete(request);
  assert.strictEqual(calls.length, 1, 'cooldown skips the failed provider on the next design step');
  assert.ok(calls[0].includes('groq'));
  console.log('Timeout abort, fallback and cooldown passed');

  ai = router();
  global.fetch = /** Compute global.fetch. Returns the value selected by the condition. */ async url => url.includes('googleapis')
    ? { ok: false, status: 503, json: /** Compute json. Returns an object containing error. */ async () => ({ error: { message: 'High demand' } }) }
    : success();
  assert.strictEqual((await ai.complete(request)).provider, 'groq');
  console.log('Overloaded provider falls back immediately');

  ai = router();
  global.fetch = /** Compute global.fetch. Returns the value selected by the condition. */ async url => url.includes('googleapis')
    ? { ok:false,status:429,json:/** Compute json. Returns an object containing error. */ async()=>({error:{message:'Check billing credit balance'}}) }
    : new Promise(/** Connect completion and rejection for the test ai timeouts promise. */ ()=>{});
  await assert.rejects(ai.complete(request),/** Complete assert.rejects; check error.code against AI_TIMEOUT and test the text against this pattern and test the text against this pattern. */ error=>error.code==='AI_TIMEOUT' && /gemini: billing or credit limit/.test(error.message) && /groq: request timed out/.test(error.message));
  console.log('Mixed billing and timeout failures retain both provider reasons');

  ai = router();
  global.fetch = /** Compute global.fetch. Returns the value selected by the condition. */ async url => url.includes('googleapis')
    ? { ok: true, json: /** Compute json. Returns a new Promise value. */ () => new Promise(/** Connect completion and rejection for the test ai timeouts promise. */ () => {}) }
    : success();
  assert.strictEqual((await ai.complete(request)).provider, 'groq', 'deadline includes stalled response bodies');
  console.log('Stalled response body is bounded');

  ai = router();
  global.fetch = /** Compute global.fetch. Returns a new Promise value. */ () => new Promise(/** Connect completion and rejection for the test ai timeouts promise. */ () => {});
  await assert.rejects(ai.complete(request), /** Complete assert.rejects; check error.code against AI_TIMEOUT. */ error => error.code === 'AI_TIMEOUT');
  await assert.rejects(ai.complete(request), /** Complete assert.rejects; check error.code against AI_UNAVAILABLE and check error.status against 503. */ error => error.code === 'AI_UNAVAILABLE' && error.status === 503);
  console.log('All providers stalled: bounded error and cooldown passed');

  process.env.AI_PROVIDER_TIMEOUT_MS = '1000';
  process.env.AI_REQUEST_TIMEOUT_MS = '30';
  ai = router();
  let attempts = 0;
  global.fetch = /** Compute global.fetch. Returns a new Promise value. */ () => { attempts++; return new Promise(/** Connect completion and rejection for the test ai timeouts promise. */ () => {}); };
  const began = Date.now();
  await assert.rejects(ai.complete(request), /** Complete assert.rejects; check error.code against AI_TIMEOUT. */ error => error.code === 'AI_TIMEOUT');
  assert.ok(attempts <= 2);
  assert.ok(Date.now() - began < 500, 'total budget prevents another full 1000ms provider wait');
  console.log('Total request deadline passed');

  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test';
  process.env.CLOUDFLARE_API_TOKEN = 'test';
  aborted = false;
  global.fetch = /** Compute global.fetch. Returns a new Promise value. */ (url, opts) => new Promise(/** Connect completion and rejection for the test ai timeouts promise. */ (resolve, reject) => opts.signal.addEventListener('abort', /** Handle abort for opts.signal; run reject. */ () => {
    aborted = true; reject(opts.signal.reason);
  }, { once: true }));
  ai = router();
  await assert.rejects(ai.complete(request), /** Complete assert.rejects; check error.code against AI_TIMEOUT. */ error => error.code === 'AI_TIMEOUT');
  assert.ok(aborted, 'Cloudflare fetch is cancelled too');
  console.log('Cloudflare timeout cancellation passed');
  process.env.GEMINI_API_KEY = 'test';
  process.env.GROQ_API_KEY = 'test';
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  delete process.env.CLOUDFLARE_API_TOKEN;

  ai = router();
  let count = 0;
  global.fetch = /** Compute global.fetch. Returns an object containing ok, status, json. */ async () => { count++; return { ok: false, status: 401, json: /** Compute json. Returns an object containing error. */ async () => ({ error: { message: 'Invalid key' } }) }; };
  await assert.rejects(ai.complete(request), /** Complete assert.rejects; check error.status against 401. */ error => error.status === 401);
  assert.strictEqual(count, 1, 'authentication failures are not hidden by fallback');
  console.log('Authentication failure semantics preserved');

  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_MAX_OUTPUT_TOKENS;
  const budgets=[];global.fetch=/** Compute global.fetch. Returns the result of success. */ async(_url,opts)=>{const body=JSON.parse(opts.body);budgets.push(body.max_tokens);assert.match(JSON.stringify(body.messages),/COMPLETE response/);return success();};
  ai=router();await ai.complete({...request,max_tokens:8192});
  process.env.GROQ_MAX_OUTPUT_TOKENS='700';await ai.complete({...request,max_tokens:8192});
  await ai.complete({...request,max_tokens:100});
  assert.deepStrictEqual(budgets,[900,700,100]);
  console.log('Groq account output cap, configuration and smaller caller budgets passed');

  process.env.AI_REQUEST_TIMEOUT_MS='2000';process.env.AI_PROVIDER_TIMEOUT_MS='300';
  ai=router();let rateCalls=0;const started=Date.now();
  global.fetch=/** Compute global.fetch. Returns the value selected by the condition. */ async()=>++rateCalls===1?{ok:false,status:429,json:/** Compute json. Returns an object containing error. */ async()=>({error:{message:'Rate limit reached. Please try again in 0.01s.'}})}:success();
  await ai.complete(request);assert.equal(rateCalls,2);assert.ok(Date.now()-started>=100,'honors retry delay with margin');
  ai=router();rateCalls=0;global.fetch=/** Compute global.fetch. Returns an object containing ok, status, json. */ async()=>{rateCalls++;return {ok:false,status:429,json:/** Compute json. Returns an object containing error. */ async()=>({error:{message:'Expected output tokens exceed limit. Please try again in 0.01s.'}})};};
  await assert.rejects(ai.complete(request),/** Complete assert.rejects; check e.code against AI_QUOTA. */ e=>e.code==='AI_QUOTA');assert.equal(rateCalls,1,'oversized requests are not retried');
  ai=router();rateCalls=0;global.fetch=/** Compute global.fetch. Returns an object containing ok, status, json. */ async()=>{rateCalls++;return {ok:false,status:429,json:/** Compute json. Returns an object containing error. */ async()=>({error:{message:'Please try again in 0.01s.'}})};};
  await assert.rejects(ai.complete(request),/** Complete assert.rejects; check e.code against AI_QUOTA. */ e=>e.code==='AI_QUOTA');assert.equal(rateCalls,2,'at most one rate-limit retry');
  ai=router();let active=0,peak=0;
  global.fetch=/** Compute global.fetch. Returns the result of success. */ async()=>{active++;peak=Math.max(peak,active);await new Promise(/** Connect completion and rejection for the test ai timeouts promise. */ r=>setTimeout(r,10));active--;return success();};
  await Promise.all([ai.complete(request),ai.complete(request),ai.complete(request)]);assert.equal(peak,1,'requests are serialized');
  console.log('Provider delay, oversized-request exclusion, bounded retries and serialized queue passed');

})().catch(/** Handle a rejected test ai timeouts operation. */ error => { console.error(error); process.exitCode = 1; }).finally(/** Finish the test ai timeouts operation; reset global.fetch and process.env.name. */ () => {
  global.fetch = originalFetch;
  for (const name of names) {
    if (saved[name] === undefined) delete process.env[name]; else process.env[name] = saved[name];
  }
});
