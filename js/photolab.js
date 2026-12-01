/* photolab.js — Photo editor with Writer handoff */
(/** Initialize the photolab module in its private scope. May navigate the current page. */ function () {
  'use strict';

  const API = (typeof moreApiBase === 'function' && moreApiBase())
    || (location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      ? 'http://localhost:3001'
      : (document.querySelector('meta[name="more-api"]') || {}).content || location.origin);
  const TOKEN = localStorage.getItem('more_api_token') || '';
  if (!TOKEN) { location.href = 'login.html'; return; }

  let fileId = null;
  let fileName = 'Untitled photo';
  let doc = null;
  let returnCtx = null;

  const el = {
    title: document.getElementById('doc-title'),
    status: document.getElementById('save-status'),
    canvas: document.getElementById('photo-canvas'),
    video: document.getElementById('photo-video'),
    videoView: document.getElementById('video-view'),
    frame: document.getElementById('stage-frame'),
    videoTools: document.getElementById('video-tools'),
    wrap: document.getElementById('canvas-wrap'),
    upload: document.getElementById('file-upload'),
    btnReturn: document.getElementById('btn-return-writer'),
  };

  const sliders = [
    'brightness', 'contrast', 'saturation', 'blur', 'grayscale',
    'exposure', 'highlights', 'shadows', 'whites', 'blacks',
    'temperature', 'tint', 'vibrance', 'sharpen', 'vignette',
    'splitShadow', 'splitShadowHue', 'splitHighlight', 'splitHighlightHue',
  ];
  const undoStack = [];
  const redoStack = [];
  let openEdit = null;
  let editPushed = false;
  let cropSession = false;
  let cropDraft = null;
  let frameRatio = 0;
  let frameBefore = null;
  let comparing = false;
  let bgPreviewUrl = '';
  let bgPreviewKey = '';
  let cutoutSource = '';
  let cutoutGen = 0;
  let selectedMark = null;
  let spotSession = false;
  let spotDraft = null;
  let spotPreviewUrl = '';
  let spotPreviewKey = '';

  const embeddedSession = new URLSearchParams(location.hash.slice(1)).get('embedded');
  const isEmbedded = !!embeddedSession && window.parent !== window;
  /** Compute embedded message. */
  function embeddedMessage(type, result) {
    if (!isEmbedded) return false;
    window.parent.postMessage({ type: type, session: embeddedSession, result: result }, location.origin);
    return true;
  }
  if (isEmbedded) document.documentElement.classList.add('pl-is-embedded');

  /** Parse hash. Returns parts. */
  function parseHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    const parts = {};
    raw.split('&').forEach(/** Update parts from raw.split. */ function (pair) {
      const i = pair.indexOf('=');
      if (i < 0) return;
      parts[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1));
    });
    return parts;
  }

  /** Filter css. Returns basic. */
  function filterCss(f) {
    syncGradeFilter(f);
    const basic = window.moreImageOps && moreImageOps.basicFilterCss
      ? moreImageOps.basicFilterCss(f)
      : [
        'brightness(' + (f.brightness || 100) + '%)',
        'contrast(' + (f.contrast || 100) + '%)',
        'saturate(' + (f.saturation || 100) + '%)',
        'blur(' + (f.blur || 0) + 'px)',
        'grayscale(' + (f.grayscale || 0) + '%)',
      ].join(' ');
    if (window.moreImageOps && moreImageOps.gradeActive && moreImageOps.gradeActive(f)) {
      return 'url(#pl-grade) ' + basic;
    }
    return basic;
  }

  /** Compute playback filter css. Returns the result of join. */
  function playbackFilterCss(f) {
    f = f || {};
    const bright = (f.brightness != null ? Number(f.brightness) : 100) + (Number(f.exposure) || 0) * 0.45;
    const contrast = (f.contrast != null ? Number(f.contrast) : 100) + (Number(f.highlights) || 0) * 0.12 - (Number(f.shadows) || 0) * 0.08;
    const sat = (f.saturation != null ? Number(f.saturation) : 100) + (Number(f.vibrance) || 0) * 0.35;
    const hue = (Number(f.temperature) || 0) * -0.18 + (Number(f.tint) || 0) * 0.12;
    return [
      'brightness(' + bright + '%)',
      'contrast(' + contrast + '%)',
      'saturate(' + sat + '%)',
      'hue-rotate(' + hue + 'deg)',
      'blur(' + (f.blur || 0) + 'px)',
      'grayscale(' + (f.grayscale || 0) + '%)',
    ].join(' ');
  }

  /** Synchronize grade filter. */
  function syncGradeFilter(f) {
    if (!window.moreImageOps || !moreImageOps.gradeSpec) return;
    const spec = moreImageOps.gradeSpec(f || {});
    const matrix = document.getElementById('pl-grade-matrix');
    const vib = document.getElementById('pl-grade-vib');
    const sharp = document.getElementById('pl-grade-sharp');
    if (matrix) matrix.setAttribute('values', spec.matrix);
    const curves = spec.curves || { r: spec.curve, g: spec.curve, b: spec.curve };
    ['r', 'g', 'b'].forEach(/** Apply document.getElementById and node.setAttribute to this entry. */ function (ch) {
      const node = document.getElementById('pl-grade-' + ch);
      if (node) node.setAttribute('tableValues', curves[ch] || spec.curve);
    });
    if (vib) vib.setAttribute('values', String(spec.vibrance));
    if (sharp) sharp.setAttribute('kernelMatrix', spec.kernel);
  }

  /** Transform css. */
  function transformCss(f) {
    let t = '';
    const angle = (Number(f.rotate) || 0) + (Number(f.straighten) || 0);
    if (angle) t += 'rotate(' + angle + 'deg) ';
    if (f.flipH) t += 'scaleX(-1) ';
    if (f.flipV) t += 'scaleY(-1) ';
    return t.trim() || 'none';
  }

  /** Check whether video file. Returns the result of test. */
  function isVideoFile(file) {
    if (!file) return false;
    if (file.type && file.type.indexOf('video/') === 0) return true;
    return /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name || '');
  }

  /** Check whether video. Returns the result of test. */
  function isVideo() {
    if (!doc || !doc.src) return false;
    if (doc.media === 'video') return true;
    return /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(doc.src);
  }

  /** Ensure video. Returns v. */
  function ensureVideo() {
    if (!doc.video) doc.video = { trimIn: 0, trimOut: null, volume: 1, speed: 1, fadeIn: 0, fadeOut: 0, muteIn: 0, muteOut: 0 };
    const v = doc.video;
    if (v.fadeIn == null) v.fadeIn = 0;
    if (v.fadeOut == null) v.fadeOut = 0;
    if (v.muteIn == null) v.muteIn = 0;
    if (v.muteOut == null) v.muteOut = 0;
    return v;
  }

  /** Compute audible level. Returns g. */
  function audibleLevel(t, v, dur) {
    const start = Math.max(0, v.trimIn || 0);
    const end = v.trimOut == null ? (dur || t) : Math.min(dur || t, v.trimOut);
    const vol = v.volume == null ? 1 : Math.max(0, Math.min(1, Number(v.volume) || 0));
    let g = vol;
    const fadeIn = Math.max(0, Number(v.fadeIn) || 0);
    const fadeOut = Math.max(0, Number(v.fadeOut) || 0);
    if (fadeIn > 0 && t < start + fadeIn) g *= Math.max(0, (t - start) / fadeIn);
    if (fadeOut > 0 && t > end - fadeOut) g *= Math.max(0, (end - t) / fadeOut);
    const m0 = Number(v.muteIn) || 0;
    const m1 = Number(v.muteOut) || 0;
    if (m1 > m0 + 0.01 && t >= m0 && t < m1) g = 0;
    return g;
  }

  /** Ensure audio graph. */
  function ensureAudioGraph() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || !el.video) return null;
    try {
      if (!el.video._plAudio) {
        const ctx = new Ctx();
        const source = ctx.createMediaElementSource(el.video);
        const gain = ctx.createGain();
        source.connect(gain);
        gain.connect(ctx.destination);
        el.video._plAudio = { ctx: ctx, source: source, gain: gain, tap: null };
      }
      const bag = el.video._plAudio;
      if (bag.ctx.state === 'suspended') bag.ctx.resume();
      return bag;
    } catch (_) {
      return null;
    }
  }

  /** Apply live volume. */
  function applyLiveVolume() {
    if (!el.video) return;
    const v = ensureVideo();
    el.video.volume = el.video._plAudio ? 1 : (v.volume == null ? 1 : v.volume);
  }

  /** Compute hold audible. */
  function holdAudible() {
    const bag = ensureAudioGraph();
    if (!bag || !el.video) return;
    applyLiveVolume();
    const gain = bag.gain.gain;
    const now = bag.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(audibleLevel(el.video.currentTime || 0, ensureVideo(), timelineDuration() || el.video.duration || 0), now);
  }

  /** Schedule audible. */
  function scheduleAudible() {
    const bag = ensureAudioGraph();
    if (!bag || !el.video) return;
    applyLiveVolume();
    const v = ensureVideo();
    const dur = timelineDuration() || el.video.duration || 0;
    const gain = bag.gain.gain;
    const now = bag.ctx.currentTime;
    const rate = el.video.playbackRate || 1;
    const mediaNow = el.video.currentTime || 0;
    const end = v.trimOut == null ? dur : Math.min(dur, v.trimOut);
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(audibleLevel(mediaNow, v, dur), now);
    if (el.video.paused) return;
    const span = Math.max(0, (end - mediaNow) / rate);
    let last = now;
    for (let dt = 0.05; dt <= span + 0.05; dt += 0.05) {
      const when = now + dt;
      if (when <= last) continue;
      gain.linearRampToValueAtTime(audibleLevel(mediaNow + dt * rate, v, dur), when);
      last = when;
    }
  }

  /** Compute fmt time. */
  function fmtTime(sec) {
    sec = Math.max(0, Number(sec) || 0);
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    const whole = Math.floor(s);
    const tenth = Math.round((s - whole) * 10);
    const show = tenth === 10 ? whole + 1 : whole;
    const frac = tenth === 10 || tenth === 0 ? '' : '.' + tenth;
    return m + ':' + (show < 10 ? '0' : '') + show + frac;
  }

  /** Compute default filters. Returns an object containing brightness, contrast, saturation, blur, grayscale, exposure. */
  function defaultFilters() {
    return {
      brightness: 100, contrast: 100, saturation: 100, blur: 0, grayscale: 0,
      exposure: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0,
      temperature: 0, tint: 0, vibrance: 0, sharpen: 0, vignette: 0,
      splitShadow: 0, splitShadowHue: 200, splitHighlight: 0, splitHighlightHue: 38,
      straighten: 0,
      rotate: 0, flipH: false, flipV: false,
    };
  }

  const LOOK_KEY = 'more-photolab-looks';
  const GRADE_CLIP_KEY = 'more-photolab-grade';
  const LOOK_FIELDS = [
    'brightness', 'contrast', 'saturation', 'blur', 'grayscale',
    'exposure', 'highlights', 'shadows', 'whites', 'blacks',
    'temperature', 'tint', 'vibrance', 'sharpen', 'vignette',
    'splitShadow', 'splitShadowHue', 'splitHighlight', 'splitHighlightHue',
  ];
  const BUILT_LOOKS = [
    { id: 'editorial', name: 'Editorial', filters: { contrast: 114, highlights: -18, shadows: 16, blacks: -10, vibrance: 14, vignette: 22, splitShadow: 34, splitShadowHue: 198, splitHighlight: 26, splitHighlightHue: 36 } },
    { id: 'print', name: 'Print', filters: { contrast: 108, saturation: 92, blacks: 8, whites: -6, sharpen: 18, vignette: 10 } },
    { id: 'night', name: 'Night', filters: { brightness: 88, exposure: -10, contrast: 120, saturation: 82, temperature: -16, shadows: -8, vignette: 40, splitShadow: 42, splitShadowHue: 226, splitHighlight: 12, splitHighlightHue: 28 } },
    { id: 'warm', name: 'Warm', filters: { temperature: 24, tint: 8, vibrance: 12, highlights: -8, splitHighlight: 18, splitHighlightHue: 32 } },
    { id: 'cool', name: 'Cool', filters: { temperature: -22, tint: -6, contrast: 108, vibrance: 8, splitShadow: 20, splitShadowHue: 206 } },
    { id: 'mono', name: 'Mono', filters: { grayscale: 100, contrast: 116, blacks: -6, vignette: 24 } },
  ];
  let shipGuide = '';

  /** Clamp num. Returns the result of Math.max. */
  function clampNum(n, a, b, d) {
    n = Number(n);
    if (!isFinite(n)) n = d;
    return Math.max(a, Math.min(b, n));
  }

  /** Normalize mask. Returns an object containing kind, x, y, size, feather, exposure. */
  function normalizeMask(m) {
    if (!m || (m.kind !== 'linear' && m.kind !== 'radial')) return null;
    return {
      kind: m.kind,
      x: clampNum(m.x, 0, 1, 0.5),
      y: clampNum(m.y, 0, 1, 0.34),
      size: clampNum(m.size, 0.08, 1, 0.46),
      feather: clampNum(m.feather, 0, 80, 28),
      exposure: clampNum(m.exposure, -100, 100, 0),
      temperature: clampNum(m.temperature, -100, 100, 0),
    };
  }

  /** Normalize background. Returns an object containing tolerance, edge. */
  function normalizeBackground(bg) {
    if (!bg) return null;
    const tolerance = clampNum(bg.tolerance, 8, 90, 42);
    const edge = bg.edge == null ? Math.round(tolerance * 0.45) : clampNum(bg.edge, 0, 80, 16);
    return { tolerance: tolerance, edge: edge };
  }

  /** Normalize spots. Returns a derived array. */
  function normalizeSpots(list) {
    if (!Array.isArray(list)) return [];
    return list.map(/** Build a result with x, y, r. */ function (s) {
      if (!s) return null;
      return {
        x: clampNum(s.x, 0, 1, 0.5),
        y: clampNum(s.y, 0, 1, 0.5),
        r: clampNum(s.r, 0.01, 0.2, 0.04),
      };
    }).filter(Boolean);
  }

  /** Compute logo width for size. */
  function logoWidthForSize(size) {
    const n = clampNum(size, 12, 96, 28);
    return 0.08 + ((n - 12) / 84) * 0.84;
  }

  /** Normalize marks. Returns the result of list.map.filter.slice. */
  function normalizeMarks(list) {
    if (!Array.isArray(list)) return [];
    return list.map(/** Build a result with id, kind, text, src, x, y. */ function (m) {
      if (!m) return null;
      const kind = m.kind === 'logo' ? 'logo' : 'text';
      const text = String(m.text || '').slice(0, 160);
      const src = kind === 'logo' ? String(m.src || '') : '';
      if (kind === 'text' && !text) return null;
      if (kind === 'logo' && !src) return null;
      const align = m.align === 'center' || m.align === 'right' ? m.align : 'left';
      const color = /^#[0-9a-fA-F]{6}$/.test(m.color || '') ? m.color : '#ffffff';
      const size = clampNum(m.size, 12, 96, 28);
      return {
        id: String(m.id || ('m' + Math.random().toString(36).slice(2, 8))),
        kind: kind,
        text: text,
        src: src,
        x: clampNum(m.x, 0, 0.92, 0.08),
        y: clampNum(m.y, 0, 0.92, 0.74),
        w: kind === 'logo' ? logoWidthForSize(size) : clampNum(m.w, 0.08, 1, 0.84),
        size: size,
        color: color,
        weight: Number(m.weight) >= 600 ? 700 : 400,
        align: align,
      };
    }).filter(Boolean).slice(0, 12);
  }

  /** Compute active spots. */
  function activeSpots() {
    if (spotSession) return spotDraft || [];
    return (doc && doc.spots) || [];
  }

  /** Compute spot key. */
  function spotKey() {
    const spots = activeSpots();
    if (!doc || !doc.src || isVideo() || !spots.length) return '';
    return doc.src + '|' + JSON.stringify(spots);
  }

  /** Normalize crop. Returns an object containing x, y, w, h. */
  function normalizeCrop(c) {
    if (!c) return null;
    const x = Math.max(0, Math.min(0.99, Number(c.x) || 0));
    const y = Math.max(0, Math.min(0.99, Number(c.y) || 0));
    const w = Math.max(0.01, Math.min(1 - x, Number(c.w) || 1));
    const h = Math.max(0.01, Math.min(1 - y, Number(c.h) || 1));
    if (x < 0.005 && y < 0.005 && w > 0.995 && h > 0.995) return null;
    return { x: x, y: y, w: w, h: h };
  }

  /** Compute view crop. Returns the result of normalizeCrop. */
  function viewCrop() {
    if (!doc || cropSession) return null;
    return normalizeCrop(doc.crop);
  }

  /** Compute active media. Returns the value selected by the condition. */
  function activeMedia() {
    return isVideo() ? el.video : el.canvas;
  }

  /** Compute default motion. Returns an object containing kind, dir, amount, spanFrom, spanTo, spanRate. */
  function defaultMotion() {
    return {
      kind: 'off', dir: 'right', amount: 18,
      spanFrom: 0, spanTo: 0, spanRate: 2,
      holdAt: 0, holdFor: 0,
      reverseFrom: 0, reverseTo: 0,
    };
  }

  /** Normalize motion. Returns an object containing kind, dir, amount, spanFrom, spanTo, spanRate. */
  function normalizeMotion(m) {
    const base = defaultMotion();
    if (!m) return base;
    const kind = m.kind === 'push' || m.kind === 'pan' ? m.kind : 'off';
    const dir = m.dir === 'left' || m.dir === 'up' || m.dir === 'down' ? m.dir : 'right';
    const rate = Number(m.spanRate);
    return {
      kind: kind,
      dir: dir,
      amount: clampNum(m.amount, 0, 40, 18),
      spanFrom: Math.max(0, Number(m.spanFrom) || 0),
      spanTo: Math.max(0, Number(m.spanTo) || 0),
      spanRate: rate === 0.5 || rate === 1 || rate === 1.5 || rate === 2 ? rate : 2,
      holdAt: Math.max(0, Number(m.holdAt) || 0),
      holdFor: clampNum(m.holdFor, 0, 2, 0),
      reverseFrom: Math.max(0, Number(m.reverseFrom) || 0),
      reverseTo: Math.max(0, Number(m.reverseTo) || 0),
    };
  }

  /** Compute motion active. */
  function motionActive() {
    const m = normalizeMotion(doc && doc.motion);
    return m.kind !== 'off' && m.amount > 0;
  }

  const PHOTO_MOTION_LEN = 2.5;
  let motionClock = 0;
  let exporting = false;
  let reverseLatch = false;
  let holdLatch = false;
  let holdTimer = 0;

  /** Reset motion latches. */
  function resetMotionLatches() {
    reverseLatch = false;
    holdLatch = false;
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; }
  }

  /** Compute motion progress. Returns the result of Math.max. */
  function motionProgress() {
    if (isVideo() && el.video && isFinite(el.video.duration) && el.video.duration > 0) {
      const v = ensureVideo();
      const start = v.trimIn || 0;
      const end = v.trimOut == null ? el.video.duration : Math.min(el.video.duration, v.trimOut);
      const span = Math.max(0.05, end - start);
      return Math.max(0, Math.min(1, ((el.video.currentTime || 0) - start) / span));
    }
    return Math.max(0, Math.min(1, motionClock / PHOTO_MOTION_LEN));
  }

  /** Compute motion frame. Returns an object containing zoom, x, y. */
  function motionFrame(p) {
    const m = normalizeMotion(doc && doc.motion);
    if (m.kind === 'off' || m.amount <= 0) return { zoom: 1, x: 0, y: 0 };
    const u = Math.max(0, Math.min(1, p || 0));
    if (m.kind === 'push') return { zoom: 1 + (m.amount / 100) * u, x: 0, y: 0 };
    const shift = (m.amount / 100) * u;
    return {
      zoom: 1 + (m.amount / 200),
      x: m.dir === 'left' ? -shift : m.dir === 'right' ? shift : 0,
      y: m.dir === 'up' ? -shift : m.dir === 'down' ? shift : 0,
    };
  }

  /** Compute motion view. Returns an object containing x, y, w, h. */
  function motionView(sw, sh, p) {
    const part = motionFrame(p);
    const viewW = sw / part.zoom;
    const viewH = sh / part.zoom;
    let ox = (sw - viewW) / 2 - part.x * sw;
    let oy = (sh - viewH) / 2 - part.y * sh;
    ox = Math.max(0, Math.min(sw - viewW, ox));
    oy = Math.max(0, Math.min(sh - viewH, oy));
    return { x: ox, y: oy, w: viewW, h: viewH };
  }

  /** Synchronize motion look. */
  function syncMotionLook() {
    const frame = el.frame;
    if (!frame) return;
    const on = !!(doc && doc.src && motionActive() && !cropSession && !comparing);
    frame.classList.toggle('is-motion', on);
    const part = on ? motionFrame(motionProgress()) : { zoom: 1, x: 0, y: 0 };
    const css = on
      ? 'translate(' + (part.x * 100) + '%, ' + (part.y * 100) + '%) scale(' + part.zoom + ')'
      : '';
    [el.canvas, el.video, document.getElementById('video-view'), document.getElementById('cutout-still')].forEach(/** Update node.style.transformOrigin, node.style.transform from the current entry. */ function (node) {
      if (!node) return;
      node.style.transformOrigin = 'center center';
      node.style.transform = css;
    });
  }

  /** Compute span rate at. Returns base. */
  function spanRateAt(t) {
    const m = normalizeMotion(doc && doc.motion);
    const base = (doc && doc.video && doc.video.speed) || 1;
    if (m.spanTo > m.spanFrom + 0.05 && t >= m.spanFrom && t < m.spanTo) return m.spanRate;
    return base;
  }

  /** Apply playback rate. */
  function applyPlaybackRate() {
    if (!el.video || !isVideo()) return;
    el.video.playbackRate = spanRateAt(el.video.currentTime || 0);
  }

  /** Compute step reverse. */
  function stepReverse() {
    const node = el.video;
    const m = normalizeMotion(doc.motion);
    let t = m.reverseTo;
    /** Compute hop. */
    function hop() {
      if (!node || !doc) return;
      t -= 0.05;
      syncMotionLook();
      if (el.frame && el.frame.classList.contains('is-graded')) paintVideoView();
      if (t <= m.reverseFrom) {
        node.currentTime = Math.min(node.duration || m.reverseTo, m.reverseTo + 0.02);
        node.play();
        return;
      }
      const onSeek = /** Handle seek. */ function () {
        node.removeEventListener('seeked', onSeek);
        setTimeout(hop, 30);
      };
      node.addEventListener('seeked', onSeek);
      node.currentTime = t;
    }
    const onFirst = /** Handle first. */ function () {
      node.removeEventListener('seeked', onFirst);
      setTimeout(hop, 30);
    };
    node.addEventListener('seeked', onFirst);
    node.currentTime = m.reverseTo;
  }

  /** Compute drive motion playback. */
  function driveMotionPlayback() {
    if (exporting || !isVideo() || !el.video || el.video.paused) return;
    const m = normalizeMotion(doc.motion);
    const t = el.video.currentTime || 0;
    if (!holdLatch && m.holdFor > 0.05 && t >= m.holdAt && t < m.holdAt + 0.1) {
      holdLatch = true;
      el.video.pause();
      holdTimer = setTimeout(/** Defer el.video.play until this scheduled callback. */ function () {
        holdTimer = 0;
        if (el.video && doc) el.video.play();
      }, m.holdFor * 1000);
      return;
    }
    if (!reverseLatch && m.reverseTo > m.reverseFrom + 0.05 && t >= m.reverseFrom && t < m.reverseFrom + 0.1) {
      reverseLatch = true;
      el.video.pause();
      stepReverse();
      return;
    }
    applyPlaybackRate();
  }

  /** Clone edit state. Returns an object containing src, media, assetId, filters, video, crop. */
  function cloneEditState() {
    return {
      src: doc.src || '',
      media: doc.media || 'image',
      assetId: doc.assetId || '',
      filters: Object.assign(defaultFilters(), doc.filters || {}),
      video: doc.video ? {
        trimIn: doc.video.trimIn || 0,
        trimOut: doc.video.trimOut == null ? null : doc.video.trimOut,
        volume: doc.video.volume == null ? 1 : doc.video.volume,
        speed: doc.video.speed || 1,
        fadeIn: doc.video.fadeIn || 0,
        fadeOut: doc.video.fadeOut || 0,
        muteIn: doc.video.muteIn || 0,
        muteOut: doc.video.muteOut || 0,
        split: doc.video.split == null ? null : doc.video.split,
        splitFrom: doc.video.splitFrom == null ? null : doc.video.splitFrom,
        splitTo: doc.video.splitTo == null ? null : doc.video.splitTo,
      } : null,
      crop: normalizeCrop(doc.crop),
      background: normalizeBackground(doc.background),
      mask: normalizeMask(doc.mask),
      spots: normalizeSpots(doc.spots),
      marks: normalizeMarks(doc.marks),
      motion: normalizeMotion(doc.motion),
    };
  }

  /** Compute states equal. */
  function statesEqual(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  /** Update history buttons. */
  function updateHistoryButtons() {
    const undoBtn = document.getElementById('btn-undo');
    const redoBtn = document.getElementById('btn-redo');
    if (undoBtn) undoBtn.disabled = !undoStack.length;
    if (redoBtn) redoBtn.disabled = !redoStack.length;
  }

  /** Push history. */
  function pushHistory() {
    if (!doc) return false;
    const snap = cloneEditState();
    const top = undoStack[undoStack.length - 1];
    if (top && statesEqual(top, snap)) return false;
    undoStack.push(snap);
    if (undoStack.length > 60) undoStack.shift();
    redoStack.length = 0;
    updateHistoryButtons();
    return true;
  }

  /** Begin edit. */
  function beginEdit(key) {
    if (openEdit === key) return;
    editPushed = pushHistory();
    openEdit = key;
  }

  /** End edit. */
  function endEdit(key) {
    if (openEdit !== key) return;
    if (editPushed) {
      const top = undoStack[undoStack.length - 1];
      if (top && statesEqual(top, cloneEditState())) undoStack.pop();
    }
    openEdit = null;
    editPushed = false;
    updateHistoryButtons();
  }

  /** Compute bg key. */
  function bgKey() {
    if (!doc || !doc.background || !doc.src) return '';
    const bg = normalizeBackground(doc.background);
    return doc.src + '|' + bg.tolerance + '|' + bg.edge + '|' + (isVideo() ? cutoutGen : 'photo');
  }

  /** Clear bg preview. */
  function clearBgPreview() {
    if (bgPreviewUrl && bgPreviewUrl.indexOf('blob:') === 0) URL.revokeObjectURL(bgPreviewUrl);
    bgPreviewUrl = '';
    bgPreviewKey = '';
  }

  /** Ensure bg preview. Performs a network request. */
  async function ensureBgPreview() {
    const key = bgKey();
    if (!key) return;
    if (bgPreviewKey === key && bgPreviewUrl) return;
    const src = (isVideo() && cutoutSource) ? cutoutSource : doc.src;
    const bg = normalizeBackground(doc.background);
    const dataUrl = await moreImageOps.removeBackground(src, bg.tolerance, bg.edge);
    const blob = await (await fetch(dataUrl)).blob();
    if (bgKey() !== key) return;
    clearBgPreview();
    bgPreviewUrl = URL.createObjectURL(blob);
    bgPreviewKey = key;
  }

  /** Compute shown image src. */
  function shownImageSrc() {
    if (!isVideo() && spotPreviewUrl && spotPreviewKey === spotKey()) return spotPreviewUrl;
    if (!isVideo() && doc && doc.background && bgPreviewUrl && bgPreviewKey === bgKey()) return bgPreviewUrl;
    return doc && doc.src;
  }

  /** Capture video frame. Returns the result of c.toDataURL. */
  function captureVideoFrame() {
    const node = el.video;
    const c = document.createElement('canvas');
    c.width = node.videoWidth;
    c.height = node.videoHeight;
    c.getContext('2d').drawImage(node, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  }

  /** Apply state. */
  function applyState(snap) {
    doc.src = snap.src;
    doc.media = snap.media;
    doc.assetId = snap.assetId || '';
    doc.filters = Object.assign(defaultFilters(), snap.filters || {});
    doc.video = snap.video ? Object.assign({}, snap.video) : (snap.media === 'video' ? { trimIn: 0, trimOut: null, volume: 1, speed: 1 } : null);
    doc.crop = snap.crop ? Object.assign({}, snap.crop) : null;
    doc.background = normalizeBackground(snap.background);
    doc.mask = normalizeMask(snap.mask);
    doc.spots = normalizeSpots(snap.spots);
    doc.marks = normalizeMarks(snap.marks);
    doc.motion = normalizeMotion(snap.motion);
    if (selectedMark && !doc.marks.some(/** Match m.id to selected mark. */ function (m) { return m.id === selectedMark; })) selectedMark = null;
    if (!doc.background) {
      cutoutSource = '';
      clearBgPreview();
    }
    cropSession = false;
    spotSession = false;
    spotDraft = null;
    render();
    scheduleSave();
    if (doc.background) {
      if (isVideo() && el.video && el.video.videoWidth) {
        cutoutSource = captureVideoFrame();
        cutoutGen += 1;
      }
      ensureBgPreview().then(/** Continue the apply state workflow after completion. */ function () { render(); }).catch(/** Handle a rejected apply state operation. */ function (e) {
        el.status.textContent = e.message || 'Background preview failed';
      });
    }
  }

  /** Compute undo. */
  function undo() {
    if (openEdit) endEdit(openEdit);
    if (!undoStack.length || !doc) return;
    redoStack.push(cloneEditState());
    applyState(undoStack.pop());
    updateHistoryButtons();
  }

  /** Compute redo. */
  function redo() {
    if (openEdit) endEdit(openEdit);
    if (!redoStack.length || !doc) return;
    undoStack.push(cloneEditState());
    applyState(redoStack.pop());
    updateHistoryButtons();
  }

  /** Apply media looks. */
  function applyMediaLooks(node, f) {
    if (!node) return;
    node.style.filter = node === el.video ? 'none' : filterCss(f);
    node.style.transform = 'none';
  }

  /** Compute playback is neutral. */
  function playbackIsNeutral(f) {
    if (window.moreImageOps && moreImageOps.splitActive && moreImageOps.splitActive(f)) return false;
    return playbackFilterCss(f || {}) === playbackFilterCss({});
  }

  let videoViewTicket = 0;
  let videoViewMode = '';

  /** Stop video view. */
  function stopVideoView() {
    const node = el.video;
    if (videoViewMode === 'rvfc' && node && node.cancelVideoFrameCallback) {
      node.cancelVideoFrameCallback(videoViewTicket);
    } else if (videoViewMode === 'raf') {
      cancelAnimationFrame(videoViewTicket);
    }
    videoViewMode = '';
    videoViewTicket = 0;
  }

  /** Paint video view. */
  function paintVideoView() {
    const node = el.video;
    const view = el.videoView;
    const frame = el.frame;
    if (!view || !node || !frame || !node.videoWidth) return;
    const w = frame.clientWidth;
    const h = frame.clientHeight;
    if (w < 2 || h < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (view.width !== bw || view.height !== bh) {
      view.width = bw;
      view.height = bh;
    }
    const ctx = view.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.filter = playbackFilterCss(stageFilters());
    const crop = viewCrop();
    const vw = node.videoWidth;
    const vh = node.videoHeight;
    if (crop) {
      ctx.drawImage(node, crop.x * vw, crop.y * vh, Math.max(2, crop.w * vw), Math.max(2, crop.h * vh), 0, 0, w, h);
    } else {
      ctx.drawImage(node, 0, 0, w, h);
    }
    ctx.filter = 'none';
    const grade = stageFilters();
    if (window.moreImageOps && moreImageOps.splitActive && moreImageOps.splitActive(grade)) {
      try {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const pixels = ctx.getImageData(0, 0, view.width, view.height);
        moreImageOps.applySplitPixels(pixels, grade);
        ctx.putImageData(pixels, 0, 0);
      } catch (_) {}
    }
  }

  /** Start video view. */
  function startVideoView() {
    if (videoViewMode) return;
    const node = el.video;
    if (!node) return;
    const tick = /** Compute tick. */ function () {
      if (!el.frame || !el.frame.classList.contains('is-graded')) {
        videoViewMode = '';
        return;
      }
      paintVideoView();
      if (node.requestVideoFrameCallback) {
        videoViewMode = 'rvfc';
        videoViewTicket = node.requestVideoFrameCallback(tick);
      } else {
        videoViewMode = 'raf';
        videoViewTicket = requestAnimationFrame(tick);
      }
    };
    videoViewMode = 'boot';
    tick();
  }

  /** Synchronize video view. */
  function syncVideoView() {
    const frame = el.frame;
    const node = el.video;
    if (!frame || !node) return;
    const graded = !!(doc && doc.src && isVideo() && !playbackIsNeutral(stageFilters()));
    if (!graded) {
      stopVideoView();
      frame.classList.remove('is-graded');
      node.style.opacity = '';
      return;
    }
    frame.classList.add('is-graded');
    node.style.filter = 'none';
    node.style.opacity = '0';
    if (!videoViewMode) startVideoView();
    else paintVideoView();
  }

  /** Apply turn. */
  function applyTurn(frame, f) {
    if (!frame) return;
    frame.style.transform = transformCss(f);
  }

  /** Compute stage filters. Returns base. */
  function stageFilters() {
    if (!doc) return defaultFilters();
    if (!comparing) return doc.filters || defaultFilters();
    const base = defaultFilters();
    base.rotate = doc.filters.rotate || 0;
    base.flipH = !!doc.filters.flipH;
    base.flipV = !!doc.filters.flipV;
    return base;
  }

  /** Synchronize vignette. */
  function syncVignette(f) {
    const node = document.getElementById('stage-vignette');
    if (!node) return;
    const amount = Math.max(0, Math.min(100, Number(f && f.vignette) || 0));
    node.style.opacity = amount ? String(amount / 100) : '0';
  }

  /** Clear looks. */
  function clearLooks(node) {
    if (!node) return;
    node.style.filter = '';
    node.style.transform = '';
  }

  /** Compute layout crop. */
  function layoutCrop() {
    const crop = viewCrop();
    const frame = el.frame;
    const node = activeMedia();
    if (!crop || !frame || !node) return;
    const iw = node.naturalWidth || node.videoWidth;
    const ih = node.naturalHeight || node.videoHeight;
    if (!iw || !ih) return;
    const box = el.wrap.getBoundingClientRect();
    const maxW = Math.max(160, (box.width - 64) * 0.82);
    const maxH = Math.max(140, (box.height - 48) * 0.82);
    const aspect = (iw * crop.w) / (ih * crop.h);
    let dw = maxW;
    let dh = dw / aspect;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * aspect;
    }
    frame.style.width = Math.round(dw) + 'px';
    frame.style.height = Math.round(dh) + 'px';
    node.style.position = 'absolute';
    node.style.maxWidth = 'none';
    node.style.maxHeight = 'none';
    node.style.width = (dw / crop.w) + 'px';
    node.style.height = (dh / crop.h) + 'px';
    node.style.left = (-crop.x * dw / crop.w) + 'px';
    node.style.top = (-crop.y * dh / crop.h) + 'px';
  }

  /** Clear crop layout. */
  function clearCropLayout() {
    const frame = el.frame;
    [el.canvas, el.video].forEach(/** Update node.style.position, node.style.left, node.style.top from the current entry. */ function (node) {
      if (!node) return;
      node.style.position = '';
      node.style.left = '';
      node.style.top = '';
      node.style.width = '';
      node.style.height = '';
      node.style.maxWidth = '';
      node.style.maxHeight = '';
    });
    if (!frame) return;
    frame.classList.remove('is-cropped');
    frame.classList.remove('is-fit');
    frame.style.width = '';
    frame.style.height = '';
  }

  /** Compute fit stage. */
  function fitStage() {
    const frame = el.frame;
    const node = activeMedia();
    if (!frame || !node || !el.wrap || viewCrop()) return;
    const iw = node.naturalWidth || node.videoWidth;
    const ih = node.naturalHeight || node.videoHeight;
    if (!iw || !ih) return;
    const box = el.wrap.getBoundingClientRect();
    const maxW = Math.max(220, Math.min(860, (box.width - 64) * 0.82));
    const maxH = Math.max(160, (box.height - 48) * 0.82);
    let dw = maxW;
    let dh = dw * ih / iw;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * iw / ih;
    }
    frame.classList.add('is-fit');
    frame.style.width = Math.round(dw) + 'px';
    frame.style.height = Math.round(dh) + 'px';
  }

  /** Synchronize crop layer. */
  function syncCropLayer() {
    const layer = document.getElementById('crop-layer');
    const tools = document.getElementById('frame-tools');
    if (tools) tools.hidden = !cropSession;
    if (!layer) return;
    if (!cropSession || !doc || !doc.src) {
      layer.hidden = true;
      layer.classList.remove('is-on');
      return;
    }
    layer.hidden = false;
    layer.classList.add('is-on');
    const c = cropDraft || { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
    const box = document.getElementById('crop-box');
    if (box) {
      box.style.left = (c.x * 100) + '%';
      box.style.top = (c.y * 100) + '%';
      box.style.width = (c.w * 100) + '%';
      box.style.height = (c.h * 100) + '%';
    }
    const sl = document.getElementById('sl-straighten');
    const lab = document.getElementById('val-straighten');
    const angle = doc.filters ? (Number(doc.filters.straighten) || 0) : 0;
    if (sl && document.activeElement !== sl) sl.value = String(angle);
    if (lab) lab.textContent = String(angle);
  }

  /** Synchronize local mask. */
  function syncLocalMask() {
    const node = document.getElementById('stage-mask');
    const handle = document.getElementById('mask-handle');
    const tools = document.getElementById('mask-tools');
    const stored = doc ? normalizeMask(doc.mask) : null;
    const mask = comparing ? null : stored;
    if (tools) tools.hidden = !stored;
    document.querySelectorAll('.mask-kind').forEach(/** Apply btn.classList.toggle and btn.getAttribute to this entry. */ function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-kind') === (stored ? stored.kind : 'none'));
    });
    if (node) {
      if (!mask || (!mask.temperature && !mask.exposure) || !window.moreImageOps || !moreImageOps.maskPaint) {
        node.style.opacity = '0';
      } else {
        const paint = moreImageOps.maskPaint(mask);
        node.style.opacity = '1';
        node.style.background = paint.color;
        node.style.webkitMaskImage = paint.mask;
        node.style.maskImage = paint.mask;
      }
    }
    if (handle) {
      handle.hidden = !mask || cropSession;
      if (mask) {
        handle.style.left = (mask.x * 100) + '%';
        handle.style.top = (mask.y * 100) + '%';
      }
    }
    if (!mask) return;
    const fields = [
      ['sl-mask-place', 'val-mask-place', Math.round(mask.y * 100)],
      ['sl-mask-size', 'val-mask-size', Math.round(mask.size * 100)],
      ['sl-mask-feather', 'val-mask-feather', Math.round(mask.feather)],
      ['sl-mask-exposure', 'val-mask-exposure', Math.round(mask.exposure)],
      ['sl-mask-temperature', 'val-mask-temperature', Math.round(mask.temperature)],
    ];
    fields.forEach(/** Update slider.value, lab.textContent from fields. */ function (row) {
      const slider = document.getElementById(row[0]);
      const lab = document.getElementById(row[1]);
      if (slider && document.activeElement !== slider) slider.value = String(row[2]);
      if (lab) lab.textContent = String(row[2]);
    });
  }

  /** Synchronize cutout. */
  function syncCutout() {
    const tools = document.getElementById('cutout-tools');
    const still = document.getElementById('cutout-still');
    const on = !!(doc && doc.background && !comparing);
    if (tools) tools.hidden = !on;
    if (el.frame) el.frame.classList.toggle('is-cutout', on);
    const bg = on ? normalizeBackground(doc.background) : null;
    const edge = document.getElementById('sl-edge');
    const lab = document.getElementById('val-edge');
    if (edge && bg && document.activeElement !== edge) edge.value = String(bg.tolerance);
    if (lab && bg) lab.textContent = String(bg.tolerance);
    const showStill = !!(on && isVideo() && bgPreviewUrl);
    if (still) {
      still.hidden = !showStill;
      if (showStill && still.src !== bgPreviewUrl) still.src = bgPreviewUrl;
    }
    if (el.video) el.video.style.visibility = showStill ? 'hidden' : '';
  }

  /** Synchronize spot chrome. */
  function syncSpotChrome() {
    const tools = document.getElementById('spot-tools');
    if (tools) tools.hidden = !spotSession;
    if (el.frame) el.frame.classList.toggle('is-spot', !!spotSession);
  }

  /** Compute selected mark record. */
  function selectedMarkRecord() {
    const marks = doc ? normalizeMarks(doc.marks) : [];
    return marks.filter(/** Match m.id to selected mark. */ function (m) { return m.id === selectedMark; })[0] || null;
  }

  /** Synchronize marks. */
  function syncMarks() {
    const layer = document.getElementById('mark-layer');
    const tools = document.getElementById('mark-tools');
    if (!layer) return;
    const marks = (!comparing && doc) ? normalizeMarks(doc.marks) : [];
    const seen = {};
    marks.forEach(/** Update seen, node, node.className from marks. */ function (m) {
      seen[m.id] = true;
      let node = layer.querySelector('[data-id="' + m.id + '"]');
      if (!node) {
        node = document.createElement('div');
        node.className = 'pl-mark';
        node.dataset.id = m.id;
        layer.appendChild(node);
      }
      node.classList.toggle('is-on', m.id === selectedMark);
      node.style.left = (m.x * 100) + '%';
      node.style.top = (m.y * 100) + '%';
      node.style.width = (m.w * 100) + '%';
      node.style.fontSize = m.size + 'px';
      node.style.color = m.color;
      node.style.fontWeight = String(m.weight);
      node.style.textAlign = m.align;
      if (m.kind === 'logo') {
        let img = node.querySelector('img');
        if (!img) {
          node.textContent = '';
          img = document.createElement('img');
          img.alt = '';
          node.appendChild(img);
        }
        if (img.getAttribute('src') !== m.src) img.src = m.src;
      } else if (node.textContent !== m.text) {
        node.textContent = m.text;
      }
    });
    Array.prototype.forEach.call(layer.querySelectorAll('.pl-mark'), /** Complete Array.prototype.forEach.call; run node.remove. */ function (node) {
      if (!seen[node.dataset.id]) node.remove();
    });
    const current = selectedMarkRecord();
    if (tools) tools.hidden = !current;
    if (!current) return;
    const text = document.getElementById('mark-text');
    const size = document.getElementById('sl-mark-size');
    const sizeLab = document.getElementById('val-mark-size');
    const color = document.getElementById('mark-color');
    const weight = document.getElementById('btn-mark-weight');
    const align = document.getElementById('btn-mark-align');
    if (text && document.activeElement !== text) text.value = current.text;
    if (size && document.activeElement !== size) size.value = String(current.size);
    if (sizeLab) sizeLab.textContent = String(current.size);
    if (color && document.activeElement !== color) color.value = current.color;
    if (weight) weight.classList.toggle('is-on', current.weight >= 600);
    if (align) {
      align.dataset.align = current.align;
      align.textContent = current.align === 'center' ? 'Center' : current.align === 'right' ? 'Right' : 'Left';
    }
  }

  /** Compute patch mark. */
  function patchMark(id, partial) {
    const next = normalizeMarks(doc.marks).map(/** Compute assign or reuse m. */ function (m) {
      return m.id === id ? Object.assign({}, m, partial) : m;
    });
    doc.marks = normalizeMarks(next);
  }

  /** Clear spot preview. */
  function clearSpotPreview() {
    if (spotPreviewUrl && spotPreviewUrl.indexOf('blob:') === 0) URL.revokeObjectURL(spotPreviewUrl);
    spotPreviewUrl = '';
    spotPreviewKey = '';
  }

  /** Ensure spot preview. Performs a network request. */
  async function ensureSpotPreview() {
    const key = spotKey();
    if (!key || !window.moreImageOps || !moreImageOps.healSpots) return;
    if (spotPreviewKey === key && spotPreviewUrl) return;
    const dataUrl = await moreImageOps.healSpots(doc.src, activeSpots());
    if (spotKey() !== key) return;
    const blob = await (await fetch(dataUrl)).blob();
    clearSpotPreview();
    spotPreviewUrl = URL.createObjectURL(blob);
    spotPreviewKey = key;
  }

  /** Compute media pixel size. Returns an object containing w, h. */
  function mediaPixelSize() {
    const node = activeMedia();
    return {
      w: (node && (node.naturalWidth || node.videoWidth)) || 1,
      h: (node && (node.naturalHeight || node.videoHeight)) || 1,
    };
  }

  /** Compute fit frame ratio. */
  function fitFrameRatio(ratio) {
    frameRatio = ratio || 0;
    document.querySelectorAll('.frame-ratio').forEach(/** Apply btn.classList.toggle and Number to this entry. */ function (btn) {
      btn.classList.toggle('is-on', Number(btn.getAttribute('data-ratio')) === frameRatio);
    });
    if (!frameRatio || !cropDraft) {
      syncCropLayer();
      return;
    }
    const size = mediaPixelSize();
    const rel = frameRatio * size.h / size.w;
    let w = cropDraft.w;
    let h = w / rel;
    if (h > 1) {
      h = Math.min(cropDraft.h || 0.8, 1);
      w = h * rel;
    }
    if (w > 1) {
      w = 1;
      h = w / rel;
    }
    w = Math.max(0.05, Math.min(1, w));
    h = Math.max(0.05, Math.min(1, h));
    let x = cropDraft.x + cropDraft.w / 2 - w / 2;
    let y = cropDraft.y + cropDraft.h / 2 - h / 2;
    if (x < 0) x = 0;
    if (y < 0) y = 0;
    if (x + w > 1) x = 1 - w;
    if (y + h > 1) y = 1 - h;
    cropDraft = { x: x, y: y, w: w, h: h };
    syncCropLayer();
  }

  /** Paint stage. */
  function paintStage() {
    if (!doc) return;
    const f = stageFilters();
    const video = isVideo();
    const frame = el.frame;
    if (video) {
      if (frame) frame.classList.add('is-on');
      clearLooks(el.canvas);
    } else {
      clearLooks(el.video);
    }
    if (!doc.src) {
      if (frame) {
        frame.classList.remove('is-on');
        clearLooks(frame);
      }
      clearCropLayout();
      syncVignette(defaultFilters());
      syncCropLayer();
      syncVideoView();
      syncMotionLook();
      syncStageMeta();
      return;
    }
    if (frame) frame.classList.add('is-on');
    const node = video ? el.video : el.canvas;
    const crop = viewCrop();
    if (crop && frame) {
      frame.classList.add('is-cropped');
      clearLooks(frame);
      applyTurn(frame, f);
      applyMediaLooks(node, f);
      layoutCrop();
    } else {
      clearLooks(frame);
      clearCropLayout();
      applyTurn(frame, f);
      applyMediaLooks(node, f);
      fitStage();
    }
    if (video) {
      ensureVideo();
      applyLiveVolume();
      applyPlaybackRate();
    }
    syncVignette(f);
    syncCropLayer();
    syncLocalMask();
    syncCutout();
    syncSpotChrome();
    syncMarks();
    syncVideoView();
    layoutTimeline();
    syncMotionLook();
    syncStageMeta();
    layoutShipGuide();
  }

  /** Synchronize video chrome. */
  function syncVideoChrome() {
    const v = ensureVideo();
    const node = el.video;
    const time = document.getElementById('sl-time');
    const timeLab = document.getElementById('val-time');
    const trim = document.getElementById('trim-label');
    const vol = document.getElementById('sl-volume');
    const volLab = document.getElementById('val-volume');
    const speed = document.getElementById('sl-speed');
    const play = document.getElementById('btn-play');
    const dur = node && isFinite(node.duration) ? node.duration : 0;
    if (time) {
      time.max = dur || 0;
      if (document.activeElement !== time) time.value = node ? node.currentTime : 0;
    }
    if (timeLab) timeLab.textContent = fmtTime(node ? node.currentTime : 0);
    if (trim) trim.textContent = 'In ' + fmtTime(v.trimIn) + ' — Out ' + (v.trimOut == null ? 'end' : fmtTime(v.trimOut));
    if (vol && document.activeElement !== vol) vol.value = Math.round((v.volume == null ? 1 : v.volume) * 100);
    if (volLab && vol) volLab.textContent = vol.value;
    if (speed && document.activeElement !== speed) speed.value = String(v.speed || 1);
    const fadeIn = document.getElementById('sl-fade-in');
    const fadeOut = document.getElementById('sl-fade-out');
    const muteIn = document.getElementById('sl-mute-in');
    const muteOut = document.getElementById('sl-mute-out');
    if (fadeIn && document.activeElement !== fadeIn) fadeIn.value = String(v.fadeIn || 0);
    if (fadeOut && document.activeElement !== fadeOut) fadeOut.value = String(v.fadeOut || 0);
    if (muteIn && dur) muteIn.max = String(dur);
    if (muteOut && dur) muteOut.max = String(dur);
    if (muteIn && document.activeElement !== muteIn) muteIn.value = String(v.muteIn || 0);
    if (muteOut && document.activeElement !== muteOut) muteOut.value = String(v.muteOut || 0);
    const fadeInLab = document.getElementById('val-fade-in');
    const fadeOutLab = document.getElementById('val-fade-out');
    const muteInLab = document.getElementById('val-mute-in');
    const muteOutLab = document.getElementById('val-mute-out');
    if (fadeInLab) fadeInLab.textContent = (Math.round((v.fadeIn || 0) * 10) / 10) + 's';
    if (fadeOutLab) fadeOutLab.textContent = (Math.round((v.fadeOut || 0) * 10) / 10) + 's';
    if (muteInLab) muteInLab.textContent = (v.muteOut > v.muteIn + 0.01) ? fmtTime(v.muteIn || 0) : 'off';
    if (muteOutLab) muteOutLab.textContent = (v.muteOut > v.muteIn + 0.01) ? fmtTime(v.muteOut || 0) : 'off';
    if (play) {
      const playing = !!(node && !node.paused);
      play.textContent = playing ? 'Pause' : 'Play';
      play.classList.toggle('is-playing', playing);
    }
    const durLab = document.getElementById('transport-dur');
    if (durLab) durLab.textContent = dur ? ('/ ' + fmtTime(dur)) : '';
    layoutTimeline();
  }

  let stripKey = '';

  /** Compute timeline duration. Returns the value selected by the condition. */
  function timelineDuration() {
    const node = el.video;
    return node && isFinite(node.duration) && node.duration > 0 ? node.duration : 0;
  }

  /** Compute layout timeline. */
  function layoutTimeline() {
    const bar = document.getElementById('timeline');
    if (!bar) return;
    const show = !!(doc && isVideo() && timelineDuration());
    bar.hidden = !show;
    bar.classList.toggle('is-on', show);
    if (!show) return;
    const dur = timelineDuration();
    const v = ensureVideo();
    const inn = Math.max(0, Math.min(dur, v.trimIn || 0));
    const out = v.trimOut == null ? dur : Math.max(inn, Math.min(dur, v.trimOut));
    const play = el.video ? Math.max(0, Math.min(dur, el.video.currentTime || 0)) : 0;
    const innEl = document.getElementById('tl-in');
    const outEl = document.getElementById('tl-out');
    const head = document.getElementById('tl-playhead');
    const dimL = document.getElementById('tl-dim-left');
    const dimR = document.getElementById('tl-dim-right');
    const splitEl = document.getElementById('tl-split');
    const splitBtn = document.getElementById('btn-split');
    if (innEl) innEl.style.left = (inn / dur * 100) + '%';
    if (outEl) outEl.style.left = (out / dur * 100) + '%';
    if (head) head.style.left = (play / dur * 100) + '%';
    if (dimL) dimL.style.width = (inn / dur * 100) + '%';
    if (dimR) { dimR.style.left = (out / dur * 100) + '%'; dimR.style.right = '0'; }
    if (splitEl) {
      const on = v.split != null;
      splitEl.hidden = !on;
      if (on) splitEl.style.left = (Math.max(0, Math.min(dur, v.split)) / dur * 100) + '%';
    }
    if (splitBtn) splitBtn.disabled = v.split != null;
    if (stripKey !== (doc.src + '|' + dur.toFixed(3))) buildFilmstrip();
    layoutSoundMarks(dur, v);
    buildWaveform();
  }

  /** Compute layout sound marks. */
  function layoutSoundMarks(dur, v) {
    const fadeIn = document.getElementById('tl-fade-in');
    const fadeOut = document.getElementById('tl-fade-out');
    const mute = document.getElementById('tl-mute');
    const inn = Math.max(0, v.trimIn || 0);
    const out = v.trimOut == null ? dur : Math.max(inn, Math.min(dur, v.trimOut));
    const span = Math.max(0, out - inn);
    const fi = Math.min(Math.max(0, Number(v.fadeIn) || 0), span);
    const fo = Math.min(Math.max(0, Number(v.fadeOut) || 0), span);
    if (fadeIn) {
      fadeIn.style.left = (inn / dur * 100) + '%';
      fadeIn.style.width = (fi / dur * 100) + '%';
    }
    if (fadeOut) {
      fadeOut.style.left = ((out - fo) / dur * 100) + '%';
      fadeOut.style.width = (fo / dur * 100) + '%';
    }
    if (mute) {
      const m0 = Number(v.muteIn) || 0;
      const m1 = Number(v.muteOut) || 0;
      const on = m1 > m0 + 0.01;
      mute.hidden = !on;
      if (on) {
        mute.style.left = (Math.max(0, m0) / dur * 100) + '%';
        mute.style.width = (Math.max(0, m1 - m0) / dur * 100) + '%';
      }
    }
  }

  let waveKey = '';

  /** Paint wave. */
  function paintWave(canvas, audio) {
    const w = Math.max(1, canvas.clientWidth || 0);
    const h = 48;
    if (!w) return false;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (!audio) {
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      return true;
    }
    const data = audio.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const hop = Math.max(1, Math.floor(step / 16));
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const from = x * step;
      for (let i = 0; i < step; i += hop) {
        const s = data[from + i] || 0;
        if (s < min) min = s;
        if (s > max) max = s;
      }
      ctx.moveTo(x + 0.5, (1 - max) * 0.5 * h);
      ctx.lineTo(x + 0.5, (1 - min) * 0.5 * h);
    }
    ctx.stroke();
    return true;
  }

  /** Build waveform. Performs a network request. */
  function buildWaveform() {
    const canvas = document.getElementById('tl-wave');
    if (!canvas || !doc || !doc.src) return;
    const key = doc.src;
    if (waveKey === key) return;
    if (canvas.dataset.loading === key) return;
    canvas.dataset.loading = key;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    fetch(doc.src).then(/** Compute array buffer. */ function (r) { return r.arrayBuffer(); }).then(/** Compute then. */ function (raw) {
      const ctx = new Ctx();
      return ctx.decodeAudioData(raw.slice(0)).then(/** Reuse audio. */ function (audio) {
        ctx.close();
        return audio;
      }, /** Continue the build waveform workflow after completion. */ function () {
        ctx.close();
        return null;
      });
    }).then(/** Continue the build waveform workflow after completion. */ function (audio) {
      if (canvas.dataset.loading !== key) return;
      if (!paintWave(canvas, audio)) {
        canvas.dataset.loading = '';
        return;
      }
      waveKey = key;
      canvas.dataset.loading = '';
    }).catch(/** Handle a rejected build waveform operation; run paintWave. */ function () {
      if (canvas.dataset.loading !== key) return;
      if (paintWave(canvas, null)) waveKey = key;
      canvas.dataset.loading = '';
    });
  }

  /** Build filmstrip. */
  function buildFilmstrip() {
    const host = document.getElementById('filmstrip');
    const dur = timelineDuration();
    if (!host || !doc || !doc.src || !dur) return;
    const key = doc.src + '|' + dur.toFixed(3);
    if (stripKey === key && host.childElementCount) return;
    stripKey = key;
    host.innerHTML = '';
    const probe = document.createElement('video');
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'auto';
    probe.src = doc.src;
    const count = 8;
    probe.addEventListener('loadeddata', /** Handle ready. */ function onReady() {
      probe.removeEventListener('loadeddata', onReady);
      let index = 0;
      /** Compute take. */
      function take() {
        if (stripKey !== key) return;
        if (index >= count) return;
        const at = Math.min(dur - 0.02, ((index + 0.5) / count) * dur);
        probe.onseeked = /** Compute probe.onseeked. */ function () {
          const canvas = document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 36;
          canvas.getContext('2d').drawImage(probe, 0, 0, 64, 36);
          const img = document.createElement('img');
          img.alt = '';
          img.src = canvas.toDataURL('image/jpeg', 0.7);
          host.appendChild(img);
          index += 1;
          take();
        };
        try { probe.currentTime = at; }
        catch (_) { index = count; }
      }
      take();
    }, { once: true });
  }

  /** Paint return frame. Returns canvas. */
  function paintReturnFrame() {
    const node = el.video;
    const f = stageFilters();
    const crop = viewCrop();
    const vw = node.videoWidth || 2;
    const vh = node.videoHeight || 2;
    const sx = crop ? crop.x * vw : 0;
    const sy = crop ? crop.y * vh : 0;
    const sw = crop ? Math.max(2, crop.w * vw) : vw;
    const sh = crop ? Math.max(2, crop.h * vh) : vh;
    const turn = (Number(f.rotate) || 0) + (Number(f.straighten) || 0);
    const rad = turn * Math.PI / 180;
    const fit = Math.min(1, 1280 / Math.max(sw, sh));
    const dw = Math.max(2, Math.round(sw * fit));
    const dh = Math.max(2, Math.round(sh * fit));
    const outW = Math.max(2, Math.round(Math.abs(dw * Math.cos(rad)) + Math.abs(dh * Math.sin(rad))));
    const outH = Math.max(2, Math.round(Math.abs(dw * Math.sin(rad)) + Math.abs(dh * Math.cos(rad))));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.save();
    ctx.filter = playbackFilterCss(f);
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, outW, outH);
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(rad);
    ctx.scale(f.flipH ? -1 : 1, f.flipV ? -1 : 1);
    const view = motionView(sw, sh, motionProgress());
    ctx.drawImage(node, sx + view.x, sy + view.y, view.w, view.h, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
    ctx.filter = 'none';
    if (window.moreImageOps && moreImageOps.splitActive && moreImageOps.splitActive(f)) {
      try {
        const pixels = ctx.getImageData(0, 0, outW, outH);
        moreImageOps.applySplitPixels(pixels, f);
        ctx.putImageData(pixels, 0, 0);
      } catch (_) {}
    }
    if (window.moreImageOps && moreImageOps.drawVignette) {
      moreImageOps.drawVignette(ctx, outW, outH, f.vignette);
    }
    return canvas;
  }

  /** Compute graded frame data url. Returns the result of paintReturnFrame.toDataURL. */
  function gradedFrameDataUrl() {
    return paintReturnFrame().toDataURL('image/jpeg', 0.92);
  }

  /** Compute seek video. Returns a new Promise value. */
  function seekVideo(node, time) {
    return new Promise(/** Connect completion and rejection for the seek video promise. */ function (resolve) {
      if (!node || !isFinite(time)) { resolve(); return; }
      if (Math.abs((node.currentTime || 0) - time) < 0.03) { resolve(); return; }
      let settled = false;
      /** Compute done. */
      function done() {
        if (settled) return;
        settled = true;
        node.removeEventListener('seeked', done);
        resolve();
      }
      node.addEventListener('seeked', done);
      try { node.currentTime = time; }
      catch (_) { done(); }
      setTimeout(done, 500);
    });
  }

  /** Synchronize motion controls. */
  function syncMotionControls() {
    const m = normalizeMotion(doc && doc.motion);
    ['off', 'push', 'pan'].forEach(/** Apply document.getElementById and btn.classList.toggle to this entry. */ function (kind) {
      const btn = document.getElementById('mot-' + kind);
      if (btn) btn.classList.toggle('is-on', m.kind === kind);
    });
    const dirs = document.getElementById('mot-dirs');
    if (dirs) dirs.hidden = m.kind !== 'pan';
    document.querySelectorAll('#mot-dirs [data-dir]').forEach(/** Apply btn.classList.toggle and btn.getAttribute to this entry. */ function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-dir') === m.dir);
    });
    const clip = document.getElementById('motion-clip');
    if (clip) clip.hidden = !isVideo();
    const playMove = document.getElementById('btn-motion-play');
    if (playMove) playMove.hidden = isVideo();
    const amount = document.getElementById('sl-motion');
    if (amount && document.activeElement !== amount) amount.value = String(Math.round(m.amount));
    const amountLab = document.getElementById('val-motion');
    if (amountLab) amountLab.textContent = String(Math.round(m.amount));
    const dur = timelineDuration() || 1;
    ['sl-span-from', 'sl-span-to', 'sl-rev-from', 'sl-rev-to'].forEach(/** Update node.max from the current entry. */ function (id) {
      const node = document.getElementById(id);
      if (node) node.max = String(dur);
    });
    const spanFrom = document.getElementById('sl-span-from');
    const spanTo = document.getElementById('sl-span-to');
    const revFrom = document.getElementById('sl-rev-from');
    const revTo = document.getElementById('sl-rev-to');
    const hold = document.getElementById('sl-hold');
    const rate = document.getElementById('sl-span-rate');
    if (spanFrom && document.activeElement !== spanFrom) spanFrom.value = String(m.spanFrom);
    if (spanTo && document.activeElement !== spanTo) spanTo.value = String(m.spanTo);
    if (revFrom && document.activeElement !== revFrom) revFrom.value = String(m.reverseFrom);
    if (revTo && document.activeElement !== revTo) revTo.value = String(m.reverseTo);
    if (hold && document.activeElement !== hold) hold.value = String(m.holdFor);
    if (rate && document.activeElement !== rate) rate.value = String(m.spanRate);
    const spanOn = m.spanTo > m.spanFrom + 0.05;
    const revOn = m.reverseTo > m.reverseFrom + 0.05;
    const spanFromLab = document.getElementById('val-span-from');
    const spanToLab = document.getElementById('val-span-to');
    const revFromLab = document.getElementById('val-rev-from');
    const revToLab = document.getElementById('val-rev-to');
    const holdLab = document.getElementById('val-hold');
    if (spanFromLab) spanFromLab.textContent = spanOn ? fmtTime(m.spanFrom) : '0:00';
    if (spanToLab) spanToLab.textContent = spanOn ? fmtTime(m.spanTo) : 'off';
    if (revFromLab) revFromLab.textContent = revOn ? fmtTime(m.reverseFrom) : 'off';
    if (revToLab) revToLab.textContent = revOn ? fmtTime(m.reverseTo) : 'off';
    if (holdLab) holdLab.textContent = (Math.round(m.holdFor * 10) / 10) + 's';
  }

  /** Synchronize stage meta. */
  function syncStageMeta() {
    const lab = document.getElementById('stage-size');
    if (!lab) return;
    if (!doc || !doc.src) { lab.hidden = true; lab.textContent = ''; return; }
    const node = isVideo() ? el.video : el.canvas;
    const w = node && (node.videoWidth || node.naturalWidth);
    const h = node && (node.videoHeight || node.naturalHeight);
    if (!w || !h) { lab.hidden = true; return; }
    lab.hidden = false;
    lab.textContent = w + ' × ' + h;
  }

  /** Render the supplied value. */
  function render() {
    const f = doc.filters || {};
    const video = isVideo();
    document.body.classList.toggle('is-clip', !!video);
    const navLabel = document.getElementById('nav-current-label');
    const navPhoto = document.getElementById('nav-icon-photo');
    const navVideo = document.getElementById('nav-icon-video');
    if (navLabel) navLabel.textContent = video ? 'Video' : 'Photo';
    if (navPhoto) navPhoto.hidden = !!video;
    if (navVideo) navVideo.hidden = !video;
    if (!video && document.querySelector('.insp-tab.is-on[data-insp="sound"]')) showInsp('adjust');
    if (el.videoTools) {
      const wasHidden = el.videoTools.hidden;
      el.videoTools.hidden = !video;
      if (video && wasHidden) el.videoTools.open = true;
    }
    syncMotionControls();
    const deleteBtn = document.getElementById('btn-delete');
    if (deleteBtn) deleteBtn.disabled = !doc.src;
    const cropBtn = document.getElementById('btn-crop');
    if (cropBtn) cropBtn.disabled = !doc.src;
    const bgBtnEarly = document.getElementById('btn-bg-remove');
    if (bgBtnEarly) bgBtnEarly.disabled = !doc.src;
    const spotBtn = document.getElementById('btn-spot');
    if (spotBtn) spotBtn.disabled = video || !doc.src || cropSession;
    const pending = !!(normalizeCrop(doc.crop) || (!video && (doc.background || (doc.spots && doc.spots.length))));
    const applyBtn = document.getElementById('btn-apply-pending');
    const pendingLabel = document.getElementById('pending-label');
    if (applyBtn) applyBtn.hidden = !pending;
    if (pendingLabel) pendingLabel.hidden = !pending;
    const bgBtn = document.getElementById('btn-bg-remove');
    if (bgBtn && !bgBtn.disabled) bgBtn.textContent = doc.background ? 'Clear background' : 'Remove background';
    if (video) {
      if (el.video.dataset.src !== doc.src) {
        el.video.dataset.src = doc.src;
        el.video.src = doc.src;
      }
      el.video.style.display = 'block';
      el.canvas.style.display = 'none';
    } else if (doc.src) {
      if (el.video) {
        if (el.video.getAttribute('src')) el.video.pause();
        el.video.removeAttribute('src');
        el.video.dataset.src = '';
        el.video.style.display = 'none';
      }
      const shown = shownImageSrc();
      if (el.canvas.dataset.shown !== shown) {
        el.canvas.dataset.shown = shown;
        el.canvas.src = shown;
      }
      el.canvas.style.display = 'block';
    } else {
      el.canvas.removeAttribute('src');
      el.canvas.dataset.shown = '';
      el.canvas.style.display = 'none';
      if (el.video) {
        el.video.pause();
        el.video.removeAttribute('src');
        el.video.dataset.src = '';
        el.video.style.display = 'none';
      }
    }
    paintStage();
    sliders.forEach(/** Update node.value, lab.textContent from sliders. */ function (k) {
      const node = document.getElementById('sl-' + k);
      const base = defaultFilters();
      if (node && document.activeElement !== node) {
        node.value = f[k] != null ? f[k] : base[k];
      }
      const lab = document.getElementById('val-' + k);
      if (lab && document.activeElement !== node) lab.textContent = node ? node.value : '';
    });
    if (video) syncVideoChrome();
    mountVersions();
    if (spotKey() && spotPreviewKey !== spotKey()) {
      ensureSpotPreview().then(/** Continue the render workflow after completion. */ function () { render(); }).catch(/** Handle a rejected render operation. */ function (e) {
        el.status.textContent = e.message || 'Spot preview failed';
      });
    }
  }

  const autosave = moreDocumentSave({
    tool: 'photolab',
    fileId: () => fileId,
    status: message => { el.status.textContent = message; },
    snapshot: () => ({ data: doc, name: fileName }),
    async request(id, payload) {
      const response = await fetch(API + '/files/' + encodeURIComponent(id), {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(result.error || 'Save failed');
        error.status = response.status;
        throw error;
      }
      return result;
    },
  });
  const scheduleSave = autosave.schedule;
  const save = autosave.save;

  /** Load id. Performs a network request. */
  async function load(id) {
    const r = await fetch(API + '/files/' + id, { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) throw new Error();
    const d = await r.json();
    fileId = id;
    const recovered = autosave.restore(d.file.revision);
    fileName = recovered?.name || d.file.name;
    if (window.moreSpine && moreSpine.rememberProject) moreSpine.rememberProject(fileId, 'photolab');
    doc = recovered?.data || d.file.data;
    if (!doc || doc.product !== 'photolab') throw new Error();
    if (!doc.filters) doc.filters = defaultFilters();
    doc.filters = Object.assign(defaultFilters(), doc.filters);
    doc.crop = normalizeCrop(doc.crop);
    doc.background = normalizeBackground(doc.background);
    doc.mask = normalizeMask(doc.mask);
    doc.spots = normalizeSpots(doc.spots);
    doc.marks = normalizeMarks(doc.marks);
    doc.motion = normalizeMotion(doc.motion);
    doc.versions = normalizeVersions(doc.versions);
    if (doc.media === 'video') ensureVideo();
    el.title.value = fileName;
    undoStack.length = 0;
    redoStack.length = 0;
    updateHistoryButtons();
    render();
    if (doc.background) {
      ensureBgPreview().then(/** Continue the load workflow after completion. */ function () { render(); }).catch(/** Handle a rejected load operation. */ function (e) {
        el.status.textContent = e.message || 'Background preview failed';
      });
    }
  }

  /** Upload file. Returns asset from d. Performs a network request. */
  async function upload(file) {
    const fd = new FormData();
    fd.append('file', file);
    const r = await fetch(API + '/assets', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: fd });
    if (!r.ok) throw new Error('Upload failed');
    const d = await r.json();
    if (d.asset && d.asset.id && window.moreSpine) {
      if (moreSpine.recordAsset) moreSpine.recordAsset(d.asset.id);
      else if (moreSpine.record) moreSpine.record('asset', d.asset.id);
    }
    return d.asset;
  }

  /** Upload data url. Returns asset from d. Performs a network request. */
  async function uploadDataUrl(dataUrl, name) {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const fd = new FormData();
    fd.append('file', blob, name || 'photo.png');
    const r = await fetch(API + '/assets', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: fd });
    if (!r.ok) throw new Error('Upload failed');
    const d = await r.json();
    if (d.asset && d.asset.id && window.moreSpine) {
      if (moreSpine.recordAsset) moreSpine.recordAsset(d.asset.id);
      else if (moreSpine.record) moreSpine.record('asset', d.asset.id);
    }
    return d.asset;
  }

  /** Export audio track. */
  function exportAudioTrack() {
    const bag = ensureAudioGraph();
    if (!bag) return null;
    try {
      if (bag.tap) {
        try { bag.gain.disconnect(bag.tap); } catch (_) {}
      }
      bag.tap = bag.ctx.createMediaStreamDestination();
      bag.gain.connect(bag.tap);
      const tracks = bag.tap.stream.getAudioTracks();
      return tracks.length ? tracks[0] : null;
    } catch (_) {
      return null;
    }
  }

  /** Compute even px. */
  function evenPx(n) {
    n = Math.max(2, Math.round(n));
    return n - (n % 2);
  }

  /** Compute cover rect. Returns an object containing x, y, w, h. */
  function coverRect(sw, sh, ratio) {
    const srcRatio = sw / Math.max(1, sh);
    if (srcRatio > ratio) {
      const w = sh * ratio;
      return { x: (sw - w) / 2, y: 0, w: w, h: sh };
    }
    const h = sw / ratio;
    return { x: 0, y: (sh - h) / 2, w: sw, h: h };
  }

  const SHIP_SIZES = {
    web: { name: 'web', label: 'Web', longEdge: 1600 },
    social: { name: 'social', label: 'Social', ratio: 4 / 5, width: 1080, height: 1350 },
    print: { name: 'print', label: 'Print', ratio: 2 / 3, width: 1200, height: 1800 },
  };

  /** Export video blob. Returns a new Promise value. */
  function exportVideoBlob(opts) {
    opts = opts || {};
    const bakeLooks = opts.bakeLooks !== false;
    return new Promise(/** Connect completion and rejection for the export video blob promise. */ function (resolve, reject) {
      const node = el.video;
      if (!node || !isVideo()) { reject(new Error('Open a video first')); return; }
      if (!node.videoWidth) { reject(new Error('Video is still loading')); return; }
      if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement.prototype.captureStream !== 'function') {
        reject(new Error('This browser cannot export video'));
        return;
      }
      const v = ensureVideo();
      const f = doc.filters || {};
      const crop = normalizeCrop(doc.crop);
      const vw = node.videoWidth || 1280;
      const vh = node.videoHeight || 720;
      const sx = crop ? Math.round(crop.x * vw) : 0;
      const sy = crop ? Math.round(crop.y * vh) : 0;
      const sw = crop ? Math.max(2, Math.round(crop.w * vw)) : vw;
      const sh = crop ? Math.max(2, Math.round(crop.h * vh)) : vh;
      const size = opts.size;
      let frameX = sx;
      let frameY = sy;
      let frameW = sw;
      let frameH = sh;
      if (size && size.ratio) {
        const box = coverRect(sw, sh, size.ratio);
        frameX = sx + box.x;
        frameY = sy + box.y;
        frameW = box.w;
        frameH = box.h;
      }
      const turn = bakeLooks ? ((Number(f.rotate) || 0) + (Number(f.straighten) || 0)) : 0;
      const rad = turn * Math.PI / 180;
      const edge = (size && size.longEdge) || 1280;
      const fit = Math.min(1, edge / Math.max(frameW, frameH));
      let dw = Math.max(2, Math.round(frameW * fit));
      let dh = Math.max(2, Math.round(frameH * fit));
      let outW;
      let outH;
      if (size && size.width && size.height) {
        outW = evenPx(size.width);
        outH = evenPx(size.height);
        dw = outW;
        dh = outH;
      } else if (size && size.longEdge) {
        outW = evenPx(dw);
        outH = evenPx(dh);
        dw = outW;
        dh = outH;
      } else {
        outW = Math.max(2, Math.round(Math.abs(dw * Math.cos(rad)) + Math.abs(dh * Math.sin(rad))));
        outH = Math.max(2, Math.round(Math.abs(dw * Math.sin(rad)) + Math.abs(dh * Math.cos(rad))));
      }
      const out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      const ctx = out.getContext('2d', { alpha: false });
      let stream;
      let manualFrames = false;
      try {
        stream = out.captureStream(0);
        manualFrames = !!(stream.getVideoTracks()[0] && stream.getVideoTracks()[0].requestFrame);
        if (!manualFrames) {
          stream.getTracks().forEach(/** Apply track.stop to this entry. */ function (track) { track.stop(); });
          stream = out.captureStream(30);
        }
      } catch (err) { reject(new Error('This browser cannot export video')); return; }
      const audio = exportAudioTrack();
      if (audio) stream.addTrack(audio);
      let mime = 'video/webm';
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
        mime = 'video/webm;codecs=vp8,opus';
      }
      let rec;
      try {
        rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000, audioBitsPerSecond: 128000 });
      } catch (err) {
        try { rec = new MediaRecorder(stream, { mimeType: mime }); }
        catch (err2) { reject(new Error('This browser cannot export video')); return; }
      }
      const chunks = [];
      const start = Math.max(0, v.trimIn || 0);
      const dur = isFinite(node.duration) ? node.duration : start;
      const end = v.trimOut == null ? dur : Math.min(v.trimOut, dur);
      const speed = v.speed || 1;
      const motion = normalizeMotion(doc.motion);
      const extra = (motion.holdFor || 0) + Math.max(0, motion.reverseTo - motion.reverseFrom);
      let holdDone = false;
      let reverseDone = false;
      let aborted = false;
      let guard = 0;
      let frameWait = 0;
      rec.ondataavailable = /** Compute rec.ondataavailable. */ function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onerror = /** Compute rec.onerror. */ function () { reject(new Error('Export failed')); };
      rec.onstop = /** Compute rec.onstop. */ function () {
        clearTimeout(guard);
        if (frameWait) cancelAnimationFrame(frameWait);
        if (aborted) reject(new Error('cancelled'));
        else resolve(new Blob(chunks, { type: 'video/webm' }));
      };
      const videoTrack = stream.getVideoTracks()[0];
      /** Draw the supplied value. */
      function draw() {
        ctx.save();
        ctx.filter = bakeLooks ? playbackFilterCss(f) : 'none';
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.translate(out.width / 2, out.height / 2);
        ctx.rotate(rad);
        ctx.scale(bakeLooks && f.flipH ? -1 : 1, bakeLooks && f.flipV ? -1 : 1);
        const p = motionProgress();
        const view = motionView(frameW, frameH, p);
        ctx.drawImage(node, frameX + view.x, frameY + view.y, view.w, view.h, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        if (bakeLooks && window.moreImageOps && moreImageOps.splitActive && moreImageOps.splitActive(f)) {
          try {
            const pixels = ctx.getImageData(0, 0, out.width, out.height);
            moreImageOps.applySplitPixels(pixels, f);
            ctx.putImageData(pixels, 0, 0);
          } catch (_) {}
        }
        if (bakeLooks && window.moreImageOps && moreImageOps.drawVignette) {
          moreImageOps.drawVignette(ctx, out.width, out.height, f.vignette);
        }
        if (opts.flat && window.moreImageOps && moreImageOps.drawMarks) {
          const frameW = el.frame ? el.frame.getBoundingClientRect().width : 0;
          moreImageOps.drawMarks(ctx, out.width, out.height, normalizeMarks(doc.marks), frameW ? out.width / frameW : 1);
        }
        if (manualFrames && videoTrack && videoTrack.requestFrame) videoTrack.requestFrame();
      }
      /** Compute finish. */
      function finish() {
        if (opts.signal && opts.signal.cancelled) aborted = true;
        exporting = false;
        node.pause();
        const bag = node._plAudio;
        if (bag && bag.tap) {
          try { bag.gain.disconnect(bag.tap); } catch (_) {}
          bag.tap = null;
        }
        if (rec.state === 'recording') rec.stop();
      }
      /** Compute tick. */
      function tick() {
        if (opts.signal && opts.signal.cancelled) { finish(); return; }
        if (opts.onProgress) {
          const span = Math.max(0.05, end - start);
          opts.onProgress(Math.max(0, Math.min(1, ((node.currentTime || start) - start) / span)));
        }
        const t = node.currentTime;
        if (!holdDone && motion.holdFor > 0.05 && t >= motion.holdAt && t < motion.holdAt + 0.12) {
          holdDone = true;
          node.pause();
          const until = performance.now() + motion.holdFor * 1000;
          /** Compute hold draw. */
          function holdDraw() {
            draw();
            if (performance.now() < until) {
              frameWait = requestAnimationFrame(holdDraw);
              return;
            }
            node.playbackRate = spanRateAt(node.currentTime || 0);
            node.play().then(/** Continue the hold draw workflow after completion. */ function () {
              if (node.requestVideoFrameCallback) node.requestVideoFrameCallback(tick);
              else frameWait = requestAnimationFrame(tick);
            }).catch(/** Handle a rejected hold draw operation; run reject. */ function (err) { exporting = false; reject(err); });
          }
          holdDraw();
          return;
        }
        if (!reverseDone && motion.reverseTo > motion.reverseFrom + 0.05 && t >= motion.reverseFrom && t < motion.reverseFrom + 0.12) {
          reverseDone = true;
          node.pause();
          let rt = motion.reverseTo;
          /** Compute rev draw. */
          function revDraw() {
            draw();
            rt -= 0.05;
            if (rt <= motion.reverseFrom) {
              node.onseeked = /** Compute node.onseeked. */ function () {
                node.onseeked = null;
                node.playbackRate = spanRateAt(motion.reverseTo);
                node.play().then(/** Continue the rev draw workflow after completion. */ function () {
                  if (node.requestVideoFrameCallback) node.requestVideoFrameCallback(tick);
                  else frameWait = requestAnimationFrame(tick);
                }).catch(/** Handle a rejected rev draw operation; run reject. */ function (err) { exporting = false; reject(err); });
              };
              node.currentTime = Math.min(node.duration || motion.reverseTo, motion.reverseTo + 0.02);
              return;
            }
            node.onseeked = /** Compute node.onseeked. */ function () {
              node.onseeked = null;
              setTimeout(revDraw, 20);
            };
            node.currentTime = rt;
          }
          node.onseeked = /** Compute node.onseeked. */ function () {
            node.onseeked = null;
            setTimeout(revDraw, 20);
          };
          node.currentTime = motion.reverseTo;
          return;
        }
        if (t >= end - 0.04 || node.ended) { finish(); return; }
        node.playbackRate = spanRateAt(t);
        draw();
        if (node.requestVideoFrameCallback) node.requestVideoFrameCallback(tick);
        else frameWait = requestAnimationFrame(tick);
      }
      node.pause();
      node.playbackRate = speed;
      applyLiveVolume();
      /** Begin the supplied value. */
      function begin() {
        exporting = true;
        draw();
        holdAudible();
        rec.start();
        guard = setTimeout(finish, (Math.max(0.2, (end - start) / speed) + extra + 1.5) * 1000);
        node.play().then(/** Continue the begin workflow after completion. */ function () {
          scheduleAudible();
          if (node.requestVideoFrameCallback) node.requestVideoFrameCallback(tick);
          else frameWait = requestAnimationFrame(tick);
        }).catch(/** Handle a rejected begin operation; run reject. */ function (err) { exporting = false; reject(err); });
      }
      if (Math.abs(node.currentTime - start) < 0.05) begin();
      else {
        node.onseeked = /** Compute node.onseeked. */ function () { node.onseeked = null; begin(); };
        node.currentTime = start;
      }
    });
  }

  /** Export still motion blob. Returns a new Promise value. */
  function exportStillMotionBlob() {
    return new Promise(/** Connect completion and rejection for the export still motion blob promise. */ function (resolve, reject) {
      const img = el.canvas;
      if (!img || !img.naturalWidth) { reject(new Error('Open a photo first')); return; }
      if (typeof MediaRecorder === 'undefined') { reject(new Error('This browser cannot export video')); return; }
      const sw = img.naturalWidth;
      const sh = img.naturalHeight;
      const fit = Math.min(1, 1280 / Math.max(sw, sh));
      const dw = Math.max(2, Math.round(sw * fit));
      const dh = Math.max(2, Math.round(sh * fit));
      const out = document.createElement('canvas');
      out.width = dw;
      out.height = dh;
      const ctx = out.getContext('2d');
      const stream = out.captureStream(30);
      let mime = 'video/webm';
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
        mime = 'video/webm;codecs=vp8,opus';
      }
      let rec;
      try { rec = new MediaRecorder(stream, { mimeType: mime }); }
      catch (err) { reject(new Error('This browser cannot export video')); return; }
      const chunks = [];
      rec.ondataavailable = /** Compute rec.ondataavailable. */ function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onerror = /** Compute rec.onerror. */ function () { reject(new Error('Export failed')); };
      rec.onstop = /** Compute rec.onstop. */ function () { resolve(new Blob(chunks, { type: 'video/webm' })); };
      const len = PHOTO_MOTION_LEN;
      const t0 = performance.now();
      rec.start();
      /** Compute frame. */
      function frame(now) {
        const p = Math.min(1, ((now - t0) / 1000) / len);
        const view = motionView(sw, sh, p);
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, dw, dh);
        ctx.drawImage(img, view.x, view.y, view.w, view.h, 0, 0, dw, dh);
        if (p < 1) requestAnimationFrame(frame);
        else if (rec.state === 'recording') rec.stop();
      }
      requestAnimationFrame(frame);
    });
  }

  /** Upload blob. Returns asset from d. Performs a network request. */
  async function uploadBlob(blob, name) {
    const fd = new FormData();
    fd.append('file', blob, name);
    const r = await fetch(API + '/assets', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: fd });
    if (!r.ok) throw new Error('Upload failed');
    const d = await r.json();
    if (!d.asset || !d.asset.url) throw new Error('Upload failed');
    if (d.asset.id && window.moreSpine) {
      if (moreSpine.recordAsset) moreSpine.recordAsset(d.asset.id);
      else if (moreSpine.record) moreSpine.record('asset', d.asset.id);
    }
    return d.asset;
  }

  /** Compute source for bake. Returns src. */
  async function sourceForBake(lossless) {
    let src = doc.src;
    if (!isVideo() && doc.spots && doc.spots.length && moreImageOps.healSpots) {
      src = await moreImageOps.healSpots(src, doc.spots);
    }
    if (!isVideo() && doc.background) {
      const bg = normalizeBackground(doc.background);
      if (!(bgPreviewUrl && bgPreviewKey === bgKey())) await ensureBgPreview();
      src = (bgPreviewUrl && bgPreviewKey === bgKey() && !(doc.spots && doc.spots.length))
        ? bgPreviewUrl
        : await moreImageOps.removeBackground(src, bg.tolerance, bg.edge);
    }
    const crop = !isVideo() && normalizeCrop(doc.crop);
    if (crop) src = await moreImageOps.bakeCrop(src, crop, lossless || doc.background ? 'image/png' : 'image/jpeg');
    return src;
  }

  /** Compute bake and upload. Returns asset from d. Performs a network request. */
  async function bakeAndUpload(opts) {
    opts = opts || {};
    if (!doc.src) throw new Error('Upload an image first');
    if (!window.moreImageOps || !moreImageOps.bakePixels) throw new Error('Image tools missing');
    const keepAlpha = !!(doc.background) || !!opts.png;
    const mime = keepAlpha ? 'image/png' : 'image/jpeg';
    const src = await sourceForBake();
    const frameW = el.frame ? el.frame.getBoundingClientRect().width : 0;
    const baked = Object.assign({}, doc.filters, { _png: mime === 'image/png', mask: normalizeMask(doc.mask) });
    if (opts.flat) {
      baked.marks = normalizeMarks(doc.marks);
      baked.frameWidth = frameW || undefined;
    }
    const blob = await moreImageOps.bakePixels(src, baked, mime);
    if (!blob) throw new Error('Bake failed');
    const fd = new FormData();
    const ext = mime === 'image/png' ? '.png' : '.jpg';
    fd.append('file', blob, (fileName || 'photo').replace(/[^\w\-]+/g, '-') + ext);
    const r = await fetch(API + '/assets', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: fd });
    if (!r.ok) throw new Error('Upload failed');
    const d = await r.json();
    if (!d.asset || !d.asset.url) throw new Error('Upload failed');
    if (d.asset.id && window.moreSpine) {
      if (moreSpine.recordAsset) moreSpine.recordAsset(d.asset.id);
      else if (moreSpine.record) moreSpine.record('asset', d.asset.id);
    }
    return d.asset;
  }

  /** Compute assign opened. */
  function assignOpened(asset, media) {
    pushHistory();
    clearBgPreview();
    doc.src = asset && asset.url;
    doc.media = media;
    doc.assetId = asset && asset.id ? asset.id : '';
    doc.crop = null;
    doc.background = null;
    doc.mask = null;
    doc.spots = [];
    doc.marks = [];
    selectedMark = null;
    doc.filters = defaultFilters();
    doc.motion = defaultMotion();
    resetMotionLatches();
    doc.video = media === 'video' ? { trimIn: 0, trimOut: null, volume: 1, speed: 1 } : null;
    if (el.canvas) el.canvas.dataset.shown = '';
    if (el.video) el.video.dataset.src = '';
    render();
    scheduleSave();
  }

  /** Mount recent assets. */
  function mountRecentAssets() {
    const host = document.getElementById('spine-recent-assets');
    if (!host || !window.moreSpine || !moreSpine.mountFrequentAssets) return;
    moreSpine.mountFrequentAssets(host, /** Complete moreSpine.mountFrequentAssets; run assignOpened and test. */ function (item) {
      if (!item || !item.url) return;
      assignOpened(item, /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(item.url || '') ? 'video' : 'image');
      el.status.textContent = 'Loaded recent asset';
    }, { label: 'Recent', limit: 8, thumbSize: 72, margin: '0' });
  }

  /** Compute return label. */
  function returnLabel(ctx) {
    if (!ctx) return 'Done / Return';
    if (ctx.returnTo === 'writer') return 'Done / Return to Writer';
    if (ctx.returnTo === 'studio') return 'Done / Return to Studio';
    if (ctx.returnTo === 'design') return 'Done / Return to Design';
    if (ctx.returnTo === 'formbuilder') return 'Done / Return to FormBuilder';
    return 'Done / Return';
  }

  /** Apply return ui. */
  function applyReturnUi() {
    if (!el.btnReturn) return;
    const ready = !!(returnCtx && returnCtx.returnHref);
    el.btnReturn.hidden = !ready;
    if (ready) el.btnReturn.textContent = returnLabel(returnCtx);
  }

  /** Read looks. Returns an array. */
  function readLooks() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOOK_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  /** Write looks. Updates browser storage. */
  function writeLooks(list) {
    try { localStorage.setItem(LOOK_KEY, JSON.stringify(list.slice(0, 24))); } catch (_) {}
  }

  /** Compute fill look select. */
  function fillLookSelect() {
    const pick = document.getElementById('look-pick');
    if (!pick) return;
    const current = pick.value;
    const looks = readLooks();
    pick.innerHTML = '<option value="">Apply a saved look</option>';
    looks.forEach(/** Update opt.value, opt.textContent from looks. */ function (look) {
      if (!look || !look.name) return;
      const opt = document.createElement('option');
      opt.value = look.name;
      opt.textContent = look.name;
      pick.appendChild(opt);
    });
    if (current && looks.some(/** Reuse look and match look.name to current. */ function (look) { return look && look.name === current; })) pick.value = current;
  }

  /** Save look. */
  function saveLook(name) {
    name = String(name || '').trim().slice(0, 40);
    if (!name || !doc) return false;
    const filters = {};
    const base = defaultFilters();
    LOOK_FIELDS.forEach(/** Update filters.k from LOOK_FIELDS. */ function (k) {
      filters[k] = doc.filters[k] != null ? doc.filters[k] : base[k];
    });
    const looks = readLooks().filter(/** Exclude look or exclude matching look.name and name. */ function (look) { return !look || look.name !== name; });
    looks.unshift({ name: name, filters: filters });
    writeLooks(looks);
    fillLookSelect();
    const pick = document.getElementById('look-pick');
    if (pick) pick.value = name;
    return true;
  }

  /** Compute grade snapshot. Returns filters. */
  function gradeSnapshot() {
    const filters = {};
    const base = defaultFilters();
    LOOK_FIELDS.forEach(/** Update filters.k from LOOK_FIELDS. */ function (k) {
      filters[k] = doc && doc.filters && doc.filters[k] != null ? doc.filters[k] : base[k];
    });
    return filters;
  }

  /** Apply grade fields. */
  function applyGradeFields(filters) {
    if (!doc) return;
    const base = defaultFilters();
    const keep = {
      rotate: doc.filters.rotate || 0,
      flipH: !!doc.filters.flipH,
      flipV: !!doc.filters.flipV,
      straighten: Number(doc.filters.straighten) || 0,
    };
    doc.filters = Object.assign(base, filters || {}, keep);
  }

  /** Normalize versions. Returns a derived array. */
  function normalizeVersions(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 8).map(/** Build a result with id, name, at, filters, crop, mask. */ function (v) {
      if (!v || !v.name) return null;
      return {
        id: String(v.id || ''),
        name: String(v.name).slice(0, 40),
        at: Number(v.at) || 0,
        filters: Object.assign(defaultFilters(), v.filters || {}),
        crop: normalizeCrop(v.crop),
        mask: normalizeMask(v.mask),
        motion: v.motion ? normalizeMotion(v.motion) : null,
        video: v.video ? {
          trimIn: v.video.trimIn || 0,
          trimOut: v.video.trimOut == null ? null : v.video.trimOut,
          volume: v.video.volume == null ? 1 : v.video.volume,
          speed: v.video.speed || 1,
          fadeIn: v.video.fadeIn || 0,
          fadeOut: v.video.fadeOut || 0,
          muteIn: v.video.muteIn || 0,
          muteOut: v.video.muteOut || 0,
          split: v.video.split == null ? null : v.video.split,
          splitFrom: v.video.splitFrom == null ? null : v.video.splitFrom,
          splitTo: v.video.splitTo == null ? null : v.video.splitTo,
        } : null,
      };
    }).filter(Boolean);
  }

  /** Compute version snapshot. Returns an object containing id, name, at, filters, crop, mask. */
  function versionSnapshot() {
    const v = doc.video;
    return {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: '',
      at: Date.now(),
      filters: Object.assign(defaultFilters(), doc.filters || {}),
      crop: normalizeCrop(doc.crop),
      mask: normalizeMask(doc.mask),
      motion: normalizeMotion(doc.motion),
      video: v ? {
        trimIn: v.trimIn || 0,
        trimOut: v.trimOut == null ? null : v.trimOut,
        volume: v.volume == null ? 1 : v.volume,
        speed: v.speed || 1,
        fadeIn: v.fadeIn || 0,
        fadeOut: v.fadeOut || 0,
        muteIn: v.muteIn || 0,
        muteOut: v.muteOut || 0,
        split: v.split == null ? null : v.split,
        splitFrom: v.splitFrom == null ? null : v.splitFrom,
        splitTo: v.splitTo == null ? null : v.splitTo,
      } : null,
    };
  }

  /** Mount versions. */
  function mountVersions() {
    const host = document.getElementById('version-list');
    if (!host || !doc) return;
    const list = normalizeVersions(doc.versions);
    host.innerHTML = '';
    if (!list.length) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    list.forEach(/** Update row.className, name.textContent, restore.type from list. */ function (v) {
      const row = document.createElement('div');
      row.className = 'version-row';
      const name = document.createElement('span');
      name.textContent = v.name;
      const restore = document.createElement('button');
      restore.type = 'button';
      restore.className = 'btn';
      restore.textContent = 'Restore';
      restore.addEventListener('click', /** Handle click for restore; run restoreVersion. */ function () { restoreVersion(v.id); });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn';
      remove.textContent = 'Delete';
      remove.addEventListener('click', /** Handle click for remove; run deleteVersion. */ function () { deleteVersion(v.id); });
      row.appendChild(name);
      row.appendChild(restore);
      row.appendChild(remove);
      host.appendChild(row);
    });
  }

  /** Save version. */
  function saveVersion(name) {
    name = String(name || '').trim().slice(0, 40);
    if (!name || !doc) return false;
    const snap = versionSnapshot();
    snap.name = name;
    const list = normalizeVersions(doc.versions).filter(/** Exclude matching v.name and name. */ function (v) { return v.name !== name; });
    list.unshift(snap);
    doc.versions = list.slice(0, 8);
    mountVersions();
    scheduleSave();
    return true;
  }

  /** Restore version. */
  function restoreVersion(id) {
    const v = normalizeVersions(doc.versions).filter(/** Match item.id to id. */ function (item) { return item.id === id; })[0];
    if (!v || !doc) return;
    pushHistory();
    doc.filters = Object.assign(defaultFilters(), v.filters || {});
    doc.crop = normalizeCrop(v.crop);
    doc.mask = normalizeMask(v.mask);
    if (v.motion) doc.motion = normalizeMotion(v.motion);
    if (v.video && isVideo()) doc.video = Object.assign(ensureVideo(), v.video);
    render();
    scheduleSave();
    el.status.textContent = 'Restored ' + v.name;
  }

  /** Delete version. */
  function deleteVersion(id) {
    if (!doc) return;
    doc.versions = normalizeVersions(doc.versions).filter(/** Exclude matching v.id and id. */ function (v) { return v.id !== id; });
    mountVersions();
    scheduleSave();
  }

  /** Compute layout ship guide. */
  function layoutShipGuide() {
    const guide = document.getElementById('ship-guide');
    const frame = el.frame;
    if (!guide || !frame) return;
    const ratio = shipGuide === 'social' ? 4 / 5 : shipGuide === 'print' ? 2 / 3 : 0;
    if (!ratio || !frame.classList.contains('is-on')) {
      guide.hidden = true;
      return;
    }
    const w = frame.clientWidth;
    const h = frame.clientHeight;
    if (w < 4 || h < 4) { guide.hidden = true; return; }
    const srcRatio = w / h;
    let gw;
    let gh;
    if (srcRatio > ratio) {
      gh = h;
      gw = gh * ratio;
    } else {
      gw = w;
      gh = gw / ratio;
    }
    guide.hidden = false;
    guide.style.width = Math.round(gw) + 'px';
    guide.style.height = Math.round(gh) + 'px';
    guide.style.left = Math.round((w - gw) / 2) + 'px';
    guide.style.top = Math.round((h - gh) / 2) + 'px';
  }

  /** Apply named look. */
  function applyNamedLook(name) {
    const look = readLooks().filter(/** Reuse item and match item.name to name. */ function (item) { return item && item.name === name; })[0];
    if (!look || !doc) return;
    pushHistory();
    const base = defaultFilters();
    LOOK_FIELDS.forEach(/** Update doc.filters.k from LOOK_FIELDS. */ function (k) {
      doc.filters[k] = look.filters && look.filters[k] != null ? look.filters[k] : base[k];
    });
    render();
    scheduleSave();
  }

  sliders.forEach(/** Apply document.getElementById and node.addEventListener to this entry. */ function (k) {
    const node = document.getElementById('sl-' + k);
    if (!node) return;
    const key = 'filter-' + k;
    node.addEventListener('pointerdown', /** Handle pointerdown for node; run beginEdit. */ function () { beginEdit(key); });
    node.addEventListener('input', /** Handle input for node; run beginEdit and parseFloat. */ function () {
      if (openEdit !== key) beginEdit(key);
      doc.filters[k] = parseFloat(node.value);
      document.getElementById('val-' + k).textContent = node.value;
      paintStage();
      scheduleSave();
    });
    node.addEventListener('change', /** Handle change for node; run endEdit. */ function () { endEdit(key); });
    node.addEventListener('pointerup', /** Handle pointerup for node; run endEdit. */ function () { endEdit(key); });
    node.addEventListener('keyup', /** Handle keyup for node; run endEdit. */ function () { endEdit(key); });
  });

  document.getElementById('btn-rotate').addEventListener('click', /** Handle click for document.getElementById; run pushHistory and render. */ function () {
    pushHistory();
    doc.filters.rotate = ((doc.filters.rotate || 0) + 90) % 360;
    render();
    scheduleSave();
  });
  document.getElementById('btn-flip-h').addEventListener('click', /** Handle click for document.getElementById; run pushHistory and render. */ function () {
    pushHistory();
    doc.filters.flipH = !doc.filters.flipH;
    render();
    scheduleSave();
  });
  document.getElementById('btn-flip-v').addEventListener('click', /** Handle click for document.getElementById; run pushHistory and render. */ function () {
    pushHistory();
    doc.filters.flipV = !doc.filters.flipV;
    render();
    scheduleSave();
  });
  document.getElementById('btn-reset').addEventListener('click', /** Handle click for document.getElementById; run pushHistory and defaultFilters. */ function () {
    pushHistory();
    const rot = doc.filters.rotate || 0;
    const flipH = !!doc.filters.flipH;
    const flipV = !!doc.filters.flipV;
    doc.filters = defaultFilters();
    doc.filters.rotate = rot;
    doc.filters.flipH = flipH;
    doc.filters.flipV = flipV;
    render();
    scheduleSave();
  });

  const compareBtn = document.getElementById('btn-compare');
  /** End compare. */
  function endCompare() {
    if (!comparing) return;
    comparing = false;
    paintStage();
  }
  if (compareBtn) {
    compareBtn.addEventListener('pointerdown', /** Handle pointerdown for compareBtn; run compareBtn.setPointerCapture and paintStage. */ function (e) {
      comparing = true;
      try { if (compareBtn.setPointerCapture && e.pointerId != null) compareBtn.setPointerCapture(e.pointerId); } catch (_) {}
      paintStage();
    });
    compareBtn.addEventListener('pointerup', endCompare);
    compareBtn.addEventListener('pointercancel', endCompare);
  }
  document.querySelectorAll('[data-built-look]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
    btn.addEventListener('click', /** Handle click for btn; run pushHistory and applyGradeFields. */ function () {
      const look = BUILT_LOOKS.filter(/** Match item.id to btn.get attribute. */ function (item) { return item.id === btn.getAttribute('data-built-look'); })[0];
      if (!look || !doc || !doc.src) { el.status.textContent = 'Open a photo or video first'; return; }
      pushHistory();
      applyGradeFields(Object.assign(defaultFilters(), look.filters));
      render();
      scheduleSave();
      el.status.textContent = look.name + ' look';
    });
  });
  const copyGrade = document.getElementById('btn-copy-grade');
  const pasteGrade = document.getElementById('btn-paste-grade');
  if (copyGrade) copyGrade.addEventListener('click', /** Handle click for copyGrade; run localStorage.setItem and gradeSnapshot. Updates browser storage. */ function () {
    if (!doc || !doc.src) { el.status.textContent = 'Open a photo or video first'; return; }
    try { localStorage.setItem(GRADE_CLIP_KEY, JSON.stringify(gradeSnapshot())); } catch (_) {}
    el.status.textContent = 'Grade copied';
  });
  if (pasteGrade) pasteGrade.addEventListener('click', /** Handle click for pasteGrade; run localStorage.getItem and pushHistory. */ function () {
    if (!doc || !doc.src) { el.status.textContent = 'Open a photo or video first'; return; }
    let filters;
    try { filters = JSON.parse(localStorage.getItem(GRADE_CLIP_KEY) || 'null'); } catch (_) { filters = null; }
    if (!filters) { el.status.textContent = 'Copy a grade first'; return; }
    pushHistory();
    applyGradeFields(filters);
    render();
    scheduleSave();
    el.status.textContent = 'Grade pasted';
  });
  const saveVersionBtn = document.getElementById('btn-save-version');
  if (saveVersionBtn) saveVersionBtn.addEventListener('click', /** Handle click for saveVersionBtn; run document.getElementById and saveVersion. */ function () {
    const input = document.getElementById('version-name');
    const name = input ? input.value : '';
    if (!doc || !doc.src) { el.status.textContent = 'Open a photo or video first'; return; }
    if (!saveVersion(name)) { el.status.textContent = 'Name this version'; return; }
    if (input) input.value = '';
    el.status.textContent = 'Version saved';
  });
  document.querySelectorAll('[data-guide]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
    btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and document.querySelectorAll. */ function () {
      shipGuide = btn.getAttribute('data-guide') || '';
      document.querySelectorAll('[data-guide]').forEach(/** Apply other.classList.toggle to this entry. */ function (other) {
        other.classList.toggle('is-on', other === btn);
      });
      layoutShipGuide();
    });
  });

  document.getElementById('btn-save-look').addEventListener('click', /** Handle click for document.getElementById; run document.getElementById and saveLook. */ function () {
    const input = document.getElementById('look-name');
    const name = input ? input.value : '';
    if (!doc || !doc.src) { el.status.textContent = 'Open a photo or video first'; return; }
    if (!saveLook(name)) { el.status.textContent = 'Name the look first'; return; }
    el.status.textContent = 'Look saved';
  });
  document.getElementById('look-pick').addEventListener('change', /** Handle change for document.getElementById; run applyNamedLook. */ function () {
    if (!this.value) return;
    if (!doc || !doc.src) { el.status.textContent = 'Open a photo or video first'; this.value = ''; return; }
    applyNamedLook(this.value);
    el.status.textContent = 'Look applied';
  });

  document.getElementById('btn-crop').addEventListener('click', /** Handle click for document.getElementById; run normalizeCrop and Number. */ function () {
    if (!doc || !doc.src) { el.status.textContent = 'Open a photo or video first'; return; }
    if (cropSession) return;
    frameBefore = {
      crop: normalizeCrop(doc.crop),
      straighten: Number(doc.filters.straighten) || 0,
    };
    cropSession = true;
    frameRatio = 0;
    cropDraft = frameBefore.crop
      ? Object.assign({}, frameBefore.crop)
      : { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
    document.querySelectorAll('.frame-ratio').forEach(/** Apply btn.classList.toggle and btn.getAttribute to this entry. */ function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-ratio') === '0');
    });
    render();
    el.status.textContent = 'Drag the frame, then Done';
  });

  document.getElementById('frame-ratios').addEventListener('click', /** Handle click for document.getElementById; run e.target.closest and fitFrameRatio. */ function (e) {
    const btn = e.target.closest && e.target.closest('[data-ratio]');
    if (!btn || !cropSession) return;
    fitFrameRatio(Number(btn.getAttribute('data-ratio')) || 0);
  });

  document.getElementById('sl-straighten').addEventListener('input', /** Handle input for document.getElementById; run Number and document.getElementById. */ function () {
    if (!doc) return;
    doc.filters.straighten = Number(this.value) || 0;
    const lab = document.getElementById('val-straighten');
    if (lab) lab.textContent = String(doc.filters.straighten);
    applyTurn(el.frame, doc.filters);
  });

  document.getElementById('btn-frame-cancel').addEventListener('click', /** Handle click for document.getElementById; run render. */ function () {
    if (!cropSession || !frameBefore) return;
    doc.filters.straighten = frameBefore.straighten;
    cropSession = false;
    cropDraft = null;
    frameBefore = null;
    render();
    el.status.textContent = 'Frame cancelled';
  });

  document.getElementById('btn-frame-done').addEventListener('click', /** Handle click for document.getElementById; run normalizeCrop and Number. */ function () {
    if (!cropSession) return;
    const next = normalizeCrop(cropDraft);
    const straighten = Number(doc.filters.straighten) || 0;
    const before = frameBefore || { crop: null, straighten: 0 };
    cropSession = false;
    cropDraft = null;
    frameBefore = null;
    const sameCrop = JSON.stringify(next) === JSON.stringify(before.crop);
    const sameTurn = straighten === before.straighten;
    if (sameCrop && sameTurn) {
      render();
      return;
    }
    doc.crop = before.crop;
    doc.filters.straighten = before.straighten;
    pushHistory();
    doc.crop = next;
    doc.filters.straighten = straighten;
    render();
    scheduleSave();
    el.status.textContent = next ? 'Frame preview' : 'Frame cleared';
  });

  (/** Bind crop drag. */ function bindCropDrag() {
    const layer = document.getElementById('crop-layer');
    if (!layer) return;
    let drag = null;
    layer.addEventListener('pointerdown', /** Handle pointerdown for layer; run e.target.getAttribute and e.preventDefault. */ function (e) {
      if (!cropSession || !cropDraft) return;
      const handle = e.target.getAttribute && e.target.getAttribute('data-h');
      const kind = handle || (e.target.id === 'crop-box' ? 'move' : '');
      if (!kind) return;
      e.preventDefault();
      drag = {
        kind: kind,
        x: e.clientX,
        y: e.clientY,
        crop: Object.assign({}, cropDraft),
        straighten: Number(doc.filters.straighten) || 0,
        rect: layer.getBoundingClientRect(),
      };
      try { layer.setPointerCapture(e.pointerId); } catch (_) {}
    });
    layer.addEventListener('pointermove', /** Handle pointermove for layer; run applyTurn and document.getElementById. */ function (e) {
      if (!drag || !drag.rect.width || !drag.rect.height) return;
      const dx = (e.clientX - drag.x) / drag.rect.width;
      const dy = (e.clientY - drag.y) / drag.rect.height;
      if (drag.kind === 'horizon') {
        doc.filters.straighten = Math.max(-45, Math.min(45, Math.round((drag.straighten - dy * 36) * 10) / 10));
        applyTurn(el.frame, doc.filters);
        const lab = document.getElementById('val-straighten');
        const sl = document.getElementById('sl-straighten');
        if (lab) lab.textContent = String(doc.filters.straighten);
        if (sl) sl.value = String(doc.filters.straighten);
        return;
      }
      const c = Object.assign({}, drag.crop);
      if (drag.kind === 'move') {
        c.x = drag.crop.x + dx;
        c.y = drag.crop.y + dy;
      } else {
        if (drag.kind.indexOf('w') >= 0) { c.x = drag.crop.x + dx; c.w = drag.crop.w - dx; }
        if (drag.kind.indexOf('e') >= 0) c.w = drag.crop.w + dx;
        if (drag.kind.indexOf('n') >= 0) { c.y = drag.crop.y + dy; c.h = drag.crop.h - dy; }
        if (drag.kind.indexOf('s') >= 0) c.h = drag.crop.h + dy;
        if (frameRatio) {
          const size = mediaPixelSize();
          const rel = frameRatio * size.h / size.w;
          if (drag.kind === 'n' || drag.kind === 's') c.w = c.h * rel;
          else c.h = rel ? c.w / rel : c.h;
        }
      }
      c.w = Math.max(0.05, c.w);
      c.h = Math.max(0.05, c.h);
      if (c.x < 0) c.x = 0;
      if (c.y < 0) c.y = 0;
      if (c.x + c.w > 1) c.x = drag.kind === 'move' ? 1 - c.w : c.x, c.w = Math.min(c.w, 1 - c.x);
      if (c.y + c.h > 1) c.y = drag.kind === 'move' ? 1 - c.h : c.y, c.h = Math.min(c.h, 1 - c.y);
      cropDraft = { x: c.x, y: c.y, w: Math.min(c.w, 1 - c.x), h: Math.min(c.h, 1 - c.y) };
      syncCropLayer();
    });
    /** End drag. */
    function endDrag() { drag = null; }
    layer.addEventListener('pointerup', endDrag);
    layer.addEventListener('pointercancel', endDrag);
  })();

  document.getElementById('btn-bg-remove').addEventListener('click', /** Handle click for document.getElementById; run pushHistory and clearBgPreview. */ async function () {
    if (!doc.src) { el.status.textContent = 'Open a photo or video first'; return; }
    if (!window.moreImageOps) { el.status.textContent = 'Image tools missing'; return; }
    if (doc.background) {
      pushHistory();
      doc.background = null;
      cutoutSource = '';
      clearBgPreview();
      render();
      scheduleSave();
      el.status.textContent = 'Background preview cleared';
      return;
    }
    const btn = this;
    if (window.moreLoad) moreLoad.action(btn, true, 'Previewing…');
    try {
      el.status.textContent = 'Previewing background…';
      if (isVideo()) {
        if (!el.video || !el.video.videoWidth) throw new Error('Video is still loading');
        el.video.pause();
        cutoutSource = captureVideoFrame();
        cutoutGen += 1;
      }
      doc.background = { tolerance: 42, edge: 19 };
      await ensureBgPreview();
      doc.background = null;
      pushHistory();
      doc.background = { tolerance: 42, edge: 19 };
      render();
      scheduleSave();
      el.status.textContent = isVideo() ? 'Cutout of this frame' : 'Background preview';
    } catch (e) {
      doc.background = null;
      cutoutSource = '';
      render();
      el.status.textContent = e.message || 'Background remove failed';
    } finally {
      if (window.moreLoad) moreLoad.action(btn, false);
      btn.textContent = doc && doc.background ? 'Clear background' : 'Remove background';
    }
  });

  const maskKinds = document.getElementById('mask-kinds');
  if (maskKinds) {
    maskKinds.addEventListener('click', /** Handle click for maskKinds; run e.target.closest and btn.getAttribute. */ function (e) {
      const btn = e.target.closest('.mask-kind');
      if (!btn || !doc || !doc.src) return;
      const kind = btn.getAttribute('data-kind');
      if (kind === 'none' && !normalizeMask(doc.mask)) return;
      if (kind !== 'none' && doc.mask && doc.mask.kind === kind) return;
      pushHistory();
      if (kind === 'none') doc.mask = null;
      else {
        const prev = normalizeMask(doc.mask) || {
          x: 0.5, y: 0.34, size: 0.46, feather: 28, exposure: 0, temperature: 0,
        };
        doc.mask = Object.assign({}, prev, { kind: kind });
        if (!doc.mask.temperature && !doc.mask.exposure) doc.mask.temperature = kind === 'linear' ? -48 : 24;
      }
      render();
      scheduleSave();
    });
  }

  /** Bind mask slider. */
  function bindMaskSlider(id, write) {
    const node = document.getElementById(id);
    if (!node) return;
    node.addEventListener('pointerdown', /** Handle pointerdown for node; run beginEdit. */ function () { if (doc && doc.mask) beginEdit(id); });
    node.addEventListener('input', /** Handle input for node; run normalizeMask and write. */ function () {
      if (!doc || !normalizeMask(doc.mask)) return;
      write(Number(node.value));
      paintStage();
      scheduleSave();
    });
    node.addEventListener('change', /** Handle change for node; run endEdit. */ function () { endEdit(id); });
    node.addEventListener('pointerup', /** Handle pointerup for node; run endEdit. */ function () { endEdit(id); });
    node.addEventListener('keyup', /** Handle keyup for node; run endEdit. */ function () { endEdit(id); });
  }
  bindMaskSlider('sl-mask-place', /** Complete bindMaskSlider. */ function (v) { doc.mask.y = v / 100; });
  bindMaskSlider('sl-mask-size', /** Complete bindMaskSlider. */ function (v) { doc.mask.size = v / 100; });
  bindMaskSlider('sl-mask-feather', /** Complete bindMaskSlider. */ function (v) { doc.mask.feather = v; });
  bindMaskSlider('sl-mask-exposure', /** Complete bindMaskSlider. */ function (v) { doc.mask.exposure = v; });
  bindMaskSlider('sl-mask-temperature', /** Complete bindMaskSlider. */ function (v) { doc.mask.temperature = v; });

  const edgeSlider = document.getElementById('sl-edge');
  if (edgeSlider) {
    edgeSlider.addEventListener('pointerdown', /** Handle pointerdown for edgeSlider; run beginEdit. */ function () { if (doc && doc.background) beginEdit('edge'); });
    edgeSlider.addEventListener('input', /** Handle input for edgeSlider; run clampNum and document.getElementById. */ function () {
      if (!doc || !doc.background) return;
      const tolerance = clampNum(edgeSlider.value, 8, 90, 42);
      doc.background = { tolerance: tolerance, edge: Math.round(tolerance * 0.45) };
      const lab = document.getElementById('val-edge');
      if (lab) lab.textContent = String(tolerance);
      ensureBgPreview().then(/** Continue the photolab workflow after completion. */ function () { render(); }).catch(/** Handle a rejected photolab operation. */ function (e) {
        el.status.textContent = e.message || 'Edge preview failed';
      });
      scheduleSave();
    });
    edgeSlider.addEventListener('change', /** Handle change for edgeSlider; run endEdit. */ function () { endEdit('edge'); });
    edgeSlider.addEventListener('pointerup', /** Handle pointerup for edgeSlider; run endEdit. */ function () { endEdit('edge'); });
    edgeSlider.addEventListener('keyup', /** Handle keyup for edgeSlider; run endEdit. */ function () { endEdit('edge'); });
  }

  (/** Bind mask drag. */ function bindMaskDrag() {
    const handle = document.getElementById('mask-handle');
    if (!handle || !el.frame) return;
    let drag = null;
    handle.addEventListener('pointerdown', /** Handle pointerdown for handle; run normalizeMask and beginEdit. */ function (e) {
      if (!doc || !normalizeMask(doc.mask)) return;
      drag = true;
      beginEdit('mask-drag');
      try { if (e.pointerId != null) handle.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    handle.addEventListener('pointermove', /** Handle pointermove for handle; run el.frame.getBoundingClientRect and clampNum. */ function (e) {
      if (!drag || !doc || !doc.mask) return;
      const rect = el.frame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      doc.mask.x = clampNum((e.clientX - rect.left) / rect.width, 0, 1, 0.5);
      doc.mask.y = clampNum((e.clientY - rect.top) / rect.height, 0, 1, 0.34);
      paintStage();
      scheduleSave();
    });
    /** End mask drag. */
    function endMaskDrag() {
      if (!drag) return;
      drag = null;
      endEdit('mask-drag');
    }
    handle.addEventListener('pointerup', endMaskDrag);
    handle.addEventListener('pointercancel', endMaskDrag);
  })();

  const spotBtn = document.getElementById('btn-spot');
  if (spotBtn) {
    spotBtn.addEventListener('click', /** Handle click for spotBtn; run isVideo and normalizeSpots. */ function () {
      if (!doc || !doc.src || isVideo() || cropSession) return;
      spotDraft = normalizeSpots(doc.spots).slice();
      spotSession = true;
      render();
      el.status.textContent = 'Click a mark to preview the repair';
    });
  }
  const spotDone = document.getElementById('btn-spot-done');
  if (spotDone) {
    spotDone.addEventListener('click', /** Handle click for spotDone; run normalizeSpots and pushHistory. */ function () {
      if (!spotSession || !doc) return;
      const next = normalizeSpots(spotDraft);
      spotSession = false;
      spotDraft = null;
      pushHistory();
      doc.spots = next;
      render();
      scheduleSave();
      el.status.textContent = next.length ? 'Spot preview' : 'No spots';
    });
  }
  const spotCancel = document.getElementById('btn-spot-cancel');
  if (spotCancel) {
    spotCancel.addEventListener('click', /** Handle click for spotCancel; run clearSpotPreview and render. */ function () {
      spotSession = false;
      spotDraft = null;
      clearSpotPreview();
      render();
      el.status.textContent = 'Spot repair cancelled';
    });
  }
  if (el.frame) {
    el.frame.addEventListener('click', /** Handle click for el.frame; run isVideo and e.target.closest. */ function (e) {
      if (!spotSession || !doc || isVideo()) return;
      if (e.target && e.target.closest && e.target.closest('#mask-handle, #crop-layer')) return;
      const rect = el.frame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      let x = (e.clientX - rect.left) / rect.width;
      let y = (e.clientY - rect.top) / rect.height;
      const crop = viewCrop();
      if (crop) {
        x = crop.x + x * crop.w;
        y = crop.y + y * crop.h;
      }
      spotDraft = spotDraft || [];
      spotDraft.push({ x: clampNum(x, 0, 1, 0.5), y: clampNum(y, 0, 1, 0.5), r: 0.045 });
      clearSpotPreview();
      render();
    });
  }

  /** Add text mark. */
  function addTextMark() {
    if (!doc || !doc.src) return;
    pushHistory();
    const id = 'm' + Date.now().toString(36);
    const next = normalizeMarks(doc.marks);
    next.push({
      id: id, kind: 'text', text: 'Caption', x: 0.08, y: 0.72, w: 0.84,
      size: 28, color: '#ffffff', weight: 700, align: 'left',
    });
    doc.marks = next;
    selectedMark = id;
    render();
    scheduleSave();
    el.status.textContent = 'Caption on the picture';
  }
  const addCaption = document.getElementById('btn-add-caption');
  if (addCaption) addCaption.addEventListener('click', addTextMark);
  const addLogo = document.getElementById('btn-add-logo');
  const logoInput = document.getElementById('logo-upload');
  if (addLogo && logoInput) {
    addLogo.addEventListener('click', /** Handle click for addLogo; run logoInput.click. */ function () {
      if (!doc || !doc.src) return;
      logoInput.click();
    });
    logoInput.addEventListener('change', /** Handle change for logoInput; run upload and pushHistory. */ async function () {
      const file = logoInput.files && logoInput.files[0];
      logoInput.value = '';
      if (!file || !doc) return;
      try {
        el.status.textContent = 'Adding logo…';
        const asset = await upload(file);
        pushHistory();
        const id = 'm' + Date.now().toString(36);
        const next = normalizeMarks(doc.marks);
        next.push({
          id: id, kind: 'logo', src: asset.url, text: '', x: 0.06, y: 0.06, w: 0.22,
          size: 28, color: '#ffffff', weight: 400, align: 'left',
        });
        doc.marks = next;
        selectedMark = id;
        render();
        scheduleSave();
        el.status.textContent = 'Logo on the picture';
      } catch (e) {
        el.status.textContent = e.message || 'Logo upload failed';
      }
    });
  }
  const markText = document.getElementById('mark-text');
  if (markText) {
    markText.addEventListener('focus', /** Handle focus for markText; run beginEdit. */ function () { if (selectedMark) beginEdit('mark-text'); });
    markText.addEventListener('input', /** Handle input for markText; run patchMark and syncMarks. */ function () {
      if (!selectedMark) return;
      patchMark(selectedMark, { text: markText.value || 'Caption' });
      syncMarks();
      scheduleSave();
    });
    markText.addEventListener('change', /** Handle change for markText; run endEdit. */ function () { endEdit('mark-text'); });
    markText.addEventListener('blur', /** Handle blur for markText; run endEdit. */ function () { endEdit('mark-text'); });
  }
  const markSize = document.getElementById('sl-mark-size');
  if (markSize) {
    markSize.addEventListener('pointerdown', /** Handle pointerdown for markSize; run beginEdit. */ function () { if (selectedMark) beginEdit('mark-size'); });
    markSize.addEventListener('input', /** Handle input for markSize; run patchMark and Number. */ function () {
      if (!selectedMark) return;
      patchMark(selectedMark, { size: Number(markSize.value) });
      const lab = document.getElementById('val-mark-size');
      if (lab) lab.textContent = markSize.value;
      syncMarks();
      scheduleSave();
    });
    markSize.addEventListener('change', /** Handle change for markSize; run endEdit. */ function () { endEdit('mark-size'); });
    markSize.addEventListener('pointerup', /** Handle pointerup for markSize; run endEdit. */ function () { endEdit('mark-size'); });
  }
  const markColor = document.getElementById('mark-color');
  if (markColor) {
    markColor.addEventListener('input', /** Handle input for markColor; run beginEdit and patchMark. */ function () {
      if (!selectedMark) return;
      if (openEdit !== 'mark-color') beginEdit('mark-color');
      patchMark(selectedMark, { color: markColor.value });
      syncMarks();
      scheduleSave();
    });
    markColor.addEventListener('change', /** Handle change for markColor; run endEdit. */ function () { endEdit('mark-color'); });
  }
  const markWeight = document.getElementById('btn-mark-weight');
  if (markWeight) {
    markWeight.addEventListener('click', /** Handle click for markWeight; run selectedMarkRecord and pushHistory. */ function () {
      const current = selectedMarkRecord();
      if (!current) return;
      pushHistory();
      patchMark(current.id, { weight: current.weight >= 600 ? 400 : 700 });
      render();
      scheduleSave();
    });
  }
  const markAlign = document.getElementById('btn-mark-align');
  if (markAlign) {
    markAlign.addEventListener('click', /** Handle click for markAlign; run selectedMarkRecord and order.indexOf. */ function () {
      const current = selectedMarkRecord();
      if (!current) return;
      const order = ['left', 'center', 'right'];
      const next = order[(order.indexOf(current.align) + 1) % order.length];
      pushHistory();
      patchMark(current.id, { align: next });
      render();
      scheduleSave();
    });
  }
  const markDelete = document.getElementById('btn-mark-delete');
  if (markDelete) {
    markDelete.addEventListener('click', /** Handle click for markDelete; run pushHistory and normalizeMarks. */ function () {
      if (!selectedMark) return;
      pushHistory();
      doc.marks = normalizeMarks(doc.marks).filter(/** Exclude matching m.id and selected mark. */ function (m) { return m.id !== selectedMark; });
      selectedMark = null;
      render();
      scheduleSave();
    });
  }
  const markLayer = document.getElementById('mark-layer');
  if (markLayer) {
    let drag = null;
    markLayer.addEventListener('pointerdown', /** Handle pointerdown for markLayer; run e.target.closest and el.frame.getBoundingClientRect. */ function (e) {
      const node = e.target.closest && e.target.closest('.pl-mark');
      if (!node || !doc) return;
      selectedMark = node.dataset.id;
      const rect = el.frame.getBoundingClientRect();
      const mark = selectedMarkRecord();
      if (!mark || !rect.width) return;
      drag = { id: mark.id, x: mark.x, y: mark.y, px: e.clientX, py: e.clientY, w: rect.width, h: rect.height };
      beginEdit('mark-drag');
      try { if (e.pointerId != null) node.setPointerCapture(e.pointerId); } catch (_) {}
      syncMarks();
      e.preventDefault();
    });
    markLayer.addEventListener('pointermove', /** Handle pointermove for markLayer; run patchMark and clampNum. */ function (e) {
      if (!drag) return;
      patchMark(drag.id, {
        x: clampNum(drag.x + (e.clientX - drag.px) / drag.w, 0, 0.92, drag.x),
        y: clampNum(drag.y + (e.clientY - drag.py) / drag.h, 0, 0.92, drag.y),
      });
      syncMarks();
      scheduleSave();
    });
    /** End mark drag. */
    function endMarkDrag() {
      if (!drag) return;
      drag = null;
      endEdit('mark-drag');
    }
    markLayer.addEventListener('pointerup', endMarkDrag);
    markLayer.addEventListener('pointercancel', endMarkDrag);
  }

  document.getElementById('btn-apply-pending').addEventListener('click', /** Handle click for document.getElementById; run normalizeCrop and isVideo. */ async function () {
    if (!doc || !doc.src) return;
    if (!normalizeCrop(doc.crop) && (isVideo() || !doc.background)) return;
    const applyBtn = this;
    if (window.moreLoad) moreLoad.action(applyBtn, true, 'Applying…');
    try {
      el.status.textContent = 'Applying…';
      if (isVideo()) {
        const blob = await exportVideoBlob({ bakeLooks: false });
        const asset = await uploadBlob(blob, (fileName || 'clip').replace(/[^\w\-]+/g, '-') + '.webm');
        pushHistory();
        doc.src = asset.url;
        doc.assetId = asset.id || '';
        doc.media = 'video';
        doc.crop = null;
        doc.video = { trimIn: 0, trimOut: null, volume: 1, speed: 1 };
        if (el.video) el.video.dataset.src = '';
        render();
        scheduleSave();
        el.status.textContent = 'Applied to the clip';
        return;
      }
      const mime = (doc.background || (doc.spots && doc.spots.length)) ? 'image/png' : 'image/jpeg';
      const src = await sourceForBake();
      const asset = await uploadDataUrl(src, mime === 'image/png' ? 'edit.png' : 'edit.jpg');
      pushHistory();
      clearBgPreview();
      clearSpotPreview();
      doc.src = asset.url;
      doc.assetId = asset.id || '';
      doc.media = 'image';
      doc.crop = null;
      doc.background = null;
      doc.spots = [];
      if (el.canvas) el.canvas.dataset.shown = '';
      render();
      scheduleSave();
      mountRecentAssets();
      el.status.textContent = 'Applied to the picture';
    } catch (e) {
      el.status.textContent = e.message || 'Apply failed';
    } finally {
      if (window.moreLoad) moreLoad.action(applyBtn, false);
    }
  });

  /** Close menus. */
  function closeMenus() {
    document.querySelectorAll('.topbar .menu').forEach(/** Update menu.hidden from document.querySelectorAll. */ function (menu) {
      menu.hidden = true;
      const btn = document.querySelector('[aria-controls="' + menu.id + '"]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  /** Bind menu. */
  function bindMenu(id) {
    const btn = document.getElementById(id);
    if (!btn) return;
    const menu = document.getElementById(btn.getAttribute('aria-controls'));
    if (!menu) return;
    btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and closeMenus. */ function (e) {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeMenus();
      menu.hidden = !willOpen;
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    menu.addEventListener('click', /** Handle click for menu; run e.target.closest and closeMenus. */ function (e) {
      if (e.target && e.target.closest('button')) closeMenus();
    });
  }
  bindMenu('btn-file-menu');
  bindMenu('btn-edit-menu');
  document.addEventListener('click', closeMenus);

  document.getElementById('btn-delete').addEventListener('click', /** Handle click for document.getElementById; run isVideo and MoreDialog.confirm. */ async function () {
    if (!doc || !doc.src) return;
    const label = isVideo() ? 'video' : 'photo';
    const ok = window.MoreDialog
      ? await MoreDialog.confirm('Delete this ' + label + ' from the editor?')
      : false;
    if (!ok) return;
    pushHistory();
    clearBgPreview();
    if (typeof clearSpotPreview === 'function') clearSpotPreview();
    doc.src = '';
    doc.media = 'image';
    doc.assetId = '';
    doc.crop = null;
    doc.background = null;
    doc.mask = null;
    doc.spots = [];
    doc.marks = [];
    selectedMark = null;
    doc.filters = defaultFilters();
    doc.video = null;
    if (el.canvas) el.canvas.dataset.shown = '';
    if (el.video) el.video.dataset.src = '';
    render();
    scheduleSave();
    el.status.textContent = 'Deleted';
  });

  document.getElementById('btn-upload').addEventListener('click', /** Handle click for document.getElementById; run el.upload.click. */ function () { el.upload.click(); });
  const libraryBtn = document.getElementById('btn-library');
  if (libraryBtn) {
    libraryBtn.addEventListener('click', /** Handle click for libraryBtn; run MoreLibrary.open. */ function () {
      if (!window.MoreLibrary || !doc) return;
      MoreLibrary.open({
        onPick: /** Handle pick. */ async function (item) {
          el.status.textContent = 'Adding from library…';
          const file = await MoreLibrary.toFile(item);
          const asset = await upload(file);
          assignOpened(asset, isVideoFile(file) ? 'video' : 'image');
          if (typeof mountRecentAssets === 'function') mountRecentAssets();
        },
      });
    });
  }
  el.upload.addEventListener('change', /** Handle change for el.upload; run document.getElementById and moreLoad.action. */ async function () {
    const f = el.upload.files && el.upload.files[0];
    el.upload.value = '';
    if (!f) return;
    const upBtn = document.getElementById('btn-upload');
    if (window.moreLoad) moreLoad.action(upBtn, true, 'Uploading…');
    try {
      el.status.textContent = 'Uploading…';
      const asset = await upload(f);
      assignOpened(asset, isVideoFile(f) ? 'video' : 'image');
      mountRecentAssets();
    } catch (e) {
      el.status.textContent = window.moreLoad ? moreLoad.say(e.message || 'Upload failed') : e.message;
    } finally {
      if (window.moreLoad) moreLoad.action(upBtn, false);
    }
  });

  /** Save blob. */
  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ function () { URL.revokeObjectURL(url); }, 4000);
  }

  /** Export still size. Returns blob. */
  async function exportStillSize(size) {
    const src = await sourceForBake();
    const mime = (doc.background || (doc.spots && doc.spots.length)) ? 'image/png' : 'image/jpeg';
    const baked = await moreImageOps.bakePixels(src, Object.assign({}, doc.filters || {}, { mask: normalizeMask(doc.mask) }), mime);
    if (!baked) throw new Error('Export failed');
    const url = URL.createObjectURL(baked);
    const img = await moreImageOps.loadImage(url);
    URL.revokeObjectURL(url);
    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    let outW;
    let outH;
    let rect;
    if (size.ratio) {
      rect = coverRect(sw, sh, size.ratio);
      outW = evenPx(size.width);
      outH = evenPx(size.height);
    } else {
      const fit = size.longEdge / Math.max(sw, sh);
      outW = evenPx(sw * fit);
      outH = evenPx(sh * fit);
      rect = { x: 0, y: 0, w: sw, h: sh };
    }
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    canvas.getContext('2d').drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, outW, outH);
    const blob = await new Promise(/** Connect completion and rejection for the export still size promise. */ function (resolve) { canvas.toBlob(resolve, mime, 0.92); });
    if (!blob) throw new Error('Export failed');
    return blob;
  }

  let exportSignal = null;

  /** Compute run ship. */
  async function runShip(keys) {
    if (!doc || !doc.src || exportSignal) return;
    const signal = { cancelled: false };
    exportSignal = signal;
    const cancelBtn = document.getElementById('btn-export-cancel');
    if (cancelBtn) cancelBtn.hidden = false;
    const stem = (fileName || 'photo').replace(/[^\w\-]+/g, '-');
    try {
      for (let i = 0; i < keys.length; i++) {
        if (signal.cancelled) throw new Error('cancelled');
        const size = SHIP_SIZES[keys[i]];
        const label = size.label.toLowerCase() + (keys.length > 1 ? ' ' + (i + 1) + '/' + keys.length : '');
        let blob;
        if (isVideo()) {
          blob = await exportVideoBlob({
            size: size,
            signal: signal,
            onProgress: /** Handle progress. */ function (frac) {
              el.status.textContent = 'Exporting ' + label + ' · ' + Math.round(frac * 100) + '%';
            },
          });
        } else {
          el.status.textContent = 'Exporting ' + label + '…';
          blob = await exportStillSize(size);
        }
        if (signal.cancelled) throw new Error('cancelled');
        const ext = blob.type.indexOf('png') >= 0 ? '.png' : (blob.type.indexOf('video') >= 0 ? '.webm' : '.jpg');
        saveBlob(blob, stem + '-' + size.name + ext);
      }
      el.status.textContent = keys.length > 1 ? 'Downloaded social and print' : 'Downloaded';
    } catch (e) {
      el.status.textContent = e && e.message === 'cancelled' ? 'Export cancelled' : ((e && e.message) || 'Download failed');
    } finally {
      exportSignal = null;
      if (cancelBtn) cancelBtn.hidden = true;
    }
  }

  /** Check preview frame. Returns delta. */
  function checkPreviewFrame() {
    const view = document.getElementById('video-view');
    const video = el.video;
    if (!(isVideo() && view && video && video.videoWidth && view.width > 2)) {
      el.status.textContent = 'Preview matches the stage';
      return 0;
    }
    let stage;
    try {
      stage = view.getContext('2d').getImageData(Math.floor(view.width / 2), Math.floor(view.height / 2), 1, 1).data;
    } catch (err) {
      el.status.textContent = 'Preview check needs the stage frame';
      return -1;
    }
    const sample = document.createElement('canvas');
    sample.width = 16;
    sample.height = 16;
    const ctx = sample.getContext('2d');
    ctx.filter = playbackFilterCss(stageFilters());
    ctx.drawImage(video, Math.max(0, video.videoWidth / 2 - 8), Math.max(0, video.videoHeight / 2 - 8), 16, 16, 0, 0, 16, 16);
    const prev = ctx.getImageData(8, 8, 1, 1).data;
    let delta = 0;
    for (let i = 0; i < 3; i++) delta += Math.abs(stage[i] - prev[i]);
    el.status.textContent = delta < 48 ? 'Preview matches the stage' : 'Preview is off from the stage';
    return delta;
  }

  /** Download current. */
  async function downloadCurrent(flat) {
    if (!doc.src) return;
    try {
      el.status.textContent = flat ? 'Preparing a flat file…' : 'Preparing download…';
      if (isVideo() || motionActive()) {
        const blob = isVideo()
          ? await exportVideoBlob(flat ? { flat: true } : undefined)
          : await exportStillMotionBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName.replace(/[^\w\-]+/g, '-') + '.webm';
        a.click();
        setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ function () { URL.revokeObjectURL(url); }, 4000);
      } else {
        const asset = await bakeAndUpload(flat ? { flat: true } : {});
        const a = document.createElement('a');
        a.href = asset.url;
        a.download = fileName.replace(/[^\w\-]+/g, '-') + (doc.background ? '.png' : '.jpg');
        a.click();
      }
      el.status.textContent = flat ? 'Flat file downloaded' : 'Downloaded';
    } catch (e) {
      el.status.textContent = e.message || 'Download failed';
    }
  }
  document.getElementById('btn-download').addEventListener('click', /** Handle click for document.getElementById; run downloadCurrent. */ function () { downloadCurrent(false); });
  const flatBtn = document.getElementById('btn-download-flat');
  if (flatBtn) flatBtn.addEventListener('click', /** Handle click for flatBtn; run downloadCurrent. */ function () { downloadCurrent(true); });
  const shipWeb = document.getElementById('btn-ship-web');
  const shipSocial = document.getElementById('btn-ship-social');
  const shipPrint = document.getElementById('btn-ship-print');
  const shipPair = document.getElementById('btn-ship-pair');
  if (shipWeb) shipWeb.addEventListener('click', /** Handle click for shipWeb; run runShip. */ function () { runShip(['web']); });
  if (shipSocial) shipSocial.addEventListener('click', /** Handle click for shipSocial; run runShip. */ function () { runShip(['social']); });
  if (shipPrint) shipPrint.addEventListener('click', /** Handle click for shipPrint; run runShip. */ function () { runShip(['print']); });
  if (shipPair) shipPair.addEventListener('click', /** Handle click for shipPair; run runShip. */ function () { runShip(['social', 'print']); });
  const exportCancel = document.getElementById('btn-export-cancel');
  if (exportCancel) {
    exportCancel.addEventListener('click', /** Handle click for exportCancel; update exportSignal.cancelled. */ function () {
      if (exportSignal) exportSignal.cancelled = true;
    });
  }
  const frameCheck = document.getElementById('btn-frame-check');
  if (frameCheck) frameCheck.addEventListener('click', checkPreviewFrame);

  document.getElementById('btn-save-library').addEventListener('click', /** Handle click for document.getElementById; run moreLoad.action and isVideo. */ async function () {
    if (!doc.src) { el.status.textContent = 'Upload an image first'; return; }
    const libBtn = this;
    if (window.moreLoad) moreLoad.action(libBtn, true, 'Saving…');
    try {
      el.status.textContent = 'Saving to library…';
      const asset = isVideo()
        ? await uploadBlob(await exportVideoBlob(), (fileName || 'clip').replace(/[^\w\-]+/g, '-') + '.webm')
        : await bakeAndUpload();
      pushHistory();
      clearBgPreview();
      doc.src = asset.url;
      if (isVideo()) {
        doc.media = 'video';
        doc.video = { trimIn: 0, trimOut: null, volume: 1, speed: 1 };
        if (el.video) el.video.dataset.src = '';
      }
      if (asset.id) doc.assetId = asset.id;
      doc.crop = null;
      doc.background = null;
      doc.filters = defaultFilters();
      if (el.canvas) el.canvas.dataset.shown = '';
      render();
      scheduleSave();
      mountRecentAssets();
      el.status.textContent = 'Saved to Library assets';
    } catch (e) {
      el.status.textContent = window.moreLoad
        ? moreLoad.say(e.message || 'Save to library failed')
        : (e.message || 'Save to library failed');
    } finally {
      if (window.moreLoad) moreLoad.action(libBtn, false);
    }
  });

  const selectArea = document.getElementById('btn-select-area');
  if (selectArea) selectArea.addEventListener('click', /** Handle click for selectArea; run isVideo and sourceForBake. */ async function () {
    if (!doc || !doc.src || isVideo()) { el.status.textContent = 'Open a still photo to select an area'; return; }
    selectArea.disabled = true;
    let previewUrl = '';
    try {
      const source = await sourceForBake(true);
      const blob = await moreImageOps.bakePixels(source, Object.assign({}, doc.filters || {}, { _png: true, mask: normalizeMask(doc.mask) }), 'image/png');
      previewUrl = URL.createObjectURL(blob);
      await PhotoLabSelection.open({
        src: previewUrl,
        onApply: /** Handle apply. */ async function (editedBlob) {
          const asset = await uploadBlob(editedBlob, 'selected-area.png');
          pushHistory();
          clearBgPreview();
          doc.src = asset.url;
          doc.assetId = asset.id || '';
          doc.filters = defaultFilters();
          doc.crop = null;
          doc.mask = null;
          doc.background = null;
          doc.spots = [];
          if (el.canvas) el.canvas.dataset.shown = '';
          render();
          scheduleSave();
        },
      });
    } catch (error) {
      el.status.textContent = error.message || 'Could not open area selection';
    } finally {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      selectArea.disabled = false;
    }
  });

  if (el.btnReturn) {
    el.btnReturn.addEventListener('click', /** Handle click for el.btnReturn; run save. May navigate the current page. */ async function () {
      if (!returnCtx || !returnCtx.returnHref) return;
      if (!doc.src) { el.status.textContent = 'Upload an image first'; return; }
      try {
        await save();
        const asClip = isVideo() || motionActive();
        el.status.textContent = asClip ? 'Sending the clip back…' : 'Sending the picture back…';
        let posterUrl = '';
        let frameW = 0;
        let frameH = 0;
        if (isVideo() && el.video && el.video.videoWidth) {
          try {
            const clip = ensureVideo();
            await seekVideo(el.video, Math.max(0, clip.trimIn || 0));
            const frame = paintReturnFrame();
            frameW = frame.width;
            frameH = frame.height;
            const poster = await uploadDataUrl(frame.toDataURL('image/jpeg', 0.92), 'poster.jpg');
            posterUrl = (poster && poster.url) || '';
          } catch (_) {}
        }
        const asset = isVideo()
          ? await uploadBlob(await exportVideoBlob(), (fileName || 'clip').replace(/[^\w\-]+/g, '-') + '.webm')
          : motionActive()
            ? await uploadBlob(await exportStillMotionBlob(), (fileName || 'clip').replace(/[^\w\-]+/g, '-') + '.webm')
            : await bakeAndUpload({ png: true });
        if (!frameW && asset && asset.url && window.moreImageOps && moreImageOps.loadImage
          && !/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(asset.url)) {
          try {
            const img = await moreImageOps.loadImage(asset.url);
            frameW = img.naturalWidth || img.width || 0;
            frameH = img.naturalHeight || img.height || 0;
          } catch (_) {}
        }
        if (window.PhotoLabHandoff) {
          const result = PhotoLabHandoff.writeResult(asset, {
            marks: normalizeMarks(doc.marks),
            poster: posterUrl,
            width: frameW,
            height: frameH,
          });
          if (embeddedMessage('more:photolab-apply', result)) return;
        }
        location.href = returnCtx.returnHref;
      } catch (e) {
        el.status.textContent = e.message || 'Return failed';
      }
    });
  }

  if (el.video) {
    el.video.addEventListener('loadedmetadata', /** Handle loadedmetadata for el.video; run ensureVideo and syncVideoChrome. */ function () {
      const v = ensureVideo();
      if (v.trimOut == null || v.trimOut > el.video.duration) v.trimOut = el.video.duration;
      if ((v.trimIn || 0) > 0) el.video.currentTime = v.trimIn;
      syncVideoChrome();
      if (viewCrop()) layoutCrop();
      else fitStage();
      if (doc && doc.background && isVideo()) {
        cutoutSource = captureVideoFrame();
        cutoutGen += 1;
        ensureBgPreview().then(/** Continue the photolab workflow after completion. */ function () { render(); }).catch(/** Ignore this rejected optional operation. */ function () {});
      }
    });
    el.video.addEventListener('timeupdate', /** Handle timeupdate for el.video; run ensureVideo and el.video.pause. */ function () {
      const v = ensureVideo();
      const end = v.trimOut == null ? el.video.duration : v.trimOut;
      if (!el.video.paused) {
        if (el.video.currentTime < (v.trimIn || 0) - 0.05) el.video.currentTime = v.trimIn || 0;
        if (end && el.video.currentTime >= end) {
          el.video.pause();
          el.video.currentTime = Math.max(v.trimIn || 0, end - 0.01);
        }
      }
      syncVideoChrome();
      syncMotionLook();
      if (!exporting) driveMotionPlayback();
    });
    el.video.addEventListener('play', /** Handle play for el.video; run resetMotionLatches and applyPlaybackRate. */ function () {
      if ((el.video.currentTime || 0) < 0.08 && !exporting) resetMotionLatches();
      applyPlaybackRate();
      syncVideoChrome();
      scheduleAudible();
      syncMotionLook();
    });
    el.video.addEventListener('pause', /** Handle pause for el.video; run syncVideoChrome and holdAudible. */ function () {
      syncVideoChrome();
      holdAudible();
    });
    el.video.addEventListener('seeked', /** Handle seeked for el.video; run el.frame.classList.contains and paintVideoView. */ function () {
      if (el.frame && el.frame.classList.contains('is-graded')) paintVideoView();
      syncVideoChrome();
      if (el.video.paused) holdAudible();
      else scheduleAudible();
    });
  }

  (/** Bind timeline. */ function bindTimeline() {
    const bar = document.getElementById('timeline');
    if (!bar) return;
    let drag = null;
    /** Compute at. Returns the result of Math.max. */
    function at(clientX) {
      const rect = bar.getBoundingClientRect();
      const dur = timelineDuration();
      if (!rect.width || !dur) return 0;
      return Math.max(0, Math.min(dur, ((clientX - rect.left) / rect.width) * dur));
    }
    bar.addEventListener('pointerdown', /** Handle pointerdown for bar; run isVideo and e.target.closest. */ function (e) {
      if (!isVideo()) return;
      const handle = e.target.closest && e.target.closest('#tl-in, #tl-out');
      if (handle) {
        drag = handle.id === 'tl-in' ? 'in' : 'out';
        beginEdit('trim');
        try { if (e.pointerId != null) handle.setPointerCapture(e.pointerId); } catch (_) {}
        e.preventDefault();
        return;
      }
      if (e.target.closest && e.target.closest('button')) return;
      const v = ensureVideo();
      const t = at(e.clientX);
      if (v.split != null) {
        const from = v.splitFrom == null ? 0 : v.splitFrom;
        const to = v.splitTo == null ? timelineDuration() : v.splitTo;
        pushHistory();
        if (t < v.split) { v.trimIn = from; v.trimOut = v.split; }
        else { v.trimIn = v.split; v.trimOut = to; }
      }
      el.video.currentTime = t;
      syncVideoChrome();
    });
    bar.addEventListener('pointermove', /** Handle pointermove for bar; run isVideo and ensureVideo. */ function (e) {
      if (!drag || !isVideo()) return;
      const v = ensureVideo();
      const t = at(e.clientX);
      const dur = timelineDuration();
      const gap = Math.min(0.08, dur / 5);
      if (drag === 'in') {
        const out = v.trimOut == null ? dur : v.trimOut;
        v.trimIn = Math.max(0, Math.min(t, out - gap));
      } else {
        v.trimOut = Math.max((v.trimIn || 0) + gap, Math.min(dur, t));
      }
      layoutTimeline();
      scheduleSave();
    });
    /** End trim. */
    function endTrim() {
      if (!drag) return;
      drag = null;
      endEdit('trim');
      syncVideoChrome();
    }
    bar.addEventListener('pointerup', endTrim);
    bar.addEventListener('pointercancel', endTrim);
  })();

  const splitBtn = document.getElementById('btn-split');
  if (splitBtn) {
    splitBtn.addEventListener('click', /** Handle click for splitBtn; run isVideo and ensureVideo. */ function () {
      if (!isVideo() || !el.video) return;
      const v = ensureVideo();
      if (v.split != null) return;
      const dur = timelineDuration();
      if (!dur) return;
      const at = el.video.currentTime;
      const t = Math.max(0.05, Math.min(dur - 0.05, at == null || !isFinite(at) ? dur / 2 : at));
      pushHistory();
      v.splitFrom = v.trimIn || 0;
      v.splitTo = v.trimOut == null ? dur : v.trimOut;
      v.split = t;
      v.trimOut = t;
      syncVideoChrome();
      scheduleSave();
      el.status.textContent = 'Split once. Click a side of the strip to keep it.';
    });
  }
  const liftBtn = document.getElementById('btn-lift');
  if (liftBtn) {
    liftBtn.addEventListener('click', /** Handle click for liftBtn; run isVideo and moreLoad.action. */ async function () {
      if (!isVideo() || !el.video || !el.video.videoWidth) {
        el.status.textContent = 'Wait for the clip to load';
        return;
      }
      if (window.moreLoad) moreLoad.action(liftBtn, true, 'Lifting…');
      try {
        el.video.pause();
        const asset = await uploadDataUrl(gradedFrameDataUrl(), 'frame.jpg');
        pushHistory();
        clearBgPreview();
        doc.src = asset.url;
        doc.assetId = asset.id || '';
        doc.media = 'image';
        doc.video = null;
        doc.crop = null;
        doc.background = null;
        if (el.video) {
          el.video.pause();
          el.video.removeAttribute('src');
          el.video.dataset.src = '';
        }
        if (el.canvas) el.canvas.dataset.shown = '';
        stripKey = '';
        render();
        scheduleSave();
        el.status.textContent = 'Frame opened as a photo';
      } catch (err) {
        el.status.textContent = err.message || 'Could not lift the frame';
      } finally {
        if (window.moreLoad) moreLoad.action(liftBtn, false);
      }
    });
  }

  document.getElementById('btn-play').addEventListener('click', /** Handle click for document.getElementById; run isVideo and ensureVideo. */ function () {
    if (!isVideo() || !el.video) return;
    const node = el.video;
    const v = ensureVideo();
    if (!node.paused) { node.pause(); return; }
    const end = v.trimOut == null ? node.duration : v.trimOut;
    if (node.currentTime < (v.trimIn || 0) || (end && node.currentTime >= end - 0.05)) {
      const onSeek = /** Handle seek. */ function () {
        node.removeEventListener('seeked', onSeek);
        node.play();
      };
      node.addEventListener('seeked', onSeek);
      node.currentTime = v.trimIn || 0;
      return;
    }
    node.play();
  });
  document.getElementById('btn-trim-in').addEventListener('click', /** Handle click for document.getElementById; run isVideo and pushHistory. */ function () {
    if (!isVideo()) return;
    pushHistory();
    const v = ensureVideo();
    v.trimIn = el.video.currentTime || 0;
    if (v.trimOut != null && v.trimOut <= v.trimIn) v.trimOut = null;
    syncVideoChrome();
    scheduleSave();
  });
  document.getElementById('btn-trim-out').addEventListener('click', /** Handle click for document.getElementById; run isVideo and pushHistory. */ function () {
    if (!isVideo()) return;
    pushHistory();
    const v = ensureVideo();
    v.trimOut = el.video.currentTime || 0;
    if (v.trimOut <= (v.trimIn || 0)) v.trimIn = 0;
    syncVideoChrome();
    scheduleSave();
  });
  document.getElementById('sl-time').addEventListener('input', /** Handle input for document.getElementById; run isVideo and parseFloat. */ function () {
    if (!isVideo() || !el.video) return;
    el.video.currentTime = parseFloat(this.value) || 0;
    if (el.frame && el.frame.classList.contains('is-graded')) paintVideoView();
    syncVideoChrome();
  });
  document.getElementById('sl-volume').addEventListener('pointerdown', /** Handle pointerdown for document.getElementById; run beginEdit. */ function () { beginEdit('volume'); });
  document.getElementById('sl-volume').addEventListener('input', /** Handle input for document.getElementById; run isVideo and beginEdit. */ function () {
    if (!isVideo()) return;
    if (openEdit !== 'volume') beginEdit('volume');
    const v = ensureVideo();
    v.volume = (parseFloat(this.value) || 0) / 100;
    const lab = document.getElementById('val-volume');
    if (lab) lab.textContent = this.value;
    applyLiveVolume();
    if (el.video && !el.video.paused) scheduleAudible();
    else holdAudible();
    scheduleSave();
  });
  document.getElementById('sl-volume').addEventListener('change', /** Handle change for document.getElementById; run endEdit. */ function () { endEdit('volume'); });
  document.getElementById('sl-volume').addEventListener('pointerup', /** Handle pointerup for document.getElementById; run endEdit. */ function () { endEdit('volume'); });
  document.getElementById('sl-volume').addEventListener('keyup', /** Handle keyup for document.getElementById; run endEdit. */ function () { endEdit('volume'); });
  /** Bind sound slider. */
  function bindSoundSlider(id, key, labelId) {
    const node = document.getElementById(id);
    if (!node) return;
    node.addEventListener('pointerdown', /** Handle pointerdown for node; run beginEdit. */ function () { beginEdit(key); });
    node.addEventListener('input', /** Handle input for node; run isVideo and beginEdit. */ function () {
      if (!isVideo()) return;
      if (openEdit !== key) beginEdit(key);
      const v = ensureVideo();
      v[key] = parseFloat(node.value) || 0;
      const lab = document.getElementById(labelId);
      if (lab) {
        if (key === 'fadeIn' || key === 'fadeOut') lab.textContent = (Math.round(v[key] * 10) / 10) + 's';
        else lab.textContent = (v.muteOut > v.muteIn + 0.01) ? fmtTime(v[key] || 0) : 'off';
      }
      layoutTimeline();
      if (el.video && !el.video.paused) scheduleAudible();
      else holdAudible();
      scheduleSave();
    });
    node.addEventListener('change', /** Handle change for node; run endEdit. */ function () { endEdit(key); });
    node.addEventListener('pointerup', /** Handle pointerup for node; run endEdit. */ function () { endEdit(key); });
    node.addEventListener('keyup', /** Handle keyup for node; run endEdit. */ function () { endEdit(key); });
  }
  bindSoundSlider('sl-fade-in', 'fadeIn', 'val-fade-in');
  bindSoundSlider('sl-fade-out', 'fadeOut', 'val-fade-out');
  bindSoundSlider('sl-mute-in', 'muteIn', 'val-mute-in');
  bindSoundSlider('sl-mute-out', 'muteOut', 'val-mute-out');
  const motionRoot = document.getElementById('motion-tools');
  if (motionRoot) {
    motionRoot.addEventListener('click', /** Handle click for motionRoot; run e.target.closest and pushHistory. */ function (e) {
      if (!doc || !doc.src) return;
      const kindBtn = e.target.closest && e.target.closest('[data-mot]');
      const dirBtn = e.target.closest && e.target.closest('[data-dir]');
      if (!kindBtn && !dirBtn) return;
      pushHistory();
      const m = normalizeMotion(doc.motion);
      if (kindBtn) m.kind = kindBtn.getAttribute('data-mot');
      if (dirBtn) {
        m.dir = dirBtn.getAttribute('data-dir');
        m.kind = 'pan';
      }
      doc.motion = m;
      render();
      scheduleSave();
    });
  }
  /** Bind motion slider. */
  function bindMotionSlider(id, key) {
    const node = document.getElementById(id);
    if (!node) return;
    node.addEventListener('pointerdown', /** Handle pointerdown for node; run beginEdit. */ function () { beginEdit('motion-' + key); });
    node.addEventListener('input', /** Handle input for node; run beginEdit and normalizeMotion. */ function () {
      if (!doc || !doc.src) return;
      if (openEdit !== 'motion-' + key) beginEdit('motion-' + key);
      const m = normalizeMotion(doc.motion);
      m[key] = parseFloat(node.value) || 0;
      doc.motion = m;
      syncMotionControls();
      syncMotionLook();
      applyPlaybackRate();
      scheduleSave();
    });
    node.addEventListener('change', /** Handle change for node; run endEdit. */ function () { endEdit('motion-' + key); });
    node.addEventListener('pointerup', /** Handle pointerup for node; run endEdit. */ function () { endEdit('motion-' + key); });
  }
  bindMotionSlider('sl-motion', 'amount');
  bindMotionSlider('sl-span-from', 'spanFrom');
  bindMotionSlider('sl-span-to', 'spanTo');
  bindMotionSlider('sl-hold', 'holdFor');
  bindMotionSlider('sl-rev-from', 'reverseFrom');
  bindMotionSlider('sl-rev-to', 'reverseTo');
  const spanRate = document.getElementById('sl-span-rate');
  if (spanRate) {
    spanRate.addEventListener('change', /** Handle change for spanRate; run isVideo and pushHistory. */ function () {
      if (!isVideo()) return;
      pushHistory();
      const m = normalizeMotion(doc.motion);
      m.spanRate = parseFloat(spanRate.value) || 2;
      doc.motion = m;
      applyPlaybackRate();
      scheduleSave();
    });
  }
  const holdBtn = document.getElementById('btn-hold');
  if (holdBtn) {
    holdBtn.addEventListener('click', /** Handle click for holdBtn; run isVideo and pushHistory. */ function () {
      if (!isVideo() || !el.video) return;
      pushHistory();
      const m = normalizeMotion(doc.motion);
      m.holdAt = el.video.currentTime || 0;
      if (m.holdFor < 0.1) m.holdFor = 0.4;
      doc.motion = m;
      syncMotionControls();
      scheduleSave();
      el.status.textContent = 'Holding ' + fmtTime(m.holdAt) + ' for ' + m.holdFor + 's';
    });
  }
  const playMove = document.getElementById('btn-motion-play');
  if (playMove) {
    playMove.addEventListener('click', /** Handle click for playMove; run isVideo and performance.now. */ function () {
      if (!doc || !doc.src || isVideo()) return;
      const t0 = performance.now();
      /** Compute frame. */
      function frame(now) {
        motionClock = Math.min(PHOTO_MOTION_LEN, (now - t0) / 1000);
        syncMotionLook();
        if (motionClock < PHOTO_MOTION_LEN) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  document.getElementById('sl-speed').addEventListener('change', /** Handle change for document.getElementById; run isVideo and pushHistory. */ function () {
    if (!isVideo()) return;
    pushHistory();
    const v = ensureVideo();
    v.speed = parseFloat(this.value) || 1;
    if (el.video) el.video.playbackRate = v.speed;
    if (el.video && !el.video.paused) scheduleAudible();
    scheduleSave();
  });

  /** Close stage menu. */
  function closeStageMenu() {
    const menu = document.getElementById('stage-menu');
    if (menu) menu.hidden = true;
  }

  /** Open stage menu. */
  function openStageMenu(x, y) {
    const menu = document.getElementById('stage-menu');
    if (!menu || !doc || !doc.src) return;
    const video = isVideo();
    const items = [];
    /** Add label and id. */
    function add(label, id) {
      const target = document.getElementById(id);
      items.push({ label: label, id: id, disabled: !!(target && target.disabled) });
    }
    /** Compute sep. */
    function sep() { items.push({ sep: true }); }
    if (video) {
      const playing = el.video && !el.video.paused;
      add(playing ? 'Pause' : 'Play', 'btn-play');
      add('Set in', 'btn-trim-in');
      add('Set out', 'btn-trim-out');
      add('Split', 'btn-split');
      add('Lift frame', 'btn-lift');
      sep();
    }
    add('Crop', 'btn-crop');
    add('Rotate 90°', 'btn-rotate');
    add('Flip horizontal', 'btn-flip-h');
    sep();
    add('Copy grade', 'btn-copy-grade');
    add('Paste grade', 'btn-paste-grade');
    sep();
    add('Undo', 'btn-undo');
    add('Redo', 'btn-redo');
    add('Reset adjustments', 'btn-reset');
    menu.innerHTML = '';
    items.forEach(/** Update rule.className, btn.type, btn.textContent from items. */ function (item) {
      if (item.sep) {
        const rule = document.createElement('div');
        rule.className = 'sep';
        menu.appendChild(rule);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.label;
      btn.disabled = item.disabled;
      btn.addEventListener('click', /** Handle click for btn; run ev.stopPropagation and closeStageMenu. */ function (ev) {
        ev.stopPropagation();
        closeStageMenu();
        const target = document.getElementById(item.id);
        if (target && !target.disabled) target.click();
      });
      menu.appendChild(btn);
    });
    menu.hidden = false;
    menu.style.left = '0px';
    menu.style.top = '0px';
    const rect = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  const stageHit = document.getElementById('canvas-wrap');
  if (stageHit) {
    stageHit.addEventListener('contextmenu', /** Handle contextmenu for stageHit; run document.getElementById and frame.classList.contains. */ function (e) {
      const frame = document.getElementById('stage-frame');
      if (!frame || !frame.classList.contains('is-on') || !frame.contains(e.target)) return;
      e.preventDefault();
      openStageMenu(e.clientX, e.clientY);
    });
  }
  const stageMenu = document.getElementById('stage-menu');
  if (stageMenu) stageMenu.addEventListener('contextmenu', /** Handle contextmenu for stageMenu; run e.preventDefault. */ function (e) { e.preventDefault(); });
  document.addEventListener('click', /** Handle click for document; run e.target.closest and closeStageMenu. */ function (e) {
    if (e.target && e.target.closest && e.target.closest('#stage-menu')) return;
    closeStageMenu();
  });
  document.addEventListener('keydown', /** Handle keydown for document; run closeStageMenu. */ function (e) {
    if (e.key === 'Escape') closeStageMenu();
  });

  document.getElementById('btn-undo').addEventListener('click', undo);
  document.getElementById('btn-redo').addEventListener('click', redo);
  document.addEventListener('keydown', /** Handle keydown for document; run paintStage and isVideo. */ function (e) {
    const tag = e.target && e.target.tagName;
    const type = e.target && e.target.type;
    if ((tag === 'INPUT' && type !== 'range') || tag === 'TEXTAREA') {
      if (e.key !== '\\') return;
    }
    if (e.key === '\\' && !e.repeat) {
      comparing = true;
      paintStage();
      return;
    }
    if ((tag === 'INPUT' && type !== 'range') || tag === 'TEXTAREA') return;
    if (!(e.ctrlKey || e.metaKey) && isVideo() && el.video && !e.altKey) {
      const key = (e.key || '').toLowerCase();
      if (key === ' ' || key === 'k') {
        e.preventDefault();
        const play = document.getElementById('btn-play');
        if (play) play.click();
      } else if (key === 'j' || key === 'l') {
        e.preventDefault();
        const node = el.video;
        const dur = timelineDuration();
        const step = Math.max(0.04, Math.min(0.5, (dur || 1) / 12));
        const next = (node.currentTime || 0) + (key === 'j' ? -step : step);
        node.currentTime = Math.max(0, Math.min(dur || next, next));
      } else if (key === 'i' || key === 'o') {
        e.preventDefault();
        const trim = document.getElementById(key === 'i' ? 'btn-trim-in' : 'btn-trim-out');
        if (trim) trim.click();
      }
    }
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = (e.key || '').toLowerCase();
    if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });
  document.addEventListener('keyup', /** Handle keyup for document; run endCompare. */ function (e) {
    if (e.key === '\\') endCompare();
  });
  if (el.canvas) el.canvas.addEventListener('load', /** Handle load for el.canvas; run viewCrop and layoutCrop. */ function () {
    if (viewCrop()) layoutCrop();
    else fitStage();
  });
  window.addEventListener('resize', /** Handle resize for window; run viewCrop and layoutCrop. */ function () {
    if (viewCrop()) layoutCrop();
    else fitStage();
  });

  document.getElementById('btn-back').addEventListener('click', /** Handle click for document.getElementById; run embeddedMessage. May navigate the current page. */ function () {
    if (embeddedMessage('more:photolab-cancel')) return;
    if (returnCtx && returnCtx.returnHref) {
      location.href = returnCtx.returnHref;
      return;
    }
    location.href = 'dashboard.html#photolab';
  });

  el.title.addEventListener('input', /** Handle input for el.title; run scheduleSave. */ function () {
    fileName = el.title.value.trim() || 'Untitled photo';
    scheduleSave();
  });

  /** Open photo. Updates browser storage and may navigate the current page. */
  async function openPhoto() {
    const hash = parseHash();
    const handoff = window.PhotoLabHandoff && PhotoLabHandoff.read();
    if (handoff && handoff.photoFile && hash.file === handoff.photoFile && handoff.returnHref) {
      returnCtx = handoff;
    } else if (hash.return === 'writer' && hash.writerFile && hash.figureId) {
      returnCtx = {
        returnTo: 'writer',
        returnFile: hash.writerFile,
        returnTarget: hash.figureId,
        returnHref: 'writer.html#file=' + encodeURIComponent(hash.writerFile),
      };
    }
    applyReturnUi();
    if (isEmbedded && el.btnReturn) el.btnReturn.textContent = 'Apply to layout';
    mountRecentAssets();
    if (!hash.file) { location.href = 'dashboard.html#photolab'; return; }
    if (window.moreLoad) moreLoad.boot(null, 'Opening photo…');
    try {
      await load(hash.file);
      try {
        const pending = sessionStorage.getItem('more_photolab_open');
        if (pending) {
          sessionStorage.removeItem('more_photolab_open');
          const open = JSON.parse(pending);
          if (open && (!open.id || open.id === hash.file) && open.src && doc && !doc.src) {
            doc.src = open.src;
            doc.media = 'image';
            if (open.name && el.title) {
              fileName = String(open.name);
              el.title.value = fileName;
            }
            render();
            scheduleSave();
          }
        }
      } catch (_) { /* ignore pending open */ }
      if (window.moreLoad) moreLoad.done();
    } catch (_) {
      if (window.moreLoad) {
        moreLoad.fail(null, {
          message: moreLoad.say('Couldn’t open this photo'),
          home: 'dashboard.html#photolab',
          retry: openPhoto,
        });
      } else {
        await MoreDialog.alert('Could not open project.');
        location.href = 'dashboard.html#photolab';
      }
    }
  }
  /** Show pane. */
  function showPane(name) {
    document.querySelectorAll('.rail-btn').forEach(/** Apply btn.getAttribute and btn.classList.toggle to this entry. */ function (btn) {
      const on = btn.getAttribute('data-pane') === name;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('.browser .pane').forEach(/** Update pane.hidden from document.querySelectorAll. */ function (pane) {
      pane.hidden = pane.getAttribute('data-pane') !== name;
    });
    const title = document.getElementById('browser-title');
    const current = document.querySelector('.rail-btn.is-on');
    if (title && current) title.textContent = current.getAttribute('data-label') || name;
  }

  /** Show insp. */
  function showInsp(name) {
    document.querySelectorAll('.insp-tab').forEach(/** Apply tab.getAttribute and tab.classList.toggle to this entry. */ function (tab) {
      const on = tab.getAttribute('data-insp') === name;
      tab.classList.toggle('is-on', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.insp-pane').forEach(/** Update pane.hidden from document.querySelectorAll. */ function (pane) {
      pane.hidden = pane.getAttribute('data-insp') !== name;
    });
  }

  document.querySelectorAll('.rail-btn').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
    btn.addEventListener('click', /** Handle click for btn; run showPane and btn.getAttribute. */ function () { showPane(btn.getAttribute('data-pane')); });
  });
  document.querySelectorAll('.insp-tab').forEach(/** Apply tab.addEventListener to this entry. */ function (tab) {
    tab.addEventListener('click', /** Handle click for tab; run showInsp and tab.getAttribute. */ function () { showInsp(tab.getAttribute('data-insp')); });
  });
  showPane('media');
  showInsp('adjust');

  const openProxy = document.getElementById('btn-open-proxy');
  if (openProxy) openProxy.addEventListener('click', /** Handle click for openProxy; run el.upload.click. */ function () {
    if (el.upload) el.upload.click();
  });
  const libProxy = document.getElementById('btn-library-proxy');
  if (libProxy) libProxy.addEventListener('click', /** Handle click for libProxy; run document.getElementById and libraryBtn.click. */ function () {
    const libraryBtn = document.getElementById('btn-library');
    if (libraryBtn) libraryBtn.click();
  });
  [['btn-crop', 'frame'], ['btn-spot', 'local'], ['btn-bg-remove', 'local'], ['btn-add-caption', 'type'], ['btn-add-logo', 'type']].forEach(/** Apply document.getElementById and node.addEventListener to this entry. */ function (pair) {
    const node = document.getElementById(pair[0]);
    if (node) node.addEventListener('click', /** Handle click for node; run showPane. */ function () { showPane(pair[1]); });
  });

  const toolSearch = document.getElementById('tool-search');
  if (toolSearch) toolSearch.addEventListener('input', /** Handle input for toolSearch; run this.value.trim.toLowerCase and document.querySelectorAll. */ function () {
    const q = this.value.trim().toLowerCase();
    document.querySelectorAll('.browser .pane label, .browser .pane .row, .insp-pane label').forEach(/** Apply toLowerCase and node.classList.toggle to this entry. */ function (node) {
      const text = (node.textContent || '').toLowerCase();
      node.classList.toggle('is-filtered-out', !!(q && text.indexOf(q) < 0));
    });
    if (!q) return;
    const currentPane = document.querySelector('.browser .pane:not([hidden])');
    if (!(currentPane && (currentPane.textContent || '').toLowerCase().indexOf(q) >= 0)) {
      const panes = document.querySelectorAll('.browser .pane');
      for (let i = 0; i < panes.length; i++) {
        if ((panes[i].textContent || '').toLowerCase().indexOf(q) >= 0) {
          showPane(panes[i].getAttribute('data-pane'));
          break;
        }
      }
    }
    const currentInsp = document.querySelector('.insp-pane:not([hidden])');
    if (!(currentInsp && (currentInsp.textContent || '').toLowerCase().indexOf(q) >= 0)) {
      const panes = document.querySelectorAll('.insp-pane');
      for (let i = 0; i < panes.length; i++) {
        if (panes[i].classList.contains('clip-only') && !document.body.classList.contains('is-clip')) continue;
        if ((panes[i].textContent || '').toLowerCase().indexOf(q) >= 0) {
          showInsp(panes[i].getAttribute('data-insp'));
          break;
        }
      }
    }
  });

  if (window.moreSpine) moreSpine.init({ tool: 'photolab' });
  fillLookSelect();
  openPhoto();
})();
