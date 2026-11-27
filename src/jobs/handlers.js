/**
 * Job handlers registry (Phase D).
 */

'use strict';

const path = require('path');
const fs = require('fs');
const os = require('os');
const db = require('../lib/db');
const { readCanvas } = require('../lib/canvas');
const { unwrapStudioDoc } = require('../lib/studioCanvas');
const {
  buildDocumentHtml,
  buildPrintDocumentHtml,
} = require('../lib/studioExport');
const { renderPdf } = require('../lib/studioPdfRender');
const {outsideOptions}=require('../lib/studioExportBounds');
const objectStorage = require('../lib/objectStorage');
const { executeDeploy } = require('../lib/deployEngine');
const { publishZip } = require('../lib/moreHost');

/** Compute public base. Returns the result of replace. */
function publicBase() {
  return (process.env.MAGIC_LINK_BASE_URL || process.env.ASSET_BASE_URL || 'http://localhost:3001')
    .replace(/\/$/, '');
}

/** Handle studio pdf. Returns an object containing url, key, filename, content_type. Accesses database state. */
async function handleStudioPdf(job) {
  const payload = job.payload || {};
  const fileId = job.file_id || payload.fileId;
  if (!fileId) throw new Error('file_id required');

  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
  if (!file) throw new Error('File not found');

  const raw = await readCanvas(file.id);
  let doc = unwrapStudioDoc(raw);
  if (!doc) throw new Error('Not a Studio document');
  if (Array.isArray(payload.pageIds)) { doc = Object.assign({}, doc, { pages: doc.pages.filter(/** Check membership in payload.page ids. */ page => payload.pageIds.includes(page.id)) }); if (!doc.pages.length) throw new Error('Selected pages no longer exist'); }

  const marks = !!payload.marks;
  const impose = payload.impose === '2up' || payload.impose === 'booklet' ? payload.impose : '';
  const preset = payload.preset || (doc.printExport && doc.printExport.preset) || '';
  const subset = payload.subset !== false && payload.subset !== '0';
  const bleed = payload.bleed != null ? payload.bleed : doc.bleedSize != null ? doc.bleedSize : 9;
  const creep = Math.max(0, Number(payload.creep) || (doc.pressPackage && doc.pressPackage.creep) || 0);
  const pdfx = payload.pdfx === '1a' || payload.pdfx === '4' ? payload.pdfx : '';
  const base = publicBase();
  const outside=outsideOptions(payload);if(outside.outside&&(marks||impose||pdfx))throw Error('Expanded artwork cannot be combined with crop marks or imposition.');
  const exportOpts = { bleed, preset, subset, impose, creep };
  const html = !outside.outside&&(marks || impose || preset)
    ? buildPrintDocumentHtml(doc, file.name, base, Object.assign({ marks }, exportOpts))
    : buildDocumentHtml(doc, file.name, base);

  const pdf = await renderPdf(html, doc, {
    ...outside,
    marks: marks || !!impose,
    bleed,
    impose,
    pdfx: outside.outside?false:pdfx || undefined,
    forcePdfx: !!pdfx,
    title: file.name,
  });
  if (!pdf) throw new Error('PDF engine unavailable (install Playwright chromium)');

  const suffix = outside.outside?'-full-artwork':pdfx ? '-pdfx' + pdfx : (impose ? '-' + impose : (marks ? '-print' : ''));
  const filename = (file.name || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + suffix + '.pdf';
  const key = `jobs/${job.id}/${filename}`;
  const stored = await objectStorage.putBuffer(pdf, key, 'application/pdf');

  return {
    url: stored.url,
    key: stored.key,
    filename,
    content_type: 'application/pdf',
  };
}

/** Handle deploy provider. Returns an object containing url, deploy_id, message, provider. Accesses filesystem data. */
async function handleDeployProvider(job) {
  const payload = job.payload || {};
  const provider = payload.provider;
  const zipKey = payload.zipKey;
  const format = payload.format || 'html';
  if (!provider) throw new Error('provider required');
  if (!zipKey) throw new Error('zipKey required');
  if (!job.user_id) throw new Error('user_id required');

  await require('../lib/designPublishingPolicy').assertHostedToolFile(job.user_id,job.file_id||payload.fileId);
  const tmp = path.join(os.tmpdir(), `more-job-${job.id}.zip`);
  try {
    await objectStorage.getToFile(zipKey, tmp);
    const result = await executeDeploy(job.user_id, provider, tmp, format,{fileId:job.file_id||payload.fileId});
    return {
      url: result.url,
      deploy_id: result.id,
      message: result.message,
      provider,
    };
  } finally {
    try { fs.unlinkSync(tmp); } catch (_) { /* ignore */ }
    try { await objectStorage.remove(zipKey); } catch (_) { /* ignore */ }
  }
}

/** Handle deploymore. Returns an object containing url, deploy_id, slug, provider. Accesses database state and accesses filesystem data. */
async function handleDeploymore(job) {
  const payload = job.payload || {};
  const zipKey = payload.zipKey;
  if (!zipKey) throw new Error('zipKey required');
  if (!job.user_id) throw new Error('user_id required');

  await require('../lib/designPublishingPolicy').assertHostedToolFile(job.user_id,job.file_id||payload.fileId);
  const tmp = path.join(os.tmpdir(), `more-job-${job.id}.zip`);
  try {
    await objectStorage.getToFile(zipKey, tmp);
    let title = payload.title || 'design';
    if (payload.fileId) {
      const file = await db.get(
        `SELECT name FROM files WHERE id = ? AND owner_id = ?`,
        [payload.fileId, job.user_id]
      );
      if (file?.name) title = file.name;
    }
    const result = await publishZip(job.user_id, tmp, {
      fileId: payload.fileId || null,
      title,baseReleaseId:payload.baseReleaseId,sourceRevision:payload.sourceRevision,label:payload.label,
    });
    return {
      url: result.url,
      deploy_id: result.id,
      slug: result.slug,release_id:result.release_id,version:result.version,
      provider: 'more',
    };
  } finally {
    try { fs.unlinkSync(tmp); } catch (_) { /* ignore */ }
    try { await objectStorage.remove(zipKey); } catch (_) { /* ignore */ }
  }
}

const { execute: executeFlow } = require('../lib/flowAutomations');

const HANDLERS = {
  'flow.run': executeFlow,
  'studio.pdf': handleStudioPdf,
  'deploy.provider': handleDeployProvider,
  'deploy.more': handleDeploymore,
};

/** Compute run handler. Returns the result of fn. */
async function runHandler(job) {
  const fn = HANDLERS[job.type];
  if (!fn) throw new Error(`Unknown job type: ${job.type}`);
  return fn(job);
}

module.exports = {
  HANDLERS,
  runHandler,
  handleStudioPdf,
  handleDeployProvider,
  handleDeploymore,
};
