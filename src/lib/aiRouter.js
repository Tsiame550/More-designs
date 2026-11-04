/**
 * aiRouter.js — Multi-provider AI for More.
 * Order: Gemini → Cloudflare. Groq is opt-in for accounts with adequate quota.
 */
'use strict';

const cloudflareAi = require('./cloudflareAi');

const GEMINI_MODEL = process.env.GEMINI_AI_MODEL || 'gemini-3.8-flash';
const GROQ_MODEL = process.env.GROQ_AI_MODEL || 'qwen/qwen3.8-27b';
const unavailableUntil = new Map();
const failureReasons = new Map();
/** Compute failure summary. */
function failureSummary(name, error) {
  const message = String(error.message || "");
  const reason = /billing|credit|payment|balance|spend limit/i.test(message) ? "billing or credit limit"
    : error.status === 429 || error.code === "AI_QUOTA" ? "quota or rate limit"
    : error.code === "AI_TIMEOUT" ? "request timed out"
    : /high demand|overload/i.test(message) ? "high demand" : "temporarily unavailable";
  return name + ": " + reason;
}
/** Compute unavailable error. Returns result. */
function unavailableError(error, failures) {
  const result = Object.assign(new Error("AI could not complete this request. " + [...new Set(failures)].join("; ") + ". Your design is unchanged. Check provider billing/quota if listed, or retry shortly."), { status: error?.status || 503, code: error?.code || "AI_UNAVAILABLE" });
  return result;
}
/** Compute duration. Returns the value selected by the condition. */
function duration(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** Run with deadline. Returns the result of Promise.race. */
async function withDeadline(run, ms) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise(/** Connect completion and rejection for the with deadline promise. */ (_, reject) => {
    timer = setTimeout(/** Defer Error and controller.abort until this scheduled callback. */ () => {
      const error = Object.assign(new Error('AI provider timed out. Please try again shortly.'), { status: 504, code: 'AI_TIMEOUT' });
      controller.abort(error);
      reject(error);
    }, ms);
  });
  try { return await Promise.race([run(controller.signal), timeout]); }
  finally { clearTimeout(timer); }
}

// Retry only explicit, short rate-limit windows, never billing or oversized requests.
/** Retry delay. Returns the value selected by the condition. */
function retryDelay(upstream, message) {
  if (/expected output tokens exceed|requested.*exceed|insufficient|payment required|credit balance/i.test(message)) return null;
  const header = upstream.headers?.get?.('retry-after');
  if (header) {
    const seconds = Number(header);
    const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
    if (Number.isFinite(ms) && ms >= 0) return ms + 100;
  }
  const match = /try again in\s+([\d.]+)\s*(ms|s|seconds?|minutes?|m)\b/i.exec(message);
  return match ? Number(match[1]) * (/^m(?!s)/i.test(match[2]) ? 60000 : match[2] === 'ms' ? 1 : 1000) + 100 : null;
}

/** Compute gemini configured. */
function geminiConfigured() {
  return !!String(process.env.GEMINI_API_KEY || '').trim();
}

/** Compute groq configured. */
function groqConfigured() {
  return process.env.AI_ENABLE_GROQ === '1' && !!String(process.env.GROQ_API_KEY || '').trim();
}

/** Compute configured. */
function configured() {
  return geminiConfigured() || groqConfigured() || cloudflareAi.configured();
}

/** Compute active provider. */
function activeProvider() {
  if (geminiConfigured()) return 'gemini';
  if (cloudflareAi.configured()) return 'cloudflare';
  if (groqConfigured()) return 'groq';
  return '';
}

/** Compute text model. */
function textModel() {
  if (geminiConfigured()) return GEMINI_MODEL;
  if (cloudflareAi.configured()) return cloudflareAi.TEXT_MODEL;
  if (groqConfigured()) return GROQ_MODEL;
  return null;
}

/** Compute missing config error. */
function missingConfigError() {
  return 'AI is not configured. Set GEMINI_API_KEY, or CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN. Groq is disabled by default; existing Groq keys alone no longer enable AI.';
}

/** Compute provider chain. Returns chain. */
function providerChain(needsVision) {
  const chain = [];
  if (geminiConfigured()) chain.push('gemini');
  // Groq text is fast; skip for vision (no reliable free vision path here).
  if (cloudflareAi.configured()) chain.push('cloudflare');
  if (groqConfigured() && !needsVision) chain.push('groq');
  return chain;
}

/** Check whether retryable. Returns the result of test. */
function isRetryable(err) {
  if (!err) return false;
  if (err.status === 401 || err.status === 403) return false;
  const msg = String(err.message || '');
  // Retired / unknown model → try next provider in the chain.
  if (/no longer available|not found|not supported|is not available/i.test(msg)) return true;
  if (err.status === 400) return false;
  if (err.code === 'AI_QUOTA' || err.status === 429) return true;
  if (err.status >= 500 || err.status === 504) return true;
  return /fetch failed|timeout|ECONNRESET|socket|overloaded|unavailable/i.test(msg);
}

/** Map open ai messages. Returns the result of cloudflareAi.mapMessages. */
function mapOpenAiMessages(system, messages) {
  return cloudflareAi.mapMessages(system, messages);
}

/** Compute text from open ai. */
function textFromOpenAi(data) {
  return cloudflareAi.textFromResult(data) || cloudflareAi.textFromResult((data && data.choices && data.choices[0] && data.choices[0].message) || {});
}

/** Convert More message shape → Gemini contents (+ optional system_instruction). */
function mapGemini(system, messages) {
  const contents = [];
  let sawImage = false;
  (messages || []).forEach(/** Collect this entry in parts and contents. */ function (message) {
    if (!message) return;
    const role = message.role === 'assistant' ? 'model' : 'user';
    const parts = [];
    if (typeof message.content === 'string') {
      parts.push({ text: message.content });
    } else if (Array.isArray(message.content)) {
      message.content.forEach(/** Update sawImage from message.content. */ function (part) {
        if (!part) return;
        if (part.type === 'text' || typeof part.text === 'string') {
          parts.push({ text: String(part.text || '') });
        }
        const data = part.source && part.source.data;
        if (part.type === 'image' && data) {
          sawImage = true;
          parts.push({
            inline_data: {
              mime_type: (part.source && part.source.media_type) || 'image/png',
              data: data,
            },
          });
        }
      });
    }
    if (parts.length) contents.push({ role: role, parts: parts });
  });
  // Gemini wants alternating user/model; merge consecutive same roles.
  const merged = [];
  contents.forEach(/** Update last.parts from contents. */ function (row) {
    const last = merged[merged.length - 1];
    if (last && last.role === row.role) {
      last.parts = last.parts.concat(row.parts);
    } else {
      merged.push({ role: row.role, parts: row.parts.slice() });
    }
  });
  if (merged.length && merged[0].role !== 'user') {
    merged.unshift({ role: 'user', parts: [{ text: 'Continue.' }] });
  }
  return {
    sawImage: sawImage,
    body: {
      system_instruction: system ? { parts: [{ text: String(system) }] } : undefined,
      contents: merged,
      generationConfig: {},
    },
  };
}

/** Compute text from gemini. Returns the result of parts.map.filter.join.trim. */
function textFromGemini(data) {
  const cand = data && data.candidates && data.candidates[0];
  const parts = cand && cand.content && cand.content.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map(/** Select p.text or build the formatted text. */ function (p) { return p && p.text ? p.text : ''; }).filter(Boolean).join('\n').trim();
}

/** Complete gemini. Returns an object containing text, model, provider, finish_reason. Performs a network request. */
async function completeGemini(opts) {
  const key = String(process.env.GEMINI_API_KEY || '').trim();
  const mapped = mapGemini(opts.system, opts.messages);
  if (!mapped.body.contents.length) {
    const err = new Error('messages array is required');
    err.status = 400;
    throw err;
  }
  // Freeform multi-page design JSON needs headroom beyond the old 4k copy-kit replies.
  const max = Math.min(Number(opts.max_tokens) || 2048, mapped.sawImage ? 8192 : 8192);
  // gemini-3.x spends output budget on "thoughts" unless thinking is disabled.
  mapped.body.generationConfig = {
    maxOutputTokens: max,
    ...(opts.response_format?.type==='json_object'?{responseMimeType:'application/json'}:{}),
    thinkingConfig: { thinkingBudget: 0 },
  };
  if (!mapped.body.system_instruction) delete mapped.body.system_instruction;
  const model = GEMINI_MODEL;
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/'
    + encodeURIComponent(model) + ':generateContent';
  const upstream = await fetch(url, {
    signal: opts.signal,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: JSON.stringify(mapped.body),
  });
  const data = await upstream.json().catch(/** Handle a rejected complete gemini operation. */ function () { return {}; });
  if (!upstream.ok) {
    const msg = (data.error && data.error.message) || ('Gemini error ' + upstream.status);
    const err = new Error(msg);
    err.status = upstream.status === 429 ? 429 : (upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502);
    if (upstream.status === 429) { err.code = 'AI_QUOTA'; err.retryAfterMs = retryDelay(upstream, msg); }
    throw err;
  }
  const text = textFromGemini(data);
  if (!text) {
    const blocked = data.promptFeedback && data.promptFeedback.blockReason;
    const err = new Error(blocked ? ('Gemini blocked the request (' + blocked + ')') : 'Gemini returned an empty reply');
    err.status = 502;
    throw err;
  }
  return { text: text, model: model, provider: 'gemini', finish_reason: data.candidates && data.candidates[0] && data.candidates[0].finishReason };
}

/** Complete groq. Returns an object containing text, model, provider, finish_reason. Performs a network request. */
async function completeGroq(opts) {
  const key = String(process.env.GROQ_API_KEY || '').trim();
  const maxTokens = Math.max(1, Math.floor(Math.min(Number(opts.max_tokens) || 2048, duration('GROQ_MAX_OUTPUT_TOKENS', 900), 8192)));
  const compact = '\nResponse budget: '+maxTokens+' tokens. Return a concise, COMPLETE response. For JSON tool plans use compact JSON, omit defaults and explanatory prose, and use a small number of essential elements. Never truncate a plan.';
  const mapped = mapOpenAiMessages((opts.system || '') + compact, opts.messages);
  if (!mapped.messages.length) {
    const err = new Error('messages array is required');
    err.status = 400;
    throw err;
  }
  if (mapped.sawImage) {
    const err = new Error('Groq text path does not handle images');
    err.status = 400;
    throw err;
  }
  const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    signal: opts.signal,
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: mapped.messages,
      max_tokens: maxTokens,
      ...(opts.response_format?.type==='json_object'?{response_format:{type:'json_object'}}:{}),
      temperature: 0.7,
    }),
  });
  const data = await upstream.json().catch(/** Handle a rejected complete groq operation. */ function () { return {}; });
  if (!upstream.ok) {
    const msg = (data.error && data.error.message) || ('Groq error ' + upstream.status);
    const err = new Error(msg);
    err.status = upstream.status === 429 ? 429 : (upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502);
    if (upstream.status === 429) { err.code = 'AI_QUOTA'; err.retryAfterMs = retryDelay(upstream, msg); }
    throw err;
  }
  const text = String(textFromOpenAi(data) || '').trim();
  if (!text) {
    const err = new Error('Groq returned an empty reply');
    err.status = 502;
    throw err;
  }
  return { text: text, model: GROQ_MODEL, provider: 'groq', finish_reason: data.choices && data.choices[0] && data.choices[0].finish_reason };
}

/** Complete now. Returns the result of withDeadline. */
async function completeNow(opts, deadline) {
  opts = opts || {};
  const mapped = mapOpenAiMessages(opts.system, opts.messages);
  const chain = providerChain(mapped.sawImage);
  if (!chain.length) {
    const err = new Error(missingConfigError());
    err.status = 503;
    throw err;
  }
  let lastErr = null;
  const failures = [];
  const retried = new Set();
  for (let i = 0; i < chain.length; i++) {
    const name = chain[i];
    if ((unavailableUntil.get(name) || 0) > Date.now()) { failures.push(failureReasons.get(name) || name + ": cooling down"); continue; }
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    try {
      return await withDeadline(/** Complete withDeadline; complete the supplied value. */ signal => {
        const request = { ...opts, signal };
        if (name === 'gemini') return completeGemini(request);
        if (name === 'groq') return completeGroq(request);
        return cloudflareAi.complete(request);
      }, Math.min(remaining, duration('AI_PROVIDER_TIMEOUT_MS', 15000)));
    } catch (err) {
      lastErr = err;
      if (!isRetryable(err)) throw err;
      const delay = err.retryAfterMs;
      if (err.status === 429 && delay != null && !retried.has(name) && delay <= duration('AI_RATE_LIMIT_MAX_WAIT_MS', 10000) && Date.now() + delay + 1000 < deadline) {
        retried.add(name);
        unavailableUntil.set(name, Date.now() + delay);
        console.warn('[aiRouter] ' + name + ' rate-limited; waiting ' + Math.ceil(delay / 1000) + 's before one retry');
        await new Promise(/** Connect completion and rejection for the complete now promise. */ resolve => setTimeout(resolve, delay));
        i--; continue;
      }

      const summary = failureSummary(name, err); failures.push(summary); failureReasons.set(name, summary);
      if (isRetryable(err)) unavailableUntil.set(name, Date.now() + duration('AI_PROVIDER_COOLDOWN_MS', 60000));
      const more = i < chain.length - 1 && isRetryable(err);
      if (!more) throw unavailableError(err, failures);
      console.warn('[aiRouter] ' + name + ' failed (' + (err.message || err.status) + '), trying next…');
    }
  }
  throw unavailableError(lastErr, failures);
}

// One in-flight text/design request per server process, bounded by its original deadline.
let queue = Promise.resolve();
let queued = 0;
/** Complete opts. Returns result. */
function complete(opts) {
  if (queued >= 8) return Promise.reject(Object.assign(new Error('AI has several requests waiting. Please try again shortly.'), {status:429,code:'AI_QUEUE_FULL'}));
  const deadline = Date.now() + duration('AI_REQUEST_TIMEOUT_MS', 45000);
  queued++;
  const result = queue.then(/** Complete now. */ () => {
    if (Date.now() >= deadline) throw Object.assign(new Error('AI request expired while waiting. Please try again shortly.'), {status:504,code:'AI_TIMEOUT'});
    return completeNow(opts, deadline);
  });
  queue = result.catch(/** Ignore this rejected optional operation. */ () => {}).finally(/** Finish the complete operation; reset queued. */ () => { queued--; });
  return result;
}

/** Generate image. Returns the result of cloudflareAi.generateImage. */
async function generateImage(opts) {
  if (!cloudflareAi.configured()) {
    const err = new Error('Image generation needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (FLUX). Prefer More Library photos when possible.');
    err.status = 503;
    throw err;
  }
  return cloudflareAi.generateImage(opts);
}

module.exports = {
  GEMINI_MODEL: GEMINI_MODEL,
  GROQ_MODEL: GROQ_MODEL,
  configured: configured,
  activeProvider: activeProvider,
  textModel: textModel,
  missingConfigError: missingConfigError,
  providerChain: providerChain,
  geminiConfigured: geminiConfigured,
  groqConfigured: groqConfigured,
  complete: complete,
  generateImage: generateImage,
  mapGemini: mapGemini,
  textFromGemini: textFromGemini,
};
