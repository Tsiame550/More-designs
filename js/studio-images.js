/* studio-images.js — Magazine image tools: filters, crop, mask, AI enhance */
(function (global) {
  'use strict';

  const FILTER_PRESETS = [
    { id: '', label: 'None' },
    { id: 'grayscale', label: 'Grayscale', filter: 'grayscale(1)' },
    { id: 'sepia', label: 'Sepia', filter: 'sepia(0.85)' },
    { id: 'warm', label: 'Warm', filter: 'sepia(0.25) saturate(1.2) hue-rotate(-8deg)' },
    { id: 'cool', label: 'Cool', filter: 'saturate(0.9) hue-rotate(12deg) brightness(1.05)' },
    { id: 'vintage', label: 'Vintage', filter: 'sepia(0.45) contrast(1.1) brightness(0.95)' },
    { id: 'dramatic', label: 'Dramatic', filter: 'contrast(1.35) saturate(1.15) brightness(0.92)' },
    { id: 'fade', label: 'Fade', filter: 'contrast(0.85) brightness(1.08) saturate(0.75)' },
  ];

  const MASK_PRESETS = [
    { id: '', label: 'None', clip: '' },
    { id: 'circle', label: 'Circle', clip: 'circle(50% at 50% 50%)' },
    { id: 'rounded', label: 'Rounded', clip: 'inset(0 round 18%)' },
    { id: 'diamond', label: 'Diamond', clip: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' },
    { id: 'star', label: 'Star', clip: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function isImageBlock(b) {
    return b && b.type === 'image';
  }

  function normalizeImageFields(b) {
    if (!b) return b;
    if (b.brightness == null) b.brightness = 100;
    if (b.contrast == null) b.contrast = 100;
    if (b.saturation == null) b.saturation = 100;
    if (b.blur == null) b.blur = 0;
    if (b.imageFilter == null) b.imageFilter = '';
    if (b.imageMask == null) b.imageMask = '';
    if (b.shadowX == null) b.shadowX = 0;
    if (b.shadowY == null) b.shadowY = 0;
    if (b.shadowBlur == null) b.shadowBlur = 0;
    if (b.shadowColor == null) b.shadowColor = 'rgba(0,0,0,0.35)';
    if (b.smartFill == null) b.smartFill = false;
    if (b.crop == null) b.crop = null;
    return b;
  }

  function resolveImage(b) {
    return normalizeImageFields(b);
  }

  function presetFilter(id) {
    const p = FILTER_PRESETS.find(function (x) { return x.id === id; });
    return p && p.id ? p.filter : '';
  }

  function maskClip(id) {
    const p = MASK_PRESETS.find(function (x) { return x.id === id; });
    return p ? p.clip : '';
  }

  function imageFilterCss(rb) {
    const parts = [];
    const preset = presetFilter(rb.imageFilter);
    if (preset) parts.push(preset);
    if (rb.brightness != null && rb.brightness !== 100) parts.push('brightness(' + (rb.brightness / 100) + ')');
    if (rb.contrast != null && rb.contrast !== 100) parts.push('contrast(' + (rb.contrast / 100) + ')');
    if (rb.saturation != null && rb.saturation !== 100) parts.push('saturate(' + (rb.saturation / 100) + ')');
    if (rb.blur > 0) parts.push('blur(' + rb.blur + 'px)');
    return parts.length ? parts.join(' ') : '';
  }

  function imageShadowCss(rb) {
    if (!rb.shadowBlur && !rb.shadowX && !rb.shadowY) return '';
    return (rb.shadowX || 0) + 'px ' + (rb.shadowY || 4) + 'px ' + (rb.shadowBlur || 8) + 'px ' + (rb.shadowColor || 'rgba(0,0,0,0.35)');
  }

  function cropImgStyle(rb) {
    if (!rb.crop || !rb.crop.w || !rb.crop.h) return '';
    const c = rb.crop;
    return 'position:absolute;width:' + (100 / c.w) + '%;height:' + (100 / c.h) + '%;' +
      'left:' + (-c.x / c.w * 100) + '%;top:' + (-c.y / c.h * 100) + '%;';
  }

  function imageExtraBlockStyle(rb) {
    const parts = [];
    const shadow = imageShadowCss(rb);
    if (shadow) parts.push('box-shadow:' + shadow);
    if (rb.borderRadius > 0) parts.push('border-radius:' + rb.borderRadius + 'px');
    const clip = maskClip(rb.imageMask);
    if (clip) parts.push('clip-path:' + clip);
    if (rb.smartFill && rb.fill) parts.push('background:' + rb.fill);
    return parts.join(';');
  }

  function compositeWrap(b, html) { return global.StudioComposite ? StudioComposite.wrapImage(b, html) : html; }

  function renderImageHtml(b) {
    const rb = resolveImage(b);
    if (!rb.src) return esc(rb.text || 'Image');
    const filter = imageFilterCss(rb);
    const clip = maskClip(rb.imageMask);
    const cropStyle = cropImgStyle(rb);
    const imgStyle = [
    'width:100%;height:100%;display:block',
      'object-fit:' + esc(rb.objectFit || 'cover'),
      filter ? 'filter:' + filter : '',

      cropStyle,
    ].filter(Boolean).join(';');
    if (rb.crop) {
      return compositeWrap(b, '<div class="img-crop-wrap" style="width:100%;height:100%;overflow:hidden;position:relative">' +
        '<img src="' + esc(rb.src) + '" alt="" style="' + imgStyle + '"/></div>');
    }
    return compositeWrap(b, '<img src="' + esc(rb.src) + '" alt="" style="' + imgStyle + '"/>');
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Could not load image')); };
      img.src = src;
    });
  }

  function canvasToDataUrl(canvas, mime, quality) {
    try {
      return canvas.toDataURL(mime || 'image/jpeg', quality != null ? quality : 0.85);
    } catch (e) {
      return canvas.toDataURL('image/png');
    }
  }

  function drawToCanvas(img, w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return { canvas: canvas, ctx: ctx };
  }

  function dominantColor(img) {
    const size = 32;
    const { canvas, ctx } = drawToCanvas(img, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
    if (!n) return '#E5E7EB';
    return 'rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(b / n) + ')';
  }

  async function applySmartFill(block) {
    const img = await loadImage(block.src);
    block.fill = dominantColor(img);
    block.smartFill = true;
    block.objectFit = 'cover';
    return block.fill;
  }

  function canvasHasAlpha(canvas) {
    try {
      const ctx = canvas.getContext('2d');
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      if (global.moreImageOps && moreImageOps.imageDataHasAlpha) return moreImageOps.imageDataHasAlpha(data);
      const px = data.data;
      for (let i = 3; i < px.length; i += 16) {
        if (px[i] < 250) return true;
      }
    } catch (e) { /* tainted canvas: keep the caller's mime */ }
    return false;
  }

  function bakeCanvas(canvas, jpegQuality) {
    if (canvasHasAlpha(canvas)) return canvasToDataUrl(canvas, 'image/png');
    return canvasToDataUrl(canvas, 'image/jpeg', jpegQuality != null ? jpegQuality : 0.92);
  }

  async function removeBackground(src, tolerance, onProgress) {
    if (global.moreImageOps && moreImageOps.removeBackground) {
      return moreImageOps.removeBackground(src, tolerance, null, onProgress);
    }
    const img = await loadImage(src);
    const { canvas, ctx } = drawToCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = data.data;
    const tol = tolerance != null ? tolerance : 42;
    const key = [px[0], px[1], px[2]];
    for (let i = 0; i < px.length; i += 4) {
      const dist = Math.abs(px[i] - key[0]) + Math.abs(px[i + 1] - key[1]) + Math.abs(px[i + 2] - key[2]);
      if (dist < tol * 3) px[i + 3] = 0;
    }
    ctx.putImageData(data, 0, 0);
    return canvasToDataUrl(canvas, 'image/png');
  }

  async function autoEnhance(src) {
    const img = await loadImage(src);
    const { canvas, ctx } = drawToCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
    const w = canvas.width;
    const h = canvas.height;
    const data = ctx.getImageData(0, 0, w, h);
    const px = data.data;
    let min = 255;
    let max = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 10) continue;
      const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      if (lum < min) min = lum;
      if (lum > max) max = lum;
    }
    const range = Math.max(1, max - min);
    const stretch = 255 / range;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 10) continue;
      px[i] = Math.min(255, (px[i] - min) * stretch);
      px[i + 1] = Math.min(255, (px[i + 1] - min) * stretch);
      px[i + 2] = Math.min(255, (px[i + 2] - min) * stretch);
      px[i] = Math.min(255, px[i] * 1.04 + 4);
      px[i + 1] = Math.min(255, px[i + 1] * 1.04 + 4);
      px[i + 2] = Math.min(255, px[i + 2] * 1.04 + 4);
    }
    ctx.putImageData(data, 0, 0);
    return bakeCanvas(canvas, 0.92);
  }

  async function upscaleImage(src, scale) {
    const factor = scale || 2;
    const img = await loadImage(src);
    const w = (img.naturalWidth || img.width) * factor;
    const h = (img.naturalHeight || img.height) * factor;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return canvasToDataUrl(canvas, 'image/png');
  }

  async function compressImage(src, quality) {
    const img = await loadImage(src);
    const { canvas } = drawToCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
    if (canvasHasAlpha(canvas)) return canvasToDataUrl(canvas, 'image/png');
    return canvasToDataUrl(canvas, 'image/jpeg', quality != null ? quality : 0.72);
  }

  async function bakeCrop(src, crop) {
    const img = await loadImage(src);
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const c = crop || { x: 0, y: 0, w: 1, h: 1 };
    const sx = Math.round(c.x * iw);
    const sy = Math.round(c.y * ih);
    const sw = Math.max(1, Math.round(c.w * iw));
    const sh = Math.max(1, Math.round(c.h * ih));
    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    return bakeCanvas(canvas, 0.9);
  }

  function openCropModal(src, crop, onApply) {
    const c = crop || { x: 0, y: 0, w: 1, h: 1 };
    const overlay = global.document.createElement('div');
    overlay.className = 'studio-img-overlay';
    overlay.innerHTML =
      '<div class="studio-img-modal studio-img-crop-modal">' +
      '<div class="studio-img-head"><strong>Crop image</strong><button type="button" class="studio-img-close">×</button></div>' +
      '<p class="studio-img-hint">Adjust crop region (percent of image).</p>' +
      '<div class="studio-img-crop-fields">' +
      '<label>Left %<input type="number" class="studio-crop-x" min="0" max="99" value="' + Math.round(c.x * 100) + '"/></label>' +
      '<label>Top %<input type="number" class="studio-crop-y" min="0" max="99" value="' + Math.round(c.y * 100) + '"/></label>' +
      '<label>Width %<input type="number" class="studio-crop-w" min="1" max="100" value="' + Math.round(c.w * 100) + '"/></label>' +
      '<label>Height %<input type="number" class="studio-crop-h" min="1" max="100" value="' + Math.round(c.h * 100) + '"/></label>' +
      '</div>' +
      '<div class="studio-img-actions">' +
      '<button type="button" class="tb-btn studio-img-reset">Reset</button>' +
      '<button type="button" class="tb-btn studio-img-cancel">Cancel</button>' +
      '<button type="button" class="tb-btn primary studio-img-apply">Apply</button>' +
      '</div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelector('.studio-img-close').addEventListener('click', close);
    overlay.querySelector('.studio-img-cancel').addEventListener('click', close);
    overlay.querySelector('.studio-img-reset').addEventListener('click', function () {
      overlay.querySelector('.studio-crop-x').value = '0';
      overlay.querySelector('.studio-crop-y').value = '0';
      overlay.querySelector('.studio-crop-w').value = '100';
      overlay.querySelector('.studio-crop-h').value = '100';
    });
    overlay.querySelector('.studio-img-apply').addEventListener('click', function () {
      const nx = parseFloat(overlay.querySelector('.studio-crop-x').value) / 100 || 0;
      const ny = parseFloat(overlay.querySelector('.studio-crop-y').value) / 100 || 0;
      const nw = parseFloat(overlay.querySelector('.studio-crop-w').value) / 100 || 1;
      const nh = parseFloat(overlay.querySelector('.studio-crop-h').value) / 100 || 1;
      if (onApply) onApply({ x: nx, y: ny, w: Math.min(1 - nx, nw), h: Math.min(1 - ny, nh) });
      close();
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function requireImage(ctx) {
    const b = ctx.selectedBlock();
    if (!b || !isImageBlock(b)) {
      ctx.toast('Select an image block.');
      return null;
    }
    return b;
  }

  function requireImageSrc(ctx) {
    const b = requireImage(ctx);
    if (!b || !b.src) {
      if (b) ctx.toast('Add an image first.');
      return null;
    }
    return b;
  }

  const TYPE_BEHIND = {
    headline: 1, subhead: 1, body: 1, pullquote: 1, caption: 1, pagenum: 1,
    masthead: 1, byline: 1, dateline: 1, deck: 1, sidebar: 1, folio: 1, kicker: 1, credit: 1,
  };

  function blocksOverlap(a, b) {
    if (!a || !b) return false;
    const ax2 = (Number(a.x) || 0) + (Number(a.width) || 0);
    const ay2 = (Number(a.y) || 0) + (Number(a.height) || 0);
    const bx2 = (Number(b.x) || 0) + (Number(b.width) || 0);
    const by2 = (Number(b.y) || 0) + (Number(b.height) || 0);
    return (Number(a.x) || 0) < bx2 && ax2 > (Number(b.x) || 0) &&
      (Number(a.y) || 0) < by2 && ay2 > (Number(b.y) || 0);
  }

  function isDisplayType(b) {
    if (!b || !TYPE_BEHIND[b.type]) return false;
    if (b.type === 'masthead' || b.templateSlot === 'cover-masthead') return true;
    return (Number(b.fontSize) || 0) >= 48;
  }

  function orderTypeBehind(page, imageBlock, opts) {
    opts = opts || {};
    const overlapping = overlappingType(page, imageBlock);
    const behind = opts.block
      ? overlapping.filter(function (b) { return b.id === opts.block.id; })
      : overlapping.filter(isDisplayType);
    if (!imageBlock || !behind.length) return { texts: [] };
    const sorted = behind.slice().sort(function (a, b) {
      return (a.zIndex || 1) - (b.zIndex || 1);
    });
    const top = sorted.reduce(function (m, b) { return Math.max(m, b.zIndex || 1); }, 1);
    const imgZ = Math.max((imageBlock.zIndex || 1), top + 1);
    imageBlock.zIndex = imgZ;
    imageBlock.fill = 'transparent';
    imageBlock.smartFill = false;
    sorted.forEach(function (b, i) {
      b.zIndex = imgZ - sorted.length + i;
    });
    if (!opts.block) {
      let z = imgZ + 1;
      overlapping.filter(function (b) { return !isDisplayType(b); })
        .sort(function (a, b) { return (a.zIndex || 1) - (b.zIndex || 1); })
        .forEach(function (b) {
          if ((b.zIndex || 1) <= imgZ) {
            b.zIndex = z;
            z += 1;
          }
        });
    }
    return { texts: sorted };
  }

  function frontImageUnder(page, textBlock) {
    let best = null;
    ((page && page.blocks) || []).forEach(function (b) {
      if (!b || b.type !== 'image' || !b.src || !blocksOverlap(textBlock, b)) return;
      if (!best || (b.zIndex || 0) >= (best.zIndex || 0)) best = b;
    });
    return best;
  }

  function rgbHex(r, g, b) {
    function h(n) {
      const s = Math.max(0, Math.min(255, Math.round(n))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }
    return '#' + h(r) + h(g) + h(b);
  }

  function pageFieldShouldMatch(page, imageBlock) {
    const pw = (page && page.width) || 1;
    const ph = (page && page.height) || 1;
    const cover = ((Number(imageBlock.width) || 0) * (Number(imageBlock.height) || 0)) / (pw * ph);
    if (cover < 0.35 && page.coverRecipe !== 'cutout') return false;
    const bg = String((page && page.background) || '#ffffff').toLowerCase();
    if (page.coverRecipe === 'cutout' || page.coverRecipe === 'photo') return true;
    return bg === '#fff' || bg === '#ffffff' || bg === 'white' || bg === '#111' || bg === '#111111' || bg === '';
  }

  async function readEdge(src) {
    const img = await loadImage(src);
    const w = 48;
    const h = 48;
    const drawn = drawToCanvas(img, w, h);
    const data = drawn.ctx.getImageData(0, 0, w, h).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    let clear = 0;
    function take(x, y) {
      const i = (y * w + x) * 4;
      n++;
      if (data[i + 3] < 24) { clear++; return; }
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
    }
    for (let x = 0; x < w; x++) { take(x, 0); take(x, h - 1); }
    for (let y = 0; y < h; y++) { take(0, y); take(w - 1, y); }
    return {
      clear: n ? clear / n : 0,
      color: n > clear ? rgbHex(r / (n - clear), g / (n - clear), b / (n - clear)) : '',
    };
  }

  function overlappingType(page, imageBlock) {
    return ((page && page.blocks) || []).filter(function (b) {
      return b && imageBlock && b.id !== imageBlock.id && TYPE_BEHIND[b.type] && blocksOverlap(b, imageBlock);
    });
  }

  function typeTargets(page, imageBlock, opts) {
    opts = opts || {};
    const overlapping = overlappingType(page, imageBlock);
    if (opts.block) return overlapping.filter(function (b) { return b.id === opts.block.id; });
    return overlapping.filter(isDisplayType);
  }

  async function putTypeBehind(page, imageBlock, opts) {
    if (!typeTargets(page, imageBlock, opts).length) return { ok: false, reason: 'no-type' };
    const edge = await readEdge(imageBlock.src);
    if (edge.clear < 0.45) {
      imageBlock.src = await removeBackground(imageBlock.src);
      if (edge.color && pageFieldShouldMatch(page, imageBlock)) page.background = edge.color;
    }
    const ordered = orderTypeBehind(page, imageBlock, opts);
    return { ok: true, count: ordered.texts.length, color: edge.color || '' };
  }

  function imageTools() {
    return [
      {
        id: 'img-upload',
        label: 'Image upload',
        category: 'Images',
        desc: 'Upload a photo to the selected image block or place a new one.',
        run: async function (ctx) {
          if (typeof ctx.triggerImageUpload === 'function') {
            ctx.triggerImageUpload(ctx.selectedBlock());
          } else {
            ctx.toast('Upload not available.');
          }
        },
      },
      {
        id: 'img-crop',
        label: 'Crop',
        category: 'Images',
        desc: 'Crop the image with a region editor.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          openCropModal(b.src, b.crop, function (crop) {
            b.crop = crop;
            ctx.commit();
            ctx.toast('Crop applied.');
          });
        },
      },
      {
        id: 'img-mask',
        label: 'Masking',
        category: 'Images',
        desc: 'Cycle clip-path masks (circle, rounded, diamond, star).',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const idx = MASK_PRESETS.findIndex(function (p) { return p.id === (b.imageMask || ''); });
          const next = MASK_PRESETS[(idx + 1) % MASK_PRESETS.length];
          b.imageMask = next.id;
          ctx.commit();
          ctx.toast('Mask: ' + next.label);
        },
      },
      {
        id: 'img-edge-refine',
        label: 'Refine edge',
        category: 'Images',
        desc: 'Brush the matte. Restore fur, braids, and nails, or erase leftover backdrop. Does not re-run the key.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          if (!global.moreImageOps || !moreImageOps.openMatteBrush) {
            ctx.toast('Edge refine is not available.');
            return;
          }
          moreImageOps.openMatteBrush(b.src, function (url) {
            b.src = url;
            b.fill = 'transparent';
            ctx.commit();
            ctx.toast('Edge updated. The key was not re-run.');
          });
        },
      },
      {
        id: 'img-type-behind',
        label: 'Text behind photo',
        category: 'Images',
        desc: 'Cut out the subject and place the overlapping type behind it, the way a cover title sits behind the portrait.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const page = typeof ctx.page === 'function' ? ctx.page() : ctx.page;
          if (!page) { ctx.toast('Open a page first.'); return; }
          ctx.toast('Putting type behind the photo…');
          putTypeBehind(page, b)
            .then(function (result) {
              if (!result.ok) {
                ctx.toast('Overlap the title with the photo first.');
                return;
              }
              ctx.commit();
              ctx.toast('Type sits behind the subject.');
            })
            .catch(function (err) { ctx.toast(err.message || 'Could not cut out the subject'); });
        },
      },
      {
        id: 'img-bg-remove',
        label: 'Background remover',
        category: 'Images',
        desc: 'Cut the subject out, including what they are holding, so the page shows through.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          ctx.toast('Cutting out subject…');
          removeBackground(b.src, null, function (msg) { ctx.toast(msg); })
            .then(function (url) {
              b.src = url;
              b.crop = null;
              b.fill = 'transparent';
              ctx.commit();
              ctx.toast('Subject cut out. Type behind this frame will show through.');
            })
            .catch(function (err) { ctx.toast(err.message || 'Failed'); });
        },
      },
      {
        id: 'img-filters',
        label: 'Image filters',
        category: 'Images',
        desc: 'Apply a creative filter preset.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const labels = FILTER_PRESETS.map(function (p, i) { return (i + 1) + '. ' + p.label; }).join('\n');
          const pick = await ctx.prompt('Filter preset (number):\n' + labels, '1');
          if (!pick) return;
          const preset = FILTER_PRESETS[parseInt(pick, 10) - 1] || FILTER_PRESETS[0];
          b.imageFilter = preset.id;
          ctx.commit();
          ctx.toast('Filter: ' + preset.label);
        },
      },
      {
        id: 'img-brightness',
        label: 'Brightness',
        category: 'Images',
        desc: 'Adjust image brightness (0–200%).',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const v = await ctx.prompt('Brightness %', String(b.brightness != null ? b.brightness : 100));
          if (v == null) return;
          b.brightness = Math.max(0, Math.min(200, parseFloat(v) || 100));
          ctx.commit();
        },
      },
      {
        id: 'img-contrast',
        label: 'Contrast',
        category: 'Images',
        desc: 'Adjust image contrast (0–200%).',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const v = await ctx.prompt('Contrast %', String(b.contrast != null ? b.contrast : 100));
          if (v == null) return;
          b.contrast = Math.max(0, Math.min(200, parseFloat(v) || 100));
          ctx.commit();
        },
      },
      {
        id: 'img-saturation',
        label: 'Saturation',
        category: 'Images',
        desc: 'Adjust color saturation (0–200%).',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const v = await ctx.prompt('Saturation %', String(b.saturation != null ? b.saturation : 100));
          if (v == null) return;
          b.saturation = Math.max(0, Math.min(200, parseFloat(v) || 100));
          ctx.commit();
        },
      },
      {
        id: 'img-blur',
        label: 'Blur',
        category: 'Images',
        desc: 'Add a blur effect (0–20px).',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const v = await ctx.prompt('Blur (px)', String(b.blur || 0));
          if (v == null) return;
          b.blur = Math.max(0, Math.min(20, parseFloat(v) || 0));
          ctx.commit();
        },
      },
      {
        id: 'img-shadow',
        label: 'Shadow',
        category: 'Images',
        desc: 'Toggle drop shadow on the image frame.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          if (b.shadowBlur > 0) {
            b.shadowBlur = 0;
            b.shadowX = 0;
            b.shadowY = 0;
            ctx.toast('Shadow off');
          } else {
            b.shadowBlur = 12;
            b.shadowX = 0;
            b.shadowY = 6;
            ctx.toast('Shadow on');
          }
          ctx.commit();
        },
      },
      {
        id: 'img-corner-radius',
        label: 'Corner radius',
        category: 'Images',
        desc: 'Round image corners (px).',
        run: async function (ctx) {
          const b = requireImage(ctx);
          if (!b) return;
          const v = await ctx.prompt('Corner radius (px)', String(b.borderRadius || 0));
          if (v == null) return;
          b.borderRadius = Math.max(0, parseInt(v, 10) || 0);
          ctx.commit();
        },
      },
      {
        id: 'img-smart-fill',
        label: 'Smart fill',
        category: 'Images',
        desc: 'Match frame fill to dominant image color (cover fit).',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          ctx.toast('Analyzing image…');
          applySmartFill(b)
            .then(function (color) {
              ctx.commit();
              ctx.toast('Smart fill: ' + color);
            })
            .catch(function (err) { ctx.toast(err.message || 'Failed'); });
        },
      },
      {
        id: 'img-ai-upscale',
        label: 'AI upscale',
        category: 'Images',
        desc: 'Upscale image 2× with high-quality resampling.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          ctx.toast('Upscaling 2×…');
          upscaleImage(b.src, 2)
            .then(function (url) {
              b.src = url;
              b.crop = null;
              b.brightness = 100;
              b.contrast = 100;
              b.saturation = 100;
              b.blur = 0;
              b.imageFilter = '';
              ctx.commit();
              ctx.toast('Image upscaled 2×.');
            })
            .catch(function (err) { ctx.toast(err.message || 'Upscale failed'); });
        },
      },
      {
        id: 'img-auto-enhance',
        label: 'Auto enhance',
        category: 'Images',
        desc: 'Auto levels, contrast, and brightness correction.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          ctx.toast('Enhancing…');
          autoEnhance(b.src)
            .then(function (url) {
              b.src = url;
              b.brightness = 100;
              b.contrast = 100;
              b.saturation = 105;
              ctx.commit();
              ctx.toast('Auto enhance applied.');
            })
            .catch(function (err) { ctx.toast(err.message || 'Enhance failed'); });
        },
      },
      {
        id: 'img-compress',
        label: 'Image compression',
        category: 'Images',
        desc: 'Re-encode as JPEG to reduce file size.',
        run: async function (ctx) {
          const b = requireImageSrc(ctx);
          if (!b) return;
          const q = await ctx.prompt('JPEG quality (1–100)', '72');
          if (q == null) return;
          const quality = Math.max(0.1, Math.min(1, (parseInt(q, 10) || 72) / 100));
          ctx.toast('Compressing…');
          compressImage(b.src, quality)
            .then(function (url) {
              b.src = url;
              ctx.commit();
              ctx.toast('Image compressed.');
            })
            .catch(function (err) { ctx.toast(err.message || 'Compress failed'); });
        },
      },
    ];
  }

  global.StudioImages = {
    FILTER_PRESETS: FILTER_PRESETS,
    MASK_PRESETS: MASK_PRESETS,
    isImageBlock: isImageBlock,
    normalizeImageFields: normalizeImageFields,
    resolveImage: resolveImage,
    imageFilterCss: imageFilterCss,
    imageShadowCss: imageShadowCss,
    imageExtraBlockStyle: imageExtraBlockStyle,
    renderImageHtml: renderImageHtml,
    loadImage: loadImage,
    removeBackground: removeBackground,
    blocksOverlap: blocksOverlap,
    orderTypeBehind: orderTypeBehind,
    frontImageUnder: frontImageUnder,
    putTypeBehind: putTypeBehind,
    autoEnhance: autoEnhance,
    upscaleImage: upscaleImage,
    compressImage: compressImage,
    bakeCrop: bakeCrop,
    applySmartFill: applySmartFill,
    openCropModal: openCropModal,
    imageTools: imageTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
