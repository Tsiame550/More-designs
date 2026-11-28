/* studio-export.js — Preview & print-ready HTML for magazines */
(/** Initialize the studio export module in its private scope. */ function (global) {
  'use strict';

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Block style. Returns the result of parts.join. */
  function blockStyle(b) {
    const parts = [
      'position:absolute',
      'left:' + b.x + 'px',
      'top:' + b.y + 'px',
      'width:' + b.width + 'px',
      'height:' + b.height + 'px',
    ];
    if (b.zIndex != null) parts.push('z-index:' + b.zIndex);
    if (b.opacity != null && b.opacity < 1) parts.push('opacity:' + b.opacity);
    if (b.rotation) parts.push('transform:rotate(' + b.rotation + 'deg)', 'transform-origin:center center');
    if (b.borderRadius) parts.push('border-radius:' + b.borderRadius + 'px');
    if (b.blendMode && b.blendMode !== 'normal') parts.push('mix-blend-mode:' + b.blendMode);
    if (b.uppercase) parts.push('text-transform:uppercase');
    if (b.type === 'sidebar') parts.push('background:' + esc(b.fill || '#F9FAFB'), 'border-left:3px solid #000000', 'padding:10px');
    if (b.textScrim === 'dark' || b.textScrim === 'light') {
      const scrim = b.textScrim === 'dark'
        ? 'linear-gradient(to bottom, rgba(0,0,0,0.12), rgba(0,0,0,0.62))'
        : 'linear-gradient(to bottom, rgba(255,255,255,0.12), rgba(255,255,255,0.72))';
      parts.push('background:' + scrim, 'padding:8px 10px', 'box-sizing:border-box');
    }
    if (global.StudioComposite) parts.push(StudioComposite.effectCss(b));
    return parts.join(';');
  }

  /** Compute text block css. */
  function textBlockCss(b, doc) {
    if (global.StudioTypography) {
      const rb = StudioTypography.resolveTypo(
        global.StudioData ? StudioData.resolveBlockProps(b, doc || { textStyles: [] }) : b,
        doc
      );
      let css = StudioTypography.typographyCss(rb, doc);
      if (rb.columnCount > 1) css += ';column-count:' + rb.columnCount;
      if (rb.textVertical) css += ';writing-mode:vertical-rl;text-orientation:mixed';
      if (rb.hyphenate) css += ';hyphens:auto;-webkit-hyphens:auto';
      if (rb.align === 'justify') css += ';text-align:justify;text-align-last:left';
      return css;
    }
    return 'font-size:' + (b.fontSize || 14) + 'px;font-family:' + (b.fontFamily || 'Geist, system-ui, sans-serif') + ';' +
      'font-weight:' + (b.fontWeight || 400) + ';font-style:' + (b.fontStyle || 'normal') + ';' +
      'letter-spacing:' + (b.letterSpacing || 0) + 'px;color:' + esc(b.color || '#111827') + ';' +
      'text-align:' + (b.align || 'left') + ';line-height:' + (b.lineHeight || 1.4);
  }

  /** Render export image. */
  function renderExportImage(b) {
    const rb = global.StudioImages ? StudioImages.resolveImage(b) : b;
    const base = blockStyle(b);
    const extra = global.StudioImages ? StudioImages.imageExtraBlockStyle(rb) : '';
    const inner = global.StudioImages
      ? StudioImages.renderImageHtml(b)
      : '<img src="' + esc(b.src) + '" alt="" style="object-fit:' + esc(b.objectFit || 'cover') + '"/>';
    return '<div class="studio-img-block" style="' + base + ';' + extra + ';overflow:hidden">' + inner + '</div>';
  }

  /** Block html. */
  function blockHtml(b, doc, page) {
    if (b.menuTable && global.StudioFeatures) return '<div style="' + blockStyle(b) + ';overflow:hidden">' + StudioFeatures.menuHtml(b) + '</div>';
    if (b.layerHidden || b.type === 'group') return '';
    const base = blockStyle(b);
    const dropClass = b.dropcap ? ' class="dropcap"' : '';
    if (b.type === 'barcode' && global.MoreEan) {
      return '<div style="' + base + ';background:#ffffff;overflow:hidden">' +
        MoreEan.renderSvg(b.barcodeValue, { format: b.barcodeFormat }) + '</div>';
    }
    if (b.type === 'image' && b.src) {
      return global.StudioImages
        ? renderExportImage(b)
        : '<img src="' + esc(b.src) + '" alt="" style="' + base + ';object-fit:' + esc(b.objectFit || 'cover') + '"/>';
    }
    if (b.type === 'image') {
      if (b.adSlot) {
        return '<div style="' + base + ';background:' + esc(b.fill || '#F3F4F6') + ';display:flex;align-items:center;justify-content:center;color:#9CA3AF;font-size:12px;border:1px dashed #D1D5DB">' + esc(b.text || 'Advertisement') + '</div>';
      }
      return '';
    }
    if (b.type === 'divider' || b.type === 'shape') {
      if (global.StudioShapes && b.type === 'shape') {
        return '<div style="' + base + '">' + StudioShapes.renderShapeSvg(b) + '</div>';
      }
      return '<div style="' + base + ';background:' + esc(b.fill || '#D1D5DB') + '"></div>';
    }
    if (b.type === 'table') {
      const tbl = global.StudioDataviz
        ? StudioDataviz.renderTableHtml(b)
        : (global.StudioPrint ? StudioPrint.renderTableHtml(b) : '');
      return '<div style="' + base + ';overflow:hidden;padding:4px">' + tbl + '</div>';
    }
    if (b.type === 'chart') {
      const chart = global.StudioDataviz ? StudioDataviz.renderChartHtml(b) : '';
      return '<div style="' + base + ';overflow:hidden">' + chart + '</div>';
    }
    const rb = global.StudioData && doc ? StudioData.resolveBlockProps(b, doc) : b;
    if (rb.articleStats && page && global.StudioEditorial) {
      const statsText = StudioEditorial.resolveArticleStatsText(rb, page, doc);
      return '<div style="' + base + ';font-size:' + (rb.fontSize || 11) + 'px;color:' + esc(rb.color || '#6B7280') + '">' + esc(statsText) + '</div>';
    }
    if (rb.textOnPath && global.StudioTypography) {
      return '<div style="' + base + '">' + StudioTypography.renderTextContent(rb, doc, []) + '</div>';
    }
    const pageBlocks = page && page.blocks ? page.blocks : [];
    let inner = rb.textWrap && global.StudioTypography
      ? StudioTypography.renderTextContent(rb, doc, pageBlocks)
      : (global.StudioTypography
        ? StudioTypography.formatParagraphs(rb.text, rb.paragraphSpacing, esc, StudioTypography.inlineRuns(rb))
        : esc(rb.text || ''));
    if(!rb.textWrap&&global.StudioTextMaterials)inner=StudioTextMaterials.wrap(rb,inner);
    let textExtra = '';
    if (rb.jumpMarker) textExtra += 'font-style:italic;color:#6B7280;font-size:' + (rb.fontSize || 10) + 'px;';
    if (rb.adSlot) textExtra += 'color:#9CA3AF;font-size:' + (rb.fontSize || 10) + 'px;';
    const clip = (rb.textShadowBlur || rb.textStrokeWidth || rb.textMaterial) ? 'overflow:visible' : 'overflow:hidden';
    return '<div' + dropClass + ' style="' + base + ';' + esc(textBlockCss(rb, doc)) + ';' + textExtra + 'white-space:' + (rb.textNoWrap ? 'nowrap' : 'pre-wrap') + ';' + clip + '">' + inner + '</div>';
  }

  /** Compute crop marks svg. */
  function cropMarksSvg(w, h, bleed) {
    const W = w + bleed * 2;
    const H = h + bleed * 2;
    const len = 16;
    const b = bleed;
    const x1 = b;
    const y1 = b;
    const x2 = b + w;
    const y2 = b + h;
    return '<svg xmlns="http://www.w3.org/2000/svg" class="studio-crop-marks" style="position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<rect x="' + x1 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="none" stroke="#bbb" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x1 + ' ' + y1 + ' H' + (x1 - len) + '"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x2 + ' ' + y1 + ' H' + (x2 + len) + '"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x1 + ' ' + y2 + ' H' + (x1 - len) + '"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x2 + ' ' + y2 + ' H' + (x2 + len) + '"/>' +
      '</svg>';
  }

  /** Build print page html. */
  function buildPrintPageHtml(p, doc, bleed) {
    bleed = bleed == null ? 9 : bleed;
    const w = p.width || 816;
    const h = p.height || 1056;
    const W = w + bleed * 2;
    const H = h + bleed * 2;
    const inner = pageHtml(p, doc).replace('class="studio-page"', 'class="studio-page studio-trim"');
    return '<div class="studio-print-sheet" style="position:relative;width:' + W + 'px;height:' + H + 'px;background:#fff;margin:0 auto">' +
      '<div style="position:absolute;left:' + bleed + 'px;top:' + bleed + 'px">' + inner + '</div>' +
      cropMarksSvg(w, h, bleed) + '</div>';
  }

  /** Build print document html. */
  function buildPrintDocumentHtml(doc, title, opts) {
    opts = opts || {};
    const bleed = opts.bleed != null ? opts.bleed : (global.StudioData ? StudioData.getBleedSize(doc) : 9);
    const pages = (doc.pages || []).map(/** Build print page html. */ function (p) { return buildPrintPageHtml(p, doc, bleed); }).join('\n');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
      '<title>' + esc(title || 'Magazine') + ' — Print</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
      '<style>' +
      exportExtraCss(doc) +
      '*{box-sizing:border-box;margin:0;padding:0}' +
      'body{background:#fff;font-family:Geist,system-ui,sans-serif}' +
      '.studio-wrap{padding:0;display:flex;flex-direction:column;align-items:center;gap:0}' +
      '.studio-print-sheet{page-break-after:always}' +
      '.studio-print-sheet:last-child{page-break-after:auto}' +
      '@media print{.studio-print-sheet{margin:0!important}}' +
      '@page{margin:0}' +
      '</style></head><body><div class="studio-wrap">' + pages + '</div></body></html>';
  }

  /** Build epub html. */
  function buildEpubHtml(doc, title) {
    const chapters = (doc.pages || []).map(/** Complete map; run StudioData.getEffectiveBlocks and esc. */ function (p, i) {
      const blocks = global.StudioData ? StudioData.getEffectiveBlocks(p, doc) : (p.blocks || []);
      const body = blocks.filter(/** Exclude b.layer hidden and exclude b.type against group and exclude b.type against image or select b.src. */ function (b) {
        return !b.layerHidden && b.type !== 'group' && (b.type !== 'image' || b.src);
      }).map(/** Build the formatted text. */ function (b) {
        if (b.type === 'headline' || b.type === 'masthead') return '<h1>' + esc(b.text || '') + '</h1>';
        if (b.type === 'subhead' || b.type === 'deck') return '<h2>' + esc(b.text || '') + '</h2>';
        if (b.type === 'kicker' || b.type === 'dateline') return '<p class="kicker">' + esc(b.text || '') + '</p>';
        if (b.type === 'byline' || b.type === 'credit') return '<p class="meta">' + esc(b.text || '') + '</p>';
        if (b.type === 'pullquote' || b.type === 'sidebar') return '<blockquote>' + esc(b.text || '') + '</blockquote>';
        if (b.type === 'image' && b.src) return '<figure><img src="' + esc(b.src) + '" alt=""/><figcaption>' + esc(b.text || '') + '</figcaption></figure>';
        if (b.type === 'body' || b.type === 'caption') return '<p>' + esc(b.text || '').replace(/\n/g, '<br/>') + '</p>';
        return '';
      }).join('\n');
      return '<section id="chapter-' + (i + 1) + '"><h1 class="chapter-title">' + esc(p.name || ('Page ' + (i + 1))) + '</h1>' + body + '</section>';
    }).join('\n');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(title || 'Edition') + '</title>' +
      '<style>body{max-width:680px;margin:0 auto;padding:24px;font-family:Georgia,serif;line-height:1.65;color:#111}' +
      'h1{font-size:1.8rem;margin:1.5rem 0 .75rem}h2{font-size:1.2rem;color:#444;margin:1rem 0}' +
      '.kicker,.meta{font-size:.85rem;color:#666;text-transform:uppercase;letter-spacing:.06em}' +
      'blockquote{border-left:3px solid #000000;margin:1rem 0;padding:.5rem 1rem;background:#f9fafb;font-style:italic}' +
      'figure{margin:1.5rem 0}figure img{max-width:100%;height:auto}section{page-break-after:always;margin-bottom:3rem}' +
      '.chapter-title{font-size:1rem;color:#000000;text-transform:uppercase;letter-spacing:.1em;border-bottom:1px solid #ddd;padding-bottom:.5rem}</style></head><body>' +
      '<header><h1>' + esc(title || 'Edition') + '</h1></header>' + chapters + '</body></html>';
  }

  /** Download epub. Returns the result of StudioEpub.downloadEpub. */
  function downloadEpub(doc, title) {
    if (global.StudioEpub && StudioEpub.downloadEpub) {
      return StudioEpub.downloadEpub(doc, title);
    }
    const html = buildEpubHtml(doc, title);
    const blob = new Blob([html], { type: 'application/xhtml+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (title || 'edition').replace(/[^\w\-]+/g, '-').toLowerCase() + '-digital.html';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /** Export blocks. Returns blocks. */
  function exportBlocks(p, doc) {
    const blocks = global.StudioData
      ? StudioData.getEffectiveBlocks(p, doc || {}).slice()
      : (p.blocks || []).slice();
    if (global.StudioData && doc && StudioData.getSpreadPair && StudioData.spreadSpanShift) {
      const pair = StudioData.getSpreadPair(doc, p.id);
      if (pair && pair[0] && pair[1] && pair[1].id === p.id) {
        StudioData.getEffectiveBlocks(pair[0], doc).forEach(/** Apply StudioData.spreadSpanShift to this entry. */ function (b) {
          if (!b.spreadSpan || b.layerHidden) return;
          const shift = StudioData.spreadSpanShift(b, pair[0].width);
          blocks.push(Object.assign({}, b, shift));
        });
      }
    }
    return blocks;
  }

  /** Compute page html. */
  function pageHtml(p, doc) {
    const w = p.width || 816;
    const h = p.height || 1056;
    const blocks = exportBlocks(p, doc).map(/** Block html. */ function (b) {
      const resolved = global.StudioData ? StudioData.resolveBlockProps(b, doc || {}) : b;
      return blockHtml(resolved, doc, p);
    }).join('');
    return '<div class="studio-page" style="isolation:isolate;position:relative;width:' + w + 'px;height:' + h + 'px;background:' + esc(p.background || '#fff') + ';overflow:hidden;margin:0 auto">' +
      blocks + '</div>';
  }

  /** Export extra css. */
  function exportExtraCss(doc) {
    const custom = global.StudioTypography
      ? StudioTypography.customFontFaceCss(doc)
      : '';
    return (custom ? custom + '\n' : '') +
      '.dropcap::first-letter{float:left;font-size:3.2em;line-height:.85;padding-right:6px;font-family:Fraunces,Georgia,serif}' +
      '.text-flow{overflow:hidden;white-space:pre-wrap}.studio-wrap-exclude{display:block;pointer-events:none}';
  }

  /** Build document html. */
  function buildDocumentHtml(doc, title) {
    const pages = (doc.pages || []).map(/** Compute page html. */ function (p) { return pageHtml(p, doc); }).join('\n');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
      '<title>' + esc(title || 'Magazine') + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
      '<style>' +
      exportExtraCss(doc) +
      '*{box-sizing:border-box;margin:0;padding:0}' +
      'body{background:#e5e5e5;font-family:Geist,system-ui,sans-serif}' +
      '.studio-wrap{padding:24px;display:flex;flex-direction:column;align-items:center;gap:24px}' +
      '@media print{' +
      'body{background:#fff}.studio-wrap{padding:0;gap:0}' +
      '.studio-page{page-break-after:always;box-shadow:none!important;margin:0!important}' +
      '.studio-page:last-child{page-break-after:auto}' +
      '}' +
      '@page{margin:0}' +
      '</style></head><body><div class="studio-wrap">' + pages + '</div></body></html>';
  }

  /** Download html. */
  function downloadHtml(doc, title) {
    const html = buildDocumentHtml(doc, title);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (title || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + '.html';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /** Open preview. */
  function openPreview(doc, title) {
    const w = window.open('', '_blank');
    if (!w) return false;
    w.document.write(buildDocumentHtml(doc, title));
    w.document.close();
    return true;
  }

  /** Compute print all. */
  async function printAll(doc, title) {
    const w = window.open('', '_blank');
    if (!w) {
      await MoreDialog.alert('Allow pop-ups to print all pages.');
      return;
    }
    w.document.write(buildDocumentHtml(doc, title));
    w.document.close();
    w.onload = /** Compute w.onload. */ function () { w.focus(); w.print(); };
  }

  global.StudioExport = {
    buildDocumentHtml: buildDocumentHtml,
    buildPrintDocumentHtml: buildPrintDocumentHtml,
    downloadHtml: downloadHtml,
    openPreview: openPreview,
    printAll: printAll,
    downloadEpub: downloadEpub,
    buildEpubHtml: buildEpubHtml,
    pageHtml: pageHtml,
    blockHtml: blockHtml,
  };
})(typeof window !== 'undefined' ? window : globalThis);
