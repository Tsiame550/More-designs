/**
 * Server-side Studio HTML export (mirrors js/studio-export.js)
 */
'use strict';

const StudioLayers = require('../../js/studio-layers');

const StudioFeatures = require('../../js/studio-features');
const StudioComposite = require('../../js/studio-composite');
const StudioTextMaterials = require('../../js/studio-text-materials');
const StudioShapes = require('../../js/studio-shapes');
const {paintPadding}=require('./studioExportBounds');

const MoreEan = require('../../js/ean13.js');

/** Escape text before inserting it into generated markup. Returns the transformed text. */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Compute page stats. Returns an object containing words, readMin. */
function pageStats(page) {
  let words = 0;
  (page.blocks || []).forEach(/** Update words from the current entry. */ function (b) {
    if (b.type === 'body' || b.type === 'sidebar' || b.type === 'pullquote') {
      if (b.text) words += String(b.text).trim().split(/\s+/).filter(Boolean).length;
    }
  });
  return {
    words: words,
    readMin: Math.max(1, Math.ceil(words / 200)),
  };
}

/** Compute stats badge text. */
function statsBadgeText(page) {
  const s = pageStats(page);
  if (!s.words) return '0 words';
  return s.words + ' words · ~' + s.readMin + ' min read';
}

/** Compute sorted blocks. Returns the result of slice.sort. */
function sortedBlocks(page) {
  return (page.blocks || []).slice().sort(/** Complete slice.sort. */ function (a, b) {
    return (a.zIndex || 0) - (b.zIndex || 0);
  });
}

/** Resolve block props. Returns out. */
function resolveBlockProps(b, doc) {
  if (!doc || !b.textStyleId || !Array.isArray(doc.textStyles)) return b;
  const style = doc.textStyles.find(/** Match s.id to b.text style id. */ function (s) { return s.id === b.textStyleId; });
  if (!style) return b;
  const out = Object.assign({}, style, b);
  delete out.id;
  delete out.name;
  return out;
}

/** Read effective blocks. Returns the result of sortedBlocks. */
function getEffectiveBlocks(page, doc) {
  const blocks = (page.blocks || []).slice();
  if (page.masterId && doc && Array.isArray(doc.masters)) {
    const master = doc.masters.find(/** Match m.id to page.master id. */ function (m) { return m.id === page.masterId; });
    if (master && master.blocks) {
      master.blocks.forEach(/** Apply map to this entry. */ function (mb) {
        blocks.push(Object.assign({}, mb, {
          id: 'master-' + mb.id,
          parentId: mb.parentId ? 'master-' + mb.parentId : null,
          clipTo:mb.clipTo?'master-'+mb.clipTo:null,adjustmentTargets:(mb.adjustmentTargets||[]).map(/** Complete map. */ id=>'master-'+id),
          fromMaster: true,
          zIndex: (mb.zIndex || 1) - 100,
        }));
      });
    }
  }
  return sortedBlocks({ blocks: StudioLayers.effectiveBlocks(blocks) });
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
  if (b.type === 'sidebar') parts.push('background:' + esc(b.fill || '#F9FAFB'), 'border-left:3px solid #7B1FA2', 'padding:10px');
  if (b.textScrim === 'dark' || b.textScrim === 'light') {
    const scrim = b.textScrim === 'dark'
      ? 'linear-gradient(to bottom, rgba(0,0,0,0.12), rgba(0,0,0,0.62))'
      : 'linear-gradient(to bottom, rgba(255,255,255,0.12), rgba(255,255,255,0.72))';
    parts.push('background:' + scrim, 'padding:8px 10px', 'box-sizing:border-box');
  }
  parts.push(StudioComposite.effectCss(b));
  return parts.join(';');
}

const OPENTYPE_VALUES = {
  liga: '"liga" 1, "clig" 1',
  smcp: '"smcp" 1',
  onum: '"onum" 1',
  swash: '"swsh" 1',
};

const PRINT_PRESET_META = {
  '': { pdfx: '', outputIntent: '', profile: '' },
  pdfx1a: { pdfx: '1a', outputIntent: 'FOGRA39', profile: 'Coated FOGRA39 (ISO 12647-2:2004)' },
  press: { pdfx: '', outputIntent: 'GRACoL2006', profile: 'GRACoL Coated 2006' },
  screen: { pdfx: '', outputIntent: 'sRGB', profile: 'sRGB IEC61966-2.1' },
};

const SPOT_LABELS = {
  p185: 'PANTONE 185 C',
  p286: 'PANTONE 286 C',
  p348: 'PANTONE 348 C',
  p877: 'PANTONE 877 C',
  p871: 'PANTONE 871 C',
  p2925: 'PANTONE 2925 C',
};

/** Collect used font families. Returns used. */
function collectUsedFontFamilies(doc) {
  const used = {};
  /** Compute scan. */
  function scan(blocks) {
    (blocks || []).forEach(/** Update used.primary from the current entry. */ function (b) {
      if (!b.fontFamily) return;
      const primary = String(b.fontFamily).split(',')[0].replace(/"/g, '').trim();
      if (primary) used[primary] = true;
    });
  }
  (doc.pages || []).forEach(/** Apply scan to this entry. */ function (p) { scan(p.blocks); });
  (doc.masters || []).forEach(/** Apply scan to this entry. */ function (m) { scan(m.blocks); });
  return used;
}

/** Compute custom font face css. Returns the result of fonts.map.filter.join. */
function customFontFaceCss(doc, subset) {
  if (!doc || !Array.isArray(doc.customFonts) || !doc.customFonts.length) return '';
  let fonts = doc.customFonts;
  if (subset) {
    const used = collectUsedFontFamilies(doc);
    fonts = doc.customFonts.filter(/** Compute some. */ function (f) {
      const label = f.family || f.label || '';
      return Object.keys(used).some(/** Match fam to label or check fam.index of against 0 or check label.index of against 0. */ function (fam) {
        return fam === label || fam.indexOf(label) >= 0 || label.indexOf(fam) >= 0;
      });
    });
  }
  return fonts.map(/** Complete fonts.map; run String. */ function (f) {
    if (!f.dataUrl) return '';
    return '@font-face{font-family:"' + String(f.family || f.label).replace(/"/g, '') + '";src:url("' + f.dataUrl + '");font-display:swap;}';
  }).filter(Boolean).join('\n');
}

/** Build print metadata head. Returns meta. */
function buildPrintMetadataHead(presetId, title) {
  const preset = PRINT_PRESET_META[presetId] || PRINT_PRESET_META[''];
  let meta = '<meta name="studio-print-preset" content="' + esc(presetId || 'standard') + '">';
  meta += '<meta name="creator" content="Studio Print Shop">';
  if (preset.pdfx) {
    meta += '<meta name="pdfx-version" content="PDF/X-' + esc(preset.pdfx) + '">';
    meta += '<meta name="pdfx-conformance" content="PDF/X-' + esc(preset.pdfx) + '">';
  }
  if (preset.outputIntent) {
    meta += '<meta name="output-condition-identifier" content="' + esc(preset.outputIntent) + '">';
    meta += '<meta name="output-condition" content="' + esc(preset.profile || preset.outputIntent) + '">';
  }
  if (title) meta += '<meta name="title" content="' + esc(title) + '">';
  return meta;
}

/** Compute spot attr. */
function spotAttr(b) {
  if (!b || !b.spotColor) return '';
  const label = SPOT_LABELS[b.spotColor] || b.spotColor;
  return ' data-spot-color="' + esc(label) + '"';
}

/** Compute text block css. Returns the result of parts.join. */
function textBlockCss(b) {
  const tracking = (b.letterSpacing || 0) + (b.kerning || 0);
  const parts = [
    'font-size:' + (b.fontSize || 14) + 'px',
    'font-family:' + (b.fontFamily || 'Geist, system-ui, sans-serif'),
    'font-weight:' + (b.fontWeight || 400),
    'font-style:' + (b.fontStyle || 'normal'),
    'letter-spacing:' + tracking + 'px',
    'font-kerning:' + (b.fontKerning || 'auto'),
    'color:' + esc(b.color || '#111827'),
    'text-align:' + (b.align || 'left'),
    'line-height:' + (b.lineHeight || 1.4),
  ];
  if (b.columnCount > 1) parts.push('column-count:' + b.columnCount, 'column-gap:24px');
  if (b.textVertical) parts.push('writing-mode:vertical-rl', 'text-orientation:mixed');
  if (b.hyphenate) parts.push('hyphens:auto', '-webkit-hyphens:auto');
  if (b.align === 'justify') parts.push('text-align:justify', 'text-align-last:left');
  if (b.openTypeFeatures) {
    const ot = OPENTYPE_VALUES[b.openTypeFeatures] || b.openTypeFeatures;
    if (ot) parts.push('font-feature-settings:' + ot, 'font-variant-ligatures:common-ligatures');
  }
  const stroke = Number(b.textStrokeWidth) || 0;
  if (stroke > 0) {
    parts.push('-webkit-text-stroke:' + stroke + 'px ' + (b.textStrokeColor || '#ffffff'));
    parts.push('paint-order:stroke fill');
  }
  const blur = Number(b.textShadowBlur) || 0;
  const sx = Number(b.textShadowX) || 0;
  const sy = Number(b.textShadowY) || 0;
  if (blur || sx || sy) {
    parts.push('text-shadow:' + sx + 'px ' + sy + 'px ' + blur + 'px ' + (b.textShadowColor || '#ffffff'));
  }
  if (b.fontStretch && b.fontStretch !== 'normal') parts.push('font-stretch:' + b.fontStretch);
  if (b.textNoWrap) parts.push('white-space:nowrap', 'word-break:normal');
  return parts.join(';');
}

/** Format paragraphs. Returns the result of paras.map.join. */
function formatParagraphs(text, spacing) {
  const paras = String(text || '').split(/\n\n+/);
  if (paras.length <= 1 && !spacing) return esc(text || '');
  return paras.map(/** Complete paras.map; run esc. */ function (p, i) {
    const margin = i < paras.length - 1 ? 'margin:0 0 ' + (spacing || 0) + 'px 0;' : 'margin:0;';
    return '<p style="' + margin + 'white-space:pre-wrap;">' + esc(p) + '</p>';
  }).join('');
}

const IMAGE_FILTER_PRESETS = {
  grayscale: 'grayscale(1)',
  sepia: 'sepia(0.85)',
  warm: 'sepia(0.25) saturate(1.2) hue-rotate(-8deg)',
  cool: 'saturate(0.9) hue-rotate(12deg) brightness(1.05)',
  vintage: 'sepia(0.45) contrast(1.1) brightness(0.95)',
  dramatic: 'contrast(1.35) saturate(1.15) brightness(0.92)',
  fade: 'contrast(0.85) brightness(1.08) saturate(0.75)',
};

const IMAGE_MASK_CLIPS = {
  circle: 'circle(50% at 50% 50%)',
  rounded: 'inset(0 round 18%)',
  diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
  star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
};

/** Compute image filter css. Returns the value selected by the condition. */
function imageFilterCss(b) {
  const parts = [];
  if (b.imageFilter && IMAGE_FILTER_PRESETS[b.imageFilter]) parts.push(IMAGE_FILTER_PRESETS[b.imageFilter]);
  if (b.brightness != null && b.brightness !== 100) parts.push('brightness(' + (b.brightness / 100) + ')');
  if (b.contrast != null && b.contrast !== 100) parts.push('contrast(' + (b.contrast / 100) + ')');
  if (b.saturation != null && b.saturation !== 100) parts.push('saturate(' + (b.saturation / 100) + ')');
  if (b.blur > 0) parts.push('blur(' + b.blur + 'px)');
  return parts.length ? parts.join(' ') : '';
}

/** Compute image extra style. Returns the result of parts.join. */
function imageExtraStyle(b) {
  const parts = [];
  if (b.shadowBlur || b.shadowX || b.shadowY) {
    parts.push('box-shadow:' + (b.shadowX || 0) + 'px ' + (b.shadowY || 4) + 'px ' + (b.shadowBlur || 8) + 'px ' + (b.shadowColor || 'rgba(0,0,0,0.35)'));
  }
  if (b.borderRadius > 0) parts.push('border-radius:' + b.borderRadius + 'px');
  if (b.smartFill && b.fill) parts.push('background:' + esc(b.fill));
  return parts.join(';');
}

/** Compute crop img style. */
function cropImgStyle(crop) {
  if (!crop || !crop.w || !crop.h) return '';
  return 'position:absolute;width:' + (100 / crop.w) + '%;height:' + (100 / crop.h) + '%;' +
    'left:' + (-crop.x / crop.w * 100) + '%;top:' + (-crop.y / crop.h * 100) + '%;';
}

/** Render image inner. Returns the result of StudioComposite.wrapImage. */
function renderImageInner(b) {
  const filter = imageFilterCss(b);
  const clip = b.imageMask && IMAGE_MASK_CLIPS[b.imageMask] ? IMAGE_MASK_CLIPS[b.imageMask] : '';
  const imgStyle = [
    'width:100%;height:100%;display:block',
    'object-fit:' + esc(b.objectFit || 'cover'),
    filter ? 'filter:' + filter : '',

    cropImgStyle(b.crop),
  ].filter(Boolean).join(';');
  if (b.crop) {
    return StudioComposite.wrapImage(b, '<div class="img-crop-wrap" style="width:100%;height:100%;overflow:hidden;position:relative">' +
      '<img src="' + esc(b.src) + '" alt="" style="' + imgStyle + '"/></div>');
  }
  return StudioComposite.wrapImage(b, '<img src="' + esc(b.src) + '" alt="" style="' + imgStyle + '"/>');
}

/** Block html. */
function blockHtml(b, page) {
  if (b.layerHidden || b.type === 'group') return '';
  const base = blockStyle(b);
  const dropClass = b.dropcap ? ' class="dropcap"' : '';
  if (b.type === 'barcode') {
    return '<div style="' + base + ';background:#ffffff;overflow:hidden">' +
      MoreEan.renderSvg(b.barcodeValue, { format: b.barcodeFormat }) + '</div>';
  }
  if (b.type === 'image' && b.src) {
    const extra = imageExtraStyle(b) + (b.imageMask && IMAGE_MASK_CLIPS[b.imageMask] ? ';clip-path:' + IMAGE_MASK_CLIPS[b.imageMask] : '');
    return '<div class="studio-img-block"' + spotAttr(b) + ' style="' + base + ';' + extra + ';overflow:hidden">' +
      renderImageInner(b) + '</div>';
  }
  if (b.type === 'image') {
    if (b.adSlot) {
      return '<div style="' + base + ';background:' + esc(b.fill || '#F3F4F6') + ';display:flex;align-items:center;justify-content:center;color:#9CA3AF;font-size:12px;border:1px dashed #D1D5DB">' + esc(b.text || 'Advertisement') + '</div>';
    }
    return '';
  }
  if (b.type === 'shape') return '<div style="' + base + ';overflow:visible">' + StudioShapes.renderShapeSvg(b) + '</div>';
  if (b.menuTable) return '<div style="' + base + ';overflow:hidden">' + StudioFeatures.menuHtml(b) + '</div>';
  if (b.type === 'divider') {
    return '<div style="' + base + ';background:' + esc(b.fill || '#D1D5DB') + '"></div>';
  }
  if (b.type === 'table' && Array.isArray(b.tableData)) {
    const rows = b.tableData.map(/** Complete b.tableData.map; run map. */ function (row, ri) {
      const tag = b.tableHeader !== false && ri === 0 ? 'th' : 'td';
      return '<tr>' + (row || []).map(/** Complete map; run esc. */ function (cell) {
        return '<' + tag + ' style="border:1px solid #D1D5DB;padding:4px 6px">' + esc(cell == null ? '' : cell) + '</' + tag + '>';
      }).join('') + '</tr>';
    }).join('');
    return '<div style="' + base + ';overflow:hidden;padding:4px"><table style="width:100%;height:100%;border-collapse:collapse;font-size:' +
      (b.fontSize || 12) + 'px">' + rows + '</table></div>';
  }
  if (b.type === 'chart' && Array.isArray(b.chartLabels)) {
    const labels = b.chartLabels || [];
    const values = b.chartValues || [];
    const max = Math.max.apply(null, values.concat([1]));
    const w = b.width || 280;
    const h = b.height || 160;
    const pad = { t: 16, r: 12, b: 28, l: 36 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    let svgBody = '';
    if (b.chartType === 'line') {
      const pts = labels.map(/** Complete labels.map; run Number. */ function (_, i) {
        const x = pad.l + (labels.length <= 1 ? innerW / 2 : (i / (labels.length - 1)) * innerW);
        const y = pad.t + innerH - ((Number(values[i]) || 0) / max) * innerH;
        return x + ',' + y;
      }).join(' ');
      svgBody = '<polyline fill="none" stroke="' + esc(b.chartColor || '#7B1FA2') + '" stroke-width="2.5" points="' + pts + '"/>';
    } else {
      const barW = Math.max(12, innerW / labels.length * 0.55);
      const gap = innerW / labels.length;
      svgBody = labels.map(/** Complete labels.map; run Number and esc. */ function (_, i) {
        const val = Number(values[i]) || 0;
        const bh = (val / max) * innerH;
        const x = pad.l + i * gap + (gap - barW) / 2;
        const y = pad.t + innerH - bh;
        return '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" fill="' + esc(b.chartColor || '#7B1FA2') + '" rx="3"/>';
      }).join('');
    }
    const title = b.chartTitle
      ? '<text x="' + (w / 2) + '" y="12" text-anchor="middle" font-size="11" font-weight="600" fill="#111827">' + esc(b.chartTitle) + '</text>'
      : '';
    const svg = '<svg width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet">' +
      title + svgBody + '</svg>';
    return '<div style="' + base + ';overflow:hidden">' + svg + '</div>';
  }
  if (b.articleStats && page) {
    return '<div style="' + base + ';font-size:' + (b.fontSize || 11) + 'px;color:' + esc(b.color || '#6B7280') + '">' +
      esc(statsBadgeText(page)) + '</div>';
  }
  if (b.textOnPath) {
    const pid = 'tp-' + (b.id || 'x');
    const w = b.width || 200;
    const h = b.height || 80;
    const d = b.textOnPath;
    const svg = '<svg width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '"><defs><path id="' + pid + '" d="' + esc(d) + '"/></defs>' +
      '<text fill="' + esc(b.color || '#111827') + '" font-size="' + (b.fontSize || 14) + '" font-family="' + esc(b.fontFamily || 'Geist, sans-serif') + '">' +
      '<textPath href="#' + pid + '">' + esc(b.text || '') + '</textPath></text></svg>';
    return '<div style="' + base + '">' + svg + '</div>';
  }
  const inner = StudioTextMaterials.wrap(b,formatParagraphs(b.text, b.paragraphSpacing));
  let textExtra = '';
  if (b.jumpMarker) textExtra += 'font-style:italic;color:#6B7280;font-size:' + (b.fontSize || 10) + 'px;';
  if (b.adSlot) textExtra += 'color:#9CA3AF;font-size:' + (b.fontSize || 10) + 'px;';
  const clip = (b.textShadowBlur || b.textStrokeWidth || b.textMaterial) ? 'overflow:visible' : 'overflow:hidden';
  return '<div' + dropClass + spotAttr(b) + ' style="' + base + ';' + esc(textBlockCss(b)) + ';' + textExtra + 'white-space:' + (b.textNoWrap ? 'nowrap' : 'pre-wrap') + ';' + clip + '">' + inner + '</div>';
}

/** Compute page html. */
function pageHtml(p, doc) {
  const w = p.width || 816;
  const h = p.height || 1056;
  const blocks = getEffectiveBlocks(p, doc).map(/** Replace the supplied value. */ function (b) {
    const resolved=resolveBlockProps(b,doc),html=blockHtml(resolved,p);
    if(!html||resolved.opacity===0)return html;
    if(resolved.type==='shape'&&resolved.fill==='transparent'&&!resolved.gradientFill&&(!resolved.strokeWidth||resolved.stroke==='transparent')&&!resolved.text)return html;
    return html.replace(/^<div/, '<div data-studio-export-block="'+esc(resolved.id||'block')+'" data-studio-export-pad="'+paintPadding(resolved)+'"');
  }).join('');
  return '<div class="studio-page" style="isolation:isolate;position:relative;width:' + w + 'px;height:' + h + 'px;background:' + esc(p.background || '#fff') + ';overflow:hidden;margin:0 auto">' +
    blocks + '</div>';
}

/** Build document html. */
function buildDocumentHtml(doc, title, baseUrl) {
  const base = (baseUrl || '').replace(/\/$/, '');
  const pages = (doc.pages || []).map(/** Compute page html. */ function (p) {
    const pg = Object.assign({}, p);
    if (base && pg.blocks) {
      pg.blocks = pg.blocks.map(/** Reuse b. */ function (b) {
        if (b.type === 'image' && b.src && b.src.startsWith('/')) {
          return Object.assign({}, b, { src: base + b.src });
        }
        return b;
      });
    }
    return pageHtml(pg, doc);
  }).join('\n');
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    (base ? '<base href="'+esc(base)+'">' : '') + '<title>' + esc(title || 'Magazine') + '</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
    '<style>' + customFontFaceCss(doc) +
    '*{box-sizing:border-box;margin:0;padding:0}body{background:#e5e5e5;font-family:Geist,system-ui,sans-serif}' +
    '.studio-wrap{padding:24px;display:flex;flex-direction:column;align-items:center;gap:24px}' +
    '.dropcap::first-letter{float:left;font-size:3.2em;line-height:.85;padding-right:6px;font-family:Fraunces,Georgia,serif}' +
    '@media print{body{background:#fff}.studio-wrap{padding:0;gap:0}.studio-page{page-break-after:always;margin:0!important}}' +
    '@page{margin:0}</style></head><body><div class="studio-wrap">' + pages + '</div></body></html>';
}

/** Compute crop marks svg. */
function cropMarksSvg(w, h, bleed) {
  const W = w + bleed * 2;
  const H = h + bleed * 2;
  const len = 16;
  const reg = 10;
  const b = bleed;
  const x1 = b;
  const y1 = b;
  const x2 = b + w;
  const y2 = b + h;
  const cx = b + w / 2;
  const cy = b + h / 2;
  // Corner crop/trim marks + center registration crosses (Phase 0 print proof).
  return '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none" viewBox="0 0 ' + W + ' ' + H + '">' +
    '<rect x="' + x1 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="none" stroke="#bbb" stroke-width="1" stroke-dasharray="3 3"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x1 + ' ' + y1 + ' H' + (x1 - len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x2 + ' ' + y1 + ' H' + (x2 + len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x1 + ' ' + y2 + ' H' + (x1 - len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x2 + ' ' + y2 + ' H' + (x2 + len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + cx + ' ' + (y1 - reg) + ' V' + (y1 - 2) + ' M' + (cx - reg) + ' ' + (y1 - (reg / 2 + 1)) + ' H' + (cx + reg) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + cx + ' ' + (y2 + 2) + ' V' + (y2 + reg) + ' M' + (cx - reg) + ' ' + (y2 + (reg / 2 + 1)) + ' H' + (cx + reg) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + (x1 - reg) + ' ' + cy + ' H' + (x1 - 2) + ' M' + (x1 - (reg / 2 + 1)) + ' ' + (cy - reg) + ' V' + (cy + reg) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + (x2 + 2) + ' ' + cy + ' H' + (x2 + reg) + ' M' + (x2 + (reg / 2 + 1)) + ' ' + (cy - reg) + ' V' + (cy + reg) + '"/>' +
    '</svg>';
}

/** Build trim page inner. Returns the transformed text. */
function buildTrimPageInner(p, doc, baseUrl) {
  const first = (doc && doc.pages && doc.pages[0]) || { width: 816, height: 1056 };
  const w = (p && p.width) || first.width || 816;
  const h = (p && p.height) || first.height || 1056;
  if (!p) {
    return '<div class="studio-page studio-trim" style="position:relative;width:' + w + 'px;height:' + h + 'px;background:#fff"></div>';
  }
  const pg = Object.assign({}, p);
  if (baseUrl && pg.blocks) {
    pg.blocks = pg.blocks.map(/** Reuse b. */ function (b) {
      if (b.type === 'image' && b.src && b.src.startsWith('/')) {
        return Object.assign({}, b, { src: baseUrl + b.src });
      }
      return b;
    });
  }
  return pageHtml(pg, doc).replace('class="studio-page"', 'class="studio-page studio-trim"');
}

/** Compute pad page count. Returns the result of Math.max. */
function padPageCount(n) {
  return Math.max(4, Math.ceil(n / 4) * 4);
}

/** Compute two up pairs. Returns pairs. */
function twoUpPairs(pageCount) {
  const pairs = [];
  for (let i = 0; i < pageCount; i += 2) {
    pairs.push([i, i + 1 < pageCount ? i + 1 : -1]);
  }
  return pairs;
}

/** Compute booklet pairs. Returns pairs. */
function bookletPairs(pageCount) {
  const n = padPageCount(pageCount);
  const pairs = [];
  for (let s = 0; s < n / 4; s++) {
    pairs.push([n - 1 - 2 * s, 2 * s]);
    pairs.push([2 * s + 1, n - 2 - 2 * s]);
  }
  return pairs;
}

/** Build imposed sheet html. */
function buildImposedSheetHtml(leftIdx, rightIdx, doc, bleed, baseUrl, imposeOpts) {
  bleed = bleed == null ? 9 : bleed;
  imposeOpts = imposeOpts || {};
  const pages = doc.pages || [];
  const first = pages[0] || { width: 816, height: 1056 };
  const w = first.width || 816;
  const h = first.height || 1056;
  const W = w * 2 + bleed * 2;
  const H = h + bleed * 2;
  const leftPage = leftIdx >= 0 && leftIdx < pages.length ? pages[leftIdx] : null;
  const rightPage = rightIdx >= 0 && rightIdx < pages.length ? pages[rightIdx] : null;
  const leftHtml = buildTrimPageInner(leftPage, doc, baseUrl);
  const rightHtml = buildTrimPageInner(rightPage, doc, baseUrl);
  const creep = Number(imposeOpts.creep) || 0;
  const pageCount = imposeOpts.pageCount || pages.length || 1;
  /** Compute creep shift. */
  function creepShift(idx) {
    if (!creep || idx < 0) return 0;
    const center = (pageCount - 1) / 2;
    const dist = Math.abs(idx - center) / Math.max(0.5, center);
    return Math.round(creep * (1 - dist) * 10) / 10;
  }
  // Shift content toward outer edge on inner sheets (saddle creep approximation).
  const leftCreep = creepShift(leftIdx);
  const rightCreep = creepShift(rightIdx);
  const leftX = bleed - leftCreep;
  const rightX = bleed + w + rightCreep;
  const len = 16;
  const b = bleed;
  const x1 = b;
  const y1 = b;
  const x2 = b + w;
  const y2 = b + h;
  const x3 = b + w;
  const x4 = b + w * 2;
  const marks =
    '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none" viewBox="0 0 ' + W + ' ' + H + '">' +
    '<rect x="' + x1 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="none" stroke="#bbb" stroke-width="1" stroke-dasharray="3 3"/>' +
    '<rect x="' + x3 + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="none" stroke="#bbb" stroke-width="1" stroke-dasharray="3 3"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x1 + ' ' + y1 + ' H' + (x1 - len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x2 + ' ' + y1 + ' H' + (x2 + len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x3 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x3 + ' ' + y1 + ' H' + (x3 - len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x4 + ' ' + y1 + ' V' + (y1 - len) + ' M' + x4 + ' ' + y1 + ' H' + (x4 + len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x1 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x1 + ' ' + y2 + ' H' + (x1 - len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x2 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x2 + ' ' + y2 + ' H' + (x2 + len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x3 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x3 + ' ' + y2 + ' H' + (x3 - len) + '"/>' +
    '<path stroke="#111" stroke-width="1" fill="none" d="M' + x4 + ' ' + y2 + ' V' + (y2 + len) + ' M' + x4 + ' ' + y2 + ' H' + (x4 + len) + '"/>' +
    '</svg>';
  return '<div class="studio-print-sheet studio-imposed-sheet" style="position:relative;width:' + W + 'px;height:' + H + 'px;background:#fff;margin:0 auto">' +
    '<div style="position:absolute;left:' + leftX + 'px;top:' + bleed + 'px">' + leftHtml + '</div>' +
    '<div style="position:absolute;left:' + rightX + 'px;top:' + bleed + 'px">' + rightHtml + '</div>' +
    marks + '</div>';
}

/** Build imposed print document html. */
function buildImposedPrintDocumentHtml(doc, title, baseUrl, opts) {
  opts = opts || {};
  const bleed = opts.bleed != null ? opts.bleed : 9;
  const base = (baseUrl || '').replace(/\/$/, '');
  const impose = opts.impose || '2up';
  const pageCount = impose === 'booklet' ? padPageCount((doc.pages || []).length) : (doc.pages || []).length;
  const pairs = impose === 'booklet' ? bookletPairs((doc.pages || []).length) : twoUpPairs(pageCount);
  const sheets = pairs.map(/** Build imposed sheet html. */ function (pair) {
    return buildImposedSheetHtml(pair[0], pair[1], doc, bleed, base, {
      creep: opts.creep || (doc.pressPackage && doc.pressPackage.creep) || 0,
      pageCount: pageCount,
    });
  }).join('\n');
  const preset = (doc.printExport && doc.printExport.preset) || opts.preset || '';
  const subset = opts.subset !== false && (!doc.printExport || doc.printExport.subsetFonts !== false);
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    buildPrintMetadataHead(preset, title) +
    (base ? '<base href="'+esc(base)+'">' : '') + '<title>' + esc(title || 'Magazine') + ' — Print (' + esc(impose) + ')</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
    '<style>' + customFontFaceCss(doc, subset) +
    '*{box-sizing:border-box;margin:0;padding:0}body{background:#fff;font-family:Geist,system-ui,sans-serif}' +
    '.studio-wrap{padding:0;display:flex;flex-direction:column;align-items:center;gap:0}' +
    '.studio-print-sheet{page-break-after:always}.studio-print-sheet:last-child{page-break-after:auto}' +
    '.dropcap::first-letter{float:left;font-size:3.2em;line-height:.85;padding-right:6px;font-family:Fraunces,Georgia,serif}' +
    '@page{margin:0}</style></head><body><div class="studio-wrap">' + sheets + '</div></body></html>';
}

/** Compute imposed sheet size. Returns an object containing width, height. */
function imposedSheetSize(doc, impose, bleed) {
  const first = (doc.pages && doc.pages[0]) || { width: 816, height: 1056 };
  const w = first.width || 816;
  const h = first.height || 1056;
  const b = bleed == null ? 9 : bleed;
  if (impose === '2up' || impose === 'booklet') {
    return { width: w * 2 + b * 2, height: h + b * 2 };
  }
  return { width: w + b * 2, height: h + b * 2 };
}

/** Build print page html. */
function buildPrintPageHtml(p, doc, bleed, baseUrl) {
  bleed = bleed == null ? 9 : bleed;
  const w = p.width || 816;
  const h = p.height || 1056;
  const W = w + bleed * 2;
  const H = h + bleed * 2;
  const pg = Object.assign({}, p);
  if (baseUrl && pg.blocks) {
    pg.blocks = pg.blocks.map(/** Reuse b. */ function (b) {
      if (b.type === 'image' && b.src && b.src.startsWith('/')) {
        return Object.assign({}, b, { src: baseUrl + b.src });
      }
      return b;
    });
  }
  pg.blocks = (pg.blocks || []).map(/** Reuse block. */ block => {
    if (['shape','image','divider'].includes(block.type) && Math.abs(block.x) < 2 && Math.abs(block.y) < 2 && block.width >= w - 2 && block.height >= h - 2) return Object.assign({}, block, { x: -bleed, y: -bleed, width: w + bleed * 2, height: h + bleed * 2 });
    return block;
  });
  const inner = pageHtml(pg, doc).replace('overflow:hidden', 'overflow:visible').replace('class="studio-page"', 'class="studio-page studio-trim"');
  return '<div class="studio-print-sheet" style="position:relative;width:' + W + 'px;height:' + H + 'px;background:' + esc(p.background || '#fff') + ';overflow:hidden;margin:0 auto">' +
    '<div style="position:absolute;left:' + bleed + 'px;top:' + bleed + 'px">' + inner + '</div>' +
    cropMarksSvg(w, h, bleed) + '</div>';
}

/** Build print document html. */
function buildPrintDocumentHtml(doc, title, baseUrl, opts) {
  opts = opts || {};
  if (opts.impose === '2up' || opts.impose === 'booklet') {
    return buildImposedPrintDocumentHtml(doc, title, baseUrl, opts);
  }
  const bleed = opts.bleed != null ? opts.bleed : 9;
  const base = (baseUrl || '').replace(/\/$/, '');
  const preset = (doc.printExport && doc.printExport.preset) || opts.preset || '';
  const subset = opts.subset !== false && (!doc.printExport || doc.printExport.subsetFonts !== false);
  const pages = (doc.pages || []).map(/** Build print page html. */ function (p) {
    return buildPrintPageHtml(p, doc, bleed, base);
  }).join('\n');
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    buildPrintMetadataHead(preset, title) +
    (base ? '<base href="'+esc(base)+'">' : '') + '<title>' + esc(title || 'Magazine') + ' — Print</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
    '<style>' + customFontFaceCss(doc, subset) +
    '*{box-sizing:border-box;margin:0;padding:0}body{background:#fff;font-family:Geist,system-ui,sans-serif}' +
    '.studio-wrap{padding:0;display:flex;flex-direction:column;align-items:center;gap:0}' +
    '.studio-print-sheet{page-break-after:always}.studio-print-sheet:last-child{page-break-after:auto}' +
    '.dropcap::first-letter{float:left;font-size:3.2em;line-height:.85;padding-right:6px;font-family:Fraunces,Georgia,serif}' +
    '@page{margin:0}</style></head><body><div class="studio-wrap">' + pages + '</div></body></html>';
}

/** Build epub chapter html. */
function buildEpubChapterHtml(page, doc, index) {
  const blocks = getEffectiveBlocks(page, doc);
  const body = blocks.filter(/** Exclude b.layer hidden and exclude b.type against group and exclude b.type against image or select b.src. */ function (b) { return !b.layerHidden && b.type !== 'group' && (b.type !== 'image' || b.src); }).map(/** Build the formatted text. */ function (b) {
    const rb = resolveBlockProps(b, doc);
    if (rb.articleStats) return '<p class="meta read-stats">' + esc(statsBadgeText(page)) + '</p>';
    if (rb.type === 'headline' || rb.type === 'masthead') return '<h1>' + esc(rb.text || '') + '</h1>';
    if (rb.type === 'subhead' || rb.type === 'deck') return '<h2>' + esc(rb.text || '') + '</h2>';
    if (rb.type === 'kicker' || rb.type === 'dateline') return '<p class="kicker">' + esc(rb.text || '') + '</p>';
    if (rb.type === 'byline' || rb.type === 'credit') return '<p class="meta">' + esc(rb.text || '') + '</p>';
    if (rb.type === 'pullquote' || rb.type === 'sidebar') return '<blockquote>' + esc(rb.text || '') + '</blockquote>';
    if (rb.type === 'image' && rb.src) return '<figure><img src="' + esc(rb.src) + '" alt=""/><figcaption>' + esc(rb.text || '') + '</figcaption></figure>';
    if (rb.type === 'table' && Array.isArray(rb.tableData)) {
      const rows = rb.tableData.map(/** Complete rb.tableData.map; run map. */ function (row, ri) {
        const tag = rb.tableHeader !== false && ri === 0 ? 'th' : 'td';
        return '<tr>' + (row || []).map(/** Complete map; run esc. */ function (cell) {
          return '<' + tag + '>' + esc(cell == null ? '' : cell) + '</' + tag + '>';
        }).join('') + '</tr>';
      }).join('');
      return '<table class="epub-table" style="width:100%;border-collapse:collapse;margin:1em 0">' + rows + '</table>';
    }
    if (rb.type === 'chart' && Array.isArray(rb.chartLabels)) {
      const rows = rb.chartLabels.map(/** Complete rb.chartLabels.map; run esc and String. */ function (label, i) {
        return '<tr><td>' + esc(label) + '</td><td>' + esc(String(rb.chartValues[i] != null ? rb.chartValues[i] : '')) + '</td></tr>';
      }).join('');
      const title = rb.chartTitle ? '<caption>' + esc(rb.chartTitle) + '</caption>' : '';
      return '<figure class="chart-figure"><table class="epub-table">' + title +
        '<thead><tr><th>Label</th><th>Value</th></tr></thead><tbody>' + rows + '</tbody></table></figure>';
    }
    if (rb.type === 'body' || rb.type === 'caption') return '<p>' + esc(rb.text || '').replace(/\n/g, '<br/>') + '</p>';
    return '';
  }).join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><head><title>' +
    esc(page.name || ('Chapter ' + (index + 1))) + '</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>' +
    '<h1 class="chapter-title">' + esc(page.name || ('Page ' + (index + 1))) + '</h1>' + body + '</body></html>';
}

/** Build reader document html. */
function buildReaderDocumentHtml(doc, title, baseUrl, opts) {
  opts = opts || {};
  const base = (baseUrl || '').replace(/\/$/, '');
  const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || title || 'Publication';
  const issueDate = (doc.issue && doc.issue.date) || '';
  const coverLine = (doc.issue && doc.issue.coverLine) || '';
  const pages = doc.pages || [];
  const tocItems = pages.map(/** Complete pages.map; run esc. */ function (p, i) {
    return '<a class="studio-reader-toc-item" href="#page-' + i + '">' + esc(p.name || ('Page ' + (i + 1))) + '</a>';
  }).join('');
  const pageBlocks = pages.map(/** Complete pages.map; run esc and pageHtml. */ function (p, i) {
    const pg = Object.assign({}, p);
    if (base && pg.blocks) {
      pg.blocks = pg.blocks.map(/** Reuse b. */ function (b) {
        if (b.type === 'image' && b.src && b.src.startsWith('/')) {
          return Object.assign({}, b, { src: base + b.src });
        }
        return b;
      });
    }
  return '<section class="studio-reader-page" id="page-' + i + '" data-page="' + i + '">' +
      '<div class="studio-reader-page-label">' + esc(p.name || ('Page ' + (i + 1))) + '</div>' +
      '<div class="studio-reader-page-inner">' + pageHtml(pg, doc) + '</div></section>';
  }).join('');
  const hero = doc.publish && doc.publish.heroImage
    ? '<meta property="og:image" content="' + esc(doc.publish.heroImage) + '">'
    : '';
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(pub) + (issueDate ? ' — ' + esc(issueDate) : '') + '</title>' +
    '<meta name="description" content="' + esc(coverLine || pub) + '">' +
    '<meta property="og:title" content="' + esc(pub) + '">' +
    '<meta property="og:description" content="' + esc(coverLine || pub) + '">' +
    '<meta property="og:type" content="article">' + hero +
    '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">' +
    '<style>' + customFontFaceCss(doc, true) +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    'body{background:#f3f2ee;font-family:Geist,system-ui,sans-serif;color:#111}' +
    '.studio-reader-header{background:#fff;border-bottom:1px solid rgba(0,0,0,.08);padding:20px 24px 16px}' +
    '.studio-reader-pub{font-family:Fraunces,Georgia,serif;font-size:clamp(1.5rem,4vw,2.2rem);font-weight:300;letter-spacing:-.02em}' +
    '.studio-reader-deck{margin-top:6px;color:#5c5a52;font-size:14px;max-width:640px;line-height:1.5}' +
    '.studio-reader-meta{margin-top:8px;font-size:12px;color:#9c9a91}' +
    '.studio-reader-layout{display:grid;grid-template-columns:220px 1fr;gap:0;max-width:1200px;margin:0 auto;min-height:calc(100vh - 120px)}' +
    '.studio-reader-toc{position:sticky;top:0;align-self:start;padding:20px 16px;border-right:1px solid rgba(0,0,0,.06);background:#faf9f6;max-height:100vh;overflow:auto}' +
    '.studio-reader-toc h2{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:#9c9a91;margin-bottom:10px}' +
    '.studio-reader-toc-item{display:block;padding:6px 8px;border-radius:6px;font-size:12px;color:#374151;text-decoration:none;margin-bottom:2px}' +
    '.studio-reader-toc-item:hover{background:rgba(123,31,162,.08);color:#7B1FA2}' +
    '.studio-reader-main{padding:24px 20px 48px;display:flex;flex-direction:column;align-items:center;gap:28px}' +
    '.studio-reader-page{width:100%;max-width:900px}' +
    '.studio-reader-page-label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#9c9a91;margin-bottom:8px;padding-left:4px}' +
    '.studio-reader-page-inner{background:#fff;box-shadow:0 4px 24px rgba(0,0,0,.08);border-radius:4px;overflow:hidden}' +
    '.studio-reader-page-inner .studio-page{margin:0 auto!important}' +
    '.studio-reader-nav{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);display:flex;gap:8px;background:#fff;border:1px solid rgba(0,0,0,.1);border-radius:999px;padding:6px 10px;box-shadow:0 4px 16px rgba(0,0,0,.1);z-index:20}' +
    '.studio-reader-nav button{border:0;background:transparent;font:inherit;font-size:12px;padding:6px 12px;border-radius:999px;cursor:pointer}' +
    '.studio-reader-nav button:hover{background:#f3f2ee}' +
    '.dropcap::first-letter{float:left;font-size:3.2em;line-height:.85;padding-right:6px;font-family:Fraunces,Georgia,serif}' +
    '@media(max-width:768px){.studio-reader-layout{grid-template-columns:1fr}.studio-reader-toc{display:none}}' +
    '</style></head><body>' +
    '<header class="studio-reader-header"><div class="studio-reader-pub">' + esc(pub) + '</div>' +
    (coverLine ? '<p class="studio-reader-deck">' + esc(coverLine) + '</p>' : '') +
    (issueDate ? '<div class="studio-reader-meta">' + esc(issueDate) + '</div>' : '') +
    '</header><div class="studio-reader-layout">' +
    '<nav class="studio-reader-toc"><h2>Contents</h2>' + tocItems + '</nav>' +
    '<main class="studio-reader-main">' + pageBlocks + '</main></div>' +
    '<div class="studio-reader-nav"><button type="button" onclick="window.scrollBy({top:-window.innerHeight*.85,behavior:\'smooth\'})">↑ Prev</button>' +
    '<button type="button" onclick="window.scrollBy({top:window.innerHeight*.85,behavior:\'smooth\'})">Next ↓</button></div>' +
    '</body></html>';
}

/** Compute issue archive key. Returns the value selected by the condition. */
function issueArchiveKey(doc) {
  if (!doc) return 'Uncategorized';
  const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || '';
  const vol = doc.issue && doc.issue.volume ? 'Vol ' + doc.issue.volume : '';
  const num = doc.issue && doc.issue.number ? 'No ' + doc.issue.number : '';
  const parts = [pub, vol, num].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Uncategorized';
}

/** Build rss feed. */
function buildRssFeed(doc, opts) {
  opts = opts || {};
  const base = (opts.baseUrl || '').replace(/\/$/, '');
  const readerUrl = opts.readerUrl || (opts.token && base ? base + '/reader.html?token=' + encodeURIComponent(opts.token) : '');
  const title = doc.mastheadText || (doc.issue && doc.issue.publication) || opts.fileName || 'Publication';
  const desc = (doc.publish && doc.publish.seoDescription) || (doc.issue && doc.issue.coverLine) || title;
  const pubDate = (doc.publish && doc.publish.publishedAt) || new Date().toISOString();
  const items = (doc.pages || []).map(/** Complete map; run find and esc. */ function (p, i) {
    const headline = (p.blocks || []).find(/** Check b.type against headline or check b.type against masthead. */ function (b) {
      return b.type === 'headline' || b.type === 'masthead';
    });
    const itemTitle = (headline && headline.text) || p.name || ('Page ' + (i + 1));
    const link = readerUrl ? readerUrl + '#page-' + i : '';
    return (
      '<item><title>' + esc(itemTitle) + '</title>' +
      (link ? '<link>' + esc(link) + '</link><guid isPermaLink="true">' + esc(link) + '</guid>' : '') +
      '<description>' + esc(itemTitle) + '</description>' +
      '<pubDate>' + esc(pubDate) + '</pubDate></item>'
    );
  }).join('');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0"><channel>' +
    '<title>' + esc(title) + '</title>' +
    '<description>' + esc(desc) + '</description>' +
    (readerUrl ? '<link>' + esc(readerUrl) + '</link>' : '') +
    '<lastBuildDate>' + esc(pubDate) + '</lastBuildDate>' +
    items +
    '</channel></rss>'
  );
}

/** Compute reader access denied html. */
function readerAccessDeniedHtml(pub) {
  return '<!DOCTYPE html><html><body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f3f2ee">' +
    '<div style="text-align:center;max-width:360px;padding:24px">' +
    '<h1 style="font-size:1.25rem">Subscriber access required</h1>' +
    '<p style="color:#5c5a52;font-size:14px;line-height:1.5">This edition of ' + esc(pub || 'the publication') + ' requires an access code.</p>' +
    '<p style="color:#9c9a91;font-size:12px">Open the reader link with <code>?code=YOUR_CODE</code></p>' +
    '</div></body></html>';
}

/** Check reader access. */
function checkReaderAccess(canvas, req) {
  const dist = (canvas && canvas.distribution) || {};
  if (dist.access !== 'subscribers' && dist.access !== 'paid') return true;
  if (!dist.accessCode) return true;
  const code = req.query.code || (req.headers && req.headers['x-access-code']) || '';
  return String(code) === String(dist.accessCode);
}

/**
 * Flat static site files for customer-owned hosting (Netlify / Vercel / FTP).
 * index.html is the reader edition; optional feed.xml for RSS.
 */
function buildStaticSiteFiles(doc, title, baseUrl, opts) {
  opts = opts || {};
  const html = buildReaderDocumentHtml(doc, title, baseUrl, opts);
  const files = { 'index.html': html };
  if (opts.includeFeed !== false) {
    const readerUrl = opts.readerUrl || '';
    files['feed.xml'] = buildRssFeed(doc, {
      baseUrl: baseUrl,
      readerUrl: readerUrl || (baseUrl ? String(baseUrl).replace(/\/$/, '') + '/' : ''),
      fileName: title,
      token: opts.token,
    });
  }
  return files;
}

module.exports = {
  esc,
  blockHtml,
  pageHtml,
  buildDocumentHtml,
  buildReaderDocumentHtml,
  buildPrintDocumentHtml,
  buildImposedPrintDocumentHtml,
  buildImposedSheetHtml,
  imposedSheetSize,
  twoUpPairs,
  bookletPairs,
  customFontFaceCss,
  collectUsedFontFamilies,
  buildPrintMetadataHead,
  buildEpubChapterHtml,
  getEffectiveBlocks,
  resolveBlockProps,
  issueArchiveKey,
  buildRssFeed,
  buildStaticSiteFiles,
  readerAccessDeniedHtml,
  checkReaderAccess,
};
