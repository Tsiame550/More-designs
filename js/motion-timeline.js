/**
 * motion-timeline.js — Timeline-as-source-of-truth for Design element motion.
 * Presets expand into timelines; legacy motionPreset fields migrate via ensureMotion.
 */
(/** Initialize the motion timeline module in its private scope. */ function (root) {
  'use strict';

  const PROPS = ['opacity', 'x', 'y', 'scale', 'rotate', 'blur'];
  const TRIGGERS = ['load', 'hover', 'click', 'inView'];
  const EASES = {
    ease: 'ease',
    'ease-in': 'ease-in',
    'ease-out': 'ease-out',
    'ease-in-out': 'ease-in-out',
    linear: 'linear',
    smooth: 'cubic-bezier(0.22,1,0.36,1)',
    spring: 'cubic-bezier(0.34,1.2,0.64,1)',
    bouncy: 'cubic-bezier(0.34,1.56,0.64,1)',
    soft: 'cubic-bezier(0.4,0,0.2,1)',
  };

  let _seq = 0;
  /** Compute uid. */
  function uid(prefix) {
    _seq += 1;
    return (prefix || 't') + '-' + Date.now().toString(36) + '-' + _seq;
  }

  /** Compute clamp01. Returns the result of Math.max. */
  function clamp01(t) {
    const n = Number(t);
    if (!isFinite(n)) return 0;
    return Math.max(0, Math.min(1, n));
  }

  /** Compute default rest. */
  function defaultRest(prop) {
    if (prop === 'opacity') return 1;
    if (prop === 'scale') return 1;
    if (prop === 'x' || prop === 'y' || prop === 'rotate' || prop === 'blur') return 0;
    return 0;
  }

  /** Normalize keyframe. Returns out. */
  function normalizeKeyframe(kf) {
    if (!kf || typeof kf !== 'object') return null;
    const out = { t: clamp01(kf.t), v: Number(kf.v) };
    if (!isFinite(out.v)) out.v = 0;
    if (kf.ease && typeof kf.ease === 'string') out.ease = kf.ease;
    return out;
  }

  /** Normalize track. Returns an object containing id, prop, keyframes, delayMs, durationMs, iterations. */
  function normalizeTrack(track) {
    if (!track || typeof track !== 'object') return null;
    const prop = PROPS.indexOf(track.prop) >= 0 ? track.prop : null;
    if (!prop) return null;
    const keyframes = (Array.isArray(track.keyframes) ? track.keyframes : [])
      .map(normalizeKeyframe)
      .filter(Boolean)
      .sort(/** Compare a.t with b.t. */ function (a, b) { return a.t - b.t; });
    if (!keyframes.length) {
      keyframes.push({ t: 0, v: defaultRest(prop) }, { t: 1, v: defaultRest(prop) });
    } else if (keyframes.length === 1) {
      keyframes.unshift({ t: 0, v: keyframes[0].v });
      keyframes[1].t = 1;
    }
    const durationMs = Math.max(0, Number(track.durationMs) || 500);
    const delayMs = Math.max(0, Number(track.delayMs) || 0);
    const iterations = track.iterations === 'infinite' ? 'infinite' : Math.max(1, Number(track.iterations) || 1);
    return {
      id: track.id || uid('trk'),
      prop: prop,
      keyframes: keyframes,
      delayMs: delayMs,
      durationMs: durationMs,
      iterations: iterations,
    };
  }

  /** Normalize motion. Returns an object containing version, trigger, fillMode, tracks, staggerMs, fromPreset. */
  function normalizeMotion(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const tracks = (Array.isArray(raw.tracks) ? raw.tracks : [])
      .map(normalizeTrack)
      .filter(Boolean);
    if (!tracks.length) return null;
    const trigger = TRIGGERS.indexOf(raw.trigger) >= 0 ? raw.trigger : 'load';
    const fillMode = raw.fillMode === 'forwards' || raw.fillMode === 'none' ? raw.fillMode : 'both';
    return {
      version: 1,
      trigger: trigger,
      fillMode: fillMode,
      tracks: tracks,
      staggerMs: Math.max(0, Number(raw.staggerMs) || 0),
      fromPreset: raw.fromPreset || null,
      ease: raw.ease || null,
    };
  }

  /** Built-in expand tables for each MotionPresets id. */
  const PRESET_EXPAND = {
    'fade-in': /** Compute fade in. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'ease', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
      ] };
    },
    'fade-in-up': /** Compute fade in up. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'smooth', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'y', durationMs: d, keyframes: [{ t: 0, v: 16 }, { t: 1, v: 0 }] },
      ] };
    },
    'fade-in-down': /** Compute fade in down. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'smooth', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'y', durationMs: d, keyframes: [{ t: 0, v: -16 }, { t: 1, v: 0 }] },
      ] };
    },
    'fade-in-left': /** Compute fade in left. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'smooth', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'x', durationMs: d, keyframes: [{ t: 0, v: -20 }, { t: 1, v: 0 }] },
      ] };
    },
    'fade-in-right': /** Compute fade in right. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'smooth', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'x', durationMs: d, keyframes: [{ t: 0, v: 20 }, { t: 1, v: 0 }] },
      ] };
    },
    'scale-in': /** Scale in. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'spring', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'scale', durationMs: d, keyframes: [{ t: 0, v: 0.92 }, { t: 1, v: 1 }] },
      ] };
    },
    'scale-in-spring': /** Scale in spring. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'bouncy', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 0.7, v: 1 }, { t: 1, v: 1 }] },
        { prop: 'scale', durationMs: d, keyframes: [{ t: 0, v: 0.85 }, { t: 0.7, v: 1.03 }, { t: 1, v: 1 }] },
      ] };
    },
    'slide-in-up': /** Compute slide in up. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'soft', tracks: [
        { prop: 'y', durationMs: d, keyframes: [{ t: 0, v: 100 }, { t: 1, v: 0 }] },
      ] };
    },
    'slide-in-down': /** Compute slide in down. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'soft', tracks: [
        { prop: 'y', durationMs: d, keyframes: [{ t: 0, v: -100 }, { t: 1, v: 0 }] },
      ] };
    },
    'blur-in': /** Unfocus in. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'ease', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'blur', durationMs: d, keyframes: [{ t: 0, v: 8 }, { t: 1, v: 0 }] },
      ] };
    },
    'flip-in': /** Compute flip in. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'smooth', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'rotate', durationMs: d, keyframes: [{ t: 0, v: -12 }, { t: 1, v: 0 }] },
        { prop: 'scale', durationMs: d, keyframes: [{ t: 0, v: 0.98 }, { t: 1, v: 1 }] },
      ] };
    },
    'stagger-fade': /** Compute stagger fade. Returns an object containing trigger, ease, staggerMs, tracks. */ function (d) {
      return { trigger: 'load', ease: 'ease', staggerMs: 80, tracks: [
        { prop: 'opacity', durationMs: d, delayMs: 80, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'y', durationMs: d, delayMs: 80, keyframes: [{ t: 0, v: 8 }, { t: 1, v: 0 }] },
      ] };
    },
    'pulse-soft': /** Compute pulse soft. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'ease-in-out', tracks: [
        { prop: 'opacity', durationMs: d, iterations: 'infinite',
          keyframes: [{ t: 0, v: 1 }, { t: 0.5, v: 0.72 }, { t: 1, v: 1 }] },
      ] };
    },
    'bounce-in': /** Compute bounce in. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'bouncy', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 0.5, v: 1 }, { t: 1, v: 1 }] },
        { prop: 'scale', durationMs: d,
          keyframes: [{ t: 0, v: 0.3 }, { t: 0.5, v: 1.05 }, { t: 0.7, v: 0.95 }, { t: 1, v: 1 }] },
      ] };
    },
    'rotate-in': /** Rotate in. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'smooth', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
        { prop: 'rotate', durationMs: d, keyframes: [{ t: 0, v: -6 }, { t: 1, v: 0 }] },
        { prop: 'scale', durationMs: d, keyframes: [{ t: 0, v: 0.96 }, { t: 1, v: 1 }] },
      ] };
    },
    'fade-out': /** Compute fade out. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'ease', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 0 }] },
      ] };
    },
    'scale-out': /** Scale out. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'ease', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 0 }] },
        { prop: 'scale', durationMs: d, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 0.9 }] },
      ] };
    },
    'slide-out-down': /** Compute slide out down. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'load', ease: 'ease', tracks: [
        { prop: 'opacity', durationMs: d, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 0 }] },
        { prop: 'y', durationMs: d, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 100 }] },
      ] };
    },
    'hover-lift': /** Compute hover lift. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'hover', ease: 'ease', tracks: [
        { prop: 'y', durationMs: d || 200, keyframes: [{ t: 0, v: 0 }, { t: 1, v: -4 }] },
      ] };
    },
    'hover-glow': /** Compute hover glow. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'hover', ease: 'ease', tracks: [
        { prop: 'scale', durationMs: d || 220, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 1.01 }] },
      ] };
    },
    'hover-scale': /** Compute hover scale. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'hover', ease: 'spring', tracks: [
        { prop: 'scale', durationMs: d || 180, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 1.04 }] },
      ] };
    },
    'hover-brighten': /** Compute hover brighten. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'hover', ease: 'ease', tracks: [
        { prop: 'opacity', durationMs: d || 180, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 1 }] },
      ] };
    },
    'hover-press': /** Compute hover press. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'hover', ease: 'ease', tracks: [
        { prop: 'scale', durationMs: d || 120, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 0.97 }] },
      ] };
    },
    'hover-shake': /** Compute hover shake. Returns an object containing trigger, ease, tracks. */ function (d) {
      return { trigger: 'hover', ease: 'ease', tracks: [
        { prop: 'x', durationMs: d || 400,
          keyframes: [{ t: 0, v: 0 }, { t: 0.25, v: -2 }, { t: 0.75, v: 2 }, { t: 1, v: 0 }] },
      ] };
    },
  };

  /** Resolve ease. Returns smooth from EASES. */
  function resolveEase(nameOrCss) {
    if (!nameOrCss) return EASES.smooth;
    if (EASES[nameOrCss]) return EASES[nameOrCss];
    if (/cubic-bezier|steps\(|linear|ease/.test(nameOrCss)) return nameOrCss;
    return EASES.smooth;
  }

  /** Compute expand preset. Returns motion. */
  function expandPreset(presetOrId, opts) {
    opts = opts || {};
    let preset = presetOrId;
    let id = null;
    if (typeof presetOrId === 'string') {
      id = presetOrId;
      preset = (typeof MotionPresets !== 'undefined' && MotionPresets.get)
        ? MotionPresets.get(presetOrId)
        : null;
    } else if (preset && preset.id) {
      id = preset.id;
    }
    const duration = opts.durationMs != null
      ? opts.durationMs
      : (preset && preset.duration) || 500;
    const expander = id && PRESET_EXPAND[id];
    let raw;
    if (expander) {
      raw = expander(duration);
    } else if (preset && preset.category === 'hover') {
      raw = { trigger: 'hover', ease: 'ease', tracks: [
        { prop: 'scale', durationMs: duration, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 1.03 }] },
      ] };
    } else {
      raw = { trigger: 'load', ease: 'ease', tracks: [
        { prop: 'opacity', durationMs: duration, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
      ] };
    }
    if (opts.trigger && TRIGGERS.indexOf(opts.trigger) >= 0) raw.trigger = opts.trigger;
    raw.fromPreset = id || null;
    raw.ease = raw.ease || 'smooth';
    const motion = normalizeMotion(raw);
    if (motion && opts.clearFromPreset) motion.fromPreset = null;
    return motion;
  }

  /** Check whether timeline. */
  function hasTimeline(el) {
    return !!(el && el.motion && Array.isArray(el.motion.tracks) && el.motion.tracks.length);
  }

  /** Read timeline without writing — used by compile/export. */
  function motionFromElement(el) {
    if (!el) return null;
    if (hasTimeline(el)) return normalizeMotion(el.motion);
    if (el.motionPreset) {
      const motion = expandPreset(el.motionPreset, {
        durationMs: el.motionDuration,
        trigger: el.motionTrigger,
      });
      if (motion && el.motionTrigger && TRIGGERS.indexOf(el.motionTrigger) >= 0) {
        motion.trigger = el.motionTrigger;
      }
      return motion;
    }
    return null;
  }

  /** Ensure motion. */
  function ensureMotion(el) {
    if (!el) return null;
    if (hasTimeline(el)) {
      const n = normalizeMotion(el.motion);
      if (n) el.motion = n;
      return el.motion;
    }
    const motion = motionFromElement(el);
    if (motion) {
      el.motion = motion;
      return motion;
    }
    return null;
  }

  /** Clear motion patch. Returns an object containing motion, motionPreset, motionPresets, motionClasses, motionDuration, motionTrigger. */
  function clearMotionPatch() {
    return {
      motion: null,
      motionPreset: null,
      motionPresets: null,
      motionClasses: null,
      motionDuration: null,
      motionTrigger: null,
    };
  }

  /** Apply motion patch. Returns an object containing motion, motionPreset, motionPresets, motionDuration, motionTrigger. */
  function applyMotionPatch(motion, breadcrumbPresetId) {
    const n = normalizeMotion(motion);
    if (!n) return clearMotionPatch();
    const presetId = breadcrumbPresetId || n.fromPreset || null;
    return {
      motion: n,
      motionPreset: presetId,
      motionPresets: presetId ? [presetId] : (n.fromPreset ? [n.fromPreset] : null),
      motionDuration: primaryDuration(n),
      motionTrigger: n.trigger === 'hover' ? 'hover' : (n.trigger === 'load' ? 'load' : n.trigger),
    };
  }

  /** Compute primary duration. */
  function primaryDuration(motion) {
    if (!motion || !motion.tracks || !motion.tracks.length) return 500;
    return motion.tracks.reduce(/** Compute max. */ function (max, t) {
      return Math.max(max, (t.durationMs || 0) + (t.delayMs || 0));
    }, 0) || 500;
  }

  /** Compute sample track. Returns v from kfs. */
  function sampleTrack(track, t) {
    const kfs = track.keyframes;
    if (!kfs || !kfs.length) return defaultRest(track.prop);
    if (t <= kfs[0].t) return kfs[0].v;
    if (t >= kfs[kfs.length - 1].t) return kfs[kfs.length - 1].v;
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (t >= a.t && t <= b.t) {
        const span = b.t - a.t || 1;
        const u = (t - a.t) / span;
        return a.v + (b.v - a.v) * u;
      }
    }
    return kfs[kfs.length - 1].v;
  }

  /** Collect times. Returns the result of Array.from.sort. */
  function collectTimes(motion) {
    const times = new Set([0, 1]);
    (motion.tracks || []).forEach(/** Apply forEach to this entry. */ function (tr) {
      (tr.keyframes || []).forEach(/** Apply times.add and clamp01 to this entry. */ function (kf) { times.add(clamp01(kf.t)); });
    });
    return Array.from(times).sort(/** Compare a with b. */ function (a, b) { return a - b; });
  }

  /** Compute css value for prop. Returns the result of String. */
  function cssValueForProp(prop, v) {
    if (prop === 'opacity') return String(v);
    if (prop === 'x') return 'translateX(' + v + 'px)';
    if (prop === 'y') return 'translateY(' + v + 'px)';
    if (prop === 'scale') return 'scale(' + v + ')';
    if (prop === 'rotate') return 'rotate(' + v + 'deg)';
    if (prop === 'blur') return 'blur(' + v + 'px)';
    return String(v);
  }

  /** Merge tracks into per-time CSS declarations (opacity / transform / filter). */
  function declsAt(motion, t) {
    const byProp = {};
    (motion.tracks || []).forEach(/** Update byProp from the current entry. */ function (tr) {
      byProp[tr.prop] = sampleTrack(tr, t);
    });
    const parts = [];
    if (byProp.opacity != null) parts.push('opacity:' + cssValueForProp('opacity', byProp.opacity));
    const tf = [];
    if (byProp.x != null) tf.push(cssValueForProp('x', byProp.x));
    if (byProp.y != null) tf.push(cssValueForProp('y', byProp.y));
    if (byProp.scale != null) tf.push(cssValueForProp('scale', byProp.scale));
    if (byProp.rotate != null) tf.push(cssValueForProp('rotate', byProp.rotate));
    if (tf.length) parts.push('transform:' + tf.join(' '));
    if (byProp.blur != null) {
      parts.push('filter:' + (byProp.blur ? cssValueForProp('blur', byProp.blur) : 'none'));
    }
    return parts.join(';');
  }

  /** Mark custom. Returns n. */
  function markCustom(motion) {
    const n = normalizeMotion(motion);
    if (!n) return null;
    n.fromPreset = null;
    return n;
  }

  /** Add track. Returns n. */
  function addTrack(motion, prop) {
    const n = normalizeMotion(motion) || {
      version: 1, trigger: 'load', fillMode: 'both', tracks: [], staggerMs: 0, fromPreset: null,
    };
    n.fromPreset = null;
    const p = PROPS.indexOf(prop) >= 0 ? prop : 'opacity';
    n.tracks.push(normalizeTrack({
      prop: p,
      durationMs: primaryDuration(n) || 500,
      keyframes: [
        { t: 0, v: p === 'opacity' || p === 'scale' ? (p === 'opacity' ? 0 : 0.9) : (p === 'y' ? 16 : 0) },
        { t: 1, v: defaultRest(p) },
      ],
    }));
    return n;
  }

  /** Update track. Returns n. */
  function updateTrack(motion, trackId, patch) {
    const n = normalizeMotion(motion);
    if (!n) return null;
    n.fromPreset = null;
    n.tracks = n.tracks.map(/** Normalize track. */ function (tr) {
      if (tr.id !== trackId) return tr;
      return normalizeTrack(Object.assign({}, tr, patch, { id: tr.id }));
    });
    return n;
  }

  /** Remove track. Returns the value selected by the condition. */
  function removeTrack(motion, trackId) {
    const n = normalizeMotion(motion);
    if (!n) return null;
    n.fromPreset = null;
    n.tracks = n.tracks.filter(/** Exclude matching tr.id and track id. */ function (tr) { return tr.id !== trackId; });
    return n.tracks.length ? n : null;
  }

  /** Add keyframe. Returns n. */
  function addKeyframe(motion, trackId, t, v) {
    const n = normalizeMotion(motion);
    if (!n) return null;
    n.fromPreset = null;
    const tt = clamp01(t == null ? 0.5 : t);
    n.tracks = n.tracks.map(/** Normalize track. */ function (tr) {
      if (tr.id !== trackId) return tr;
      const kfs = (tr.keyframes || []).slice();
      const existing = kfs.findIndex(/** Check math.abs against 0.001. */ function (kf) { return Math.abs(kf.t - tt) < 0.001; });
      const val = v != null && isFinite(Number(v)) ? Number(v) : sampleTrack(tr, tt);
      if (existing >= 0) {
        kfs[existing] = Object.assign({}, kfs[existing], { v: val });
      } else {
        kfs.push({ t: tt, v: val });
      }
      return normalizeTrack(Object.assign({}, tr, { keyframes: kfs, id: tr.id }));
    });
    return n;
  }

  /** Remove keyframe. Returns n. */
  function removeKeyframe(motion, trackId, t) {
    const n = normalizeMotion(motion);
    if (!n) return null;
    n.fromPreset = null;
    const tt = clamp01(t);
    n.tracks = n.tracks.map(/** Normalize track. */ function (tr) {
      if (tr.id !== trackId) return tr;
      let kfs = (tr.keyframes || []).filter(/** Check math.abs against 0.001. */ function (kf) { return Math.abs(kf.t - tt) >= 0.001; });
      // Keep at least endpoints
      if (kfs.length < 2) {
        kfs = [
          { t: 0, v: sampleTrack(tr, 0) },
          { t: 1, v: sampleTrack(tr, 1) },
        ];
      }
      return normalizeTrack(Object.assign({}, tr, { keyframes: kfs, id: tr.id }));
    });
    return n;
  }

  /** Set keyframe value. Returns the result of addKeyframe. */
  function setKeyframeValue(motion, trackId, t, v) {
    return addKeyframe(motion, trackId, t, v);
  }

  /** Human-readable sample of motion at playhead t (0..1). */
  function scrubSummary(motion, t) {
    const n = normalizeMotion(motion);
    if (!n) return '';
    const tt = clamp01(t);
    return (n.tracks || []).map(/** Complete map; run sampleTrack. */ function (tr) {
      const v = sampleTrack(tr, tt);
      const rounded = Math.round(v * 1000) / 1000;
      return tr.prop + '=' + rounded;
    }).join(' · ');
  }

  /**
   * Advanced stagger across sibling elements.
   * opts:
   *   order: 'position' | 'selection' | 'layer'
   *   axis: 'auto' | 'vertical' | 'horizontal'
   *   from: 'start' | 'end' | 'center'
   *   curve: 'linear' | 'easeOut' | 'easeIn' | 'easeInOut'
   *   template: motion | preset id
   *   forceTemplate: bool — replace every element's motion with template
   *   layerOrder: string[] — id order when order==='layer'
   */
  function _curveUnit(u, curve) {
    u = Math.max(0, Math.min(1, u));
    if (curve === 'easeOut') return 1 - Math.pow(1 - u, 2);
    if (curve === 'easeIn') return u * u;
    if (curve === 'easeInOut') {
      return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    }
    return u;
  }

  /** Sort for stagger. Returns ordered. */
  function _sortForStagger(list, opts) {
    const order = opts.order || 'position';
    const axis = opts.axis || 'auto';
    let ordered = list.slice();

    if (order === 'selection') {
      /* keep array order */
    } else if (order === 'layer' && Array.isArray(opts.layerOrder) && opts.layerOrder.length) {
      const rank = {};
      opts.layerOrder.forEach(/** Update rank.id from opts.layerOrder. */ function (id, i) { rank[id] = i; });
      ordered.sort(/** Complete ordered.sort. */ function (a, b) {
        return (rank[a.id] != null ? rank[a.id] : 1e9) - (rank[b.id] != null ? rank[b.id] : 1e9);
      });
    } else {
      ordered.sort(/** Compare ax with bx. */ function (a, b) {
        const ax = a.x || 0, ay = a.y || 0, bx = b.x || 0, by = b.y || 0;
        if (axis === 'horizontal') {
          const dx = ax - bx;
          if (Math.abs(dx) > 4) return dx;
          return ay - by;
        }
        if (axis === 'vertical') {
          const dy = ay - by;
          if (Math.abs(dy) > 4) return dy;
          return ax - bx;
        }
        const dy = ay - by;
        if (Math.abs(dy) > 4) return dy;
        return ax - bx;
      });
    }
    return ordered;
  }

  /** Compute stagger delay for index. Returns the result of Math.round. */
  function staggerDelayForIndex(index, count, stepMs, opts) {
    opts = opts || {};
    const n = Math.max(1, count);
    const step = Math.max(0, Number(stepMs) || 0);
    const maxDelay = (n - 1) * step;
    const from = opts.from || 'start';
    const curve = opts.curve || 'linear';

    if (n === 1 || maxDelay === 0) return 0;

    let rank = index;
    if (from === 'end') {
      rank = n - 1 - index;
    } else if (from === 'center') {
      const mid = (n - 1) / 2;
      const dist = Math.abs(index - mid);
      const maxDist = Math.max(mid, n - 1 - mid) || 1;
      const u = dist / maxDist;
      return Math.round(_curveUnit(u, curve) * maxDelay);
    }

    const u = rank / (n - 1);
    return Math.round(_curveUnit(u, curve) * maxDelay);
  }

  /** Compute stagger elements. Returns a derived array. */
  function staggerElements(elements, stepMs, opts) {
    opts = opts || {};
    const step = Math.max(0, Number(stepMs) != null && isFinite(Number(stepMs)) ? Number(stepMs) : 80);
    const list = (elements || []).filter(Boolean);
    if (list.length < 2) return [];

    const ordered = _sortForStagger(list, opts);
    const forceTemplate = !!opts.forceTemplate;

    let template = null;
    if (opts.template && typeof opts.template === 'object') {
      template = normalizeMotion(opts.template);
    } else if (typeof opts.template === 'string') {
      template = expandPreset(opts.template);
    }
    if (!template) {
      for (let i = 0; i < ordered.length; i++) {
        const m = motionFromElement(ordered[i]);
        if (m && m.trigger !== 'hover') {
          template = normalizeMotion(m);
          break;
        }
      }
    }
    if (!template) template = expandPreset('fade-in-up');

    return ordered.map(/** Build a result with id, patch, delayMs, index, orderId. */ function (el, index) {
      const existing = motionFromElement(el);
      const useExisting = !forceTemplate && existing && existing.trigger !== 'hover';
      const base = useExisting
        ? normalizeMotion(existing)
        : normalizeMotion(JSON.parse(JSON.stringify(template)));
      if (!base) return null;
      const delay = staggerDelayForIndex(index, ordered.length, step, opts);
      const next = Object.assign({}, base, {
        fromPreset: null,
        staggerMs: 0,
        tracks: (base.tracks || []).map(/** Normalize track. */ function (tr) {
          return normalizeTrack(Object.assign({}, tr, {
            id: tr.id || uid('trk'),
            delayMs: delay,
          }));
        }),
      });
      return {
        id: el.id,
        patch: applyMotionPatch(next, null),
        delayMs: delay,
        index: index,
        orderId: el.id,
      };
    }).filter(Boolean);
  }

  const MotionTimeline = {
    PROPS: PROPS,
    TRIGGERS: TRIGGERS,
    EASES: EASES,
    uid: uid,
    normalizeMotion: normalizeMotion,
    expandPreset: expandPreset,
    ensureMotion: ensureMotion,
    motionFromElement: motionFromElement,
    hasTimeline: hasTimeline,
    clearMotionPatch: clearMotionPatch,
    applyMotionPatch: applyMotionPatch,
    primaryDuration: primaryDuration,
    sampleTrack: sampleTrack,
    collectTimes: collectTimes,
    declsAt: declsAt,
    resolveEase: resolveEase,
    markCustom: markCustom,
    addTrack: addTrack,
    updateTrack: updateTrack,
    removeTrack: removeTrack,
    addKeyframe: addKeyframe,
    removeKeyframe: removeKeyframe,
    setKeyframeValue: setKeyframeValue,
    scrubSummary: scrubSummary,
    staggerElements: staggerElements,
    staggerDelayForIndex: staggerDelayForIndex,
    PRESET_EXPAND: PRESET_EXPAND,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MotionTimeline;
  }
  root.MotionTimeline = MotionTimeline;
})(typeof globalThis !== 'undefined' ? globalThis : this);
