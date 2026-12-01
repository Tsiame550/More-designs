/**
 * Studio export routes — preview HTML, PDF, EPUB
 */
'use strict';

const express = require('express');
const path = require('path');
const fs = require('fs');
const AdmZip = require('adm-zip');
const { requireAuth } = require('../middleware/auth');
const { readCanvas } = require('../lib/canvas');
const { unwrapStudioDoc } = require('../lib/studioCanvas');
const db = require('../lib/db');
const { buildDocumentHtml, buildPrintDocumentHtml, buildReaderDocumentHtml, buildEpubChapterHtml, buildStaticSiteFiles, esc } = require('../lib/studioExport');
const { renderPdf } = require('../lib/studioPdfRender');
const { launchStudioBrowser } = require('../lib/studioBrowser');
const { outsideOptions,expandExportPages } = require('../lib/studioExportBounds');
const { buildPressPackageZip, buildRipTicketServer } = require('../lib/studioPressPackage');
const jobsLib = require('../lib/jobs');
const { runJobById } = require('../jobs/runInline');

const router = express.Router({ mergeParams: true });

/** Resolve share. Returns an object containing share, file. Accesses database state. */
async function resolveShare(token) {
  const share = await db.get('SELECT * FROM shares WHERE token = ?', [token]);
  if (!share) return null;
  if (share.expires_at) {
    const expired = new Date(share.expires_at.replace(' ', 'T') + 'Z') < new Date();
    if (expired) return { expired: true };
  }
  const file = await db.get('SELECT * FROM files WHERE id = ?', [share.file_id]);
  if (!file || file.hidden || file.deleted_at) return null;
  return { share, file };
}

/** Read accessible file. Returns the value selected by the condition. Accesses database state. */
async function getAccessibleFile(userId, fileId) {
  const file = await db.get('SELECT * FROM files WHERE id = ?', [fileId]);
  if (!file || file.hidden) return null;
  if (file.owner_id === userId) return file;
  const team = await db.get(
    `SELECT 1 FROM team_files tf JOIN team_members tm ON tm.team_id = tf.team_id
     WHERE tf.file_id = ? AND tm.user_id = ?`,
    [fileId, userId]
  );
  return team ? file : null;
}

/** Resolve the API base URL used by this module’s requests. Returns the result of replace. */
function baseUrl(req) {
  return (process.env.MAGIC_LINK_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

/** Check whether studio. */
function isStudio(doc) {
  return !!unwrapStudioDoc(doc);
}

/** Compute epub css. */
function epubCss() {
  return 'body{font-family:Georgia,serif;line-height:1.65;color:#111;margin:1em}' +
    'h1{font-size:1.8rem;margin:1.2rem 0 .6rem}h2{font-size:1.2rem;color:#444}' +
    '.kicker,.meta{font-size:.85rem;color:#666;text-transform:uppercase;letter-spacing:.06em}' +
    'blockquote{border-left:3px solid #7B1FA2;margin:1rem 0;padding:.5rem 1rem;background:#f9fafb;font-style:italic}' +
    'figure{margin:1.5rem 0}figure img{max-width:100%;height:auto}' +
    '.chapter-title{font-size:1rem;color:#7B1FA2;text-transform:uppercase;letter-spacing:.1em;border-bottom:1px solid #ddd;padding-bottom:.5rem}';
}

/** Build epub zip. Returns an object containing buffer, filename. */
function buildEpubZip(doc, title, base) {
  const zip = new AdmZip();
  const safeTitle = (title || 'Edition').replace(/[^\w\s\-]/g, '').trim() || 'Edition';
  const chapters = (doc.pages || []).map(/** Build a result with name, html. */ function (p, i) {
    const pg = Object.assign({}, p);
    if (base && pg.blocks) {
      pg.blocks = pg.blocks.map(/** Reuse b. */ function (b) {
        if (b.type === 'image' && b.src && b.src.startsWith('/')) {
          return Object.assign({}, b, { src: base + b.src });
        }
        return b;
      });
    }
    return { name: 'chapter-' + String(i + 1).padStart(2, '0') + '.xhtml', html: buildEpubChapterHtml(pg, doc, i) };
  });

  zip.addFile('mimetype', Buffer.from('application/epub+zip', 'utf8'), '', 0o644);
  zip.addFile('META-INF/container.xml', Buffer.from(
    '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">' +
    '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>', 'utf8'
  ));
  zip.addFile('OEBPS/style.css', Buffer.from(epubCss(), 'utf8'));
  chapters.forEach(/** Apply zip.addFile and Buffer.from to this entry. */ function (c) { zip.addFile('OEBPS/' + c.name, Buffer.from(c.html, 'utf8')); });

  const manifest = chapters.map(/** Complete chapters.map. */ function (c, i) {
    return '<item id="ch' + i + '" href="' + c.name + '" media-type="application/xhtml+xml"/>';
  }).join('');
  const spine = chapters.map(/** Complete chapters.map. */ function (_, i) { return '<itemref idref="ch' + i + '"/>'; }).join('');
  const nav = chapters.map(/** Complete chapters.map; run esc. */ function (c, i) {
    return '<li><a href="' + c.name + '">' + esc((doc.pages[i] && doc.pages[i].name) || ('Page ' + (i + 1))) + '</a></li>';
  }).join('');

  zip.addFile('OEBPS/nav.xhtml', Buffer.from(
    '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Contents</title></head><body><nav epub:type="toc"><ol>' +
    nav + '</ol></nav></body></html>', 'utf8'
  ));

  zip.addFile('OEBPS/content.opf', Buffer.from(
    '<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">' +
    '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + esc(safeTitle) + '</dc:title>' +
    '<dc:language>en</dc:language><dc:identifier id="uid">urn:uuid:' + Date.now() + '</dc:identifier></metadata>' +
    '<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' +
    '<item id="css" href="style.css" media-type="text/css"/>' + manifest + '</manifest>' +
    '<spine><itemref idref="nav" linear="no"/>' + spine + '</spine></package>', 'utf8'
  ));

  return { buffer: zip.toBuffer(), filename: safeTitle.replace(/\s+/g, '-').toLowerCase() + '.epub' };
}

/** Build static site zip. Returns an object containing buffer, filename. */
function buildStaticSiteZip(doc, title, base, opts) {
  const files = buildStaticSiteFiles(doc, title, base, opts);
  const zip = new AdmZip();
  Object.keys(files).forEach(/** Apply zip.addFile and Buffer.from to this entry. */ function (name) {
    zip.addFile(name, Buffer.from(files[name], 'utf8'));
  });
  const safe = String(title || 'edition').replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'edition';
  return { buffer: zip.toBuffer(), filename: safe + '-site.zip' };
}

// Raster export for social sharing. All access checks match the PDF route.
/** Mark export bounds. */
function markExportBounds(res,outside){res.setHeader('X-Studio-Export-Bounds',outside?'expanded':'page');const headers=new Set(String(res.getHeader('Access-Control-Expose-Headers')||'').split(',').map(/** Trim the supplied value. */ s=>s.trim()).filter(Boolean));headers.add('X-Studio-Export-Bounds');headers.add('Content-Disposition');res.setHeader('Access-Control-Expose-Headers',[...headers].join(', '));}
/** Compute selected pages. Returns a derived array. */
function selectedPages(doc, query) {
  const ids = query.pages ? String(query.pages).split(',').filter(Boolean) : query.page ? [String(query.page)] : [];
  if (!ids.length) return doc.pages;
  if (ids.some(/** Exclude doc.pages.some. */ id => !doc.pages.some(/** Match page.id to id. */ page => page.id === id))) throw new Error('A selected design page was not found');
  return doc.pages.filter(/** Check membership in ids. */ page => ids.includes(page.id));
}
router.get('/image', requireAuth, /** Handle GET /image requests. Writes the HTTP response. */ async (req, res) => {
  let browser;
  try {
    const file = await getAccessibleFile(req.user.id, req.params.id);
    if (!file) return res.status(404).json({ error: 'File not found' });
    const doc = unwrapStudioDoc(await readCanvas(file.id));
    if (!doc) return res.status(400).json({ error: 'Not a Studio design' });
    let pages;
    try { pages = selectedPages(doc, req.query); } catch (error) { return res.status(404).json({ error: error.message }); }
    if (!req.query.pages && !req.query.page) pages = [pages[0]];
    const scale = Math.max(1, Math.min(3, Number(req.query.scale) || 1));
    if (!pages.length || pages.length > 50) return res.status(400).json({ error: 'Choose between 1 and 50 pages' });
    if (pages.some(/** Exclude. */ page => !(page.width > 0 && page.height > 0 && page.width * scale <= 8192 && page.height * scale <= 8192))) return res.status(400).json({ error: 'Output dimensions must be between 1 and 8192 pixels' });
    if (pages.reduce(/** Accumulate the next studio export result. */ (sum, page) => sum + page.width * page.height * scale * scale, 0) > 100000000) return res.status(400).json({ error: 'Choose fewer pages or a smaller image scale for this export' });
    const type = req.query.format === 'jpg' || req.query.format === 'jpeg' ? 'jpeg' : 'png';
    const transparent = type === 'png' && req.query.transparent === '1';
    let outside;try{outside=outsideOptions(req.query);}catch(error){return res.status(400).json({error:error.message});}
    browser = await launchStudioBrowser();
    const zip = pages.length > 1 ? new AdmZip() : null;
    let image,expandedPixels=0;
    for (let index = 0; index < pages.length; index++) {
      const selected = Object.assign({}, pages[index], transparent ? { background: 'transparent' } : {});
      const page = await browser.newPage({ viewport: { width: Math.ceil(selected.width), height: Math.ceil(selected.height) }, deviceScaleFactor: scale });
      await page.setContent(buildDocumentHtml(Object.assign({}, doc, { pages: [selected] }), file.name, baseUrl(req)), { waitUntil: 'networkidle' });
      if (transparent||outside.outside&&outside.outsideBackground==='transparent') await page.addStyleTag({ content: 'html,body,.studio-wrap{background:transparent!important}' });
      await page.evaluate(/** Complete page.evaluate; run Promise.all and map. */ async () => { await document.fonts.ready; await Promise.all([...document.images].map(/** Compute catch. */ image => image.decode().catch(/** Ignore this rejected optional operation. */ () => {}))); });
      if(outside.outside){let plans;try{plans=await expandExportPages(page,Object.assign({},outside,{scale}));}catch(error){return res.status(400).json({error:error.message});}expandedPixels+=plans[0].width*plans[0].height*scale*scale;if(expandedPixels>100000000)return res.status(400).json({error:'Choose fewer pages or a smaller scale for the expanded export.'});}
      if(type==='jpeg'&&outside.outside&&outside.outsideBackground==='transparent')await page.addStyleTag({content:'.studio-page{background:#ffffff!important}'});
      image = await page.locator('.studio-page').screenshot({ type, omitBackground: type==='png'&&(transparent||outside.outside&&outside.outsideBackground==='transparent'), quality: type === 'jpeg' ? 94 : undefined });
      await page.close();
      if (zip) zip.addFile('page-' + (index + 1) + '.' + (type === 'jpeg' ? 'jpg' : 'png'), image);
    }
    markExportBounds(res,outside.outside);
    res.type(zip ? 'application/zip' : type === 'jpeg' ? 'image/jpeg' : 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="design'+(outside.outside?'-full-artwork':'')+'.' + (zip ? 'zip' : type === 'jpeg' ? 'jpg' : 'png') + '"');
    return res.send(zip ? zip.toBuffer() : image);
  } catch (error) {
    return res.status(500).json({ error: 'Image export failed: ' + error.message });
  } finally { if (browser) await browser.close(); }
});

// GET /files/:id/export/preview — authenticated HTML preview
router.get('/preview', requireAuth, /** Handle GET /preview requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getAccessibleFile(req.user.id, req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const raw = await readCanvas(file.id);
  const doc = unwrapStudioDoc(raw);
  if (!isStudio(raw)) return res.status(400).json({ error: 'Not a Studio document' });
  res.type('html').send(buildDocumentHtml(doc, file.name, baseUrl(req)));
});

// GET /files/:id/export/pdf
// Default: enqueue background job → 202 { job_id }
// ?sync=1 — legacy in-request PDF (blocks the API event loop)
router.get('/pdf', requireAuth, /** Handle GET /pdf requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getAccessibleFile(req.user.id, req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const raw = await readCanvas(file.id);
  let doc = unwrapStudioDoc(raw);
  if (!isStudio(raw)) return res.status(400).json({ error: 'Not a Studio document' });

  try { doc = Object.assign({}, doc, { pages: selectedPages(doc, req.query) }); } catch (error) { return res.status(404).json({ error: error.message }); }
  const marks = req.query.marks === '1';
  const impose = req.query.impose === '2up' || req.query.impose === 'booklet' ? req.query.impose : '';
  const preset = req.query.preset || (doc.printExport && doc.printExport.preset) || '';
  const subset = req.query.subset !== '0';
  const bleed = req.query.bleed != null ? Math.max(0, Math.min(96, Number(req.query.bleed) || 0)) : doc.bleedSize != null ? doc.bleedSize : 9;
  const creep = Math.max(0, parseFloat(req.query.creep) || (doc.pressPackage && doc.pressPackage.creep) || 0);
  const pdfx = req.query.pdfx === '1a' || req.query.pdfx === '4'
    ? req.query.pdfx
    : (req.query.pdfx === '1' ? '1a' : '');
  const sync = req.query.sync === '1' || req.query.sync === 'true';
  let outside;try{outside=outsideOptions(req.query);}catch(error){return res.status(400).json({error:error.message});}
  if(outside.outside&&(marks||impose||pdfx||req.query.preset))return res.status(400).json({error:'Expanded-artwork PDF cannot be combined with bleed marks, imposition or a print preset. Export it as a standard PDF.'});

  if (sync) {
    const exportOpts = { bleed: bleed, preset: preset, subset: subset, impose: impose, creep: creep };
    const html = !outside.outside&&(marks || impose || preset)
      ? buildPrintDocumentHtml(doc, file.name, baseUrl(req), Object.assign({ marks: marks }, exportOpts))
      : buildDocumentHtml(doc, file.name, baseUrl(req));
    const pdf = await renderPdf(html, doc, {
      ...outside,
      marks: marks || !!impose,
      bleed: bleed,
      impose: impose,
      pdfx: outside.outside?false:pdfx || undefined,
      forcePdfx: !!pdfx,
      title: file.name,
    });
    if (!pdf) return res.status(503).json({ error: 'PDF engine unavailable (install Playwright chromium)' });
    const suffix = outside.outside?'-full-artwork':pdfx
      ? '-pdfx' + pdfx
      : (impose ? '-' + impose : (marks ? '-print' : ''));
    const name = (file.name || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + suffix + '.pdf';
    markExportBounds(res,outside.outside);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="' + name + '"');
    return res.send(pdf);
  }

  const job = await jobsLib.enqueue({
    type: 'studio.pdf',
    userId: req.user.id,
    fileId: file.id,
    payload: { marks, impose, preset:outside.outside?'':preset, subset, creep, pdfx, bleed, ...outside, pageIds: doc.pages.map(/** Select page.id. */ page => page.id) },
  });

  if (jobsLib.inlineEnabled()) {
    const done = await runJobById(job.id);
    if (done.status === 'failed') {
      return res.status(500).json({ error: done.error || 'PDF job failed', job_id: done.id });
    }
    return res.status(202).json({
      job_id: done.id,
      status: done.status,
      result: done.result,
      poll: '/jobs/' + done.id,
      download: '/jobs/' + done.id + '/download',
    });
  }

  res.status(202).json({
    job_id: job.id,
    status: job.status,
    poll: '/jobs/' + job.id,
    download: '/jobs/' + job.id + '/download',
  });
});

// GET /files/:id/export/reader — authenticated web edition HTML
router.get('/reader', requireAuth, /** Handle GET /reader requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getAccessibleFile(req.user.id, req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const raw = await readCanvas(file.id);
  const doc = unwrapStudioDoc(raw);
  if (!isStudio(raw)) return res.status(400).json({ error: 'Not a Studio document' });
  const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || file.name || 'Publication';
  res.setHeader('X-Studio-Publication', pub);
  res.type('html').send(buildReaderDocumentHtml(doc, file.name, baseUrl(req)));
});

// GET /files/:id/export/press-package — Phase 4 ZIP: PDF + job ticket + manifest
router.get('/press-package', requireAuth, /** Handle GET /press-package requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getAccessibleFile(req.user.id, req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const raw = await readCanvas(file.id);
  const doc = unwrapStudioDoc(raw);
  if (!isStudio(raw)) return res.status(400).json({ error: 'Not a Studio document' });

  const pkg = doc.pressPackage || {};
  const pe = doc.printExport || {};
  const impose = req.query.impose || pkg.impose || pe.impose || '';
  const creep = Math.max(0, parseFloat(req.query.creep) || pkg.creep || 0);
  const preset = pe.preset || 'pdfx1a';
  const bleed = doc.bleedSize != null ? doc.bleedSize : 9;
  const subset = pe.subsetFonts !== false;
  const exportOpts = {
    bleed: bleed,
    preset: preset,
    subset: subset,
    impose: impose === '2up' || impose === 'booklet' ? impose : '',
    creep: creep,
    marks: true,
  };
  const html = buildPrintDocumentHtml(doc, file.name, baseUrl(req), exportOpts);
  let pdf = null;
  try {
    pdf = await renderPdf(html, doc, {
      marks: true,
      bleed: bleed,
      impose: exportOpts.impose,
      pdfx: (pe.preset === 'pdfx1a' ? '1a' : '4'),
      forcePdfx: true,
      title: file.name,
    });
  } catch (_) {
    pdf = null;
  }

  const { buffer, filename } = buildPressPackageZip(doc, file.name, pdf, {
    impose: exportOpts.impose,
    creep: creep,
    spineMm: pkg.spineMm,
    coverWrap: pkg.coverWrap,
    shopId: pkg.shopId,
    includePdfx: true,
  });
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(buffer);
});

// GET /files/:id/export/rip-package — Phase 5 RIP handoff ZIP
router.get('/rip-package', requireAuth, /** Handle GET /rip-package requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getAccessibleFile(req.user.id, req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const raw = await readCanvas(file.id);
  const doc = unwrapStudioDoc(raw);
  if (!isStudio(raw)) return res.status(400).json({ error: 'Not a Studio document' });

  const pkg = doc.pressPackage || {};
  const pe = doc.printExport || {};
  const impose = req.query.impose || pkg.impose || pe.impose || '';
  const creep = Math.max(0, parseFloat(req.query.creep) || pkg.creep || 0);
  const preset = pe.preset || 'pdfx1a';
  const bleed = doc.bleedSize != null ? doc.bleedSize : 9;
  const subset = pe.subsetFonts !== false;
  const exportOpts = {
    bleed: bleed,
    preset: preset,
    subset: subset,
    impose: impose === '2up' || impose === 'booklet' ? impose : '',
    creep: creep,
    marks: true,
  };
  const html = buildPrintDocumentHtml(doc, file.name, baseUrl(req), exportOpts);
  let pdf = null;
  try {
    pdf = await renderPdf(html, doc, {
      marks: true,
      bleed: bleed,
      impose: exportOpts.impose,
      pdfx: (pe.preset === 'pdfx1a' ? '1a' : '4'),
      forcePdfx: true,
      title: file.name,
    });
  } catch (_) {
    pdf = null;
  }

  const ripTicket = buildRipTicketServer(doc, file.name, doc.rip && doc.rip.lastValidation);
  const { buffer, filename } = buildPressPackageZip(doc, file.name, pdf, {
    impose: exportOpts.impose,
    creep: creep,
    spineMm: pkg.spineMm,
    coverWrap: pkg.coverWrap,
    shopId: pkg.shopId,
    ripTicket: ripTicket,
    includePdfx: true,
  });
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(buffer);
});

// GET /files/:id/export/site-zip — flat static site for Netlify / Vercel / FTP
router.get('/site-zip', requireAuth, /** Handle GET /site-zip requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getAccessibleFile(req.user.id, req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const raw = await readCanvas(file.id);
  const doc = unwrapStudioDoc(raw);
  if (!isStudio(raw)) return res.status(400).json({ error: 'Not a Studio document' });
  const base = baseUrl(req);
  const { buffer, filename } = buildStaticSiteZip(doc, file.name, base, {
    includeFeed: req.query.feed !== '0',
    readerUrl: (doc.publish && (doc.publish.customerDeployUrl || doc.publish.readerUrl)) || '',
  });
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(buffer);
});

// GET /files/:id/export/epub
router.get('/epub', requireAuth, /** Handle GET /epub requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getAccessibleFile(req.user.id, req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const raw = await readCanvas(file.id);
  const doc = unwrapStudioDoc(raw);
  if (!isStudio(raw)) return res.status(400).json({ error: 'Not a Studio document' });
  const { buffer, filename } = buildEpubZip(doc, file.name, baseUrl(req));
  res.setHeader('Content-Type', 'application/epub+zip');
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(buffer);
});

module.exports = router;
module.exports.buildEpubZip = buildEpubZip;
module.exports.buildStaticSiteZip = buildStaticSiteZip;
module.exports.renderPdf = renderPdf;
module.exports.buildSharedPreview = /** Compute module.exports.build shared preview. Returns the result of buildDocumentHtml. */ function (doc, title, base) {
  return buildDocumentHtml(doc, title, base);
};
