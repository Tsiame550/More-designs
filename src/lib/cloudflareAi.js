/**
 * cloudflareAi.js — Workers AI proxy for the free daily neuron allowance.
 * The account token stays on the server. Clients keep calling /ai/messages.
 */
'use strict';

const TEXT_MODEL = process.env.CLOUDFLARE_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct';
const VISION_MODEL = process.env.CLOUDFLARE_AI_VISION_MODEL || '@cf/meta/llama-3.2-11b-vision-instruct';
const IMAGE_MODEL = process.env.CLOUDFLARE_AI_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';

/** Compute configured. */
function configured() {
  return !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
}

/** Compute active provider. Returns the value selected by the condition. */
function activeProvider() {
  return configured() ? 'cloudflare' : '';
}

/** Compute missing config error. */
function missingConfigError() {
  return 'AI is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN for the free Workers AI plan.';
}

/** Client messages → Workers AI chat messages. Image parts stay base64 data URLs. */
function mapMessages(system, messages) {
  const out = [];
  let sawImage = false;
  if (system) out.push({ role: 'system', content: String(system) });
  (messages || []).forEach(/** Collect this entry in out. */ function (message) {
    if (!message) return;
    const role = message.role === 'assistant' ? 'assistant' : 'user';
    if (typeof message.content === 'string') {
      out.push({ role: role, content: message.content });
      return;
    }
    if (!Array.isArray(message.content)) return;
    const parts = [];
    message.content.forEach(/** Update sawImage from message.content. */ function (part) {
      if (!part) return;
      if (part.type === 'text' || typeof part.text === 'string') {
        parts.push({ type: 'text', text: String(part.text || '') });
      }
      const data = part.source && part.source.data;
      if (part.type === 'image' && data) {
        sawImage = true;
        const mime = (part.source && part.source.media_type) || 'image/png';
        parts.push({
          type: 'image_url',
          image_url: { url: 'data:' + mime + ';base64,' + data },
        });
      }
    });
    if (parts.length) out.push({ role: role, content: parts });
  });
  return { messages: out, sawImage: sawImage };
}

/** Compute text from content. Returns the result of content.map.filter.join. */
function textFromContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map(/** Build the formatted text. */ function (part) {
    if (!part) return '';
    if (typeof part === 'string') return part;
    if (typeof part.text === 'string') return part.text;
    if (typeof part.content === 'string') return part.content;
    return '';
  }).filter(Boolean).join('\n');
}

/** Compute text from result. */
function textFromResult(result) {
  if (!result) return '';
  if (typeof result === 'string') return result;
  if (typeof result.response === 'string') return result.response;
  if (result.response && typeof result.response === 'object') return JSON.stringify(result.response);
  if (typeof result.description === 'string') return result.description;
  const nested = textFromContent(result.content);
  if (nested) return nested;
  const choice = result.choices && result.choices[0] && result.choices[0].message;
  if (choice) {
    const fromChoice = textFromContent(choice.content);
    if (fromChoice) return fromChoice;
  }
  return '';
}

/** Clamp n and min and max and fallback. Returns the result of Math.max. */
function clamp(n, min, max, fallback) {
  const v = Number(n);
  if (!isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, Math.round(v)));
}

/** Check whether model agreement. Returns the result of test. */
function needsModelAgreement(message) {
  return /model agreement|submit the prompt ['"]agree['"]/i.test(String(message || ''));
}

const agreementSent = Object.create(null);

/** Reset agreement. */
function resetAgreement() {
  Object.keys(agreementSent).forEach(/** Visit each entry while preparing reset agreement. */ function (key) { delete agreementSent[key]; });
}

/** Compute error message. */
function errorMessage(data, status) {
  const first = data && data.errors && data.errors[0] && data.errors[0].message;
  return first || ('Cloudflare AI error ' + status);
}

/** Compute post model. Returns an object containing ok, status, data, message. Performs a network request. */
async function postModel(model, input, signal) {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const url = 'https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(account) + '/ai/run/' + model;
  const upstream = await fetch(url, {
    signal,
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
  const data = await upstream.json().catch(/** Handle a rejected post model operation. */ function () { return {}; });
  return { ok: upstream.ok && data.success !== false, status: upstream.status, data: data, message: errorMessage(data, upstream.status) };
}

/** Compute throw from. */
function throwFrom(posted) {
  if (/timeout/i.test(posted.message || '')) {
    const timed = new Error('The vision model timed out. Try the screenshot again.');
    timed.status = 504;
    timed.timeout = true;
    throw timed;
  }
  if (/daily free allocation|neurons/i.test(posted.message || '')) {
    const quota = new Error('Cloudflare’s free daily AI allowance is used up. It resets at 00:00 UTC, or upgrade to Workers Paid.');
    quota.status = 429;
    quota.code = 'AI_QUOTA';
    throw quota;
  }
  const err = new Error(needsModelAgreement(posted.message)
    ? 'The vision model license could not be accepted. Try the screenshot again.'
    : posted.message);
  err.status = posted.status >= 400 && posted.status < 500 ? posted.status : 502;
  err.agreement = needsModelAgreement(posted.message);
  throw err;
}

/** Llama vision requires one { prompt: "agree" } call before it will read images. */
async function acceptModelAgreement(model, signal) {
  if (agreementSent[model]) return agreementSent[model];
  agreementSent[model] = postModel(model, { prompt: 'agree' }, signal).then(/** Continue the accept model agreement workflow after completion. */ function (posted) {
    if (!posted.ok) {
      delete agreementSent[model];
      throwFrom(posted);
    }
  }).catch(/** Handle a rejected accept model agreement operation. */ function (err) {
    delete agreementSent[model];
    throw err;
  });
  return agreementSent[model];
}

/** Compute run. */
async function run(model, input, signal) {
  let posted = await postModel(model, input, signal);
  if (!posted.ok && needsModelAgreement(posted.message) && !(input && input.prompt === 'agree')) {
    delete agreementSent[model];
    await acceptModelAgreement(model, signal);
    posted = await postModel(model, input, signal);
  }
  if (!posted.ok) throwFrom(posted);
  return (posted.data && posted.data.result) || {};
}

/** Complete opts. Returns an object containing text, model, provider, finish_reason. */
async function complete(opts) {
  opts = opts || {};
  const mapped = mapMessages(opts.system, opts.messages);
  if (!mapped.messages.length) {
    const err = new Error('messages array is required');
    err.status = 400;
    throw err;
  }
  const model = mapped.sawImage ? VISION_MODEL : TEXT_MODEL;
  if (mapped.sawImage) await acceptModelAgreement(model, opts.signal);
  const input = {
    messages: mapped.messages,
    ...(opts.response_format?.type==='json_object'?{response_format:{type:'json_object'}}:{}),
    max_tokens: Math.min(Number(opts.max_tokens) || 2048, mapped.sawImage ? 8192 : 4096),
  };
  let result = await run(model, input, opts.signal);
  let text = textFromResult(result).trim();
  if (mapped.sawImage && needsModelAgreement(text)) {
    delete agreementSent[model];
    await acceptModelAgreement(model, opts.signal);
    result = await run(model, input, opts.signal);
    text = textFromResult(result).trim();
  }
  if(!text)throw Object.assign(new Error('Cloudflare returned an empty response.'),{status:502});
  return { text: text, model: model, provider: 'cloudflare', finish_reason: result.finish_reason || result.choices?.[0]?.finish_reason || (result.truncated ? 'length' : undefined) };
}

/** Generate image. Returns an object containing image, mime, model, provider. */
async function generateImage(opts) {
  opts = opts || {};
  const prompt = String(opts.prompt || '').trim();
  if (!prompt) {
    const err = new Error('prompt is required');
    err.status = 400;
    throw err;
  }
  // flux-1-schnell accepts only prompt + steps; extra keys are rejected.
  const input = { prompt: prompt.slice(0, 2000), steps: clamp(opts.steps, 1, 8, 4) };
  let result;
  for (let attempt = 0; ; attempt++) {
    try {
      result = await run(IMAGE_MODEL, input);
      break;
    } catch (err) {
      const transient = !err.status || err.status === 502 || /fetch failed|timeout|ECONNRESET|socket/i.test(err.message || '');
      if (!transient || attempt >= 2) throw err;
      await new Promise(/** Connect completion and rejection for the generate image promise. */ function (r) { setTimeout(r, 800 * (attempt + 1)); });
    }
  }
  const image = typeof result.image === 'string' ? result.image : '';
  if (image.length < 32) {
    const err = new Error('Cloudflare did not return an image');
    err.status = 502;
    throw err;
  }
  return { image: image, mime: 'image/jpeg', model: IMAGE_MODEL, provider: 'cloudflare' };
}

module.exports = {
  TEXT_MODEL: TEXT_MODEL,
  VISION_MODEL: VISION_MODEL,
  IMAGE_MODEL: IMAGE_MODEL,
  configured: configured,
  activeProvider: activeProvider,
  missingConfigError: missingConfigError,
  mapMessages: mapMessages,
  textFromResult: textFromResult,
  needsModelAgreement: needsModelAgreement,
  resetAgreement: resetAgreement,
  complete: complete,
  generateImage: generateImage,
};
