'use strict';
const crypto = require('node:crypto');
const timing = require('../../js/webworks-assistant-timing');
const secret = crypto.createHmac('sha256', process.env.WEBWORKS_ASSET_SIGNING_KEY || process.env.JWT_SECRET || crypto.randomBytes(32)).update('webworks-asset-receipts-v1').digest();
const text = (value, max = 300) => String(value || '').slice(0, max);
const link = value => { try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href.slice(0, 2000) : ''; } catch (_) { return ''; } };
const signature = (record, owner) => crypto.createHmac('sha256', secret).update(JSON.stringify([String(owner || ''), record])).digest('hex');

function issue(record, owner) {
  const data = { ...record, issuedAt: Date.now() };
  return { ...data, proof: signature(data, owner) };
}
function verify(catalog, owner) {
  if (!Array.isArray(catalog) || catalog.length > 24 || JSON.stringify(catalog).length > 80000) throw Error('The image catalog is too large or incomplete.');
  return catalog.map(record => {
    const { proof, ...data } = record || {};
    const expected = signature(data, owner);
    if (typeof proof !== 'string' || !/^[a-f0-9]{64}$/.test(proof) || !crypto.timingSafeEqual(Buffer.from(proof), Buffer.from(expected)) || !Number.isFinite(data.issuedAt) || Date.now() - data.issuedAt > 3600000 || data.issuedAt > Date.now() + 1000) throw Error('The image search results expired. Send a fresh request.');
    return record;
  });
}
function localCatalog(context) {
  return (context.assets || []).slice(0, 40).filter(row => typeof row.id === 'string' && /^[\w-]{1,100}$/.test(row.id)).map(row => ({ id: 'local:' + row.id, name: text(row.name, 160), width: row.width, height: row.height, kind: 'upload' }));
}
function validate(plan, catalog, context) {
  const available = new Set([...catalog, ...localCatalog(context)].map(row => row.id));
  const used=new Set();
  function imageProps(props, type) {
    if (!props) return;
    if (props.assetId && !available.has(props.assetId)) throw Error('Use an image assetId returned by search_assets or the current upload inventory.');
    if(props.assetId)used.add(props.assetId);
    if (type === 'image' && !props.assetId) throw Error('New images require a returned assetId.');
  }
  function layer(raw) { imageProps(raw.props, raw.type); (raw.children || []).forEach(layer); }
  for (const step of plan.operation === 'batch' ? plan.steps : [plan]) {
    (step.updates || []).forEach(update => imageProps(update.props));
    (step.elements || []).forEach(layer);
  }
  if(used.size>6)throw Error('Use at most six distinct images in one proposal.');
}
async function search(tool, context, owner, signal) {
  signal?.throwIfAborted();
  const controller = new AbortController(), cancel = () => controller.abort(signal.reason);
  signal?.addEventListener('abort',cancel,{once:true});
  const timeout=Object.assign(Error('Image search took too long. Retry the images for this draft.'),{status:503,code:'IMAGE_SEARCH_TIMEOUT',stage:'image-search',retryable:true});
  const timer = setTimeout(()=>controller.abort(timeout),timing.assetSearch);
  let rejectAborted;
  const aborted = new Promise((_,reject)=>{rejectAborted=()=>reject(controller.signal.reason);controller.signal.addEventListener('abort',rejectAborted,{once:true});});
  try {return await Promise.race([lookup(tool,context,owner,controller.signal),aborted]);}
  catch(error) {
    signal?.throwIfAborted();
    if(error===timeout)throw error;
    if(error.photoSources)throw Object.assign(Error(error.message),{status:503,code:'IMAGE_SEARCH_UNAVAILABLE',stage:'image-search',retryable:error.retryable===true,photoSources:error.photoSources});
    if(['AbortError','TimeoutError'].includes(error.name) || error.retryable || [429,502,503,504].includes(error.status) || error instanceof TypeError || ['ECONNRESET','ETIMEDOUT','UND_ERR_SOCKET','UND_ERR_CONNECT_TIMEOUT'].includes(error.cause?.code))throw Object.assign(Error('The image source could not finish the search. Retry the images for this draft.'),{status:503,code:'IMAGE_SEARCH_UNAVAILABLE',stage:'image-search',retryable:true});
    throw error;
  }
  finally {clearTimeout(timer);signal?.removeEventListener('abort',cancel);controller.signal.removeEventListener('abort',rejectAborted);controller.abort();}
}
async function lookup(tool, context, owner, signal) {
  if (!tool || tool.name !== 'search_assets' || !['photos', 'logos', 'uploads'].includes(tool.source) || typeof tool.query !== 'string' || !tool.query.trim() || tool.query.length > 120 || (tool.presentation !== undefined && !['context','choices'].includes(tool.presentation)) || Object.keys(tool).some(key => !['name', 'source', 'query', 'presentation'].includes(key))) throw Error('Use search_assets with source photos, logos or uploads, a short subject query, and optional presentation context or choices.');
  signal?.throwIfAborted();
  const query = tool.query.trim();
  if (tool.source === 'uploads') {
    let owned = [];
    if (owner) {
      const rows = await require('./db').all("SELECT id, name, filename FROM assets WHERE owner_id = ? AND mime_type LIKE 'image/%' AND LOWER(name) LIKE ? ORDER BY created_at DESC LIMIT 8", [owner, '%' + query.toLowerCase().replace(/[\%_]/g, '') + '%']);
      owned = rows.map(row => issue({ id: 'upload:' + row.id, name: text(row.name, 160), src: '/assets/'+encodeURIComponent(row.id)+'/file', kind: 'upload', credit: 'Your upload', sourceUrl: '', license: '', licenseUrl: '', width: 0, height: 0 }, owner));
    }
    const local = localCatalog(context).filter(row => row.name.toLowerCase().includes(query.toLowerCase()));
    signal?.throwIfAborted();
    return { records: owned, results: [...owned, ...local].slice(0, 8) };
  }
  const found = await require('./mediaLibrary').items({ category: tool.source, q: query, page: 1, limit: 8, provider:process.env.PIXABAY_API_KEY?'pixabay':undefined, signal });
  signal?.throwIfAborted();
  const records = found.items.slice(0, 8).map(row => issue({
    id: 'media:' + tool.source + ':' + row.id, name: text(row.name, 160), src: row.src,
    width: row.width, height: row.height, kind: tool.source === 'logos' ? 'logo' : 'photo',
    credit: text(row.credit), sourceUrl: link(row.meta?.sourceUrl) || (tool.source === 'logos' ? 'https://simpleicons.org/?q=' + encodeURIComponent(row.id) : ''),
    license: text(row.meta?.license, 80), licenseUrl: link(row.meta?.licenseUrl), attribution: text(row.meta?.attribution, 1500),
  }, owner));
  return { records, results: records };
}
function metadata(records) { return records.map(({ src, proof, issuedAt, ...row }) => row); }
function choicesMessage(tool, result, failed) {
  const source = {photos:'the stock photo library',logos:'the brand logo library',uploads:'your uploads'}[tool?.source] || 'the image library';
  const query = text(tool?.query,120).trim();
  const description = source + (query ? ' for “'+query+'”' : '');
  if(failed)return 'Search in '+description+' could not complete. Try again or use an uploaded image. Your design is unchanged.';
  if(result.results.length)return 'Results from '+description+'. Choose an image to preview it in your design.';
  return 'No matches in '+description+'. Try fewer or broader search terms, or use an uploaded image. Your design is unchanged.';
}
module.exports = { search, verify, validate, localCatalog, metadata, choicesMessage };
