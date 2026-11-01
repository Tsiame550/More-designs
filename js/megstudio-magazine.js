/* megstudio-magazine.js — Magazine-specific: cover, TOC, folios, ads, preflight */
(function (global) {
  'use strict';

  const AD_SLOTS = [
    { id: 'banner', label: 'Banner (top)', w: 1, h: 0.12, x: 0, y: 0 },
    { id: 'square', label: 'Square (sidebar)', w: 0.28, h: 0.35, x: 0.68, y: 0.15 },
    { id: 'half', label: 'Half page', w: 0.48, h: 0.5, x: 0.26, y: 0.25 },
    { id: 'full', label: 'Full page', w: 1, h: 1, x: 0, y: 0 },
  ];

  const COVER_STYLES = [
    { id: 'photo', label: 'Photo cover' },
    { id: 'cutout', label: 'Type behind subject' },
  ];

  function resolveCoverStyle(style) {
    if (style === 'cutout' || style === 'bold') return 'cutout';
    return 'photo';
  }

  function fitMasthead(text, width, condensed) {
    const glyphs = Math.max(1, String(text || '').replace(/\s/g, '').length);
    const em = condensed ? 0.5 : 0.62;
    const size = Math.floor((width - 24) / (glyphs * em));
    return Math.max(72, Math.min(condensed ? 220 : 150, size));
  }

  function coverFonts() {
    const typo = global.MegstudioTypography;
    return {
      condensed: typo && typo.DISPLAY_CONDENSED ? typo.DISPLAY_CONDENSED : "'Bebas Neue', Impact, sans-serif",
      didot: typo && typo.DISPLAY_DIDOT ? typo.DISPLAY_DIDOT : "'Bodoni Moda', Didot, Georgia, serif",
      sans: 'Geist, system-ui, sans-serif',
    };
  }

  function existingCoverSrc(page) {
    const blocks = (page && page.blocks) || [];
    const slotted = blocks.find(function (b) {
      return b.type === 'image' && b.src && (b.templateSlot === 'cover-subject' || b.templateSlot === 'cover-hero');
    });
    if (slotted) return slotted.src;
    const any = blocks.find(function (b) { return b.type === 'image' && b.src; });
    return any ? any.src : '';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function uid(prefix) {
    return (prefix || 'mag') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function normalizeMagazineDoc(doc) {
    if (!doc) return doc;
    if (!doc.issue) doc.issue = { volume: '1', number: '1', date: '', price: '' };
    if (!Array.isArray(doc.adPlacements)) doc.adPlacements = [];
    if (doc.mastheadText == null) doc.mastheadText = '';
    if (doc.runningHeader == null) doc.runningHeader = true;
    return doc;
  }

  function pageSize(page, doc) {
    const fmt = (doc && doc.format) || 'letter';
    const f = global.MegstudioData && MegstudioData.FORMATS[fmt]
      ? MegstudioData.FORMATS[fmt]
      : { width: 816, height: 1056 };
    return { width: page.width || f.width, height: page.height || f.height, margin: page.margin || 56 };
  }

  function generateCover(doc, opts) {
    opts = opts || {};
    if (!doc || !global.MegstudioData) return null;
    normalizeMagazineDoc(doc);
    const fmt = doc.format || 'letter';
    const style = resolveCoverStyle(opts.style);
    const issue = doc.issue || {};
    const title = opts.title || issue.coverLine || 'Cover Story';
    const fonts = coverFonts();
    let coverPage = doc.pages[0];
    const keptSrc = existingCoverSrc(coverPage);
    if (!coverPage) {
      coverPage = MegstudioData.createPage('Cover', null, fmt);
      doc.pages.unshift(coverPage);
    }
    coverPage.name = 'Cover';
    coverPage.spreadRole = 'single';
    coverPage.coverRecipe = style;
    const sz = pageSize(coverPage, doc);
    const W = sz.width;
    const H = sz.height;
    const masthead = (doc.mastheadText || issue.publication || 'THE MAGAZINE').toUpperCase();
    const dateText = issue.date || 'November';
    const blocks = [];
    function add(type, props) {
      blocks.push(MegstudioData.createBlock(type, props));
    }
    const bw = 156;
    const bh = 72;
    const inset = 28;
    function addBarcode() {
      add('barcode', {
        x: W - bw - inset, y: H - bh - inset, width: bw, height: bh,
        fill: '#ffffff',
        barcodeValue: issue.barcode || '977123456789',
        barcodeFormat: issue.barcodeFormat === 'upca' ? 'upca' : 'ean13',
        zIndex: 9,
        templateSlot: 'cover-barcode', layerName: 'Barcode',
      });
    }
    function addPrice() {
      add('credit', {
        x: W - bw - inset, y: H - bh - inset - 28, width: bw, height: 16,
        text: issue.price || '$3.00', align: 'right', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 11, fontWeight: 600,
        letterSpacing: 1.2, fill: 'transparent', zIndex: 9,
        textStyleId: 'ts-cover-price',
        templateSlot: 'cover-price', layerName: 'Price',
      });
    }

    if (style === 'cutout') {
      const size = fitMasthead(masthead, W, true);
      const mastH = Math.round(size * 1.05);
      const subjectY = Math.round(mastH * 0.42);
      coverPage.background = '#8E1B2C';
      add('masthead', {
        x: 0, y: 8, width: W, height: mastH,
        text: masthead, align: 'center', color: '#ffffff',
        fontFamily: fonts.condensed, fontSize: size, fontWeight: 400,
        lineHeight: 0.9, letterSpacing: 1, uppercase: true, textNoWrap: true,
        fontStretch: 'condensed', fill: 'transparent', zIndex: 2,
        templateSlot: 'cover-masthead', layerName: 'Masthead',
      });
      add('image', {
        x: 0, y: subjectY, width: W, height: H - subjectY,
        src: keptSrc, text: keptSrc ? '' : 'Portrait',
        fill: 'transparent', objectFit: 'contain', zIndex: 5,
        templateSlot: 'cover-subject', layerName: 'Portrait',
      });
      add('dateline', {
        x: W - 240, y: 12 + mastH, width: 216, height: 22,
        text: dateText, align: 'right', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 12, fontWeight: 500,
        letterSpacing: 0.8, uppercase: true, fill: 'transparent', zIndex: 8,
        textStyleId: 'ts-cover-date',
        templateSlot: 'cover-date', layerName: 'Date',
      });
      add('kicker', {
        x: 28, y: Math.round(H * 0.46), width: 132, height: 88,
        text: 'In an era\nof noise', align: 'left', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 13, fontWeight: 600,
        lineHeight: 1.25, letterSpacing: 1.6, uppercase: false,
        openTypeFeatures: 'smcp', fill: 'transparent', zIndex: 8,
        textStyleId: 'ts-cover-rail',
        templateSlot: 'cover-kicker', layerName: 'Left rail',
      });
      add('kicker', {
        x: W - 160, y: Math.round(H * 0.46), width: 132, height: 72,
        text: 'The quiet\nissue', align: 'right', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 12, fontWeight: 600,
        lineHeight: 1.3, letterSpacing: 1.6, uppercase: false,
        openTypeFeatures: 'smcp', fill: 'transparent', zIndex: 8,
        textStyleId: 'ts-cover-rail',
        templateSlot: 'cover-rail-right', layerName: 'Right rail',
      });
      add('headline', {
        x: Math.round(W * 0.16), y: Math.round(H * 0.58), width: Math.round(W * 0.68), height: 92,
        text: title, align: 'center', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 26, fontWeight: 600,
        lineHeight: 1.05, letterSpacing: 1.2, uppercase: true, fill: 'transparent', zIndex: 8,
        textStyleId: 'ts-cover-quote',
        templateSlot: 'cover-headline', layerName: 'Cover line',
      });
      add('credit', {
        x: 48, y: H - 42, width: W - bw - inset - 72, height: 18,
        text: 'FASHION MAGAZINE', align: 'left', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 11, fontWeight: 500,
        letterSpacing: 3, uppercase: true, fill: 'transparent', zIndex: 8,
        templateSlot: 'cover-credit', layerName: 'Footer',
      });
      addPrice();
      addBarcode();
    } else {
      const size = fitMasthead(masthead, W - 32, false);
      const mastH = Math.round(size * 1.28);
      coverPage.background = '#111111';
      add('image', {
        x: 0, y: 0, width: W, height: H,
        src: keptSrc, text: keptSrc ? '' : 'Cover photo',
        fill: '#1c1917', objectFit: 'cover', zIndex: 1,
        templateSlot: 'cover-hero', layerName: 'Cover photo',
      });
      add('masthead', {
        x: 16, y: 28, width: W - 32, height: mastH,
        text: masthead, align: 'center', color: '#ffffff',
        fontFamily: fonts.didot, fontSize: size, fontWeight: 700,
        lineHeight: 0.92, letterSpacing: 0, uppercase: false, textNoWrap: true,
        textShadowBlur: 18, textShadowColor: '#ffffff',
        fill: 'transparent', zIndex: 6,
        templateSlot: 'cover-masthead', layerName: 'Masthead',
      });
      add('dateline', {
        x: W - 248, y: 28 + mastH, width: 220, height: 24,
        text: dateText, align: 'right', color: '#ffffff',
        fontFamily: fonts.didot, fontSize: 15, fontWeight: 500,
        letterSpacing: 0.8, uppercase: true, fill: 'transparent', zIndex: 7,
        textStyleId: 'ts-cover-date',
        templateSlot: 'cover-date', layerName: 'Date',
      });
      add('headline', {
        x: 40, y: Math.round(H * 0.64), width: Math.round(W * 0.52), height: 96,
        text: title, align: 'left', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 36, fontWeight: 500,
        lineHeight: 1.02, fill: 'transparent', textScrim: 'dark', zIndex: 7,
        templateSlot: 'cover-headline', layerName: 'Cover line',
      });
      add('deck', {
        x: 40, y: Math.round(H * 0.64) + 104, width: Math.round(W * 0.46), height: 72,
        text: 'The line sits on the dark part of the picture.', align: 'left', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 13, fontWeight: 400,
        lineHeight: 1.4, letterSpacing: 0.2, fill: 'transparent', textScrim: 'dark', zIndex: 7,
        textStyleId: 'ts-cover-deck',
        templateSlot: 'cover-dek', layerName: 'Deck',
      });
      add('credit', {
        x: 40, y: H - 64, width: 240, height: 18,
        text: 'Photo: Name', align: 'left', color: '#ffffff',
        fontFamily: fonts.sans, fontSize: 10, fontWeight: 400,
        letterSpacing: 0.4, fill: 'transparent', zIndex: 7,
        templateSlot: 'cover-credit', layerName: 'Credit',
      });
      addPrice();
      addBarcode();
    }

    coverPage.blocks = blocks;
    if (issue && title) issue.coverLine = title;
    return coverPage;
  }

  function ensureTocPage(doc) {
    if (!doc || !global.MegstudioData) return null;
    let tocPage = (doc.pages || []).find(function (p) {
      return (p.name || '').toLowerCase().indexOf('content') >= 0 ||
        (p.blocks || []).some(MegstudioData.isTocBlock);
    });
    if (!tocPage) {
      const fmt = doc.format || 'letter';
      tocPage = MegstudioData.createPage('Contents', 'toc', fmt);
      const insertAt = doc.pages.length > 1 ? 1 : doc.pages.length;
      doc.pages.splice(insertAt, 0, tocPage);
    }
    return tocPage;
  }

  function generateToc(doc) {
    if (!doc || !global.MegstudioData) return false;
    ensureTocPage(doc);
    MegstudioData.applyTocToDocument(doc);
    doc.autoToc = true;
    return true;
  }

  function manageHeadersFooters(doc, title) {
    if (!doc || !global.MegstudioData) return;
    normalizeMagazineDoc(doc);
    const pub = title || doc.mastheadText || 'Publication';
    doc.mastheadText = pub;
    MegstudioData.applyFoliosAll(doc, pub);
    if (doc.runningHeader) {
      (doc.pages || []).forEach(function (page, i) {
        if (i === 0) return;
        const sz = pageSize(page, doc);
        let header = (page.blocks || []).find(function (b) { return b.type === 'kicker' && b.headerRole; });
        if (!header) {
          header = MegstudioData.createBlock('kicker', {
            x: sz.margin, y: 24, width: sz.width - sz.margin * 2, height: 18,
            text: pub.toUpperCase(), align: 'center', headerRole: true, zIndex: 60,
          });
          page.blocks.push(header);
        } else {
          header.text = pub.toUpperCase();
        }
      });
    }
  }

  function syncPageNumbering(doc) {
    if (!doc || !global.MegstudioData) return;
    MegstudioData.syncPageNumbers(doc);
    (doc.pages || []).forEach(function (page, i) {
      const num = String(i + 1).padStart(2, '0');
      (page.blocks || []).forEach(function (b) {
        if (b.type === 'pagenum') b.text = num;
        if (b.type === 'folio') {
          const parts = (b.text || '').split('·');
          const pub = parts[0] ? parts[0].trim() : 'Publication';
          b.text = pub + '  ·  Page ' + num;
        }
      });
    });
  }

  function linkColumnFlow(doc, page, blockIds) {
    if (!page || !blockIds || blockIds.length < 2 || !global.MegstudioData) return false;
    const blocks = blockIds.map(function (id) {
      return (page.blocks || []).find(function (b) { return b.id === id; });
    }).filter(function (b) { return b && b.type === 'body'; });
    if (blocks.length < 2) return false;
    const tid = uid('col');
    blocks.forEach(function (b, i) {
      b.threadId = tid;
      b.threadNext = i < blocks.length - 1 ? blocks[i + 1].id : null;
      b.columnFlow = true;
    });
    if (global.MegstudioThread && global.MegstudioData) {
      const ref = MegstudioData.findBlockById(doc, blocks[0].id);
      if (ref) MegstudioThread.flowFromBlock(doc, blocks[0].id);
    }
    return true;
  }

  function insertPullquote(page, text, opts) {
    opts = opts || {};
    if (!page || !global.MegstudioData) return null;
    const sz = pageSize(page, { format: 'letter' });
    const b = MegstudioData.createBlock('pullquote', {
      x: opts.x != null ? opts.x : sz.margin,
      y: opts.y != null ? opts.y : 280,
      width: opts.width || Math.floor((sz.width - sz.margin * 2) * 0.85),
      height: opts.height || 100,
      text: text || '"Pull quote text here."',
      fontSize: opts.fontSize || 26,
      color: opts.color || '#000000',
      zIndex: MegstudioData.nextZIndex(page),
    });
    page.blocks.push(b);
    return b;
  }

  function pullquoteFromSelection(block) {
    if (!block || !block.text) return '"Selected quote"';
    const t = block.text.trim();
    const sentences = t.match(/[^.!?]+[.!?]+/g) || [t];
    const pick = sentences[0].trim();
    if (pick.length > 180) return '"' + pick.slice(0, 177).trim() + '…"';
    return pick.indexOf('"') === 0 ? pick : '"' + pick + '"';
  }

  function pageIndexOfBlock(doc, blockId) {
    for (let i = 0; i < (doc.pages || []).length; i++) {
      if ((doc.pages[i].blocks || []).some(function (b) { return b.id === blockId; })) return i;
    }
    return -1;
  }

  function ensureJumpLine(page, text, position) {
    const markerId = 'jump-' + text.replace(/\s+/g, '-').toLowerCase();
    let line = (page.blocks || []).find(function (b) { return b.jumpMarker === markerId; });
    const sz = pageSize(page, {});
    const y = position === 'top' ? (page.margin || 56) - 8 : (sz.height - (page.margin || 56) - 28);
    if (!line) {
      line = MegstudioData.createBlock('credit', {
        x: sz.margin, y: Math.max(8, y), width: sz.width - sz.margin * 2, height: 20,
        text: text, align: position === 'top' ? 'left' : 'right',
        color: '#6B7280', fontSize: 10, jumpMarker: markerId, zIndex: 55,
      });
      page.blocks.push(line);
    } else {
      line.text = text;
      line.y = Math.max(8, y);
    }
    return line;
  }

  function syncContinuationMarkers(doc) {
    if (!doc || !global.MegstudioData) return 0;
    let count = 0;
    const seen = {};
    (doc.pages || []).forEach(function (page) {
      (page.blocks || []).forEach(function (b) {
        if (!b.threadId || seen[b.threadId]) return;
        const chain = MegstudioData.getThreadChain(doc, b.id);
        if (chain.length < 2) return;
        seen[b.threadId] = true;
        for (let i = 0; i < chain.length - 1; i++) {
          const cur = chain[i];
          const next = chain[i + 1];
          const curPi = pageIndexOfBlock(doc, cur.id);
          const nextPi = pageIndexOfBlock(doc, next.id);
          if (curPi < 0 || nextPi < 0) continue;
          if (curPi !== nextPi) {
            ensureJumpLine(doc.pages[curPi], 'Continued on page ' + (nextPi + 1), 'bottom');
            ensureJumpLine(doc.pages[nextPi], 'Continued from page ' + (curPi + 1), 'top');
            count += 2;
          }
        }
      });
    });
    return count;
  }

  function updateIssue(doc, fields) {
    normalizeMagazineDoc(doc);
    Object.assign(doc.issue, fields || {});
    if (fields && fields.publication) doc.mastheadText = fields.publication;
    return doc.issue;
  }

  function openIssueModal(doc, onSave) {
    normalizeMagazineDoc(doc);
    const issue = doc.issue;
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    overlay.innerHTML =
      '<div class="meg-mag-modal">' +
      '<div class="meg-mag-head"><strong>Issue manager</strong><button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-mag-fields">' +
      '<label>Publication<input class="mag-pub" value="' + esc(issue.publication || doc.mastheadText || '') + '"/></label>' +
      '<label>Cover line<input class="mag-cover" value="' + esc(issue.coverLine || '') + '"/></label>' +
      '<label>Volume<input class="mag-vol" value="' + esc(issue.volume || '') + '"/></label>' +
      '<label>Number<input class="mag-num" value="' + esc(issue.number || '') + '"/></label>' +
      '<label>Date<input class="mag-date" value="' + esc(issue.date || '') + '"/></label>' +
      '<label>Price<input class="mag-price" value="' + esc(issue.price || '') + '"/></label>' +
      '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-mag-cancel">Cancel</button>' +
      '<button type="button" class="tb-btn primary meg-mag-save">Save issue</button>' +
      '</div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelector('.meg-mag-save').addEventListener('click', function () {
      const data = {
        publication: overlay.querySelector('.mag-pub').value.trim(),
        coverLine: overlay.querySelector('.mag-cover').value.trim(),
        volume: overlay.querySelector('.mag-vol').value.trim(),
        number: overlay.querySelector('.mag-num').value.trim(),
        date: overlay.querySelector('.mag-date').value.trim(),
        price: overlay.querySelector('.mag-price').value.trim(),
      };
      if (onSave) onSave(data);
      close();
    });
    overlay.querySelector('.meg-mag-close').addEventListener('click', close);
    overlay.querySelector('.meg-mag-cancel').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function placeAd(doc, page, slotId, advertiser) {
    if (!page || !global.MegstudioData) return null;
    const slot = AD_SLOTS.find(function (s) { return s.id === slotId; }) || AD_SLOTS[1];
    const sz = pageSize(page, doc);
    const m = sz.margin;
    const innerW = sz.width - m * 2;
    const innerH = sz.height - m * 2;
    const w = Math.floor(innerW * slot.w);
    const h = Math.floor(innerH * slot.h);
    const x = m + Math.floor(innerW * slot.x);
    const y = m + Math.floor(innerH * slot.y);
    const adBlock = MegstudioData.createBlock('image', {
      x: x, y: y, width: w, height: h,
      text: advertiser || 'Advertisement',
      fill: '#F3F4F6', adSlot: true, zIndex: MegstudioData.nextZIndex(page),
    });
    page.blocks.push(adBlock);
    const label = MegstudioData.createBlock('credit', {
      x: x, y: y + h + 4, width: w, height: 16,
      text: 'Ad: ' + (advertiser || 'Advertiser'), color: '#9CA3AF', adSlot: true,
      zIndex: adBlock.zIndex + 1,
    });
    page.blocks.push(label);
    normalizeMagazineDoc(doc);
    doc.adPlacements.push({
      id: uid('ad'),
      pageId: page.id,
      blockId: adBlock.id,
      slot: slotId,
      advertiser: advertiser || 'Advertiser',
    });
    return adBlock;
  }

  function colorLum(c) {
    if (!c || typeof c !== 'string' || c.charAt(0) !== '#') return null;
    let hex = c.slice(1);
    if (hex.length === 3) hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
    if (hex.length < 6) return null;
    function lin(v) {
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }
    const r = lin(parseInt(hex.slice(0, 2), 16) / 255);
    const g = lin(parseInt(hex.slice(2, 4), 16) / 255);
    const b = lin(parseInt(hex.slice(4, 6), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(a, b) {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    return (hi + 0.05) / (lo + 0.05);
  }

  function isCoverPage(page, index) {
    if (index === 0) return true;
    if (page && page.coverRecipe) return true;
    return (page && page.name || '').toLowerCase().indexOf('cover') >= 0;
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function imageBehind(block, page) {
    let found = null;
    (page.blocks || []).forEach(function (other) {
      if (!other || other.id === block.id || other.type !== 'image') return;
      if ((other.zIndex || 0) > (block.zIndex || 0)) return;
      if (!rectsOverlap(block, other)) return;
      if (!found || (other.zIndex || 0) >= (found.zIndex || 0)) found = other;
    });
    return found;
  }

  const COVER_TEXT = {
    masthead: 1, headline: 1, deck: 1, dateline: 1, kicker: 1, credit: 1, subhead: 1, pullquote: 1,
  };

  function coverProofIssues(doc, lumById) {
    const issues = [];
    if (!doc) return issues;
    const bleed = global.MegstudioData ? MegstudioData.getBleedSize(doc) : (doc.bleedSize || 9);
    (doc.pages || []).forEach(function (page, pi) {
      if (!isCoverPage(page, pi)) return;
      const W = page.width || 816;
      const H = page.height || 1056;
      const margin = page.margin != null ? page.margin : 56;
      (page.blocks || []).forEach(function (b) {
        if (!b || b.layerHidden) return;
        const name = global.MegstudioData ? MegstudioData.blockLabel(b) : (b.type || 'type');
        if (b.type === 'masthead' || b.templateSlot === 'cover-masthead') {
          if (b.x >= margin && (b.x + b.width) <= W - margin) {
            issues.push({
              level: 'warn',
              code: 'masthead-inset',
              msg: 'Page ' + (pi + 1) + ': masthead stops inside the margin. A cover masthead should reach the trim.',
            });
          }
        }
        if (b.type === 'barcode' || b.templateSlot === 'cover-barcode') {
          const inBleed = b.x < bleed || b.y < bleed || (b.x + b.width) > W - bleed || (b.y + b.height) > H - bleed;
          if (inBleed) {
            issues.push({
              level: 'error',
              code: 'barcode-bleed',
              msg: 'Page ' + (pi + 1) + ': barcode sits in the bleed. Keep it inside the trim, with its quiet zone.',
            });
          }
        }
        if (!COVER_TEXT[b.type] || !b.text) return;
        const textLum = colorLum(b.color || '#111827');
        if (textLum == null || textLum < 0.72) return;
        let back = null;
        if (b.textScrim === 'dark') back = 0.06;
        else if (b.textScrim === 'light') back = 0.94;
        else if (lumById && typeof lumById[b.id] === 'number') back = lumById[b.id];
        else {
          const behind = imageBehind(b, page);
          if (behind && behind.src) return;
          const fill = behind && behind.fill && behind.fill !== 'transparent' ? behind.fill : (page.background || '#ffffff');
          back = colorLum(fill);
        }
        if (back == null) return;
        if (contrastRatio(textLum, back) < 3) {
          issues.push({
            level: 'warn',
            code: 'cover-contrast',
            msg: 'Page ' + (pi + 1) + ': white type on "' + name + '" fails contrast on the pixels behind it.',
          });
        }
      });
    });
    return issues;
  }

  function sampleCoverLuminance(doc) {
    const map = {};
    if (typeof document === 'undefined' || !doc || !document.querySelector) return map;
    const stage = document.querySelector('.page-stage');
    if (!stage) return map;
    (doc.pages || []).forEach(function (page, pi) {
      if (!isCoverPage(page, pi)) return;
      (page.blocks || []).forEach(function (b) {
        if (!COVER_TEXT[b.type] || b.textScrim === 'dark') return;
        const textLum = colorLum(b.color || '#111827');
        if (textLum == null || textLum < 0.72) return;
        const el = stage.querySelector('.block[data-id="' + b.id + '"]');
        if (!el) return;
        const tr = el.getBoundingClientRect();
        let worst = null;
        stage.querySelectorAll('.block.image img').forEach(function (img) {
          if (!img.naturalWidth) return;
          const ir = img.getBoundingClientRect();
          const x0 = Math.max(tr.left, ir.left);
          const y0 = Math.max(tr.top, ir.top);
          const x1 = Math.min(tr.right, ir.right);
          const y1 = Math.min(tr.bottom, ir.bottom);
          if (x1 - x0 < 2 || y1 - y0 < 2) return;
          const pts = [
            [(x0 + x1) / 2, (y0 + y1) / 2],
            [x0 + 2, y0 + 2],
            [x1 - 2, y0 + 2],
            [x0 + 2, y1 - 2],
            [x1 - 2, y1 - 2],
          ];
          pts.forEach(function (pt) {
            const nx = (pt[0] - ir.left) / ir.width;
            const ny = (pt[1] - ir.top) / ir.height;
            if (nx < 0 || ny < 0 || nx > 1 || ny > 1) return;
            try {
              const c = document.createElement('canvas');
              c.width = 1;
              c.height = 1;
              const ctx = c.getContext('2d');
              const sx = Math.min(img.naturalWidth - 1, Math.max(0, Math.floor(nx * img.naturalWidth)));
              const sy = Math.min(img.naturalHeight - 1, Math.max(0, Math.floor(ny * img.naturalHeight)));
              ctx.drawImage(img, sx, sy, 1, 1, 0, 0, 1, 1);
              const px = ctx.getImageData(0, 0, 1, 1).data;
              if (px[3] < 16) return;
              const lum = colorLum('#' + [px[0], px[1], px[2]].map(function (n) {
                const h = n.toString(16);
                return h.length === 1 ? '0' + h : h;
              }).join(''));
              if (lum == null) return;
              if (worst == null || lum > worst) worst = lum;
            } catch (err) { /* tainted canvas: skip this photo */ }
          });
        });
        if (worst != null) map[b.id] = worst;
      });
    });
    return map;
  }

  function runPreflight(doc) {
    const issues = [];
    if (!doc) return issues;
    normalizeMagazineDoc(doc);
    if (!doc.issue.date) issues.push({ level: 'warn', msg: 'Issue date is not set.' });
    if (!doc.pages || !doc.pages.length) issues.push({ level: 'error', msg: 'Document has no pages.' });
    const hasCover = (doc.pages || []).some(function (p, i) {
      return i === 0 && ((p.name || '').toLowerCase().indexOf('cover') >= 0 || p.spreadRole === 'single');
    });
    if (!hasCover) issues.push({ level: 'warn', msg: 'No dedicated cover page detected.' });
    let tocFresh = true;
    if (global.MegstudioData) {
      const expectedToc = MegstudioData.generateTocText(doc);
      (doc.pages || []).forEach(function (p) {
        (p.blocks || []).forEach(function (b) {
          if (MegstudioData.isTocBlock(b) && b.text !== expectedToc) tocFresh = false;
        });
      });
    }
    if (!tocFresh) issues.push({ level: 'warn', msg: 'Table of contents is out of date. Run TOC generator.' });
    (doc.pages || []).forEach(function (page, pi) {
      (page.blocks || []).forEach(function (b) {
        if (b.type === 'image' && !b.src) {
          issues.push({ level: 'error', msg: 'Page ' + (pi + 1) + ': image frame has no source.' });
        }
        if (b.type === 'body' && global.MegstudioLayout && MegstudioLayout.detectOverflow(b, doc)) {
          issues.push({ level: 'warn', msg: 'Page ' + (pi + 1) + ': text overflow in "' + MegstudioData.blockLabel(b) + '".' });
        }
        if (b.type === 'body' && b.text && !b.threadNext && global.MegstudioLayout && MegstudioLayout.detectOverflow(b, doc)) {
          issues.push({ level: 'error', msg: 'Page ' + (pi + 1) + ': unthreaded overflow — enable auto pagination.' });
        }
        if ((b.fontSize || 0) < 8 && b.text) {
          issues.push({ level: 'warn', msg: 'Page ' + (pi + 1) + ': very small type (' + b.fontSize + 'px).' });
        }
      });
      const hasFolio = (page.blocks || []).some(function (b) { return b.type === 'folio'; });
      if (pi > 0 && !hasFolio) {
        issues.push({ level: 'info', msg: 'Page ' + (pi + 1) + ': no folio/footer line.' });
      }
    });
  if (doc.showBleed === false) {
      issues.push({ level: 'info', msg: 'Bleed guides are off — verify print bleed before export.' });
    }
    if (global.MegstudioPrint) {
      const printReport = MegstudioPrint.runPrintPreflight(doc);
      issues.push.apply(issues, printReport.issues);
    }
    issues.push.apply(issues, coverProofIssues(doc, sampleCoverLuminance(doc)));
    return issues;
  }

  function openPreflightModal(doc, onFix) {
    const issues = runPreflight(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = issues.length
      ? issues.map(function (it) {
        return '<div class="meg-preflight-row meg-pf-' + it.level + '"><span class="meg-pf-level">' + it.level + '</span>' + it.msg + '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">No issues found — ready for print.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal">' +
      '<div class="meg-mag-head"><strong>Print preflight</strong><button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button>' +
      (issues.length ? '<button type="button" class="tb-btn primary meg-preflight-fix">Auto-fix</button>' : '') +
      '</div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (btn) {
      btn.addEventListener('click', close);
    });
    overlay.querySelector('.meg-preflight-fix') && overlay.querySelector('.meg-preflight-fix').addEventListener('click', function () {
      if (onFix) onFix();
      close();
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    return issues;
  }

  function autoFixPreflight(doc) {
    let n = 0;
    generateToc(doc);
    n++;
    manageHeadersFooters(doc);
    n++;
    syncPageNumbering(doc);
    n++;
    syncContinuationMarkers(doc);
    if (global.MegstudioLayout) {
      const r = MegstudioLayout.autoPaginateDocument(doc);
      if (r.changed || r.pagesCreated) n++;
    }
    return n;
  }

  function openOnboardingWizard(doc, callbacks) {
    callbacks = callbacks || {};
    normalizeMagazineDoc(doc);
    const templates = global.MegstudioData ? MegstudioData.TEMPLATES : [];
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay meg-onboard-overlay';
    const tplOptions = templates.map(function (t, i) {
      return '<option value="' + esc(t.id) + '"' + (i === 1 ? ' selected' : '') + '>' + esc(t.label) + ' — ' + esc(t.desc) + '</option>';
    }).join('');
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-onboard-modal">' +
      '<div class="meg-mag-head"><strong>New issue setup</strong></div>' +
      '<div class="meg-onboard-body">' +
      '<p class="meg-onboard-lead">Choose a starting template and set your publication details.</p>' +
      '<label>Template<select class="onboard-template">' + tplOptions + '</select></label>' +
      '<label>Publication<input class="onboard-pub" value="' + esc(doc.mastheadText || (doc.issue && doc.issue.publication) || '') + '" placeholder="THE MAGAZINE"/></label>' +
      '<label>Cover headline<input class="onboard-cover" value="' + esc((doc.issue && doc.issue.coverLine) || '') + '" placeholder="Cover Story"/></label>' +
      '<label class="onboard-check"><input type="checkbox" class="onboard-cover-gen" checked/> Generate cover layout</label>' +
      '<label class="onboard-check"><input type="checkbox" class="onboard-toc" checked/> Refresh table of contents</label>' +
      '<label class="onboard-check"><input type="checkbox" class="onboard-folios" checked/> Add folios &amp; running headers</label>' +
      '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn onboard-skip">Skip</button>' +
      '<button type="button" class="tb-btn primary onboard-go">Create issue</button>' +
      '</div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    function apply(skip) {
      if (skip) {
        doc.onboardingComplete = true;
        if (callbacks.onSkip) callbacks.onSkip();
        close();
        return;
      }
      const templateId = overlay.querySelector('.onboard-template').value;
      const publication = overlay.querySelector('.onboard-pub').value.trim();
      const coverLine = overlay.querySelector('.onboard-cover').value.trim();
      const generateCover = overlay.querySelector('.onboard-cover-gen').checked;
      const generateToc = overlay.querySelector('.onboard-toc').checked;
      const folios = overlay.querySelector('.onboard-folios').checked;
      if (callbacks.onApply) {
        callbacks.onApply({
          templateId: templateId,
          publication: publication,
          coverLine: coverLine,
          generateCover: generateCover,
          generateToc: generateToc,
          folios: folios,
        });
      }
      close();
    }
    overlay.querySelector('.onboard-skip').addEventListener('click', function () { apply(true); });
    overlay.querySelector('.onboard-go').addEventListener('click', function () { apply(false); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) apply(true); });
  }

  function magazineTools() {
    return [
      {
        id: 'mag-cover',
        label: 'Cover generator',
        category: 'Magazine',
        desc: 'Build or refresh the cover page from issue metadata.',
        run: async function (ctx) {
          const styles = COVER_STYLES.map(function (s, i) { return (i + 1) + '. ' + s.label; }).join('\n');
          const pick = await ctx.prompt('Cover style (number):\n' + styles, '1');
          const style = COVER_STYLES[parseInt(pick, 10) - 1] || COVER_STYLES[0];
          const title = await ctx.prompt('Cover headline', (ctx.doc.issue && ctx.doc.issue.coverLine) || 'Cover Story');
          if (title == null) return;
          generateCover(ctx.doc, { style: style.id, title: title, subtitle: null });
          ctx.commit();
          ctx.toast('Cover generated: ' + style.label);
        },
      },
      {
        id: 'mag-toc',
        label: 'Table of contents',
        category: 'Magazine',
        desc: 'Generate or refresh the contents page from all pages.',
        run: async function (ctx) {
          generateToc(ctx.doc);
          ctx.commit();
          ctx.toast('Table of contents updated.');
        },
      },
      {
        id: 'mag-header-footer',
        label: 'Header / footer manager',
        category: 'Magazine',
        desc: 'Sync running headers and folio footers on all pages.',
        run: async function (ctx) {
          const title = await ctx.prompt('Publication name', ctx.doc.mastheadText || ctx.fileName || 'Magazine');
          if (title == null) return;
          manageHeadersFooters(ctx.doc, title);
          ctx.commit();
          ctx.toast('Headers and footers updated.');
        },
      },
      {
        id: 'mag-page-numbers',
        label: 'Page numbering',
        category: 'Magazine',
        desc: 'Sync page numbers on pagenum and folio blocks.',
        run: async function (ctx) {
          syncPageNumbering(ctx.doc);
          ctx.commit();
          ctx.toast('Page numbers synced.');
        },
      },
      {
        id: 'mag-column-flow',
        label: 'Column flow engine',
        category: 'Magazine',
        desc: 'Link selected body columns for text to flow left-to-right.',
        run: async function (ctx) {
          const page = ctx.page();
          const ids = ctx.selectedIds ? ctx.selectedIds() : [];
          if (!page || ids.length < 2) { ctx.toast('Select 2+ body columns.'); return; }
          if (linkColumnFlow(ctx.doc, page, ids)) {
            ctx.commit();
            ctx.toast('Columns linked for text flow.');
          } else {
            ctx.toast('Select body text columns only.');
          }
        },
      },
      {
        id: 'mag-pullquote',
        label: 'Pull quote',
        category: 'Magazine',
        desc: 'Insert a pull quote from selected text or custom copy.',
        run: async function (ctx) {
          const page = ctx.page();
          const b = ctx.selectedBlock();
          if (!page) return;
          const text = b && b.text
            ? pullquoteFromSelection(b)
            : (await ctx.prompt('Pull quote text', '"A compelling quote from the story."') || '');
          if (!text) return;
          insertPullquote(page, text);
          ctx.commit();
          ctx.toast('Pull quote placed.');
        },
      },
      {
        id: 'mag-continuation',
        label: 'Article continuation',
        category: 'Magazine',
        desc: 'Add "Continued on page X" / "Continued from page Y" jump lines.',
        run: async function (ctx) {
          const n = syncContinuationMarkers(ctx.doc);
          ctx.commit();
          ctx.toast(n ? 'Updated ' + n + ' jump line(s).' : 'No cross-page threads found.');
        },
      },
      {
        id: 'mag-issue',
        label: 'Issue manager',
        category: 'Magazine',
        desc: 'Edit volume, number, date, price, and publication name.',
        run: async function (ctx) {
          openIssueModal(ctx.doc, function (data) {
            updateIssue(ctx.doc, data);
            ctx.commit();
            ctx.toast('Issue metadata saved.');
          });
        },
      },
      {
        id: 'mag-ad',
        label: 'Ad placement',
        category: 'Magazine',
        desc: 'Place a standard ad slot on the current page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const labels = AD_SLOTS.map(function (s, i) { return (i + 1) + '. ' + s.label; }).join('\n');
          const pick = await ctx.prompt('Ad slot (number):\n' + labels, '2');
          if (!pick) return;
          const slot = AD_SLOTS[parseInt(pick, 10) - 1] || AD_SLOTS[1];
          const adv = await ctx.prompt('Advertiser name', 'Advertiser') || 'Advertiser';
          placeAd(ctx.doc, page, slot.id, adv);
          ctx.commit();
          ctx.toast('Ad placed: ' + slot.label);
        },
      },
      {
        id: 'mag-preflight',
        label: 'Print preflight',
        category: 'Magazine',
        desc: 'Check overflow, images, TOC, folios, and issue metadata before print.',
        run: async function (ctx) {
          openPreflightModal(ctx.doc, function () {
            autoFixPreflight(ctx.doc);
            ctx.commit();
            ctx.toast('Auto-fix applied.');
          });
        },
      },
    ];
  }

  global.MegstudioMagazine = {
    AD_SLOTS: AD_SLOTS,
    COVER_STYLES: COVER_STYLES,
    normalizeMagazineDoc: normalizeMagazineDoc,
    generateCover: generateCover,
    generateToc: generateToc,
    manageHeadersFooters: manageHeadersFooters,
    syncPageNumbering: syncPageNumbering,
    linkColumnFlow: linkColumnFlow,
    insertPullquote: insertPullquote,
    syncContinuationMarkers: syncContinuationMarkers,
    updateIssue: updateIssue,
    openIssueModal: openIssueModal,
    placeAd: placeAd,
    runPreflight: runPreflight,
    coverProofIssues: coverProofIssues,
    openPreflightModal: openPreflightModal,
    autoFixPreflight: autoFixPreflight,
    openOnboardingWizard: openOnboardingWizard,
    magazineTools: magazineTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
