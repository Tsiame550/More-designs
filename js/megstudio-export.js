/* megstudio-export.js — Preview & print-ready HTML for magazines */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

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
    return parts.join(';');
  }

  function textBlockCss(b, doc) {
    if (global.MegstudioTypography) {
      const rb = MegstudioTypography.resolveTypo(
        global.MegstudioData ? MegstudioData.resolveBlockProps(b, doc || { textStyles: [] }) : b,
        doc
      );
      let css = MegstudioTypography.typographyCss(rb, doc);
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

  function renderExportImage(b) {
    const rb = global.MegstudioImages ? MegstudioImages.resolveImage(b) : b;
    const base = blockStyle(b);
    const extra = global.MegstudioImages ? MegstudioImages.imageExtraBlockStyle(rb) : '';
    const inner = global.MegstudioImages
      ? MegstudioImages.renderImageHtml(b)
      : '<img src="' + esc(b.src) + '" alt="" style="object-fit:' + esc(b.objectFit || 'cover') + '"/>';
    return '<div class="meg-img-block" style="' + base + ';' + extra + ';overflow:hidden">' + inner + '</div>';
  }

  function blockHtml(b, doc, page) {
    if (b.layerHidden || b.type === 'group') return '';
    const base = blockStyle(b);
    const dropClass = b.dropcap ? ' class="dropcap"' : '';
    if (b.type === 'barcode' && global.MoreEan) {
      return '<div style="' + base + ';background:#ffffff;overflow:hidden">' +
        MoreEan.renderSvg(b.barcodeValue, { format: b.barcodeFormat }) + '</div>';
    }
    if (b.type === 'image' && b.src) {
      return global.MegstudioImages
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
      if (global.MegstudioShapes && b.type === 'shape') {
        return '<div style="' + base + '">' + MegstudioShapes.renderShapeSvg(b) + '</div>';
      }
      return '<div style="' + base + ';background:' + esc(b.fill || '#D1D5DB') + '"></div>';
    }
    if (b.type === 'table') {
      const tbl = global.MegstudioDataviz
        ? MegstudioDataviz.renderTableHtml(b)
        : (global.MegstudioPrint ? MegstudioPrint.renderTableHtml(b) : '');
      return '<div style="' + base + ';overflow:hidden;padding:4px">' + tbl + '</div>';
    }
    if (b.type === 'chart') {
      const chart = global.MegstudioDataviz ? MegstudioDataviz.renderChartHtml(b) : '';
      return '<div style="' + base + ';overflow:hidden">' + chart + '</div>';
    }
    const rb = global.MegstudioData && doc ? MegstudioData.resolveBlockProps(b, doc) : b;
    if (rb.articleStats && page && global.MegstudioEditorial) {
      const statsText = MegstudioEditorial.resolveArticleStatsText(rb, page, doc);
      return '<div style="' + base + ';font-size:' + (rb.fontSize || 11) + 'px;color:' + esc(rb.color || '#6B7280') + '">' + esc(statsText) + '</div>';
    }
    if (rb.textOnPath && global.MegstudioTypography) {
      return '<div style="' + base + '">' + MegstudioTypography.renderTextContent(rb, doc, []) + '</div>';
    }
    const pageBlocks = page && page.blocks ? page.blocks : [];
    const inner = rb.textWrap && global.MegstudioTypography
      ? MegstudioTypography.renderTextContent(rb, doc, pageBlocks)
      : (global.MegstudioTypography
        ? MegstudioTypography.formatParagraphs(rb.text, rb.paragraphSpacing, esc)
        : esc(rb.text || ''));
    let textExtra = '';
    if (rb.jumpMarker) textExtra += 'font-style:italic;color:#6B7280;font-size:' + (rb.fontSize || 10) + 'px;';
    if (rb.adSlot) textExtra += 'color:#9CA3AF;font-size:' + (rb.fontSize || 10) + 'px;';
    const clip = (rb.textShadowBlur || rb.textStrokeWidth) ? 'overflow:visible' : 'overflow:hidden';
    return '<div' + dropClass + ' style="' + base + ';' + textBlockCss(rb, doc) + ';' + textExtra + 'white-space:pre-wrap;' + clip + '">' + inner + '</div>';
  }

  function cropMarksSvg(w, h, bleed) {
    const W = w + bleed * 2;
    const H = h + bleed * 2;
    const len = 16;
    const b = bleed;
    const x1 = b;
    const y1 = b;
    const x2 = b + w;
    const y2 = b + h;
    return '<svg xmlns="http://www.w3.org/2000/svg" class="meg-crop-marks" style="position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<rect x="' + x1 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="none" stroke="#bbb" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x1 + ' ' + y1 + ' H' + (x1 - len) + '"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x2 + ' ' + y1 + ' H' + (x2 + len) + '"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x1 + ' ' + y2 + ' H' + (x1 - len) + '"/>' +
      '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x2 + ' ' + y2 + ' H' + (x2 + len) + '"/>' +
      '</svg>';
  }

  function buildPrintPageHtml(p, doc, bleed) {
    bleed = bleed == null ? 9 : bleed;
    const w = p.width || 816;
    const h = p.height || 1056;
    const W = w + bleed * 2;
    const H = h + bleed * 2;
    const inner = pageHtml(p, doc).replace('class="meg-page"', 'class="meg-page meg-trim"');
    return '<div class="meg-print-sheet" style="position:relative;width:' + W + 'px;height:' + H + 'px;background:#fff;margin:0 auto">' +
      '<div style="position:absolute;left:' + bleed + 'px;top:' + bleed + 'px">' + inner + '</div>' +
      cropMarksSvg(w, h, bleed) + '</div>';
  }

  function buildPrintDocumentHtml(doc, title, opts) {
    opts = opts || {};
    const bleed = opts.bleed != null ? opts.bleed : (global.MegstudioData ? MegstudioData.getBleedSize(doc) : 9);
    const pages = (doc.pages || []).map(function (p) { return buildPrintPageHtml(p, doc, bleed); }).join('\n');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
      '<title>' + esc(title || 'Magazine') + ' — Print</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
      '<style>' +
      exportExtraCss(doc) +
      '*{box-sizing:border-box;margin:0;padding:0}' +
      'body{background:#fff;font-family:Geist,system-ui,sans-serif}' +
      '.meg-wrap{padding:0;display:flex;flex-direction:column;align-items:center;gap:0}' +
      '.meg-print-sheet{page-break-after:always}' +
      '.meg-print-sheet:last-child{page-break-after:auto}' +
      '@media print{.meg-print-sheet{margin:0!important}}' +
      '@page{margin:0}' +
      '</style></head><body><div class="meg-wrap">' + pages + '</div></body></html>';
  }

  function buildEpubHtml(doc, title) {
    const chapters = (doc.pages || []).map(function (p, i) {
      const blocks = global.MegstudioData ? MegstudioData.getEffectiveBlocks(p, doc) : (p.blocks || []);
      const body = blocks.filter(function (b) {
        return !b.layerHidden && b.type !== 'group' && (b.type !== 'image' || b.src);
      }).map(function (b) {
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

  function downloadEpub(doc, title) {
    if (global.MegstudioEpub && MegstudioEpub.downloadEpub) {
      return MegstudioEpub.downloadEpub(doc, title);
    }
    const html = buildEpubHtml(doc, title);
    const blob = new Blob([html], { type: 'application/xhtml+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (title || 'edition').replace(/[^\w\-]+/g, '-').toLowerCase() + '-digital.html';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportBlocks(p, doc) {
    const blocks = global.MegstudioData
      ? MegstudioData.getEffectiveBlocks(p, doc || {}).slice()
      : (p.blocks || []).slice();
    if (global.MegstudioData && doc && MegstudioData.getSpreadPair && MegstudioData.spreadSpanShift) {
      const pair = MegstudioData.getSpreadPair(doc, p.id);
      if (pair && pair[0] && pair[1] && pair[1].id === p.id) {
        MegstudioData.getEffectiveBlocks(pair[0], doc).forEach(function (b) {
          if (!b.spreadSpan || b.layerHidden) return;
          const shift = MegstudioData.spreadSpanShift(b, pair[0].width);
          blocks.push(Object.assign({}, b, shift));
        });
      }
    }
    return blocks;
  }

  function pageHtml(p, doc) {
    const w = p.width || 816;
    const h = p.height || 1056;
    const blocks = exportBlocks(p, doc).map(function (b) {
      const resolved = global.MegstudioData ? MegstudioData.resolveBlockProps(b, doc || {}) : b;
      return blockHtml(resolved, doc, p);
    }).join('');
    return '<div class="meg-page" style="position:relative;width:' + w + 'px;height:' + h + 'px;background:' + esc(p.background || '#fff') + ';overflow:hidden;margin:0 auto">' +
      blocks + '</div>';
  }

  function exportExtraCss(doc) {
    const custom = global.MegstudioTypography
      ? MegstudioTypography.customFontFaceCss(doc)
      : '';
    return (custom ? custom + '\n' : '') +
      '.dropcap::first-letter{float:left;font-size:3.2em;line-height:.85;padding-right:6px;font-family:Fraunces,Georgia,serif}' +
      '.text-flow{overflow:hidden;white-space:pre-wrap}.meg-wrap-exclude{display:block;pointer-events:none}';
  }

  function buildDocumentHtml(doc, title) {
    const pages = (doc.pages || []).map(function (p) { return pageHtml(p, doc); }).join('\n');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
      '<title>' + esc(title || 'Magazine') + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
      '<style>' +
      exportExtraCss(doc) +
      '*{box-sizing:border-box;margin:0;padding:0}' +
      'body{background:#e5e5e5;font-family:Geist,system-ui,sans-serif}' +
      '.meg-wrap{padding:24px;display:flex;flex-direction:column;align-items:center;gap:24px}' +
      '@media print{' +
      'body{background:#fff}.meg-wrap{padding:0;gap:0}' +
      '.meg-page{page-break-after:always;box-shadow:none!important;margin:0!important}' +
      '.meg-page:last-child{page-break-after:auto}' +
      '}' +
      '@page{margin:0}' +
      '</style></head><body><div class="meg-wrap">' + pages + '</div></body></html>';
  }

  function downloadHtml(doc, title) {
    const html = buildDocumentHtml(doc, title);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (title || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + '.html';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function openPreview(doc, title) {
    const w = window.open('', '_blank');
    if (!w) return false;
    w.document.write(buildDocumentHtml(doc, title));
    w.document.close();
    return true;
  }

  async function printAll(doc, title) {
    const w = window.open('', '_blank');
    if (!w) {
      await MoreDialog.alert('Allow pop-ups to print all pages.');
      return;
    }
    w.document.write(buildDocumentHtml(doc, title));
    w.document.close();
    w.onload = function () { w.focus(); w.print(); };
  }

  global.MegstudioExport = {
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
