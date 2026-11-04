/**
 * image-optimize.js — Downscale / re-encode images before they enter the document.
 * Caps long edge, prefers WebP, keeps SVG/GIF untouched.
 */
const ImageOptimize = (/** Initialize the image optimize module in its private scope. */ () => {
  const MAX_EDGE = 2048;
  const QUALITY = 0.85;
  const SKIP_UNDER_BYTES = 350 * 1024;

  /** Check whether web p. */
  function _supportsWebP() {
    try {
      const c = document.createElement('canvas');
      return c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch (_) {
      return false;
    }
  }

  /** Read as data url. Returns a new Promise value. */
  function _readAsDataURL(blob) {
    return new Promise(/** Connect completion and rejection for the read as data url promise. */ (resolve, reject) => {
      const r = new FileReader();
      r.onload = /** Compute r.onload. Returns the result of resolve. */ () => resolve(r.result);
      r.onerror = /** Compute r.onerror. Returns the result of reject. */ () => reject(r.error || new Error('read failed'));
      r.readAsDataURL(blob);
    });
  }

  /** Load image. Returns a new Promise value. */
  function _loadImage(src) {
    return new Promise(/** Connect completion and rejection for the load image promise. */ (resolve, reject) => {
      const img = new Image();
      img.onload = /** Compute img.onload. Returns the result of resolve. */ () => resolve(img);
      img.onerror = /** Compute img.onerror. Returns the result of reject. */ () => reject(new Error('image decode failed'));
      img.src = src;
    });
  }

  /** Convert to drawable. Returns the result of _loadImage. */
  async function _toDrawable(source) {
    if (typeof source === 'string') return _loadImage(source);
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(source); } catch (_) { /* fall through */ }
    }
    const dataUrl = await _readAsDataURL(source);
    return _loadImage(dataUrl);
  }

  /** Compute svg pixel size. Returns an object containing width, height. */
  function _svgPixelSize(dataUrl) {
    try {
      const comma = String(dataUrl).indexOf(',');
      if (comma < 0) return { width: 0, height: 0 };
      const head = dataUrl.slice(0, comma);
      const payload = dataUrl.slice(comma + 1);
      const text = /;base64/i.test(head) ? atob(payload) : decodeURIComponent(payload);
      const vb = text.match(/viewBox=["']([^"']+)["']/i);
      if (!vb) return { width: 0, height: 0 };
      const p = vb[1].trim().split(/[\s,]+/);
      const w = parseFloat(p[2]);
      const h = parseFloat(p[3]);
      if (!(w > 1) || !(h > 1)) return { width: 0, height: 0 };
      return { width: Math.round(w), height: Math.round(h) };
    } catch (_) {
      return { width: 0, height: 0 };
    }
  }

  /** Close bitmap. */
  function _closeBitmap(bmp) {
    if (bmp && typeof bmp.close === 'function') {
      try { bmp.close(); } catch (_) {}
    }
  }

  /**
   * @param {File|Blob|string} source
   * @param {{ maxEdge?: number, quality?: number }} [opts]
   * @returns {Promise<{ dataUrl: string, width: number, height: number, skipped: boolean, bytesBefore: number, bytesAfter: number, mime: string }>}
   */
  async function optimizeImageSource(source, opts) {
    opts = opts || {};
    const maxEdge = opts.maxEdge || MAX_EDGE;
    const quality = opts.quality != null ? opts.quality : QUALITY;
    const preferWebp = _supportsWebP();

    let bytesBefore = 0;
    let type = '';
    if (typeof source === 'string') {
      bytesBefore = Math.round(source.length * 0.75);
      type = (source.match(/^data:([^;,]+)/) || [])[1] || '';
    } else if (source) {
      bytesBefore = source.size || 0;
      type = source.type || '';
    }

    if (/svg/i.test(type) || /gif/i.test(type)) {
      const dataUrl = typeof source === 'string' ? source : await _readAsDataURL(source);
      const measured = /svg/i.test(type) ? _svgPixelSize(dataUrl) : { width: 0, height: 0 };
      return {
        dataUrl,
        width: measured.width || 0,
        height: measured.height || 0,
        skipped: true,
        bytesBefore,
        bytesAfter: (dataUrl && dataUrl.length) || 0,
        mime: type || 'image/svg+xml',
      };
    }

    const drawable = await _toDrawable(source);
    const w = drawable.naturalWidth || drawable.width || 0;
    const h = drawable.naturalHeight || drawable.height || 0;
    const long = Math.max(w, h) || 1;
    const scale = long > maxEdge ? maxEdge / long : 1;
    const tw = Math.max(1, Math.round(w * scale));
    const th = Math.max(1, Math.round(h * scale));

    if (scale === 1 && bytesBefore > 0 && bytesBefore < SKIP_UNDER_BYTES) {
      const dataUrl = typeof source === 'string' ? source : await _readAsDataURL(source);
      _closeBitmap(drawable);
      return {
        dataUrl,
        width: w,
        height: h,
        skipped: true,
        bytesBefore,
        bytesAfter: (dataUrl && dataUrl.length) || 0,
        mime: type || 'image/*',
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(drawable, 0, 0, tw, th);
    _closeBitmap(drawable);

    let mime = preferWebp ? 'image/webp' : 'image/jpeg';
    let dataUrl = canvas.toDataURL(mime, quality);
    if (!dataUrl || dataUrl === 'data:,' || (mime === 'image/webp' && dataUrl.indexOf('data:image/webp') !== 0)) {
      mime = 'image/jpeg';
      dataUrl = canvas.toDataURL(mime, quality);
    }

    return {
      dataUrl,
      width: tw,
      height: th,
      skipped: false,
      bytesBefore,
      bytesAfter: (dataUrl && dataUrl.length) || 0,
      mime,
    };
  }

  /** Compute optimize image file. Returns the result of optimizeImageSource. */
  function optimizeImageFile(file, opts) {
    return optimizeImageSource(file, opts);
  }

  /** Format savings. */
  function formatSavings(result) {
    if (!result || result.skipped || !result.bytesBefore) return '';
    const beforeKb = Math.round(result.bytesBefore / 1024);
    const afterKb = Math.round((result.bytesAfter * 0.75) / 1024);
    if (beforeKb < 400 || afterKb >= beforeKb * 0.9) return '';
    return beforeKb + ' KB → ' + afterKb + ' KB';
  }

  return {
    MAX_EDGE,
    QUALITY,
    optimizeImageSource,
    optimizeImageFile,
    formatSavings,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.ImageOptimize = ImageOptimize;
