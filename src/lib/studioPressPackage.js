/**
 * Studio Phase 4 — press package (job ticket + imposition plan + ZIP).
 */
'use strict';

const AdmZip = require('adm-zip');

const SHOP_PRESETS = [
  {
    id: 'digital-short',
    label: 'Digital short run',
    impose: '',
    preset: 'pdfx1a',
    icc: 'fogra39',
    creep: 0,
    spineMm: 0,
    coverWrap: false,
    notes: 'Single-page PDF/X-1a with marks; no booklet creep.',
  },
  {
    id: 'saddle-stitch',
    label: 'Saddle-stitch booklet',
    impose: 'booklet',
    preset: 'pdfx1a',
    icc: 'fogra39',
    creep: 1.2,
    spineMm: 0,
    coverWrap: true,
    notes: '4-page signatures, creep toward spine, cover wrap noted.',
  },
  {
    id: 'sheet-2up',
    label: 'Sheetfed 2-up',
    impose: '2up',
    preset: 'press',
    icc: 'gracol',
    creep: 0,
    spineMm: 0,
    coverWrap: false,
    notes: 'Facing pages on press sheet with crop marks.',
  },
  {
    id: 'perfect-bound',
    label: 'Perfect-bound / spine',
    impose: '',
    preset: 'pdfx1a',
    icc: 'fogra39',
    creep: 0,
    spineMm: 6,
    coverWrap: true,
    notes: 'Single pages + spine width for cover wrap handoff.',
  },
];

/** Compute pad page count. Returns the result of Math.max. */
function padPageCount(n) {
  return Math.max(4, Math.ceil(Math.max(1, n) / 4) * 4);
}

/** Compute signature plan. Returns an object containing mode, pageCount, paddedCount, signatureCount, signatures. */
function signaturePlan(pageCount, impose) {
  const n = impose === 'booklet' ? padPageCount(pageCount) : pageCount;
  if (impose !== 'booklet') {
    return {
      mode: impose || 'single',
      pageCount: pageCount,
      paddedCount: n,
      signatures: [{ index: 1, pages: Array.from({ length: pageCount }, /** Complete Array.from. */ function (_, i) { return i + 1; }) }],
    };
  }
  const sigCount = n / 4;
  const signatures = [];
  for (let s = 0; s < sigCount; s++) {
    // Outer→inner pairing for this signature sheet (simplified)
    const a = n - 2 * s;
    const b = 1 + 2 * s;
    const c = 2 + 2 * s;
    const d = n - 1 - 2 * s;
    signatures.push({
      index: s + 1,
      sheetPages: [a, b, c, d],
      note: 'Saddle signature ' + (s + 1) + ' of ' + sigCount,
    });
  }
  return {
    mode: 'booklet',
    pageCount: pageCount,
    paddedCount: n,
    signatureCount: sigCount,
    signatures: signatures,
  };
}

/** Compute creep for page. */
function creepForPage(pageIndex, pageCount, creepPx) {
  creepPx = Number(creepPx) || 0;
  if (creepPx <= 0 || pageCount < 2) return 0;
  const center = (pageCount - 1) / 2;
  const dist = Math.abs(pageIndex - center) / Math.max(0.5, center);
  // More shift on inner (near-center) sheets
  return Math.round(creepPx * (1 - dist) * 10) / 10;
}

/** Collect asset list. Returns an object containing assets, fonts. */
function collectAssetList(doc) {
  const assets = [];
  const fonts = {};
  (doc.pages || []).forEach(/** Apply forEach to this entry. */ function (page, pi) {
    (page.blocks || []).forEach(/** Update fonts.primary from the current entry. */ function (b) {
      if (b.type === 'image' && b.src) {
        assets.push({ page: pi + 1, type: 'image', src: String(b.src).slice(0, 120) });
      }
      if (b.fontFamily) {
        const primary = String(b.fontFamily).split(',')[0].replace(/"/g, '').trim();
        if (primary) fonts[primary] = true;
      }
    });
  });
  (doc.customFonts || []).forEach(/** Update fonts from the current entry. */ function (f) {
    if (f.label) fonts[f.label] = true;
  });
  return { assets: assets, fonts: Object.keys(fonts) };
}

/** Build job ticket. Returns an object containing format, phase, createdAt, creator, job, shop. */
function buildJobTicket(doc, title, opts) {
  opts = opts || {};
  const pages = doc.pages || [];
  const pe = doc.printExport || {};
  const pkg = doc.pressPackage || {};
  const impose = opts.impose != null ? opts.impose : (pkg.impose || pe.impose || '');
  const creep = opts.creep != null ? opts.creep : (pkg.creep != null ? pkg.creep : 0);
  const spineMm = opts.spineMm != null ? opts.spineMm : (pkg.spineMm != null ? pkg.spineMm : 0);
  const coverWrap = opts.coverWrap != null ? opts.coverWrap : !!pkg.coverWrap;
  const shopId = opts.shopId || pkg.shopId || '';
  const shop = SHOP_PRESETS.find(/** Match s.id to shop id. */ function (s) { return s.id === shopId; }) || null;
  const bleed = doc.bleedSize != null ? doc.bleedSize : 9;
  const first = pages[0] || { width: 816, height: 1056 };
  const plan = signaturePlan(pages.length, impose);
  const lists = collectAssetList(doc);
  const preflight = doc.preflight || {};

  return {
    format: 'more-job-ticket/1',
    phase: 4,
    createdAt: new Date().toISOString(),
    creator: 'Studio Press Package',
    job: {
      title: title || 'Untitled edition',
      publication: (doc.issue && doc.issue.publication) || doc.mastheadText || '',
      issue: doc.issue || {},
      pageCount: pages.length,
      trim: { widthPx: first.width || 816, heightPx: first.height || 1056, format: doc.format || 'letter' },
      bleedPx: bleed,
    },
    shop: shop
      ? { id: shop.id, label: shop.label, notes: shop.notes }
      : { id: shopId || 'custom', label: 'Custom', notes: '' },
    imposition: {
      mode: impose || 'single',
      creepPx: Number(creep) || 0,
      spineMm: Number(spineMm) || 0,
      coverWrap: !!coverWrap,
      signatures: plan,
    },
    color: {
      preset: pe.preset || '',
      iccProfile: pe.iccProfile || '',
      colorIntent: pe.colorIntent || '',
      marks: pe.marks !== false,
      subsetFonts: pe.subsetFonts !== false,
    },
    preflight: {
      pressReady: !!doc.pressReady,
      at: preflight.at || null,
      errors: preflight.errors || 0,
      warns: preflight.warns || 0,
      summary: preflight.summary || '',
    },
    files: [
      'print.pdf',
      'job-ticket.json',
      'manifest.json',
      'fonts.txt',
      'assets.txt',
      'README.txt',
    ],
    fonts: lists.fonts,
    assets: lists.assets,
  };
}

/** Build manifest. Returns an object containing format, phase, title, createdAt, shop, imposition. */
function buildManifest(ticket) {
  return {
    format: 'more-press-package/1',
    phase: 4,
    title: ticket.job.title,
    createdAt: ticket.createdAt,
    shop: ticket.shop,
    imposition: {
      mode: ticket.imposition.mode,
      creepPx: ticket.imposition.creepPx,
      spineMm: ticket.imposition.spineMm,
      coverWrap: ticket.imposition.coverWrap,
      signatureCount: ticket.imposition.signatures.signatureCount || ticket.imposition.signatures.signatures.length,
    },
    pressReady: ticket.preflight.pressReady,
    files: ticket.files,
  };
}

/** Build readme. Returns the result of lines.join. */
function buildReadme(ticket) {
  const lines = [
    'Studio press package (Phase 4)',
    '================================',
    '',
    'Job: ' + ticket.job.title,
    'Shop: ' + ticket.shop.label,
    'Imposition: ' + (ticket.imposition.mode || 'single'),
    'Creep: ' + ticket.imposition.creepPx + 'px',
    'Spine: ' + ticket.imposition.spineMm + 'mm',
    'Cover wrap: ' + (ticket.imposition.coverWrap ? 'yes' : 'no'),
    'Color: ' + (ticket.color.preset || 'standard') + ' / ' + (ticket.color.iccProfile || 'none'),
    'Preflight: ' + (ticket.preflight.summary || (ticket.preflight.pressReady ? 'press-ready' : 'review')),
    '',
    'Contents',
    '--------',
    '- print.pdf         Imposed/print PDF with marks',
    '- job-ticket.json   JDF-lite handoff for the shop',
    '- manifest.json     Package summary',
    '- fonts.txt         Fonts used',
    '- assets.txt        Linked images',
    '- README.txt        This file',
    '',
    'Handoff: send this ZIP to the printer — not a lone email PDF.',
  ];
  return lines.join('\n');
}

/** Compute safe filename. */
function safeFilename(name) {
  return String(name || 'edition').replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '') || 'edition';
}

/**
 * @param {object} doc
 * @param {string} title
 * @param {Buffer|null} pdfBuffer
 * @param {object} [opts]
 */
function buildPressPackageZip(doc, title, pdfBuffer, opts) {
  opts = opts || {};
  const ticket = buildJobTicket(doc, title, opts);
  if (opts.ripTicket) {
    ticket.files = (ticket.files || []).concat(['rip-ticket.json', 'rip-validation.json']);
  }
  const zip = new AdmZip();
  const base = safeFilename(title) + '-press';
  const manifest = Object.assign(buildManifest(ticket), opts.ripTicket
    ? { rip: opts.ripTicket.profile || null, phase: 5 }
    : {});
  let readme = buildReadme(ticket);
  if (opts.ripTicket) {
    readme +=
      '\n\nRIP adjacency (Phase 5)\n----------------------\n' +
      '- rip-ticket.json      RIP/PDF/X profile + validation\n' +
      '- rip-validation.json  Machine-readable check results\n';
  }

  zip.addFile('job-ticket.json', Buffer.from(JSON.stringify(ticket, null, 2), 'utf8'));
  zip.addFile('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'));
  zip.addFile('README.txt', Buffer.from(readme, 'utf8'));
  zip.addFile('fonts.txt', Buffer.from((ticket.fonts || []).join('\n') || '(none listed)', 'utf8'));
  zip.addFile(
    'assets.txt',
    Buffer.from(
      (ticket.assets || []).map(/** Complete map. */ function (a) {
        return 'p' + a.page + '\t' + a.src;
      }).join('\n') || '(no linked images)',
      'utf8'
    )
  );

  if (pdfBuffer && pdfBuffer.length) {
    zip.addFile('print.pdf', Buffer.isBuffer(pdfBuffer) ? pdfBuffer : Buffer.from(pdfBuffer));
  } else {
    zip.addFile(
      'print.pdf.MISSING.txt',
      Buffer.from('PDF render unavailable on this server. Re-export print PDF and add to the package.', 'utf8')
    );
  }

  if (opts.ripTicket) {
    zip.addFile('rip-ticket.json', Buffer.from(JSON.stringify(opts.ripTicket, null, 2), 'utf8'));
    zip.addFile(
      'rip-validation.json',
      Buffer.from(JSON.stringify(opts.ripTicket.validation || {}, null, 2), 'utf8')
    );
  }

  if (opts.includePdfx || opts.ripTicket) {
    try {
      const { getSrgbIccBuffer } = require('./icc/srgbProfile');
      zip.addFile('profiles/srgb-proxy.icc', getSrgbIccBuffer());
      zip.addFile(
        'profiles/README.txt',
        Buffer.from(
          'Studio Phase 6 color profiles\n' +
            '================================\n' +
            'srgb-proxy.icc — embedded DestOutputProfile proxy used in PDF/X-intent.\n' +
            'For press soft-proof / RIP, use your shop FOGRA39 or GRACoL ICC.\n' +
            'OutputConditionIdentifier in the PDF declares the intended condition.\n',
          'utf8'
        )
      );
    } catch (_) {}
    if (doc.pdfx && doc.pdfx.lastReport) {
      zip.addFile('pdfx-report.json', Buffer.from(JSON.stringify(doc.pdfx.lastReport, null, 2), 'utf8'));
    } else {
      zip.addFile(
        'pdfx-report.json',
        Buffer.from(JSON.stringify({
          phase: 6,
          note: 'PDF/X-intent applied when pdf-lib + render succeed; see print.pdf OutputIntent.',
        }, null, 2), 'utf8')
      );
    }
  }

  return {
    buffer: zip.toBuffer(),
    filename: (opts.ripTicket ? safeFilename(title) + '-rip' : base) + '.zip',
    ticket: ticket,
  };
}

/** Build rip ticket server. Returns an object containing format, phase, createdAt, title, profile, color. */
function buildRipTicketServer(doc, title, validation) {
  const rip = doc.rip || {};
  return {
    format: 'more-rip-ticket/1',
    phase: 5,
    createdAt: new Date().toISOString(),
    title: title || 'Edition',
    profile: {
      id: rip.profileId || 'pdfx1a',
      label: rip.profileId || 'pdfx1a',
    },
    color: {
      preset: (doc.printExport && doc.printExport.preset) || '',
      iccProfile: (doc.printExport && doc.printExport.iccProfile) || '',
    },
    imposition: doc.pressPackage || {},
    validation: validation || rip.lastValidation || {},
    pressReady: !!doc.pressReady,
    webhookUrl: rip.webhookUrl || '',
  };
}

module.exports = {
  SHOP_PRESETS,
  padPageCount,
  signaturePlan,
  creepForPage,
  collectAssetList,
  buildJobTicket,
  buildManifest,
  buildReadme,
  buildPressPackageZip,
  buildRipTicketServer,
  safeFilename,
};
