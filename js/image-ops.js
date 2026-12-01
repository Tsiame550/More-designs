/**
 * image-ops.js — Shared crop / background remove for PhotoLab (and Studio-compatible API).
 */
(/** Initialize the image ops module in its private scope. */ function (global) {
  'use strict';

  /** Load image. Returns a new Promise value. */
  function loadImage(src) {
    return new Promise(/** Connect completion and rejection for the load image promise. */ function (resolve, reject) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = /** Compute img.onload. */ function () { resolve(img); };
      img.onerror = /** Compute img.onerror. */ function () { reject(new Error('Could not load image')); };
      img.src = src;
    });
  }

  /** Compute canvas to data url. Returns the result of canvas.toDataURL. */
  function canvasToDataUrl(canvas, mime, quality) {
    try {
      return canvas.toDataURL(mime || 'image/jpeg', quality != null ? quality : 0.85);
    } catch (e) {
      return canvas.toDataURL('image/png');
    }
  }

  /** Draw to canvas. Returns an object containing canvas, ctx. */
  function drawToCanvas(img, w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return { canvas: canvas, ctx: ctx };
  }

  /** Compute image data has alpha. */
  function imageDataHasAlpha(imageData) {
    if (!imageData || !imageData.data) return false;
    const px = imageData.data;
    for (let i = 3; i < px.length; i += 16) {
      if (px[i] < 250) return true;
    }
    return false;
  }

  /** Compute median color. Returns an array. */
  function medianColor(list) {
    if (!list.length) return [0, 0, 0];
    /** Compute channel. Returns from arr. */
    function channel(index) {
      const arr = list.map(/** Select s.index. */ function (s) { return s[index]; }).sort(/** Compare a with b. */ function (a, b) { return a - b; });
      return arr[arr.length >> 1];
    }
    return [channel(0), channel(1), channel(2)];
  }

  /** Clamp byte. */
  function clampByte(v) {
    if (v < 0) return 0;
    if (v > 255) return 255;
    return v | 0;
  }

  /**
   * Cut a subject off a backdrop by walking in from the edges.
   * Interior pixels that happen to match the backdrop stay (eyes, jewelry, type).
   * The fringe is feathered and the backdrop color is pulled out of it.
   */
  function keyImageData(imageData, tolerance, edge) {
    if (!imageData) return;
    const w = imageData.width;
    const h = imageData.height;
    const px = imageData.data;
    if (!w || !h || w * h > 24000000) return;
    const tol = tolerance != null ? tolerance : 42;
    const feather = Math.max(0, Number(edge) || 0);
    const n = w * h;
    const step = Math.max(1, Math.floor(Math.max(w, h) / 96));
    const top = [];
    const bottom = [];
    const left = [];
    const right = [];
    /** Compute sample. */
    function sample(x, y, bucket) {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 16) return;
      bucket.push([px[i], px[i + 1], px[i + 2]]);
    }
    for (let x = 0; x < w; x += step) {
      sample(x, 0, top);
      sample(x, h - 1, bottom);
    }
    for (let y = 0; y < h; y += step) {
      sample(0, y, left);
      sample(w - 1, y, right);
    }
    const border = top.concat(bottom, left, right);
    if (border.length < 4) return;
    const key = medianColor(border);
    const sideKeys = [medianColor(top), medianColor(bottom), medianColor(left), medianColor(right)];
    const keys = [key];
    sideKeys.forEach(/** Collect this entry in keys. */ function (c) {
      if (Math.abs(c[0] - key[0]) + Math.abs(c[1] - key[1]) + Math.abs(c[2] - key[2]) <= 48) keys.push(c);
    });
    const core = [];
    for (let s = 0; s < border.length; s++) {
      const sample = border[s];
      if (Math.abs(sample[0] - key[0]) + Math.abs(sample[1] - key[1]) + Math.abs(sample[2] - key[2]) <= 48) {
        core.push(sample);
      }
    }
    const varianceSamples = core.length ? core : border;
    let variance = 0;
    varianceSamples.forEach(/** Update variance from varianceSamples. */ function (s) {
      variance += Math.abs(s[0] - key[0]) + Math.abs(s[1] - key[1]) + Math.abs(s[2] - key[2]);
    });
    variance /= varianceSamples.length;
    let limit = tol * 3;
    if (variance > 55) limit = Math.min(limit, 28 * 3);
    if (variance > 90) limit = Math.min(limit, 18 * 3);
    const keyLum = (key[0] + key[1] + key[2]) / 3;
    const keySat = Math.max(key[0], key[1], key[2]) - Math.min(key[0], key[1], key[2]);
    const allowShadow = keyLum >= 175 && keySat <= 32;
    if (allowShadow) limit = Math.max(limit, 72);
    const band = Math.max(feather, 4) * 3;

    /** Compute sat at. */
    function satAt(r, g, b) {
      return Math.max(r, g, b) - Math.min(r, g, b);
    }

    /** Compute color dist. Returns best. */
    function colorDist(i) {
      let best = 1e9;
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      for (let k = 0; k < keys.length; k++) {
        const c = keys[k];
        const d = Math.abs(r - c[0]) + Math.abs(g - c[1]) + Math.abs(b - c[2]);
        if (d < best) best = d;
      }
      return best;
    }

    /** Check whether contact shadow. */
    function isContactShadow(r, g, b) {
      if (!allowShadow) return false;
      const lum = (r + g + b) / 3;
      if (satAt(r, g, b) > 28) return false;
      if (lum >= keyLum - 8 || lum < 108) return false;
      const sum = r + g + b + 1;
      const kSum = key[0] + key[1] + key[2] + 1;
      const drift = Math.abs(r / sum - key[0] / kSum) + Math.abs(g / sum - key[1] / kSum) + Math.abs(b / sum - key[2] / kSum);
      return drift < 0.1;
    }

    const remove = new Uint8Array(n);
    const queue = new Int32Array(n);
    let qe = 0;
    /** Compute try push. */
    function tryPush(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const p = y * w + x;
      if (remove[p]) return;
      const i = p * 4;
      if (px[i + 3] < 16 || colorDist(i) <= limit || isContactShadow(px[i], px[i + 1], px[i + 2])) {
        remove[p] = 1;
        queue[qe++] = p;
      }
    }
    for (let x = 0; x < w; x++) {
      tryPush(x, 0);
      tryPush(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      tryPush(0, y);
      tryPush(w - 1, y);
    }
    let qs = 0;
    while (qs < qe) {
      const p = queue[qs++];
      const x = p % w;
      const y = (p - x) / w;
      tryPush(x - 1, y);
      tryPush(x + 1, y);
      tryPush(x, y - 1);
      tryPush(x, y + 1);
    }

    const dist = new Uint16Array(n);
    const INF = 65535;
    for (let i = 0; i < n; i++) dist[i] = remove[i] ? 0 : INF;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        let d = dist[p];
        if (x > 0) d = Math.min(d, dist[p - 1] + 3);
        if (y > 0) d = Math.min(d, dist[p - w] + 3);
        if (x > 0 && y > 0) d = Math.min(d, dist[p - w - 1] + 4);
        if (x + 1 < w && y > 0) d = Math.min(d, dist[p - w + 1] + 4);
        dist[p] = d;
      }
    }
    for (let y = h - 1; y >= 0; y--) {
      for (let x = w - 1; x >= 0; x--) {
        const p = y * w + x;
        let d = dist[p];
        if (x + 1 < w) d = Math.min(d, dist[p + 1] + 3);
        if (y + 1 < h) d = Math.min(d, dist[p + w] + 3);
        if (x + 1 < w && y + 1 < h) d = Math.min(d, dist[p + w + 1] + 4);
        if (x > 0 && y + 1 < h) d = Math.min(d, dist[p + w - 1] + 4);
        dist[p] = d;
      }
    }
    const featherUnits = feather * 3;

    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const cd = colorDist(i);
      const fringe = dist[p] <= 6 && (cd <= limit + band || isContactShadow(px[i], px[i + 1], px[i + 2]));
      if (remove[p] || fringe) {
        px[i + 3] = 0;
        continue;
      }
      if (!featherUnits || dist[p] >= featherUnits) continue;
      const edgeT = dist[p] / featherUnits;
      const colorT = cd < limit + band ? Math.max(0, (cd - limit) / band) : 1;
      const alphaScale = Math.max(0, Math.min(1, edgeT * 0.35 + colorT * 0.65));
      if (cd <= limit + band * 0.35) {
        px[i + 3] = 0;
        continue;
      }
      px[i + 3] = Math.round(px[i + 3] * alphaScale);
      if (alphaScale < 0.98) {
        const a = Math.max(0.25, alphaScale);
        px[i] = clampByte((px[i] - key[0] * (1 - a)) / a);
        px[i + 1] = clampByte((px[i + 1] - key[1] * (1 - a)) / a);
        px[i + 2] = clampByte((px[i + 2] - key[2] * (1 - a)) / a);
      }
    }
  }

  const SEGMENT_URL = 'https://esm.sh/@imgly/background-removal@1.7.0';
  let segmenterPromise = null;
  const segmentCache = new Map();

  /** Load segmenter. Returns segmenter promise. */
  function loadSegmenter() {
    if (!segmenterPromise) {
      segmenterPromise = import(SEGMENT_URL).catch(/** Handle a rejected load segmenter operation. */ function (err) {
        segmenterPromise = null;
        throw err;
      });
    }
    return segmenterPromise;
  }

  /** Compute image blob. Returns the result of loadImage.then. */
  function imageBlob(src) {
    if (typeof Blob !== 'undefined' && src instanceof Blob) return Promise.resolve(src);
    return loadImage(src).then(/** Create a new Promise. */ function (img) {
      const drawn = drawToCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      return new Promise(/** Connect completion and rejection for the image blob promise. */ function (resolve, reject) {
        drawn.canvas.toBlob(/** Complete drawn.canvas.toBlob; run reject and Error. */ function (blob) {
          if (!blob) reject(new Error('Could not read image'));
          else resolve(blob);
        }, 'image/png');
      });
    });
  }

  /** Compute blob to data url. Returns a new Promise value. */
  function blobToDataUrl(blob) {
    return new Promise(/** Connect completion and rejection for the blob to data url promise. */ function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ function () { resolve(reader.result); };
      reader.onerror = /** Compute reader.onerror. */ function () { reject(reader.error || new Error('cutout read failed')); };
      reader.readAsDataURL(blob);
    });
  }

  /** Compute matte coverage. Returns the value selected by the condition. */
  function matteCoverage(imageData) {
    const px = imageData.data;
    if (!px || !px.length) return 0;
    let solid = 0;
    let seen = 0;
    for (let i = 3; i < px.length; i += 16) {
      seen++;
      if (px[i] > 200) solid++;
    }
    return seen ? solid / seen : 0;
  }

  /** Clean up matte. */
  function cleanupMatte(imageData) {
    const px = imageData.data;
    const w = imageData.width;
    const h = imageData.height;
    const n = w * h;
    const src = new Uint8ClampedArray(px);
    const bgR = new Uint8Array(n);
    const bgG = new Uint8Array(n);
    const bgB = new Uint8Array(n);
    const known = new Uint8Array(n);
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      if (src[i + 3] >= 12) continue;
      bgR[p] = src[i];
      bgG[p] = src[i + 1];
      bgB[p] = src[i + 2];
      known[p] = 1;
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (known[p]) continue;
        const q = x > 0 && known[p - 1] ? p - 1 : (y > 0 && known[p - w] ? p - w : -1);
        if (q < 0) continue;
        bgR[p] = bgR[q];
        bgG[p] = bgG[q];
        bgB[p] = bgB[q];
        known[p] = 1;
      }
    }
    for (let y = h - 1; y >= 0; y--) {
      for (let x = w - 1; x >= 0; x--) {
        const p = y * w + x;
        if (known[p]) continue;
        const q = x + 1 < w && known[p + 1] ? p + 1 : (y + 1 < h && known[p + w] ? p + w : -1);
        if (q < 0) continue;
        bgR[p] = bgR[q];
        bgG[p] = bgG[q];
        bgB[p] = bgB[q];
        known[p] = 1;
      }
    }
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const a = src[i + 3];
      if (a === 0 || a === 255 || !known[p]) continue;
      if (a < 32) {
        px[i + 3] = 0;
        continue;
      }
      const af = a / 255;
      const inv = 1 / af;
      px[i] = clampByte((src[i] - bgR[p] * (1 - af)) * inv);
      px[i + 1] = clampByte((src[i + 1] - bgG[p] * (1 - af)) * inv);
      px[i + 2] = clampByte((src[i + 2] - bgB[p] * (1 - af)) * inv);
    }
  }

  /** Compute segment subject. Returns pending. */
  async function segmentSubject(src, onProgress) {
    if (segmentCache.has(src)) return segmentCache.get(src);
    const pending = runSegment(src, onProgress).catch(/** Handle a rejected segment subject operation; run segmentCache.delete. */ function (err) {
      segmentCache.delete(src);
      throw err;
    });
    segmentCache.set(src, pending);
    return pending;
  }

  /** Compute run segment. Returns the result of infer. */
  async function runSegment(src, onProgress) {
    const mod = await loadSegmenter();
    const fn = mod.default || mod.removeBackground;
    if (typeof fn !== 'function') throw new Error('cutout model unavailable');
    let lastMsg = '';
    /** Report msg. */
    function report(msg) {
      if (msg === lastMsg || typeof onProgress !== 'function') return;
      lastMsg = msg;
      onProgress(msg);
    }
    /** Compute infer. Returns the result of canvasToDataUrl. */
    async function infer(device) {
      const input = await imageBlob(src);
      const blob = await fn(input, {
        model: 'medium',
        device: device,
        proxyToWorker: false,
        output: { format: 'image/png', quality: 1 },
        progress: /** Compute progress. */ function (key, current, total) {
          const name = String(key || '');
          const fetching = name.indexOf('fetch') >= 0 || name.indexOf('/') >= 0;
          if (!fetching) {
            report('Cutting out subject…');
            return;
          }
          const pct = total > 0 ? Math.min(100, Math.round((100 * current) / total)) : 0;
          report(pct ? ('Downloading cutout model… ' + pct + '%') : 'Downloading cutout model…');
        }
      });
      const url = typeof blob === 'string' ? blob : await blobToDataUrl(blob);
      const img = await loadImage(url);
      const drawn = drawToCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      const data = drawn.ctx.getImageData(0, 0, drawn.canvas.width, drawn.canvas.height);
      if (matteCoverage(data) < 0.02) throw new Error('empty cutout');
      cleanupMatte(data);
      drawn.ctx.putImageData(data, 0, 0);
      return canvasToDataUrl(drawn.canvas, 'image/png');
    }
    if (typeof navigator === 'undefined' || !navigator.gpu) return infer('cpu');
    try {
      return await infer('gpu');
    } catch (err) {
      return infer('cpu');
    }
  }

  /** Remove background. Returns the result of canvasToDataUrl. */
  async function removeBackground(src, tolerance, edge, onProgress) {
    if (edge == null) {
      try {
        if (typeof onProgress === 'function') onProgress('Cutting out subject…');
        return await segmentSubject(src, onProgress);
      } catch (err) {
        if (typeof onProgress === 'function') onProgress('Cutting out subject…');
      }
    }
    const img = await loadImage(src);
    const { canvas, ctx } = drawToCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const soft = edge == null ? 2 : edge;
    keyImageData(data, tolerance, soft);
    ctx.putImageData(data, 0, 0);
    return canvasToDataUrl(canvas, 'image/png');
  }

  /** Compute heal image data. */
  function healImageData(imageData, spots) {
    if (!imageData || !spots || !spots.length) return;
    const w = imageData.width;
    const h = imageData.height;
    const src = new Uint8ClampedArray(imageData.data);
    const d = imageData.data;
    spots.forEach(/** Update y, x, c from spots. */ function (s) {
      const cx = Math.round((Number(s.x) || 0) * w);
      const cy = Math.round((Number(s.y) || 0) * h);
      const r = Math.max(2, Math.round((Number(s.r) || 0.04) * Math.min(w, h)));
      const ox = Math.round(s.dx != null ? Number(s.dx) * w : 0);
      const oy = Math.round(s.dy != null ? Number(s.dy) * h : -r * 1.6);
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          const dist = Math.sqrt(x * x + y * y);
          if (dist > r) continue;
          const dx = cx + x;
          const dy = cy + y;
          const sx = dx + ox;
          const sy = dy + oy;
          if (dx < 0 || dy < 0 || dx >= w || dy >= h || sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
          const a = dist > r * 0.62 ? (r - dist) / (r * 0.38) : 1;
          const i = (dy * w + dx) * 4;
          const j = (sy * w + sx) * 4;
          for (let c = 0; c < 3; c++) {
            const v = src[i + c] * (1 - a) + src[j + c] * a;
            d[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
          }
        }
      }
    });
  }

  /**
   * Paint alpha along a brush stroke. Restore brings pixels back; erase cuts them.
   * Does not run the corner key.
   */
  function paintMatteImageData(imageData, strokes) {
    if (!imageData || !imageData.data) return imageData;
    const w = imageData.width;
    const h = imageData.height;
    const d = imageData.data;
    (strokes || []).forEach(/** Apply Number to this entry. */ function (s) {
      if (!s) return;
      const mode = s.mode === 'restore' ? 'restore' : 'erase';
      const radius = Math.max(1, Number(s.r) || 8);
      const hard = s.hardness == null ? 0.4 : Math.max(0, Math.min(0.92, Number(s.hardness)));
      const pts = s.points && s.points.length ? s.points : [{ x: s.x, y: s.y }];
      const dabs = [];
      pts.forEach(/** Collect this entry in dabs. */ function (p, i) {
        if (!p || p.x == null || p.y == null) return;
        if (!i || !pts[i - 1]) { dabs.push(p); return; }
        const prev = pts[i - 1];
        const dx = p.x - prev.x;
        const dy = p.y - prev.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const step = Math.max(1, radius * 0.35);
        const n = Math.max(1, Math.ceil(dist / step));
        for (let k = 1; k <= n; k++) {
          dabs.push({ x: prev.x + dx * (k / n), y: prev.y + dy * (k / n) });
        }
      });
      dabs.forEach(/** Update y, x, d.i from dabs. */ function (p) {
        const cx = p.x;
        const cy = p.y;
        const x0 = Math.max(0, Math.floor(cx - radius));
        const y0 = Math.max(0, Math.floor(cy - radius));
        const x1 = Math.min(w - 1, Math.ceil(cx + radius));
        const y1 = Math.min(h - 1, Math.ceil(cy + radius));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const dist = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
            if (dist > radius) continue;
            const t = dist / radius;
            const fall = t <= hard ? 1 : 1 - (t - hard) / (1 - hard);
            if (fall <= 0) continue;
            const i = (y * w + x) * 4 + 3;
            d[i] = mode === 'erase' ? d[i] * (1 - fall) : d[i] + (255 - d[i]) * fall;
          }
        }
      });
    });
    return imageData;
  }

  /** Paint matte. Returns the result of canvasToDataUrl. */
  async function paintMatte(src, strokes) {
    const img = await loadImage(src);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const { canvas, ctx } = drawToCanvas(img, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    paintMatteImageData(data, strokes);
    ctx.putImageData(data, 0, 0);
    return canvasToDataUrl(canvas, 'image/png');
  }

  /** Open matte brush. */
  function openMatteBrush(src, onApply) {
    if (typeof document === 'undefined' || !src) return;
    const overlay = document.createElement('div');
    overlay.className = 'matte-overlay';
    overlay.innerHTML =
      '<div class="matte-modal" role="dialog" aria-label="Refine edge">' +
      '<div class="matte-head"><strong>Refine edge</strong><button type="button" class="matte-close">×</button></div>' +
      '<p class="matte-hint">Brush the matte. Restore brings fur, braids, and nails back. Erase cuts leftover backdrop. This does not re-run the key.</p>' +
      '<div class="matte-stage"><canvas class="matte-canvas"></canvas></div>' +
      '<div class="matte-tools">' +
      '<button type="button" class="tb-btn matte-mode" data-mode="restore" aria-pressed="true">Restore</button>' +
      '<button type="button" class="tb-btn matte-mode" data-mode="erase" aria-pressed="false">Erase</button>' +
      '<label>Size <input class="matte-size" type="range" min="6" max="80" value="28"/></label>' +
      '</div>' +
      '<div class="matte-actions">' +
      '<button type="button" class="tb-btn matte-cancel">Cancel</button>' +
      '<button type="button" class="tb-btn primary matte-apply">Apply</button>' +
      '</div></div>';
    document.body.appendChild(overlay);
    const canvas = overlay.querySelector('.matte-canvas');
    const ctx = canvas.getContext('2d');
    let mode = 'restore';
    let drawing = false;
    let working = null;
    let last = null;

    /** Close the supplied value. */
    function close() { overlay.remove(); }

    /** Compute pixel at. Returns an object containing x, y. */
    function pixelAt(ev) {
      const r = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - r.left) / r.width * canvas.width,
        y: (ev.clientY - r.top) / r.height * canvas.height,
      };
    }

    /** Compute dab. */
    function dab(from, to) {
      if (!working) return;
      paintMatteImageData(working, [{
        mode: mode,
        r: Number(overlay.querySelector('.matte-size').value) || 28,
        points: from ? [from, to] : [to],
      }]);
      ctx.putImageData(working, 0, 0);
    }

    loadImage(src).then(/** Continue the open matte brush workflow after completion. */ function (img) {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      working = ctx.getImageData(0, 0, w, h);
    }).catch(/** Handle a rejected open matte brush operation; run close. */ function () { close(); });

    overlay.querySelectorAll('.matte-mode').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and overlay.querySelectorAll. */ function () {
        mode = btn.getAttribute('data-mode') === 'erase' ? 'erase' : 'restore';
        overlay.querySelectorAll('.matte-mode').forEach(/** Apply b.setAttribute to this entry. */ function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
      });
    });
    canvas.addEventListener('pointerdown', /** Handle pointerdown for canvas; run canvas.setPointerCapture and pixelAt. */ function (ev) {
      if (!working) return;
      drawing = true;
      canvas.setPointerCapture(ev.pointerId);
      last = pixelAt(ev);
      dab(null, last);
    });
    canvas.addEventListener('pointermove', /** Handle pointermove for canvas; run pixelAt and dab. */ function (ev) {
      if (!drawing) return;
      const p = pixelAt(ev);
      dab(last, p);
      last = p;
    });
    /** Stop the supplied value. */
    function stop() { drawing = false; last = null; }
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    overlay.querySelector('.matte-close').addEventListener('click', close);
    overlay.querySelector('.matte-cancel').addEventListener('click', close);
    overlay.querySelector('.matte-apply').addEventListener('click', /** Handle click for overlay.querySelector; run canvas.toDataURL and close. */ function () {
      const url = canvas.toDataURL('image/png');
      close();
      if (onApply) onApply(url);
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) { if (e.target === overlay) close(); });
  }

  /** Compute heal spots. Returns the result of canvasToDataUrl. */
  async function healSpots(src, spots) {
    const img = await loadImage(src);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const { canvas, ctx } = drawToCanvas(img, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    healImageData(data, spots);
    ctx.putImageData(data, 0, 0);
    return canvasToDataUrl(canvas, 'image/png');
  }

  /** Compute mask paint. Returns an object containing color, mask, amount. */
  function maskPaint(mask) {
    const temp = Number(mask && mask.temperature) || 0;
    const exp = Number(mask && mask.exposure) || 0;
    const amt = Math.min(0.88, Math.abs(temp) / 100 * 0.72 + Math.abs(exp) / 100 * 0.45);
    let color = 'rgba(255,255,255,' + amt + ')';
    if (Math.abs(temp) >= Math.abs(exp) && temp !== 0) {
      color = temp > 0
        ? 'rgba(255,' + Math.round(150 - Math.min(70, temp * 0.5)) + ',60,' + amt + ')'
        : 'rgba(55,130,255,' + amt + ')';
    } else if (exp < 0) {
      color = 'rgba(0,0,0,' + amt + ')';
    }
    const y = (Number(mask.y) || 0) * 100;
    const feather = Math.max(2, Number(mask.feather) || 0) * 0.35;
    let css;
    if (mask.kind === 'radial') {
      const x = (Number(mask.x) || 0) * 100;
      const size = Math.max(8, (Number(mask.size) || 0.4) * 70);
      const inner = Math.max(0, size - feather);
      css = 'radial-gradient(circle at ' + x + '% ' + y + '%, #000 ' + inner + '%, transparent ' + (size + feather) + '%)';
    } else {
      const solid = Math.max(0, y - feather);
      const fade = Math.min(100, y + feather);
      css = 'linear-gradient(to bottom, #000 0%, #000 ' + solid + '%, transparent ' + fade + '%)';
    }
    return { color: color, mask: css, amount: amt };
  }

  /** Draw marks. */
  function drawMarks(ctx, w, h, marks, scale) {
    if (!ctx || !marks || !marks.length) return;
    scale = scale || 1;
    ctx.save();
    ctx.filter = 'none';
    marks.forEach(/** Update ctx.fillStyle, ctx.font, ctx.textAlign from marks. */ function (m) {
      if (!m) return;
      if (m.kind === 'logo' && m.src && typeof document !== 'undefined') {
        const img = document.querySelector('#mark-layer img[src="' + m.src.replace(/"/g, '') + '"]');
        if (img && img.complete && img.naturalWidth) {
          const dw = Math.max(8, (Number(m.w) || 0.22) * w);
          const dh = dw * (img.naturalHeight / img.naturalWidth);
          ctx.drawImage(img, (Number(m.x) || 0) * w, (Number(m.y) || 0) * h, dw, dh);
        }
        return;
      }
      const text = String(m.text || '');
      if (!text) return;
      const size = Math.max(8, (Number(m.size) || 28) * scale);
      const weight = Number(m.weight) >= 600 ? 700 : 400;
      const align = m.align === 'center' || m.align === 'right' ? m.align : 'left';
      ctx.fillStyle = m.color || '#ffffff';
      ctx.font = weight + ' ' + size + 'px Geist, system-ui, sans-serif';
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      const x = align === 'center'
        ? ((Number(m.x) || 0) + (Number(m.w) || 0) / 2) * w
        : align === 'right'
          ? ((Number(m.x) || 0) + (Number(m.w) || 0)) * w
          : (Number(m.x) || 0) * w;
      ctx.fillText(text, x, (Number(m.y) || 0) * h, Math.max(8, (Number(m.w) || 1) * w));
    });
    ctx.restore();
  }

  /** Draw local mask. */
  function drawLocalMask(ctx, w, h, mask) {
    if (!ctx || !mask || (mask.kind !== 'linear' && mask.kind !== 'radial')) return;
    const paint = maskPaint(mask);
    if (!paint.amount) return;
    ctx.save();
    ctx.filter = 'none';
    ctx.fillStyle = paint.color;
    if (mask.kind === 'radial') {
      const cx = (Number(mask.x) || 0) * w;
      const cy = (Number(mask.y) || 0) * h;
      const outer = Math.max(8, (Number(mask.size) || 0.4) * Math.min(w, h));
      const feather = Math.max(2, Number(mask.feather) || 0) / 80;
      const inner = outer * (1 - Math.min(0.85, feather));
      const g = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
      g.addColorStop(0, paint.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, outer, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const y = (Number(mask.y) || 0) * h;
      const featherPx = Math.max(2, (Number(mask.feather) || 0) / 100 * h);
      const g = ctx.createLinearGradient(0, Math.max(0, y - featherPx), 0, y + featherPx);
      g.addColorStop(0, paint.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, y + featherPx);
    }
    ctx.restore();
  }

  /** Compute bake crop. Returns the result of canvasToDataUrl. */
  async function bakeCrop(src, crop, mime) {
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
    return canvasToDataUrl(canvas, mime || 'image/jpeg', mime === 'image/png' ? undefined : 0.9);
  }

  /** Open crop modal. */
  function openCropModal(src, crop, onApply, onPreview, onClose) {
    const c = crop || { x: 0, y: 0, w: 1, h: 1 };
    const overlay = document.createElement('div');
    overlay.className = 'img-ops-overlay';
    overlay.innerHTML =
      '<div class="img-ops-modal">' +
      '<div class="img-ops-head"><strong>Crop image</strong><button type="button" class="img-ops-close">×</button></div>' +
      '<p class="img-ops-hint">The stage updates as you change these. The original stays until you apply it to the picture.</p>' +
      '<div class="img-ops-fields">' +
      '<label>Left %<input type="number" class="img-ops-x" min="0" max="99" value="' + Math.round(c.x * 100) + '"/></label>' +
      '<label>Top %<input type="number" class="img-ops-y" min="0" max="99" value="' + Math.round(c.y * 100) + '"/></label>' +
      '<label>Width %<input type="number" class="img-ops-w" min="1" max="100" value="' + Math.round(c.w * 100) + '"/></label>' +
      '<label>Height %<input type="number" class="img-ops-h" min="1" max="100" value="' + Math.round(c.h * 100) + '"/></label>' +
      '</div>' +
      '<div class="img-ops-actions">' +
      '<button type="button" class="btn img-ops-reset">Reset</button>' +
      '<button type="button" class="btn img-ops-cancel">Cancel</button>' +
      '<button type="button" class="btn primary img-ops-apply">Apply</button>' +
      '</div></div>';
    document.body.appendChild(overlay);
    /** Read crop. Returns an object containing x, y, w, h. */
    function readCrop() {
      const nx = parseFloat(overlay.querySelector('.img-ops-x').value) / 100 || 0;
      const ny = parseFloat(overlay.querySelector('.img-ops-y').value) / 100 || 0;
      const nw = parseFloat(overlay.querySelector('.img-ops-w').value) / 100 || 1;
      const nh = parseFloat(overlay.querySelector('.img-ops-h').value) / 100 || 1;
      return { x: nx, y: ny, w: Math.min(1 - nx, nw), h: Math.min(1 - ny, nh) };
    }
    /** Close restore. */
    function close(restore) {
      if (restore && onPreview) onPreview(crop || null);
      overlay.remove();
      if (onClose) onClose(!!restore);
    }
    overlay.querySelectorAll('input').forEach(/** Apply input.addEventListener to this entry. */ function (input) {
      input.addEventListener('input', /** Handle input for input; run onPreview and readCrop. */ function () { if (onPreview) onPreview(readCrop()); });
    });
    overlay.querySelector('.img-ops-close').addEventListener('click', /** Handle click for overlay.querySelector; run close. */ function () { close(true); });
    overlay.querySelector('.img-ops-cancel').addEventListener('click', /** Handle click for overlay.querySelector; run close. */ function () { close(true); });
    overlay.querySelector('.img-ops-reset').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.querySelector and onPreview. */ function () {
      overlay.querySelector('.img-ops-x').value = '0';
      overlay.querySelector('.img-ops-y').value = '0';
      overlay.querySelector('.img-ops-w').value = '100';
      overlay.querySelector('.img-ops-h').value = '100';
      if (onPreview) onPreview({ x: 0, y: 0, w: 1, h: 1 });
    });
    overlay.querySelector('.img-ops-apply').addEventListener('click', /** Handle click for overlay.querySelector; run onApply and readCrop. */ function () {
      if (onApply) onApply(readCrop());
      close(false);
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) { if (e.target === overlay) close(true); });
  }

  /** Compute clamp01. Returns v. */
  function clamp01(v) {
    if (v < 0) return 0;
    if (v > 1) return 1;
    return v;
  }

  /** Compute smooth01. */
  function smooth01(t) {
    t = clamp01(t);
    return t * t * (3 - 2 * t);
  }

  /** Compute tone curve. Returns the result of clamp01. */
  function toneCurve(x, f) {
    var exp = (Number(f.exposure) || 0) / 50;
    var y = x * Math.pow(2, exp);
    var sh = (Number(f.shadows) || 0) / 100;
    var hi = (Number(f.highlights) || 0) / 100;
    var wh = (Number(f.whites) || 0) / 100;
    var bl = (Number(f.blacks) || 0) / 100;
    y = y + bl * 0.2 * (1 - smooth01(y / 0.28));
    y = y + sh * 0.4 * (1 - smooth01(y / 0.55));
    y = y + hi * 0.35 * smooth01((y - 0.4) / 0.6);
    y = y + wh * 0.22 * smooth01((y - 0.7) / 0.3);
    return clamp01(y);
  }

  var TONE_KEYS = ['exposure', 'highlights', 'shadows', 'whites', 'blacks', 'temperature', 'tint', 'vibrance', 'sharpen', 'splitShadow', 'splitHighlight'];

  /** Compute hue rgb. Returns an array. */
  function hueRgb(hue) {
    var h = ((Number(hue) % 360) + 360) % 360;
    var x = 1 - Math.abs((h / 60) % 2 - 1);
    var r = 0;
    var g = 0;
    var b = 0;
    if (h < 60) { r = 1; g = x; }
    else if (h < 120) { r = x; g = 1; }
    else if (h < 180) { g = 1; b = x; }
    else if (h < 240) { g = x; b = 1; }
    else if (h < 300) { r = x; b = 1; }
    else { r = 1; b = x; }
    return [r, g, b];
  }

  /** Split active. */
  function splitActive(f) {
    return !!f && ((Number(f.splitShadow) || 0) > 0 || (Number(f.splitHighlight) || 0) > 0);
  }

  /** Split channel. Returns the result of clamp01. */
  function splitChannel(y, f, ch) {
    var shAmt = Math.max(0, Math.min(100, Number(f.splitShadow) || 0)) / 100;
    var hiAmt = Math.max(0, Math.min(100, Number(f.splitHighlight) || 0)) / 100;
    if (!shAmt && !hiAmt) return y;
    var sh = hueRgb(f.splitShadowHue == null ? 200 : f.splitShadowHue);
    var hi = hueRgb(f.splitHighlightHue == null ? 38 : f.splitHighlightHue);
    var sw = shAmt * (1 - smooth01(y / 0.55));
    var hw = hiAmt * smooth01((y - 0.38) / 0.62);
    return clamp01(y + (sh[ch] - y) * sw + (hi[ch] - y) * hw);
  }

  /** Compute graded channel. Returns the result of splitChannel. */
  function gradedChannel(x, f, ch) {
    return splitChannel(toneCurve(x, f), f, ch);
  }

  /** Compute grade active. */
  function gradeActive(f) {
    if (!f) return false;
    for (var i = 0; i < TONE_KEYS.length; i++) {
      if (Number(f[TONE_KEYS[i]])) return true;
    }
    return false;
  }

  /** Compute grade spec. Returns an object containing curve, curves, matrix, vibrance, kernel, rr. */
  function gradeSpec(f) {
    f = f || {};
    var curves = { r: [], g: [], b: [] };
    for (var i = 0; i < 17; i++) {
      var x = i / 16;
      curves.r.push(gradedChannel(x, f, 0).toFixed(4));
      curves.g.push(gradedChannel(x, f, 1).toFixed(4));
      curves.b.push(gradedChannel(x, f, 2).toFixed(4));
    }
    var warm = (Number(f.temperature) || 0) / 100;
    var mag = (Number(f.tint) || 0) / 100;
    var rr = 1 + warm * 0.28 + mag * 0.14;
    var gg = 1 - mag * 0.22;
    var bb = 1 - warm * 0.32 + mag * 0.1;
    /** Compute n3. */
    function n3(n) { return Math.round(n * 1000) / 1000; }
    var matrix = [n3(rr), 0, 0, 0, 0, 0, n3(gg), 0, 0, 0, 0, 0, n3(bb), 0, 0, 0, 0, 0, 1, 0].join(' ');
    var vib = 1 + (Number(f.vibrance) || 0) / 160;
    var k = Math.max(0, Number(f.sharpen) || 0) / 100 * 0.9;
    var kernel = k === 0
      ? '0 0 0 0 1 0 0 0 0'
      : [0, n3(-k), 0, n3(-k), n3(1 + 4 * k), n3(-k), 0, n3(-k), 0].join(' ');
    return {
      curve: curves.r.join(' '),
      curves: { r: curves.r.join(' '), g: curves.g.join(' '), b: curves.b.join(' ') },
      matrix: matrix,
      vibrance: n3(vib),
      kernel: kernel,
      rr: rr,
      gg: gg,
      bb: bb,
    };
  }

  /** Apply split pixels. */
  function applySplitPixels(imageData, f) {
    if (!splitActive(f) || !imageData) return;
    var shAmt = Math.max(0, Math.min(100, Number(f.splitShadow) || 0)) / 100;
    var hiAmt = Math.max(0, Math.min(100, Number(f.splitHighlight) || 0)) / 100;
    var sh = hueRgb(f.splitShadowHue == null ? 200 : f.splitShadowHue);
    var hi = hueRgb(f.splitHighlightHue == null ? 38 : f.splitHighlightHue);
    var d = imageData.data;
    for (var p = 0; p < d.length; p += 4) {
      var r = d[p] / 255;
      var g = d[p + 1] / 255;
      var b = d[p + 2] / 255;
      var y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      var sw = shAmt * (1 - smooth01(y / 0.55));
      var hw = hiAmt * smooth01((y - 0.38) / 0.62);
      d[p] = clamp255((r + (sh[0] - r) * sw + (hi[0] - r) * hw) * 255);
      d[p + 1] = clamp255((g + (sh[1] - g) * sw + (hi[1] - g) * hw) * 255);
      d[p + 2] = clamp255((b + (sh[2] - b) * sw + (hi[2] - b) * hw) * 255);
    }
  }

  /** Compute clamp255. Returns the value selected by the condition. */
  function clamp255(n) {
    n = Math.round(n);
    return n < 0 ? 0 : n > 255 ? 255 : n;
  }

  /** Compute basic filter css. Returns the result of join. */
  function basicFilterCss(f) {
    f = f || {};
    return [
      'brightness(' + (f.brightness != null ? f.brightness : 100) + '%)',
      'contrast(' + (f.contrast != null ? f.contrast : 100) + '%)',
      'saturate(' + (f.saturation != null ? f.saturation : 100) + '%)',
      'blur(' + (f.blur || 0) + 'px)',
      'grayscale(' + (f.grayscale || 0) + '%)',
    ].join(' ');
  }

  /** Compute grade image data. */
  function gradeImageData(imageData, f) {
    if (!gradeActive(f) || !imageData) return;
    var spec = gradeSpec(f);
    var lutR = new Uint8ClampedArray(256);
    var lutG = new Uint8ClampedArray(256);
    var lutB = new Uint8ClampedArray(256);
    for (var i = 0; i < 256; i++) {
      lutR[i] = Math.round(gradedChannel(i / 255, f, 0) * 255);
      lutG[i] = Math.round(gradedChannel(i / 255, f, 1) * 255);
      lutB[i] = Math.round(gradedChannel(i / 255, f, 2) * 255);
    }
    var vib = (Number(f.vibrance) || 0) / 160;
    var d = imageData.data;
    var rr = spec.rr;
    var gg = spec.gg;
    var bb = spec.bb;
    for (var p = 0; p < d.length; p += 4) {
      var r = lutR[Math.max(0, Math.min(255, Math.round(d[p] * rr)))];
      var g = lutG[Math.max(0, Math.min(255, Math.round(d[p + 1] * gg)))];
      var b = lutB[Math.max(0, Math.min(255, Math.round(d[p + 2] * bb)))];
      if (vib) {
        var avg = (r + g + b) / 3;
        r = avg + (r - avg) * (1 + vib);
        g = avg + (g - avg) * (1 + vib);
        b = avg + (b - avg) * (1 + vib);
      }
      d[p] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    var k = Math.max(0, Number(f.sharpen) || 0) / 100 * 0.9;
    if (k > 0) sharpenImageData(imageData, k);
  }

  /** Compute sharpen image data. */
  function sharpenImageData(imageData, k) {
    var w = imageData.width;
    var h = imageData.height;
    var src = new Uint8ClampedArray(imageData.data);
    var d = imageData.data;
    var c = 1 + 4 * k;
    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var i = (y * w + x) * 4;
        var up = i - w * 4;
        var dn = i + w * 4;
        for (var ch = 0; ch < 3; ch++) {
          var v = src[i + ch] * c - k * (src[up + ch] + src[dn + ch] + src[i - 4 + ch] + src[i + 4 + ch]);
          d[i + ch] = v < 0 ? 0 : v > 255 ? 255 : v;
        }
      }
    }
  }

  /** Draw vignette. */
  function drawVignette(ctx, w, h, amount) {
    var a = Math.max(0, Math.min(100, Number(amount) || 0)) / 100;
    if (!a || !ctx) return;
    var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,' + (0.82 * a) + ')');
    ctx.save();
    ctx.filter = 'none';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /**
   * Bake CSS filters + rotate/flip into pixels. Returns a Blob (jpeg or png).
   */
  async function bakePixels(src, filters, mime) {
    const img = await loadImage(src);
    const f = filters || {};
    const rot = ((Number(f.rotate) || 0) + (Number(f.straighten) || 0));
    const rad = rot * Math.PI / 180;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const bw = Math.max(1, Math.round(Math.abs(iw * Math.cos(rad)) + Math.abs(ih * Math.sin(rad))));
    const bh = Math.max(1, Math.round(Math.abs(iw * Math.sin(rad)) + Math.abs(ih * Math.cos(rad))));
    const canvas = document.createElement('canvas');
    canvas.width = bw;
    canvas.height = bh;
    const graded = document.createElement('canvas');
    graded.width = iw;
    graded.height = ih;
    const gctx = graded.getContext('2d');
    gctx.drawImage(img, 0, 0, iw, ih);
    if (gradeActive(f)) {
      const pixels = gctx.getImageData(0, 0, iw, ih);
      gradeImageData(pixels, f);
      gctx.putImageData(pixels, 0, 0);
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(f.flipH ? -1 : 1, f.flipV ? -1 : 1);
    ctx.filter = basicFilterCss(f);
    ctx.drawImage(graded, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
    drawVignette(ctx, canvas.width, canvas.height, f.vignette);
    if (f.mask) drawLocalMask(ctx, canvas.width, canvas.height, f.mask);
    if (f.marks && f.marks.length) {
      const scale = f.frameWidth ? canvas.width / f.frameWidth : 1;
      drawMarks(ctx, canvas.width, canvas.height, f.marks, scale);
    }
    const type = mime || (f._png ? 'image/png' : 'image/jpeg');
    const quality = type === 'image/png' ? undefined : 0.92;
    const blob = await new Promise(/** Connect completion and rejection for the bake pixels promise. */ function (res) {
      canvas.toBlob(/** Complete canvas.toBlob; run res. */ function (b) { res(b); }, type, quality);
    });
    return blob;
  }

  global.moreImageOps = {
    loadImage: loadImage,
    removeBackground: removeBackground,
    keyImageData: keyImageData,
    paintMatteImageData: paintMatteImageData,
    paintMatte: paintMatte,
    openMatteBrush: openMatteBrush,
    imageDataHasAlpha: imageDataHasAlpha,
    healSpots: healSpots,
    maskPaint: maskPaint,
    drawLocalMask: drawLocalMask,
    drawMarks: drawMarks,
    bakeCrop: bakeCrop,
    openCropModal: openCropModal,
    bakePixels: bakePixels,
    gradeActive: gradeActive,
    gradeSpec: gradeSpec,
    gradeImageData: gradeImageData,
    splitActive: splitActive,
    applySplitPixels: applySplitPixels,
    drawVignette: drawVignette,
    basicFilterCss: basicFilterCss,
  };
})(typeof window !== 'undefined' ? window : globalThis);

if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.moreImageOps;
