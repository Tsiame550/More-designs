/**
 * Phase 6 — PDF/X-intent post-process for Studio Playwright PDFs.
 * Injects OutputIntent + XMP PDF/X markers + embedded ICC proxy via pdf-lib.
 * Not Adobe Preflight-certified PDF/X; labeled "PDF/X-intent" honestly.
 */
'use strict';

const { getSrgbIccBuffer } = require('./icc/srgbProfile');

const PROFILE_MAP = {
  fogra39: {
    id: 'FOGRA39',
    info: 'Coated FOGRA39 (ISO 12647-2:2004) — OutputCondition; ICC proxy embedded',
    registry: 'http://www.color.org',
  },
  gracol: {
    id: 'GRACoL2006',
    info: 'GRACoL Coated 2006 — OutputCondition; ICC proxy embedded',
    registry: 'http://www.color.org',
  },
  srgb: {
    id: 'sRGB',
    info: 'sRGB IEC61966-2.1',
    registry: 'http://www.color.org',
  },
  japan: {
    id: 'JapanColor2001Coated',
    info: 'Japan Color 2001 Coated — OutputCondition; ICC proxy embedded',
    registry: 'http://www.color.org',
  },
  '': {
    id: 'FOGRA39',
    info: 'Coated FOGRA39 (default Studio intent)',
    registry: 'http://www.color.org',
  },
};

/** Resolve intent. Returns an object containing pdfx, iccKey, condition. */
function resolveIntent(doc, opts) {
  opts = opts || {};
  const pe = (doc && doc.printExport) || {};
  const pdfx = String(opts.pdfx || (pe.preset === 'pdfx1a' ? '1a' : (opts.preset === 'pdfx1a' ? '1a' : '4')));
  const iccKey = opts.icc || pe.iccProfile || 'fogra39';
  const meta = PROFILE_MAP[iccKey] || PROFILE_MAP.fogra39;
  return {
    pdfx: pdfx === '1a' || pdfx === 'X-1a' ? '1a' : (pdfx === '4' || pdfx === 'X-4' ? '4' : String(pdfx)),
    iccKey: iccKey,
    condition: meta,
  };
}

/** Build xmp packet. */
function buildXmpPacket(title, intent) {
  const version = intent.pdfx === '1a' ? 'PDF/X-1a:2003' : 'PDF/X-4';
  const now = new Date().toISOString();
  return (
    '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>\n' +
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">\n' +
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n' +
    '<rdf:Description rdf:about=""\n' +
    '  xmlns:dc="http://purl.org/dc/elements/1.1/"\n' +
    '  xmlns:xmp="http://ns.adobe.com/xap/1.0/"\n' +
    '  xmlns:pdf="http://ns.adobe.com/pdf/1.3/"\n' +
    '  xmlns:pdfxid="http://www.npes.org/pdfx/ns/id/"\n' +
    '  xmlns:pdfx="http://ns.adobe.com/pdfx/1.3/">\n' +
    '<dc:title><rdf:Alt><rdf:li xml:lang="x-default">' + escapeXml(title || 'Edition') + '</rdf:li></rdf:Alt></dc:title>\n' +
    '<dc:creator><rdf:Seq><rdf:li>Studio</rdf:li></rdf:Seq></dc:creator>\n' +
    '<xmp:CreateDate>' + now + '</xmp:CreateDate>\n' +
    '<xmp:CreatorTool>more Studio Phase 6</xmp:CreatorTool>\n' +
    '<pdf:Producer>Studio PDF/X-intent</pdf:Producer>\n' +
    '<pdfxid:GTS_PDFXVersion>' + version + '</pdfxid:GTS_PDFXVersion>\n' +
    '<pdfx:GTS_PDFXVersion>' + version + '</pdfx:GTS_PDFXVersion>\n' +
    '</rdf:Description>\n</rdf:RDF>\n</x:xmpmeta>\n' +
    '<?xpacket end="w"?>'
  );
}

/** Escape xml. Returns the transformed text. */
function escapeXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Post-process a Chromium PDF into PDF/X-intent bytes.
 * @returns {Promise<{ pdf: Buffer, report: object }|null>}
 */
async function applyPdfxIntent(pdfBuffer, doc, opts) {
  opts = opts || {};
  let PDFDocument;
  let PDFName;
  let PDFString;
  try {
    const pdfLib = require('pdf-lib');
    PDFDocument = pdfLib.PDFDocument;
    PDFName = pdfLib.PDFName;
    PDFString = pdfLib.PDFString;
  } catch (_) {
    return null;
  }

  const intent = resolveIntent(doc, opts);
  const title = opts.title || (doc && doc.mastheadText) || 'Studio edition';
  const bytes = Buffer.isBuffer(pdfBuffer) ? pdfBuffer : Buffer.from(pdfBuffer);
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });

  pdfDoc.setTitle(title);
  pdfDoc.setProducer('Studio PDF/X-intent (Phase 6)');
  pdfDoc.setCreator('more Studio');
  pdfDoc.setKeywords(['PDF/X-' + intent.pdfx, intent.condition.id, 'Studio']);

  const icc = getSrgbIccBuffer();
  const iccStreamRaw = pdfDoc.context.stream(icc, {
    Length: icc.length,
    N: 3,
  });
  const iccRef = pdfDoc.context.register(iccStreamRaw);

  const outputIntent = pdfDoc.context.obj({
    Type: 'OutputIntent',
    S: 'GTS_PDFX',
    OutputConditionIdentifier: PDFString.of(intent.condition.id),
    RegistryName: PDFString.of(intent.condition.registry),
    Info: PDFString.of(intent.condition.info),
    OutputCondition: PDFString.of(intent.condition.info),
    DestOutputProfile: iccRef,
  });
  const oiRef = pdfDoc.context.register(outputIntent);

  const catalog = pdfDoc.catalog;
  const existing = catalog.lookup(PDFName.of('OutputIntents'));
  if (existing) {
    try {
      existing.push(oiRef);
    } catch (_) {
      catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([oiRef]));
    }
  } else {
    catalog.set(PDFName.of('OutputIntents'), pdfDoc.context.obj([oiRef]));
  }

  // Info dict PDF/X keys
  const info = pdfDoc.getInfoDict ? pdfDoc.getInfoDict() : null;
  if (info) {
    try {
      info.set(PDFName.of('GTS_PDFXVersion'), PDFString.of(intent.pdfx === '1a' ? 'PDF/X-1a:2003' : 'PDF/X-4'));
      info.set(PDFName.of('Trapped'), PDFName.of('False'));
    } catch (_) {}
  }

  // Metadata XMP stream
  const xmp = buildXmpPacket(title, intent);
  const metaStream = pdfDoc.context.stream(Buffer.from(xmp, 'utf8'), {
    Type: 'Metadata',
    Subtype: 'XML',
    Length: Buffer.byteLength(xmp, 'utf8'),
  });
  catalog.set(PDFName.of('Metadata'), pdfDoc.context.register(metaStream));

  const out = await pdfDoc.save({ useObjectStreams: false });
  const outBuf = Buffer.from(out);

  const report = inspectPdfx(outBuf, intent);
  return { pdf: outBuf, report: report, intent: intent };
}

/** Compute inspect pdfx. Returns an object containing phase, ok, pdfx, condition, hasOutputIntent, hasGtsMarker. */
function inspectPdfx(pdfBuffer, intent) {
  const text = Buffer.isBuffer(pdfBuffer) ? pdfBuffer.toString('latin1') : String(pdfBuffer);
  const issues = [];
  const hasOI = /\/OutputIntent/.test(text) || /OutputIntents/.test(text);
  const hasGts = /GTS_PDFX/.test(text) || /PDF\/X-/.test(text);
  const hasProfile = /DestOutputProfile/.test(text) || /FOGRA|GRACoL|sRGB|OutputConditionIdentifier/.test(text);
  const hasXmp = /pdfxid:GTS_PDFXVersion|GTS_PDFXVersion/.test(text);

  if (!hasOI) issues.push({ level: 'error', msg: 'OutputIntent missing after post-process.' });
  if (!hasGts) issues.push({ level: 'warn', msg: 'GTS_PDFXVersion marker not found in PDF bytes.' });
  if (!hasProfile) issues.push({ level: 'warn', msg: 'Output condition / profile identifier not found.' });
  if (!hasXmp) issues.push({ level: 'info', msg: 'XMP PDF/X packet not detected (may still be present compressed).' });

  issues.push({
    level: 'info',
    msg: 'PDF/X-intent Phase 6 — not Adobe Preflight certified. ICC DestOutputProfile is an sRGB proxy; shops should soft-proof with ' +
      ((intent && intent.condition && intent.condition.id) || 'FOGRA39') + '.',
  });

  return {
    phase: 6,
    ok: hasOI,
    pdfx: intent ? intent.pdfx : '',
    condition: intent && intent.condition ? intent.condition.id : '',
    hasOutputIntent: hasOI,
    hasGtsMarker: hasGts,
    hasProfileId: hasProfile,
    hasXmp: hasXmp,
    byteLength: pdfBuffer.length,
    issues: issues,
    summary: hasOI
      ? ('PDF/X-' + (intent && intent.pdfx || '?') + '-intent ready (' + (intent && intent.condition && intent.condition.id || '') + ')')
      : 'PDF/X-intent post-process incomplete',
  };
}

/** Render pdf with pdfx. Returns pdf from result. */
async function renderPdfWithPdfx(renderPdfFn, html, doc, opts) {
  opts = opts || {};
  const raw = await renderPdfFn(html, doc, opts);
  if (!raw) return null;
  if (opts.pdfx === false || opts.pdfxIntent === false) return raw;
  const want =
    opts.pdfx ||
    opts.pdfxIntent ||
    (doc && doc.printExport && (doc.printExport.preset === 'pdfx1a' || doc.printExport.pdfxIntent));
  if (!want && !opts.forcePdfx) return raw;

  const result = await applyPdfxIntent(raw, doc, Object.assign({}, opts, {
    pdfx: opts.pdfx === true || opts.pdfx === 1 ? '1a' : opts.pdfx,
  }));
  if (!result) return raw;
  if (doc) {
    if (!doc.pdfx) doc.pdfx = {};
    doc.pdfx.lastReport = result.report;
    doc.pdfx.lastAt = new Date().toISOString();
  }
  return result.pdf;
}

module.exports = {
  PROFILE_MAP,
  resolveIntent,
  applyPdfxIntent,
  inspectPdfx,
  renderPdfWithPdfx,
  buildXmpPacket,
  getSrgbIccBuffer: getSrgbIccBuffer,
};
