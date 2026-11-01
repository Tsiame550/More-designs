/* megstudio-rip.js — Phase 5: RIP adjacency (PDF/X profiles, separations, handoff) */
(function (global) {
  'use strict';

  const RIP_PROFILES = [
    {
      id: 'pdfx1a',
      label: 'PDF/X-1a (ISO coated)',
      pdfx: '1a',
      preset: 'pdfx1a',
      icc: 'fogra39',
      allowTransparency: false,
      allowRgbImages: false,
      submit: 'package',
      notes: 'Most common commercial drop-off profile.',
    },
    {
      id: 'pdfx4',
      label: 'PDF/X-4 (live transparency)',
      pdfx: '4',
      preset: 'press',
      icc: 'fogra39',
      allowTransparency: true,
      allowRgbImages: false,
      submit: 'package',
      notes: 'Modern RIPs that keep transparency live.',
    },
    {
      id: 'partner-fiery',
      label: 'EFI Fiery (digital press)',
      pdfx: '1a',
      preset: 'pdfx1a',
      icc: 'gracol',
      allowTransparency: false,
      allowRgbImages: true,
      submit: 'package',
      notes: 'Digital press / Fiery-style drop folder package.',
    },
    {
      id: 'partner-prinergy',
      label: 'Kodak Prinergy (JDF ticket)',
      pdfx: '1a',
      preset: 'pdfx1a',
      icc: 'fogra39',
      allowTransparency: false,
      allowRgbImages: false,
      submit: 'ticket',
      notes: 'Emphasizes job-ticket + PDF/X for Prinergy-class workflows.',
    },
    {
      id: 'partner-webhook',
      label: 'Custom RIP webhook',
      pdfx: '1a',
      preset: 'pdfx1a',
      icc: 'fogra39',
      allowTransparency: false,
      allowRgbImages: false,
      submit: 'webhook',
      notes: 'POST rip-ticket.json to a partner URL (no secrets in client).',
    },
  ];

  const SEPARATIONS = [
    { id: '', label: 'Composite' },
    { id: 'c', label: 'Cyan plate' },
    { id: 'm', label: 'Magenta plate' },
    { id: 'y', label: 'Yellow plate' },
    { id: 'k', label: 'Black plate' },
    { id: 'spot', label: 'Spot plates' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeRipDoc(doc) {
    if (!doc) return doc;
    if (!doc.rip) doc.rip = {};
    if (doc.rip.profileId == null) doc.rip.profileId = 'pdfx1a';
    if (doc.rip.separation == null) doc.rip.separation = '';
    if (doc.rip.webhookUrl == null) doc.rip.webhookUrl = '';
    if (doc.rip.lastValidation == null) doc.rip.lastValidation = null;
    if (doc.overprintPreview == null) doc.overprintPreview = false;
    return doc;
  }

  function profileMeta(id) {
    return RIP_PROFILES.find(function (p) { return p.id === id; }) || RIP_PROFILES[0];
  }

  function applyRipProfile(doc, profileId) {
    normalizeRipDoc(doc);
    const profile = profileMeta(profileId);
    doc.rip.profileId = profile.id;
    if (!doc.printExport) doc.printExport = {};
    doc.printExport.preset = profile.preset;
    doc.printExport.marks = true;
    if (global.MegstudioColor && MegstudioColor.setPrintIntent) {
      MegstudioColor.setPrintIntent(doc, profile.icc);
    } else {
      doc.printExport.iccProfile = profile.icc;
    }
    return profile;
  }

  function applySeparationMode(doc) {
    if (!global.document) return;
    normalizeRipDoc(doc);
    const stage = document.querySelector('.page-stage, .spread-host');
    if (!stage) return;
    SEPARATIONS.forEach(function (s) {
      if (!s.id) return;
      stage.classList.remove('meg-sep-' + s.id);
    });
    stage.classList.remove('meg-sep-active');
    if (doc.rip.separation) {
      stage.classList.add('meg-sep-active');
      stage.classList.add('meg-sep-' + doc.rip.separation);
    }
    stage.classList.toggle('meg-overprint-preview', !!doc.overprintPreview);
    const badge = stage.querySelector('.meg-rip-badge');
    if (badge) badge.remove();
    if (doc.rip.separation || doc.overprintPreview) {
      const el = document.createElement('div');
      el.className = 'meg-rip-badge';
      const sep = SEPARATIONS.find(function (s) { return s.id === doc.rip.separation; });
      el.textContent = (sep && sep.id ? sep.label : 'Composite') +
        (doc.overprintPreview ? ' · Overprint' : '');
      stage.appendChild(el);
    }
  }

  function setSeparation(doc, sepId) {
    normalizeRipDoc(doc);
    doc.rip.separation = sepId || '';
    applySeparationMode(doc);
    return doc.rip.separation;
  }

  function cycleSeparation(doc) {
    normalizeRipDoc(doc);
    const order = SEPARATIONS.map(function (s) { return s.id; });
    const i = order.indexOf(doc.rip.separation || '');
    return setSeparation(doc, order[(i + 1) % order.length]);
  }

  function hasTransparency(doc) {
    let found = false;
    (doc.pages || []).forEach(function (page) {
      (page.blocks || []).forEach(function (b) {
        if (b.opacity != null && Number(b.opacity) < 1) found = true;
        if (b.blendMode && b.blendMode !== 'normal') found = true;
      });
    });
    return found;
  }

  function hasRgbImages(doc) {
    let n = 0;
    (doc.pages || []).forEach(function (page) {
      (page.blocks || []).forEach(function (b) {
        if (b.type !== 'image' || !b.src) return;
        const cs = (global.MegstudioColor && MegstudioColor.detectImageColorSpace)
          ? MegstudioColor.detectImageColorSpace(b)
          : 'rgb';
        if (cs === 'rgb') n++;
      });
    });
    return n;
  }

  function validatePdfxAgainstProfile(doc, profileId) {
    normalizeRipDoc(doc);
    const profile = profileMeta(profileId || doc.rip.profileId);
    const issues = [];
    const pe = doc.printExport || {};

    if (profile.pdfx === '1a' && pe.preset !== 'pdfx1a' && pe.preset !== 'press') {
      issues.push({
        level: 'error',
        code: 'pdfx-preset',
        msg: 'Profile ' + profile.label + ' expects PDF/X-1a or press preset (now: ' + (pe.preset || 'none') + ').',
      });
    }
    if (!pe.iccProfile || pe.iccProfile === 'srgb') {
      issues.push({
        level: 'error',
        code: 'icc',
        msg: 'RIP profile requires a press ICC (FOGRA39/GRACoL), not screen sRGB.',
      });
    }
    if (!pe.marks) {
      issues.push({ level: 'warn', code: 'marks', msg: 'Crop/registration marks not enabled for RIP drop-off.' });
    }
    if (!profile.allowTransparency && hasTransparency(doc)) {
      issues.push({
        level: 'error',
        code: 'transparency',
        msg: 'Transparency/blend modes present — ' + profile.label + ' expects flattened art (PDF/X-1a).',
      });
    }
    if (profile.allowTransparency && hasTransparency(doc)) {
      issues.push({
        level: 'info',
        code: 'transparency',
        msg: 'Live transparency present — OK for PDF/X-4-class RIPs.',
      });
    }
    const rgbCount = hasRgbImages(doc);
    if (!profile.allowRgbImages && rgbCount) {
      issues.push({
        level: 'warn',
        code: 'rgb-images',
        msg: rgbCount + ' RGB image(s) — convert or soft-proof before RIP.',
      });
    }
    if (!doc.pressReady && doc.preflight && doc.preflight.errors > 0) {
      issues.push({
        level: 'error',
        code: 'preflight',
        msg: 'Commercial preflight still has blockers — clear Phase 2 gate first.',
      });
    } else if (!doc.pressReady) {
      issues.push({
        level: 'warn',
        code: 'preflight',
        msg: 'Document is not stamped press-ready — RIP may still accept with review.',
      });
    }

    // Metadata head check
    if (global.MegstudioPrintshop && MegstudioPrintshop.buildPrintMetadataHead) {
      const head = MegstudioPrintshop.buildPrintMetadataHead(pe.preset || '', 'RIP check', doc);
      if (profile.pdfx && head.indexOf('pdfx-version') < 0 && pe.preset !== 'pdfx1a') {
        issues.push({ level: 'warn', code: 'pdfx-meta', msg: 'Export HTML missing pdfx-version meta.' });
      }
      if (head.indexOf('output-condition') < 0 && !pe.iccProfile) {
        issues.push({ level: 'error', code: 'output-intent', msg: 'Missing output-condition / ICC intent metadata.' });
      }
    }

    if (global.MegstudioProduction && MegstudioProduction.validatePdfxHtml && global.MegstudioPrintshop) {
      const head = MegstudioPrintshop.buildPrintMetadataHead(pe.preset || profile.preset, 'RIP', doc);
      MegstudioProduction.validatePdfxHtml(head).forEach(function (i) {
        if (i.level === 'info' && /PDF\/X metadata present/.test(i.msg)) return;
        issues.push(Object.assign({ code: 'pdfx-html' }, i));
      });
    }

    const errors = issues.filter(function (i) { return i.level === 'error'; });
    const warns = issues.filter(function (i) { return i.level === 'warn'; });
    const report = {
      profile: profile,
      issues: issues,
      errors: errors,
      warns: warns,
      ok: errors.length === 0,
      ripReady: errors.length === 0 && warns.length === 0,
      summary: errors.length
        ? errors.length + ' RIP blocker(s)'
        : (warns.length ? warns.length + ' RIP warning(s)' : 'RIP-ready for ' + profile.label),
      at: new Date().toISOString(),
    };
    doc.rip.lastValidation = {
      profileId: profile.id,
      ok: report.ok,
      ripReady: report.ripReady,
      summary: report.summary,
      at: report.at,
      errors: errors.length,
      warns: warns.length,
    };
    return report;
  }

  function buildRipTicket(doc, title) {
    normalizeRipDoc(doc);
    const profile = profileMeta(doc.rip.profileId);
    const validation = validatePdfxAgainstProfile(doc, profile.id);
    return {
      format: 'more-rip-ticket/1',
      phase: 5,
      createdAt: new Date().toISOString(),
      title: title || 'Edition',
      profile: {
        id: profile.id,
        label: profile.label,
        pdfx: profile.pdfx,
        submit: profile.submit,
        notes: profile.notes,
      },
      color: {
        preset: (doc.printExport && doc.printExport.preset) || '',
        iccProfile: (doc.printExport && doc.printExport.iccProfile) || '',
      },
      imposition: doc.pressPackage || {},
      validation: {
        ok: validation.ok,
        ripReady: validation.ripReady,
        summary: validation.summary,
        issues: validation.issues,
      },
      pressReady: !!doc.pressReady,
      webhookUrl: profile.submit === 'webhook' ? (doc.rip.webhookUrl || '') : '',
    };
  }

  async function submitRipWebhook(doc, title) {
    normalizeRipDoc(doc);
    const url = String(doc.rip.webhookUrl || '').trim();
    if (!url) throw new Error('Set a RIP webhook URL first');
    if (!/^https?:\/\//i.test(url)) throw new Error('Webhook must be http(s)');
    const ticket = buildRipTicket(doc, title);
    if (!ticket.validation.ok) throw new Error('Fix RIP blockers before webhook submit');
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ticket),
    });
    if (!r.ok) throw new Error('RIP webhook failed (HTTP ' + r.status + ')');
    return ticket;
  }

  function openRipDesk(doc, ctx) {
    ctx = ctx || {};
    normalizeRipDoc(doc);
    const report = validatePdfxAgainstProfile(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const profileChips = RIP_PROFILES.map(function (p) {
      const active = p.id === doc.rip.profileId ? ' active' : '';
      return '<button type="button" class="meg-spot-chip' + active + '" data-rip="' + esc(p.id) + '">' +
        '<strong>' + esc(p.label) + '</strong><small>' + esc(p.notes) + '</small></button>';
    }).join('');
    const sepChips = SEPARATIONS.map(function (s) {
      const active = (doc.rip.separation || '') === s.id ? ' active' : '';
      return '<button type="button" class="tb-btn' + active + '" data-sep="' + esc(s.id) + '">' + esc(s.label) + '</button>';
    }).join('');
    const rows = report.issues.map(function (it) {
      return '<div class="meg-preflight-row meg-pf-' + esc(it.level) + '"><span class="meg-pf-level">' +
        esc(it.level) + '</span>' + esc(it.msg) + '</div>';
    }).join('') || '<div class="meg-preflight-ok">RIP-ready.</div>';

    overlay.innerHTML =
      '<div class="meg-mag-modal meg-rip-modal">' +
      '<div class="meg-mag-head"><strong>RIP adjacency</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">Phase 5 — speak RIP language: PDF/X profile, plate preview, handoff package. ' +
      esc(report.summary) + '</p>' +
      '<div class="meg-spot-grid meg-pkg-shops">' + profileChips + '</div>' +
      '<div class="meg-nr-toolbar meg-rip-seps"><span class="meg-rip-seps-label">Plates</span>' + sepChips +
      '<button type="button" class="tb-btn" id="rip-overprint">Overprint ' +
      (doc.overprintPreview ? 'on' : 'off') + '</button></div>' +
      '<div class="meg-nr-toolbar"><label>Webhook URL <input id="rip-webhook" type="url" placeholder="https://print-partner.example/rip" value="' +
      esc(doc.rip.webhookUrl) + '"/></label></div>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button>' +
      '<button type="button" class="tb-btn" id="rip-validate">Re-validate</button>' +
      '<button type="button" class="tb-btn" id="rip-webhook-btn">Submit webhook</button>' +
      '<button type="button" class="tb-btn primary" id="rip-download"' + (report.ok ? '' : ' disabled') +
      '>Download RIP package</button>' +
      '</div></div>';

    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    function refresh() {
      close();
      if (ctx.commit) ctx.commit();
      openRipDesk(doc, ctx);
    }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.querySelectorAll('[data-rip]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyRipProfile(doc, btn.getAttribute('data-rip'));
        refresh();
      });
    });
    overlay.querySelectorAll('[data-sep]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSeparation(doc, btn.getAttribute('data-sep') || '');
        if (ctx.commit) ctx.commit();
        if (ctx.render) ctx.render();
        refresh();
      });
    });
    overlay.querySelector('#rip-overprint').addEventListener('click', function () {
      doc.overprintPreview = !doc.overprintPreview;
      applySeparationMode(doc);
      if (ctx.commit) ctx.commit();
      refresh();
    });
    const wh = overlay.querySelector('#rip-webhook');
    if (wh) {
      wh.addEventListener('change', function () {
        doc.rip.webhookUrl = wh.value.trim();
        if (ctx.commit) ctx.commit();
      });
    }
    overlay.querySelector('#rip-validate').addEventListener('click', refresh);
    overlay.querySelector('#rip-webhook-btn').addEventListener('click', function () {
      doc.rip.webhookUrl = (wh && wh.value.trim()) || doc.rip.webhookUrl;
      submitRipWebhook(doc, ctx.fileName).then(function () {
        if (ctx.toast) ctx.toast('Submitted to RIP webhook');
        close();
      }).catch(function (err) {
        if (ctx.toast) ctx.toast(err.message || 'Webhook failed');
      });
    });
    const dl = overlay.querySelector('#rip-download');
    if (dl) {
      dl.addEventListener('click', function () {
        if (!report.ok) return;
        close();
        if (ctx.downloadRipPackage) ctx.downloadRipPackage();
      });
    }
    return report;
  }

  function ripTools() {
    return [
      {
        id: 'rip-desk',
        label: 'RIP adjacency…',
        category: 'Print',
        desc: 'Phase 5: PDF/X profiles, plate preview, RIP package / webhook.',
        run: function (ctx) { openRipDesk(ctx.doc, ctx); },
      },
      {
        id: 'rip-validate',
        label: 'Validate for RIP',
        category: 'Print',
        desc: 'Check document against the selected RIP/PDF/X profile.',
        run: function (ctx) {
          const report = validatePdfxAgainstProfile(ctx.doc);
          ctx.commit();
          ctx.toast(report.summary);
          openRipDesk(ctx.doc, ctx);
        },
      },
      {
        id: 'rip-plates',
        label: 'Cycle separation plate',
        category: 'Print',
        desc: 'Preview C / M / Y / K / spot plates on canvas.',
        run: function (ctx) {
          const sep = cycleSeparation(ctx.doc);
          const label = SEPARATIONS.find(function (s) { return s.id === sep; });
          ctx.commit();
          if (ctx.render) ctx.render();
          ctx.toast(label ? label.label : 'Composite');
        },
      },
      {
        id: 'rip-overprint',
        label: 'Overprint preview',
        category: 'Print',
        desc: 'Multiply blend preview for overprint risk.',
        run: function (ctx) {
          ctx.doc.overprintPreview = !ctx.doc.overprintPreview;
          applySeparationMode(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.overprintPreview ? 'Overprint on' : 'Overprint off');
        },
      },
      {
        id: 'rip-download',
        label: 'Download RIP package',
        category: 'Print',
        desc: 'Press ZIP plus rip-ticket.json and validation report.',
        run: function (ctx) {
          if (ctx.downloadRipPackage) ctx.downloadRipPackage();
        },
      },
    ];
  }

  // Hook canvas print modes
  if (global.MegstudioPrint && MegstudioPrint.applyCanvasPrintModes) {
    const orig = MegstudioPrint.applyCanvasPrintModes;
    MegstudioPrint.applyCanvasPrintModes = function (doc) {
      orig(doc);
      applySeparationMode(doc);
    };
  }

  if (global.MegstudioData && MegstudioData.normalizeDocument) {
    const origN = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      origN(doc);
      normalizeRipDoc(doc);
      return doc;
    };
  }

  global.MegstudioRip = {
    RIP_PROFILES: RIP_PROFILES,
    SEPARATIONS: SEPARATIONS,
    normalizeRipDoc: normalizeRipDoc,
    profileMeta: profileMeta,
    applyRipProfile: applyRipProfile,
    applySeparationMode: applySeparationMode,
    setSeparation: setSeparation,
    cycleSeparation: cycleSeparation,
    validatePdfxAgainstProfile: validatePdfxAgainstProfile,
    buildRipTicket: buildRipTicket,
    submitRipWebhook: submitRipWebhook,
    openRipDesk: openRipDesk,
    ripTools: ripTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
