/**
 * motion-presets.js — Curated motion presets for elements and proto transitions.
 */
const MotionPresets = (/** Initialize the motion presets module in its private scope. */ function () {
  'use strict';

  const PRESETS = [
    { id: 'fade-in', name: 'Fade in', category: 'entrance', duration: 400, protoAnimation: 'fade', protoDuration: 300,
      keyframes: '@keyframes sv-fade-in{from{opacity:0}to{opacity:1}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-fade-in ' + d + 'ms ease both;'; }, blocksMotion: true },
    { id: 'fade-in-up', name: 'Fade in up', category: 'entrance', duration: 500, protoAnimation: 'fade', protoDuration: 350,
      keyframes: '@keyframes sv-fade-in-up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-fade-in-up ' + d + 'ms cubic-bezier(0.22,1,0.36,1) both;'; }, blocksMotion: true },
    { id: 'fade-in-down', name: 'Fade in down', category: 'entrance', duration: 500, protoAnimation: 'fade', protoDuration: 350,
      keyframes: '@keyframes sv-fade-in-down{from{opacity:0;transform:translateY(-16px)}to{opacity:1;transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-fade-in-down ' + d + 'ms cubic-bezier(0.22,1,0.36,1) both;'; }, blocksMotion: true },
    { id: 'fade-in-left', name: 'Fade in left', category: 'entrance', duration: 500, protoAnimation: 'slide-right', protoDuration: 350,
      keyframes: '@keyframes sv-fade-in-left{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-fade-in-left ' + d + 'ms cubic-bezier(0.22,1,0.36,1) both;'; }, blocksMotion: true },
    { id: 'fade-in-right', name: 'Fade in right', category: 'entrance', duration: 500, protoAnimation: 'slide-left', protoDuration: 350,
      keyframes: '@keyframes sv-fade-in-right{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-fade-in-right ' + d + 'ms cubic-bezier(0.22,1,0.36,1) both;'; }, blocksMotion: true },
    { id: 'scale-in', name: 'Scale in', category: 'entrance', duration: 450, protoAnimation: 'spring-gentle', protoDuration: 320,
      keyframes: '@keyframes sv-scale-in{from{opacity:0;transform:scale(0.92)}to{opacity:1;transform:scale(1)}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-scale-in ' + d + 'ms cubic-bezier(0.34,1.2,0.64,1) both;'; }, blocksMotion: true },
    { id: 'scale-in-spring', name: 'Spring pop', category: 'entrance', duration: 550, protoAnimation: 'spring-bouncy', protoDuration: 400,
      keyframes: '@keyframes sv-scale-in-spring{0%{opacity:0;transform:scale(0.85)}70%{transform:scale(1.03)}100%{opacity:1;transform:scale(1)}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-scale-in-spring ' + d + 'ms cubic-bezier(0.34,1.56,0.64,1) both;'; }, blocksMotion: true },
    { id: 'slide-in-up', name: 'Slide in up', category: 'entrance', duration: 480, protoAnimation: 'slide-up', protoDuration: 360,
      keyframes: '@keyframes sv-slide-in-up{from{transform:translateY(100%)}to{transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-slide-in-up ' + d + 'ms cubic-bezier(0.4,0,0.2,1) both;'; }, blocksMotion: true },
    { id: 'slide-in-down', name: 'Slide in down', category: 'entrance', duration: 480, protoAnimation: 'slide-down', protoDuration: 360,
      keyframes: '@keyframes sv-slide-in-down{from{transform:translateY(-100%)}to{transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-slide-in-down ' + d + 'ms cubic-bezier(0.4,0,0.2,1) both;'; }, blocksMotion: true },
    { id: 'blur-in', name: 'Blur in', category: 'entrance', duration: 600, protoAnimation: 'fade', protoDuration: 400,
      keyframes: '@keyframes sv-blur-in{from{opacity:0;filter:blur(8px)}to{opacity:1;filter:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-blur-in ' + d + 'ms ease both;'; }, blocksMotion: true },
    { id: 'flip-in', name: 'Flip in', category: 'entrance', duration: 520, protoAnimation: 'spring', protoDuration: 380,
      keyframes: '@keyframes sv-flip-in{from{opacity:0;transform:perspective(400px) rotateX(-12deg)}to{opacity:1;transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-flip-in ' + d + 'ms cubic-bezier(0.22,1,0.36,1) both;'; }, blocksMotion: true },
    { id: 'stagger-fade', name: 'Stagger fade', category: 'entrance', duration: 700, protoAnimation: 'fade', protoDuration: 400,
      keyframes: '@keyframes sv-stagger-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-stagger-fade ' + d + 'ms ease both; animation-delay:80ms;'; }, blocksMotion: true },

    { id: 'hover-lift', name: 'Lift', category: 'hover', duration: 200, protoAnimation: 'none', protoDuration: 200,
      keyframes: '', rule: /** Compute rule. */ function () { return 'transition:transform 200ms ease,box-shadow 200ms ease;'; },
      hoverRule: 'transform:translateY(-4px);box-shadow:0 12px 28px rgba(0,0,0,0.12);' },
    { id: 'hover-glow', name: 'Glow', category: 'hover', duration: 220, protoAnimation: 'none', protoDuration: 200,
      keyframes: '', rule: /** Compute rule. */ function () { return 'transition:box-shadow 220ms ease,filter 220ms ease;'; },
      hoverRule: 'box-shadow:0 0 0 3px rgba(124,58,237,0.35);filter:brightness(1.03);' },
    { id: 'hover-scale', name: 'Scale up', category: 'hover', duration: 180, protoAnimation: 'none', protoDuration: 180,
      keyframes: '', rule: /** Compute rule. */ function () { return 'transition:transform 180ms cubic-bezier(0.34,1.2,0.64,1);'; },
      hoverRule: 'transform:scale(1.04);' },
    { id: 'hover-brighten', name: 'Brighten', category: 'hover', duration: 180, protoAnimation: 'none', protoDuration: 180,
      keyframes: '', rule: /** Compute rule. */ function () { return 'transition:filter 180ms ease;'; },
      hoverRule: 'filter:brightness(1.08);' },
    { id: 'hover-press', name: 'Press', category: 'hover', duration: 120, protoAnimation: 'none', protoDuration: 120,
      keyframes: '', rule: /** Compute rule. */ function () { return 'transition:transform 120ms ease;'; },
      hoverRule: 'transform:scale(0.97);' },
    { id: 'hover-shake', name: 'Nudge', category: 'hover', duration: 400, protoAnimation: 'none', protoDuration: 300,
      keyframes: '@keyframes sv-hover-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}',
      rule: /** Compute rule. */ function () { return ''; },
      hoverRule: 'animation:sv-hover-shake 400ms ease;' },

    { id: 'pulse-soft', name: 'Soft pulse', category: 'entrance', duration: 1200, protoAnimation: 'ease-in-out', protoDuration: 400,
      keyframes: '@keyframes sv-pulse-soft{0%,100%{opacity:1}50%{opacity:0.72}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-pulse-soft ' + d + 'ms ease-in-out infinite;'; }, blocksMotion: false },
    { id: 'bounce-in', name: 'Bounce in', category: 'entrance', duration: 650, protoAnimation: 'spring-bouncy', protoDuration: 420,
      keyframes: '@keyframes sv-bounce-in{0%{opacity:0;transform:scale(0.3)}50%{transform:scale(1.05)}70%{transform:scale(0.95)}100%{opacity:1;transform:scale(1)}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-bounce-in ' + d + 'ms cubic-bezier(0.34,1.56,0.64,1) both;'; }, blocksMotion: true },
    { id: 'rotate-in', name: 'Rotate in', category: 'entrance', duration: 500, protoAnimation: 'spring', protoDuration: 360,
      keyframes: '@keyframes sv-rotate-in{from{opacity:0;transform:rotate(-6deg) scale(0.96)}to{opacity:1;transform:none}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-rotate-in ' + d + 'ms cubic-bezier(0.22,1,0.36,1) both;'; }, blocksMotion: true },

    { id: 'fade-out', name: 'Fade out', category: 'exit', duration: 300, protoAnimation: 'fade', protoDuration: 280,
      keyframes: '@keyframes sv-fade-out{from{opacity:1}to{opacity:0}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-fade-out ' + d + 'ms ease both;'; }, blocksMotion: true },
    { id: 'scale-out', name: 'Scale out', category: 'exit', duration: 320, protoAnimation: 'spring-gentle', protoDuration: 280,
      keyframes: '@keyframes sv-scale-out{from{opacity:1;transform:scale(1)}to{opacity:0;transform:scale(0.9)}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-scale-out ' + d + 'ms ease both;'; }, blocksMotion: true },
    { id: 'slide-out-down', name: 'Slide out down', category: 'exit', duration: 360, protoAnimation: 'slide-down', protoDuration: 320,
      keyframes: '@keyframes sv-slide-out-down{from{transform:none}to{transform:translateY(100%);opacity:0}}',
      rule: /** Compute rule. */ function (d) { return 'animation:sv-slide-out-down ' + d + 'ms ease both;'; }, blocksMotion: true },
  ];

  const CLASS_TO_PRESET = {
    'a-up': 'fade-in-up',
    'a-down': 'fade-in-down',
    'a-scale': 'scale-in',
    'a-slide': 'fade-in-left',
    'a-blur': 'blur-in',
    'a-pop': 'scale-in-spring',
    'a-pulse': 'pulse-soft',
    'card': 'hover-lift',
    'btn': 'hover-press',
  };

  const ANIM_NAME_TO_PRESET = {
    'sv-up': 'fade-in-up',
    'sv-down': 'fade-in-down',
    'sv-scale': 'scale-in',
    'sv-slide': 'fade-in-left',
    'sv-blur': 'blur-in',
    'sv-pop': 'scale-in-spring',
    'sv-pulse': 'pulse-soft',
    'sv-fade-in': 'fade-in',
    'sv-fade-in-up': 'fade-in-up',
    'sv-fade-in-down': 'fade-in-down',
    'sv-fade-in-left': 'fade-in-left',
    'sv-fade-in-right': 'fade-in-right',
    'sv-scale-in': 'scale-in',
    'sv-scale-in-spring': 'scale-in-spring',
    'sv-slide-in-up': 'slide-in-up',
    'sv-slide-in-down': 'slide-in-down',
    'sv-blur-in': 'blur-in',
    'sv-flip-in': 'flip-in',
    'sv-stagger-fade': 'stagger-fade',
    'sv-pulse-soft': 'pulse-soft',
    'sv-bounce-in': 'bounce-in',
    'sv-rotate-in': 'rotate-in',
    'sv-fade-out': 'fade-out',
    'sv-scale-out': 'scale-out',
    'sv-slide-out-down': 'slide-out-down',
  };

  /** Compute class tokens. Returns a derived array. */
  function _classTokens(className) {
    if (!className) return [];
    if (typeof className === 'object' && className.baseVal) className = className.baseVal;
    return String(className).split(/\s+/).filter(Boolean);
  }

  /** Compute proto anim to preset. Returns the value selected by the condition. */
  function _protoAnimToPreset(anim) {
    if (!anim || anim === 'none') return null;
    const match = PRESETS.find(/** Match p.proto animation to anim and check p.category against entrance. */ function (p) {
      return p.protoAnimation === anim && p.category === 'entrance';
    });
    return match ? match.id : null;
  }

  /** Compute detect from classes. Returns a derived array. */
  function detectFromClasses(className) {
    const ids = new Set();
    _classTokens(className).forEach(/** Apply ids.add to this entry. */ function (cls) {
      const presetId = CLASS_TO_PRESET[cls];
      if (presetId) ids.add(presetId);
    });
    return Array.from(ids);
  }

  /** Compute detect from dom node. Returns an object containing ids, classes. */
  function detectFromDomNode(node, cs) {
    const ids = new Set();
    const classes = [];
    if (!node) return { ids: [], classes: [] };
    _classTokens(node.className).forEach(/** Apply ids.add to this entry. */ function (cls) {
      classes.push(cls);
      const presetId = CLASS_TO_PRESET[cls];
      if (presetId) ids.add(presetId);
    });
    if (cs && cs.animationName && cs.animationName !== 'none') {
      cs.animationName.split(',').forEach(/** Apply ids.add to this entry. */ function (raw) {
        const name = raw.trim();
        const presetId = ANIM_NAME_TO_PRESET[name];
        if (presetId) ids.add(presetId);
      });
    }
    return { ids: Array.from(ids), classes: classes };
  }

  /** Compute detect from raw html. Returns a derived array. */
  function detectFromRawHtml(el) {
    const ids = new Set();
    if (!el || typeof State === 'undefined') return [];
    const raw = State.get('rawPageHtml');
    if (!raw) return [];
    const needle = String(el.text || el.label || '').trim().slice(0, 48);
    if (needle.length < 3) return [];
    try {
      const doc = new DOMParser().parseFromString(raw, 'text/html');
      doc.body.querySelectorAll('*').forEach(/** Apply trim and text.indexOf to this entry. */ function (node) {
        const text = (node.textContent || '').trim();
        if (!text || text.indexOf(needle) < 0) return;
        detectFromClasses(node.className).forEach(/** Apply ids.add to this entry. */ function (id) { ids.add(id); });
        const style = node.getAttribute('style') || '';
        if (/animation\s*:/i.test(style)) {
          Object.keys(ANIM_NAME_TO_PRESET).forEach(/** Apply style.indexOf and ids.add to this entry. */ function (key) {
            if (style.indexOf(key) >= 0) ids.add(ANIM_NAME_TO_PRESET[key]);
          });
        }
      });
    } catch (e) { /* ignore parse errors */ }
    return Array.from(ids);
  }

  /** Read id. */
  function get(id) {
    return PRESETS.find(/** Match p.id to id. */ function (p) { return p.id === id; }) || null;
  }

  /** Compute list. Returns a derived array. */
  function list(category) {
    if (!category) return PRESETS.slice();
    return PRESETS.filter(/** Match p.category to category. */ function (p) { return p.category === category; });
  }

  /** Apply to proto link. Returns preset. */
  function applyToProtoLink(linkId, presetId) {
    const preset = get(presetId);
    if (!preset || typeof State === 'undefined' || !State.updateProtoLink) return null;
    State.updateProtoLink(linkId, {
      animation: preset.protoAnimation || 'fade',
      duration: preset.protoDuration || preset.duration || 300,
    });
    return preset;
  }

  /** Compute css for element legacy. Returns css. */
  function cssForElementLegacy(el, className) {
    if (!el || !el.motionPreset) return '';
    const preset = get(el.motionPreset);
    if (!preset) return '';
    const dur = el.motionDuration || preset.duration || 500;
    const name = className || ('sv-' + String(el.label || 'el').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''));
    let css = '';
    if (preset.keyframes) css += preset.keyframes + '\n';
    const trigger = el.motionTrigger || (preset.category === 'hover' ? 'hover' : 'load');
    if (trigger === 'hover' && preset.hoverRule) {
      css += '.' + name + '{' + preset.rule(dur) + '}\n';
      css += '.' + name + ':hover{' + preset.hoverRule + '}\n';
    } else if (preset.rule(dur)) {
      css += '.' + name + '{' + preset.rule(dur) + '}\n';
    }
    return css;
  }

  /** Compute css for element. Returns the result of cssForElementLegacy. */
  function cssForElement(el, className) {
    if (typeof MotionCompile !== 'undefined' && MotionCompile.cssForElement) {
      const out = MotionCompile.cssForElement(el, className);
      if (out) return out;
    }
    return cssForElementLegacy(el, className);
  }

  /** Collect page css. Returns the result of blocks.filter.join. */
  function collectPageCSS(elements, elCls) {
    if (typeof MotionCompile !== 'undefined' && MotionCompile.collectPageCSS) {
      return MotionCompile.collectPageCSS(elements, elCls);
    }
    const used = {};
    const blocks = [];
    Object.keys(elements || {}).forEach(/** Update used from Object.keys. */ function (id) {
      const el = elements[id];
      if (!el || !el.motionPreset || used[el.motionPreset]) return;
      const preset = get(el.motionPreset);
      if (!preset || !preset.keyframes) return;
      used[el.motionPreset] = true;
      blocks.push(preset.keyframes);
    });
    Object.keys(elements || {}).forEach(/** Apply get and cssForElementLegacy to this entry. */ function (id) {
      const el = elements[id];
      if (!el || !el.motionPreset) return;
      const preset = get(el.motionPreset);
      if (!preset || preset.category !== 'hover') return;
      blocks.push(cssForElementLegacy(el, elCls(el)));
    });
    return blocks.filter(Boolean).join('\n');
  }

  /** Compute summary from elements. Returns an object containing counts, presets. */
  function summaryFromElements(elements) {
    const counts = { entrance: 0, hover: 0, exit: 0, lottie: 0 };
    const presets = [];
    Object.values(elements || {}).forEach(/** Update counts.lottie, counts.cat, counts from Object.values. */ function (el) {
      if (el.type === 'lottie') counts.lottie++;
      if (typeof MotionTimeline !== 'undefined' && MotionTimeline.ensureMotion) {
        MotionTimeline.ensureMotion(el);
      }
      if (el.motion && el.motion.tracks && el.motion.tracks.length) {
        const cat = el.motion.trigger === 'hover' ? 'hover'
          : (el.motion.fromPreset && get(el.motion.fromPreset) && get(el.motion.fromPreset).category === 'exit') ? 'exit'
          : 'entrance';
        counts[cat] = (counts[cat] || 0) + 1;
        const label = el.motion.fromPreset && get(el.motion.fromPreset)
          ? get(el.motion.fromPreset).name
          : 'Custom timeline';
        if (presets.indexOf(label) < 0) presets.push(label);
        return;
      }
      if (!el.motionPreset) return;
      const p = get(el.motionPreset);
      if (!p) return;
      counts[p.category] = (counts[p.category] || 0) + 1;
      if (presets.indexOf(p.name) < 0) presets.push(p.name);
    });
    return { counts: counts, presets: presets };
  }

  /** One preset per category (entrance + hover can coexist; same category replaces). */
  function _presetsKeepingOtherCategories(el, nextPreset) {
    const keep = resolveApplied(el).filter(/** Reuse p and exclude matching p.category and next preset.category. */ function (id) {
      const p = get(id);
      return p && p.category !== nextPreset.category;
    });
    keep.push(nextPreset.id);
    return keep;
  }

  /** Compute primary non hover id. */
  function _primaryNonHoverId(presetIds) {
    for (var i = 0; i < presetIds.length; i++) {
      var p = get(presetIds[i]);
      if (p && p.category !== 'hover') return presetIds[i];
    }
    return null;
  }

  /** Apply to element. Returns preset. */
  function applyToElement(elementId, presetId) {
    const preset = get(presetId);
    if (!preset || typeof State === 'undefined') return null;
    const existing = State.getElement(elementId);
    const merged = _presetsKeepingOtherCategories(existing, preset);
    const trigger = preset.category === 'hover' ? 'hover' : 'load';
    const primaryId = _primaryNonHoverId(merged) || preset.id;
    const primary = get(primaryId) || preset;

    let patch = {
      motionPreset: primaryId,
      motionPresets: merged,
      motionDuration: primary.duration,
      motionTrigger: primary.category === 'hover' ? 'hover' : 'load',
    };

    if (typeof MotionTimeline !== 'undefined' && MotionTimeline.expandPreset) {
      // Timeline always tracks the non-hover (entrance/exit) when one exists —
      // hover is kept in motionPresets and compiled as :hover CSS alongside it.
      const timelinePreset = primary.category === 'hover' ? preset : primary;
      const timelineTrigger = timelinePreset.category === 'hover' ? 'hover' : 'load';
      const motion = MotionTimeline.expandPreset(timelinePreset, {
        durationMs: timelinePreset.duration,
        trigger: timelineTrigger,
      });
      patch = Object.assign(patch, MotionTimeline.applyMotionPatch(motion, timelinePreset.id));
      patch.motionPresets = merged;
      patch.motionPreset = primaryId;
    }

    State.updateElement(elementId, patch);
    if (State.getProtoLinksFrom && preset.protoAnimation && preset.protoAnimation !== 'none'
        && preset.category !== 'hover') {
      const links = State.getProtoLinksFrom(elementId) || [];
      if (links[0] && links[0].id) applyToProtoLink(links[0].id, presetId);
    }
    return preset;
  }

  /** Remove one preset; keep other categories. */
  function removePresetFromElement(elementId, presetId) {
    if (!presetId || typeof State === 'undefined') return;
    const el = State.getElement(elementId);
    if (!el) return;
    const remaining = resolveApplied(el).filter(/** Exclude matching id and preset id. */ function (id) { return id !== presetId; });
    if (!remaining.length) {
      clearElementMotion(elementId);
      return;
    }
    const primaryId = _primaryNonHoverId(remaining) || remaining[0];
    const primary = get(primaryId);
    if (!primary) {
      clearElementMotion(elementId);
      return;
    }
    const trigger = primary.category === 'hover' ? 'hover' : 'load';
    let patch = {
      motionPreset: primaryId,
      motionPresets: remaining,
      motionDuration: primary.duration,
      motionTrigger: trigger,
    };
    if (typeof MotionTimeline !== 'undefined' && MotionTimeline.expandPreset) {
      const motion = MotionTimeline.expandPreset(primary, {
        durationMs: primary.duration,
        trigger: trigger,
      });
      patch = Object.assign(patch, MotionTimeline.applyMotionPatch(motion, primaryId));
      patch.motionPresets = remaining;
    }
    State.updateElement(elementId, patch);
  }

  /** Resolve applied. Returns a derived array. */
  function resolveApplied(el) {
    if (!el) return [];
    const ids = new Set();
    if (Array.isArray(el.motionPresets)) {
      el.motionPresets.forEach(/** Apply get and ids.add to this entry. */ function (id) { if (get(id)) ids.add(id); });
    }
    if (el.motionPreset && get(el.motionPreset)) ids.add(el.motionPreset);
    if (el.motion && el.motion.fromPreset && get(el.motion.fromPreset)) ids.add(el.motion.fromPreset);
    if (Array.isArray(el.motionClasses)) {
      el.motionClasses.forEach(/** Apply ids.add to this entry. */ function (cls) {
        const presetId = CLASS_TO_PRESET[cls];
        if (presetId) ids.add(presetId);
      });
    }
    detectFromRawHtml(el).forEach(/** Apply ids.add to this entry. */ function (id) { ids.add(id); });
    if (typeof State !== 'undefined' && State.getProtoLinksFrom) {
      (State.getProtoLinksFrom(el.id) || []).forEach(/** Apply _protoAnimToPreset and ids.add to this entry. */ function (link) {
        const presetId = _protoAnimToPreset(link.animation);
        if (presetId) ids.add(presetId);
      });
    }
    return Array.from(ids);
  }

  /** Compute motion props from dom. Returns props. */
  function motionPropsFromDom(node, cs) {
    const detected = detectFromDomNode(node, cs);
    if (!detected.ids.length) return null;
    const primary = detected.ids[0];
    const preset = get(primary);
    const props = {
      motionPresets: detected.ids,
      motionPreset: primary,
      motionClasses: detected.classes,
      motionDuration: preset ? preset.duration : undefined,
      motionTrigger: preset && preset.category === 'hover' ? 'hover' : 'load',
    };
    if (typeof MotionTimeline !== 'undefined' && MotionTimeline.expandPreset) {
      const motion = MotionTimeline.expandPreset(primary, {
        durationMs: props.motionDuration,
        trigger: props.motionTrigger,
      });
      if (motion) props.motion = motion;
    }
    return props;
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  /** Clear proto motion. */
  function _clearProtoMotion(elementId) {
    if (typeof State === 'undefined' || !State.getProtoLinksFrom || !State.updateProtoLink) return;
    (State.getProtoLinksFrom(elementId) || []).forEach(/** Apply State.updateProtoLink to this entry. */ function (link) {
      if (link && link.id) State.updateProtoLink(link.id, { animation: 'none' });
    });
  }

  /** Clear element motion. */
  function clearElementMotion(elementId) {
    _writeMotion(elementId, null);
    _clearProtoMotion(elementId);
  }

  /** Write motion. */
  function _writeMotion(elementId, motion) {
    if (typeof State === 'undefined') return;
    const patch = (typeof MotionTimeline !== 'undefined' && MotionTimeline.applyMotionPatch)
      ? MotionTimeline.applyMotionPatch(motion)
      : { motion: motion };
    if (!motion) {
      State.updateElement(elementId, typeof MotionTimeline !== 'undefined'
        ? MotionTimeline.clearMotionPatch()
        : { motion: null, motionPreset: null, motionPresets: null, motionDuration: null, motionTrigger: null });
    } else {
      State.updateElement(elementId, patch);
    }
    if (typeof Canvas !== 'undefined') {
      Canvas.renderAll();
      if (typeof Canvas._syncHighlight === 'function') Canvas._syncHighlight();
    }
  }

  /** Render panel. */
  function renderPanel(container, elementId) {
    if (!container) return;
    /** Clamp pct. Returns the result of Math.max. */
    function clampPct(t) {
      const n = Number(t);
      if (!isFinite(n)) return 0;
      return Math.max(0, Math.min(1, n));
    }
    const el = elementId && typeof State !== 'undefined' ? State.getElement(elementId) : null;
    if (el && typeof MotionTimeline !== 'undefined') MotionTimeline.ensureMotion(el);
    const applied = resolveApplied(el);
    const appliedSet = new Set(applied);
    const motion = el && el.motion && el.motion.tracks && el.motion.tracks.length ? el.motion : null;
    const cats = ['entrance', 'hover', 'exit'];
    let html = '';

    html += '<p class="motion-hint">Presets expand into a timeline. Export as CSS (+ tiny runtime for click / in-view).</p>';

    if (applied.length || motion) {
      const names = applied.length
        ? applied.map(/** Select p.name or reuse id. */ function (id) {
            const p = get(id);
            return p ? p.name : id;
          }).join(', ')
        : 'Custom timeline';
      html += '<div class="motion-applied-summary"><span class="motion-applied-label">Applied</span> ' + _esc(names)
        + (motion && !motion.fromPreset ? ' <em>(edited)</em>' : '') + '</div>';
    }

    html += '<div class="motion-preset-grid">';
    html += '<div class="motion-preset-row motion-preset-none-row">';
    html += '<button type="button" class="motion-preset-btn motion-preset-none' + (!applied.length && !motion ? ' active' : '') + '" data-preset="" title="Remove motion">None</button>';
    html += '</div>';
    cats.forEach(/** Update html from cats. */ function (cat) {
      const items = list(cat);
      if (!items.length) return;
      html += '<div class="motion-preset-cat">' + cat.charAt(0).toUpperCase() + cat.slice(1) + '</div>';
      html += '<div class="motion-preset-row">';
      items.forEach(/** Update html from items. */ function (p) {
        const active = appliedSet.has(p.id) ? ' active' : '';
        html += '<button type="button" class="motion-preset-btn' + active + '" data-preset="' + p.id + '" title="' + _esc(p.name) + '">' + _esc(p.name) + '</button>';
      });
      html += '</div>';
    });
    html += '</div>';

    if (el) {
      html += '<div class="motion-timeline">';
      html += '<div class="motion-timeline-head"><span>Timeline</span>';
      html += '<button type="button" class="motion-play-btn" id="motion-play-btn" title="Replay on canvas">Replay</button>';
      html += '<button type="button" class="motion-play-btn motion-play-lcr" id="motion-play-lcr" title="Open live preview">Preview</button></div>';

      const selIds = (typeof State !== 'undefined' && State.getSelectedIds) ? State.getSelectedIds() : [];
      if (selIds.length >= 2) {
        html += '<div class="motion-stagger">';
        html += '<div class="motion-stagger-label">Stagger selection (' + selIds.length + ')</div>';
        html += '<div class="motion-stagger-grid">';
        html += '<label class="motion-field">Step (ms) <input type="number" id="motion-stagger-step" min="0" max="2000" step="10" value="80"/></label>';
        html += '<label class="motion-field">Order <select id="motion-stagger-order">';
        [['position', 'Position'], ['selection', 'Selection'], ['layer', 'Layer']].forEach(/** Update html from the current entry. */ function (o) {
          html += '<option value="' + o[0] + '">' + o[1] + '</option>';
        });
        html += '</select></label>';
        html += '<label class="motion-field">Axis <select id="motion-stagger-axis">';
        [['auto', 'Auto'], ['vertical', 'Vertical'], ['horizontal', 'Horizontal']].forEach(/** Update html from the current entry. */ function (o) {
          html += '<option value="' + o[0] + '">' + o[1] + '</option>';
        });
        html += '</select></label>';
        html += '<label class="motion-field">From <select id="motion-stagger-from">';
        [['start', 'Start'], ['end', 'End'], ['center', 'Center']].forEach(/** Update html from the current entry. */ function (o) {
          html += '<option value="' + o[0] + '">' + o[1] + '</option>';
        });
        html += '</select></label>';
        html += '<label class="motion-field">Curve <select id="motion-stagger-curve">';
        [['linear', 'Linear'], ['easeOut', 'Ease out'], ['easeIn', 'Ease in'], ['easeInOut', 'Ease in-out']].forEach(/** Update html from the current entry. */ function (o) {
          html += '<option value="' + o[0] + '">' + o[1] + '</option>';
        });
        html += '</select></label>';
        html += '</div>';
        html += '<label class="motion-stagger-check"><input type="checkbox" id="motion-stagger-force"/> Force template on all</label>';
        html += '<div class="motion-stagger-row">';
        html += '<button type="button" id="motion-stagger-apply" class="motion-stagger-apply">Apply stagger</button>';
        html += '<button type="button" id="motion-stagger-preview" class="motion-stagger-preview">Replay on canvas</button>';
        html += '</div>';
        html += '<p class="motion-stagger-hint">Offsets entrance delays across the selection. Curve reshapes the gap; Center waves out from the middle.</p>';
        html += '</div>';
      }

      const trigger = motion ? motion.trigger : 'load';
      html += '<label class="motion-field">Trigger <select id="motion-trigger-select">';
      ['load', 'hover', 'click', 'inView'].forEach(/** Update html from the current entry. */ function (t) {
        html += '<option value="' + t + '"' + (trigger === t ? ' selected' : '') + '>' + t + '</option>';
      });
      html += '</select></label>';

      const easeKey = (motion && motion.ease) || 'smooth';
      html += '<label class="motion-field">Easing <select id="motion-ease-select">';
      const easeOpts = (typeof MotionTimeline !== 'undefined' && MotionTimeline.EASES)
        ? Object.keys(MotionTimeline.EASES) : ['ease', 'smooth', 'spring', 'bouncy'];
      easeOpts.forEach(/** Update html from easeOpts. */ function (k) {
        html += '<option value="' + k + '"' + (easeKey === k ? ' selected' : '') + '>' + k + '</option>';
      });
      html += '</select></label>';

      const dur = motion && typeof MotionTimeline !== 'undefined'
        ? MotionTimeline.primaryDuration(motion) : (el.motionDuration || 500);
      html += '<label class="motion-field">Duration (ms) <input type="number" id="motion-duration-input" min="50" max="8000" step="50" value="' + dur + '"/></label>';

      if (motion && motion.tracks.length) {
        const scrubT = 0;
        const scrubLabel = (typeof MotionCompile !== 'undefined' && MotionCompile.scrubSummaryAbsolute)
          ? MotionCompile.scrubSummaryAbsolute(motion, scrubT)
          : ((typeof MotionTimeline !== 'undefined' && MotionTimeline.scrubSummary)
            ? MotionTimeline.scrubSummary(motion, scrubT) : '');
        html += '<div class="motion-scrub">';
        html += '<label class="motion-field">Scrub <input type="range" id="motion-scrub" min="0" max="100" step="1" value="0"/></label>';
        html += '<div class="motion-scrub-readout" id="motion-scrub-readout">' + _esc(scrubLabel || '0%') + '</div>';
        html += '</div>';

        html += '<div class="motion-tracks">';
        motion.tracks.forEach(/** Update html from motion.tracks. */ function (tr) {
          html += '<div class="motion-track-block" data-track="' + _esc(tr.id) + '">';
          html += '<div class="motion-track" data-track="' + _esc(tr.id) + '">';
          html += '<div class="motion-track-label">' + _esc(tr.prop) + '</div>';
          html += '<div class="motion-track-rail" data-rail-track="' + _esc(tr.id) + '">';
          html += '<span class="motion-playhead" id="motion-playhead-' + _esc(tr.id) + '" style="left:0%"></span>';
          (tr.keyframes || []).forEach(/** Update html from the current entry. */ function (kf) {
            html += '<button type="button" class="motion-kf" data-kf-track="' + _esc(tr.id) + '" data-kf-t="' + kf.t + '"'
              + ' style="left:' + (clampPct(kf.t) * 100) + '%" title="' + Math.round(kf.t * 100) + '% = ' + kf.v + '"></button>';
          });
          html += '</div>';
          html += '<button type="button" class="motion-track-remove" data-remove-track="' + _esc(tr.id) + '" title="Remove track">×</button>';
          html += '</div>';
          html += '<div class="motion-track-controls">';
          html += '<label>Delay <input type="number" class="motion-delay-input" data-delay-track="' + _esc(tr.id) + '" min="0" max="5000" step="25" value="' + (tr.delayMs || 0) + '"/></label>';
          html += '<button type="button" class="motion-add-kf" data-add-kf="' + _esc(tr.id) + '">+ Keyframe</button>';
          html += '</div>';
          html += '<div class="motion-kf-editor" data-kf-editor="' + _esc(tr.id) + '" hidden>';
          html += '<label>t% <input type="number" class="motion-kf-t" min="0" max="100" step="1" value="50"/></label>';
          html += '<label>value <input type="number" class="motion-kf-v" step="0.01" value="0"/></label>';
          html += '<button type="button" class="motion-kf-apply" data-kf-apply="' + _esc(tr.id) + '">Set</button>';
          html += '<button type="button" class="motion-kf-delete" data-kf-delete="' + _esc(tr.id) + '">Delete</button>';
          html += '</div>';
          html += '</div>';
        });
        html += '</div>';
      } else {
        html += '<p class="motion-empty">Pick a preset or add a track to start a timeline.</p>';
      }

      html += '<div class="motion-track-add-row">';
      html += '<select id="motion-add-prop">';
      (typeof MotionTimeline !== 'undefined' ? MotionTimeline.PROPS : ['opacity', 'x', 'y', 'scale', 'rotate', 'blur']).forEach(/** Update html from the current entry. */ function (p) {
        html += '<option value="' + p + '">' + p + '</option>';
      });
      html += '</select>';
      html += '<button type="button" id="motion-add-track" class="motion-add-track">+ Track</button>';
      html += '</div>';
      html += '</div>';
    }

    if (el && (applied.length || motion)) {
      html += '<button type="button" class="motion-preset-clear" id="motion-preset-clear">Clear motion</button>';
    }
    container.innerHTML = html;

    container.querySelectorAll('.motion-preset-btn').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run clearElementMotion and UI.showToast. */ function () {
        if (!elementId) return;
        const presetId = btn.dataset.preset;
        if (!presetId) {
          clearElementMotion(elementId);
          if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Motion cleared');
          renderPanel(container, elementId);
          return;
        }
        const current = State.getElement(elementId);
        const on = resolveApplied(current);
        if (on.indexOf(presetId) >= 0) {
          // Toggle off only this preset — keep entrance/hover of other categories
          removePresetFromElement(elementId, presetId);
          if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Removed: ' + btn.textContent);
        } else {
          applyToElement(elementId, presetId);
          if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Motion: ' + btn.textContent);
        }
        renderPanel(container, elementId);
      });
    });

    const clearBtn = container.querySelector('#motion-preset-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', /** Handle click for clearBtn; run clearElementMotion and renderPanel. */ function () {
        clearElementMotion(elementId);
        renderPanel(container, elementId);
      });
    }

    const playBtn = container.querySelector('#motion-play-btn');
    if (playBtn) {
      playBtn.addEventListener('click', /** Handle click for playBtn; run State.getSelectedIds and Canvas.replayMotion. */ function () {
        const ids = (State.getSelectedIds && State.getSelectedIds()) || (elementId ? [elementId] : []);
        if (typeof Canvas !== 'undefined' && Canvas.replayMotion) {
          Canvas.replayMotion(ids.length ? ids : [elementId]);
          if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Replaying motion');
        } else if (typeof UI !== 'undefined' && typeof UI.handlePreview === 'function') {
          UI.handlePreview();
        }
      });
    }
    const lcrBtn = container.querySelector('#motion-play-lcr');
    if (lcrBtn) {
      lcrBtn.addEventListener('click', /** Handle click for lcrBtn; run UI.handlePreview and UI.showToast. */ function () {
        if (typeof UI !== 'undefined' && typeof UI.handlePreview === 'function') {
          UI.handlePreview();
          if (typeof UI.showToast === 'function') UI.showToast('Opened live preview');
        } else if (typeof CanvasPreview !== 'undefined' && CanvasPreview.setMode) {
          CanvasPreview.setMode('preview');
        }
      });
    }

    const staggerBtn = container.querySelector('#motion-stagger-apply');
    if (staggerBtn) {
      staggerBtn.addEventListener('click', /** Handle click for staggerBtn; run State.getSelectedIds and Number. */ function () {
        const ids = State.getSelectedIds() || [];
        if (ids.length < 2 || typeof MotionTimeline === 'undefined') return;
        const step = Math.max(0, Number((container.querySelector('#motion-stagger-step') || {}).value) || 80);
        const order = (container.querySelector('#motion-stagger-order') || {}).value || 'position';
        const axis = (container.querySelector('#motion-stagger-axis') || {}).value || 'auto';
        const from = (container.querySelector('#motion-stagger-from') || {}).value || 'start';
        const curve = (container.querySelector('#motion-stagger-curve') || {}).value || 'linear';
        const force = !!(container.querySelector('#motion-stagger-force') || {}).checked;
        const els = ids.map(/** Read element. */ function (id) { return State.getElement(id); }).filter(Boolean);
        const primary = State.getElement(elementId);
        const template = primary ? MotionTimeline.motionFromElement(primary) : null;
        const layerOrder = (typeof State.getLayerOrder === 'function') ? State.getLayerOrder() : [];
        const results = MotionTimeline.staggerElements(els, step, {
          order: order,
          axis: axis,
          from: from,
          curve: curve,
          forceTemplate: force,
          template: template || 'fade-in-up',
          layerOrder: layerOrder,
        });
        results.forEach(/** Apply State.updateElement to this entry. */ function (row) {
          State.updateElement(row.id, row.patch);
        });
        if (typeof Canvas !== 'undefined') {
          Canvas.renderAll();
          if (typeof Canvas._syncHighlight === 'function') Canvas._syncHighlight();
          if (Canvas.replayMotion) {
            setTimeout(/** Defer Canvas.replayMotion until this scheduled callback. */ function () {
              Canvas.replayMotion(results.map(/** Select r.id. */ function (r) { return r.id; }));
            }, 30);
          }
        }
        if (typeof UI !== 'undefined' && UI.showToast) {
          UI.showToast('Staggered ' + results.length + ' · ' + step + 'ms · ' + curve);
        }
        renderPanel(container, elementId);
      });
    }

    const staggerPreview = container.querySelector('#motion-stagger-preview');
    if (staggerPreview) {
      staggerPreview.addEventListener('click', /** Handle click for staggerPreview; run State.getSelectedIds and Canvas.replayMotion. */ function () {
        const ids = State.getSelectedIds() || [];
        if (typeof Canvas !== 'undefined' && Canvas.replayMotion) {
          Canvas.replayMotion(ids);
          if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Replaying stagger');
        }
      });
    }

    const triggerSel = container.querySelector('#motion-trigger-select');
    if (triggerSel) {
      triggerSel.addEventListener('change', /** Handle change for triggerSel; run State.getElement and MotionTimeline.ensureMotion. */ function () {
        const cur = State.getElement(elementId);
        if (!cur) return;
        let m = (typeof MotionTimeline !== 'undefined' && MotionTimeline.ensureMotion)
          ? MotionTimeline.ensureMotion(cur) : cur.motion;
        if (!m) {
          m = MotionTimeline.expandPreset('fade-in');
        }
        m = Object.assign({}, m, { trigger: triggerSel.value, fromPreset: null });
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    }

    const easeSel = container.querySelector('#motion-ease-select');
    if (easeSel) {
      easeSel.addEventListener('change', /** Handle change for easeSel; run State.getElement and MotionTimeline.ensureMotion. */ function () {
        const cur = State.getElement(elementId);
        let m = MotionTimeline.ensureMotion(cur);
        if (!m) m = MotionTimeline.expandPreset('fade-in');
        m = Object.assign({}, m, { ease: easeSel.value, fromPreset: null });
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    }

    const durInput = container.querySelector('#motion-duration-input');
    if (durInput) {
      durInput.addEventListener('change', /** Handle change for durInput; run State.getElement and MotionTimeline.ensureMotion. */ function () {
        const cur = State.getElement(elementId);
        let m = MotionTimeline.ensureMotion(cur);
        if (!m) m = MotionTimeline.expandPreset('fade-in');
        const ms = Math.max(50, Number(durInput.value) || 500);
        m = Object.assign({}, m, {
          fromPreset: null,
          tracks: (m.tracks || []).map(/** Compute assign. */ function (tr) {
            return Object.assign({}, tr, { durationMs: ms });
          }),
        });
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    }

    const addBtn = container.querySelector('#motion-add-track');
    if (addBtn) {
      addBtn.addEventListener('click', /** Handle click for addBtn; run container.querySelector and State.getElement. */ function () {
        const prop = (container.querySelector('#motion-add-prop') || {}).value || 'opacity';
        const cur = State.getElement(elementId);
        let m = MotionTimeline.ensureMotion(cur);
        if (!m) m = MotionTimeline.expandPreset('fade-in');
        m = MotionTimeline.addTrack(m, prop);
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    }

    container.querySelectorAll('[data-remove-track]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run State.getElement and MotionTimeline.ensureMotion. */ function () {
        const cur = State.getElement(elementId);
        let m = MotionTimeline.ensureMotion(cur);
        if (!m) return;
        m = MotionTimeline.removeTrack(m, btn.getAttribute('data-remove-track'));
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    });

    /** Compute current motion. Returns m. */
    function _currentMotion() {
      const cur = State.getElement(elementId);
      let m = MotionTimeline.ensureMotion(cur);
      if (!m) m = MotionTimeline.expandPreset('fade-in');
      return m;
    }

    /** Apply scrub preview. */
    function _applyScrubPreview(t) {
      const cur = State.getElement(elementId);
      const m = cur && MotionTimeline.motionFromElement(cur);
      const readout = container.querySelector('#motion-scrub-readout');
      if (readout) {
        const sum = (typeof MotionCompile !== 'undefined' && MotionCompile.scrubSummaryAbsolute)
          ? MotionCompile.scrubSummaryAbsolute(m, t)
          : MotionTimeline.scrubSummary(m, t);
        readout.textContent = (sum || '') + ' · ' + Math.round(t * 100) + '%';
      }
      container.querySelectorAll('.motion-playhead').forEach(/** Update ph.style.left from container.querySelectorAll. */ function (ph) {
        ph.style.left = (clampPct(t) * 100) + '%';
      });
      const dom = document.querySelector('[data-element-id="' + String(elementId).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"]');
      if (!dom || !m) return;
      const decls = (typeof MotionCompile !== 'undefined' && MotionCompile.declsAtAbsolute)
        ? MotionCompile.declsAtAbsolute(m, t)
        : MotionTimeline.declsAt(m, t);
      if (!dom.dataset.svMotionScrubBackup) {
        dom.dataset.svMotionScrubBackup = JSON.stringify({
          opacity: dom.style.opacity || '',
          transform: dom.style.transform || '',
          filter: dom.style.filter || '',
        });
      }
      dom.style.opacity = '';
      dom.style.transform = '';
      dom.style.filter = '';
      decls.split(';').forEach(/** Update dom.style.opacity, dom.style.transform, dom.style.filter from decls.split. */ function (part) {
        const i = part.indexOf(':');
        if (i < 0) return;
        const prop = part.slice(0, i).trim();
        const val = part.slice(i + 1).trim();
        if (prop === 'opacity') dom.style.opacity = val;
        if (prop === 'transform') dom.style.transform = val;
        if (prop === 'filter') dom.style.filter = val;
      });
    }

    /** Clear scrub preview. */
    function _clearScrubPreview() {
      const dom = document.querySelector('[data-element-id="' + String(elementId).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"]');
      if (!dom || !dom.dataset.svMotionScrubBackup) return;
      try {
        const b = JSON.parse(dom.dataset.svMotionScrubBackup);
        dom.style.opacity = b.opacity || '';
        dom.style.transform = b.transform || '';
        dom.style.filter = b.filter || '';
      } catch (_) {}
      delete dom.dataset.svMotionScrubBackup;
    }

    const scrub = container.querySelector('#motion-scrub');
    if (scrub) {
      scrub.addEventListener('input', /** Handle input for scrub; run _applyScrubPreview and Number. */ function () {
        _applyScrubPreview(Number(scrub.value) / 100);
      });
      scrub.addEventListener('change', /** Handle change for scrub. */ function () {
        /* keep preview until next panel refresh / play */
      });
    }

    container.querySelectorAll('.motion-delay-input').forEach(/** Apply input.addEventListener to this entry. */ function (input) {
      input.addEventListener('change', /** Handle change for input; run input.getAttribute and _currentMotion. */ function () {
        const tid = input.getAttribute('data-delay-track');
        let m = _currentMotion();
        m = MotionTimeline.updateTrack(m, tid, { delayMs: Math.max(0, Number(input.value) || 0) });
        _clearScrubPreview();
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    });

    container.querySelectorAll('[data-add-kf]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and Number. */ function () {
        const tid = btn.getAttribute('data-add-kf');
        const t = scrub ? Number(scrub.value) / 100 : 0.5;
        let m = _currentMotion();
        m = MotionTimeline.addKeyframe(m, tid, t);
        _clearScrubPreview();
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    });

    container.querySelectorAll('.motion-kf').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and Number. */ function () {
        const tid = btn.getAttribute('data-kf-track');
        const t = Number(btn.getAttribute('data-kf-t'));
        const editor = container.querySelector('[data-kf-editor="' + tid + '"]');
        if (!editor) return;
        editor.hidden = false;
        const cur = State.getElement(elementId);
        const m = MotionTimeline.ensureMotion(cur);
        const tr = m && m.tracks.find(/** Match x.id to tid. */ function (x) { return x.id === tid; });
        const v = tr ? MotionTimeline.sampleTrack(tr, t) : 0;
        editor.querySelector('.motion-kf-t').value = Math.round(t * 100);
        editor.querySelector('.motion-kf-v').value = v;
        editor.dataset.activeT = String(t);
        if (scrub) {
          scrub.value = String(Math.round(t * 100));
          _applyScrubPreview(t);
        }
      });
    });

    container.querySelectorAll('[data-kf-apply]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and container.querySelector. */ function () {
        const tid = btn.getAttribute('data-kf-apply');
        const editor = container.querySelector('[data-kf-editor="' + tid + '"]');
        if (!editor) return;
        const tNew = Math.max(0, Math.min(100, Number(editor.querySelector('.motion-kf-t').value) || 0)) / 100;
        const v = Number(editor.querySelector('.motion-kf-v').value);
        const tOld = Number(editor.dataset.activeT);
        let m = _currentMotion();
        if (isFinite(tOld) && Math.abs(tOld - tNew) > 0.001) {
          m = MotionTimeline.removeKeyframe(m, tid, tOld);
        }
        m = MotionTimeline.addKeyframe(m, tid, tNew, v);
        _clearScrubPreview();
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    });

    container.querySelectorAll('[data-kf-delete]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and container.querySelector. */ function () {
        const tid = btn.getAttribute('data-kf-delete');
        const editor = container.querySelector('[data-kf-editor="' + tid + '"]');
        const t = editor ? Number(editor.dataset.activeT) : NaN;
        if (!isFinite(t)) return;
        let m = _currentMotion();
        m = MotionTimeline.removeKeyframe(m, tid, t);
        _clearScrubPreview();
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    });

    container.querySelectorAll('[data-rail-track]').forEach(/** Apply rail.addEventListener to this entry. */ function (rail) {
      rail.addEventListener('dblclick', /** Handle dblclick for rail; run e.target.classList.contains and rail.getBoundingClientRect. */ function (e) {
        if (e.target.classList.contains('motion-kf')) return;
        const rect = rail.getBoundingClientRect();
        const t = rect.width ? (e.clientX - rect.left) / rect.width : 0.5;
        const tid = rail.getAttribute('data-rail-track');
        let m = _currentMotion();
        m = MotionTimeline.addKeyframe(m, tid, t);
        _clearScrubPreview();
        _writeMotion(elementId, m);
        renderPanel(container, elementId);
      });
    });
  }

  /** Initialize the supplied value. */
  function init() {
    /* panel refresh wired from Panel.refresh */
  }

  return {
    PRESETS, get, list, applyToElement, applyToProtoLink, removePresetFromElement, clearElementMotion,
    cssForElement, cssForElementLegacy, collectPageCSS, summaryFromElements, renderPanel, init,
    detectFromDomNode, detectFromClasses, detectFromRawHtml, resolveApplied, motionPropsFromDom,
    _legacyCssForElement: cssForElementLegacy,
  };
})();

globalThis.MotionPresets = MotionPresets;
