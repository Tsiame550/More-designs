/**
 * motion-compile.js — Compile element motion timelines to CSS (+ small trigger runtime).
 */
(/** Initialize the motion compile module in its private scope. */ function (root) {
  'use strict';

  /** Compute mt. Returns the value selected by the condition. */
  function _MT() {
    return typeof MotionTimeline !== 'undefined' ? MotionTimeline : null;
  }

  /** Compute anim name for. */
  function animNameFor(el, className) {
    const base = (className || ('sv-' + String((el && el.label) || 'el')))
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-_]/g, '');
    const id = el && el.id ? String(el.id).replace(/[^a-zA-Z0-9]/g, '').slice(-8) : 'x';
    return 'sv-m-' + base + '-' + id;
  }

  /** Check whether runtime trigger. */
  function needsRuntimeTrigger(trigger) {
    return trigger === 'click' || trigger === 'inView';
  }

  /** Resolve motion. */
  function resolveMotion(el) {
    const MT = _MT();
    if (!el) return null;
    if (MT && MT.motionFromElement) return MT.motionFromElement(el);
    if (MT) {
      const m = MT.ensureMotion(el);
      if (m) return m;
    }
    if (el.motion && el.motion.tracks && el.motion.tracks.length) return el.motion;
    return null;
  }

  /** Track delay ms. */
  function trackDelayMs(motion, tr) {
    return Math.max(0, Number(tr && tr.delayMs) || 0) + Math.max(0, Number(motion && motion.staggerMs) || 0);
  }

  /** Compute total span ms. */
  function totalSpanMs(motion) {
    let max = 0;
    (motion.tracks || []).forEach(/** Update max from the current entry. */ function (tr) {
      max = Math.max(max, trackDelayMs(motion, tr) + (Number(tr.durationMs) || 500));
    });
    return max || 500;
  }

  /** Sample merged CSS decls on the absolute 0..1 timeline (delays baked in). */
  function declsAtAbsolute(motion, t01) {
    const MT = _MT();
    if (!MT || !motion) return '';
    const total = totalSpanMs(motion);
    const absMs = Math.max(0, Math.min(1, Number(t01) || 0)) * total;
    const byProp = {};
    (motion.tracks || []).forEach(/** Update localT, byProp from the current entry. */ function (tr) {
      const d = trackDelayMs(motion, tr);
      const dur = Math.max(1, Number(tr.durationMs) || 500);
      let localT;
      if (absMs <= d) localT = 0;
      else if (absMs >= d + dur) localT = 1;
      else localT = (absMs - d) / dur;
      byProp[tr.prop] = MT.sampleTrack(tr, localT);
    });
    const parts = [];
    if (byProp.opacity != null) parts.push('opacity:' + byProp.opacity);
    const tf = [];
    if (byProp.x != null) tf.push('translateX(' + byProp.x + 'px)');
    if (byProp.y != null) tf.push('translateY(' + byProp.y + 'px)');
    if (byProp.scale != null) tf.push('scale(' + byProp.scale + ')');
    if (byProp.rotate != null) tf.push('rotate(' + byProp.rotate + 'deg)');
    if (tf.length) parts.push('transform:' + tf.join(' '));
    if (byProp.blur != null) {
      parts.push('filter:' + (byProp.blur ? 'blur(' + byProp.blur + 'px)' : 'none'));
    }
    return parts.join(';');
  }

  /** Collect absolute times. Returns the result of Array.from.map.filter.sort. */
  function collectAbsoluteTimes(motion) {
    const total = totalSpanMs(motion);
    const times = new Set([0, 1]);
    (motion.tracks || []).forEach(/** Apply trackDelayMs and Number to this entry. */ function (tr) {
      const d = trackDelayMs(motion, tr);
      const dur = Math.max(1, Number(tr.durationMs) || 500);
      times.add(d / total);
      times.add((d + dur) / total);
      (tr.keyframes || []).forEach(/** Apply times.add and Number to this entry. */ function (kf) {
        times.add((d + (Number(kf.t) || 0) * dur) / total);
      });
    });
    return Array.from(times)
      .map(/** Compute max. */ function (t) { return Math.max(0, Math.min(1, t)); })
      .filter(/** Match arr.index of to i. */ function (t, i, arr) { return arr.indexOf(t) === i; })
      .sort(/** Compare a with b. */ function (a, b) { return a - b; });
  }

  /** Build keyframes. */
  function buildKeyframes(motion, name) {
    const MT = _MT();
    if (!MT || !motion) return '';
    const times = collectAbsoluteTimes(motion);
    const lines = times.map(/** Complete times.map; run declsAtAbsolute. */ function (t) {
      const pct = Math.round(t * 1000) / 10;
      const decls = declsAtAbsolute(motion, t);
      return '  ' + pct + '%{' + decls + '}';
    });
    return '@keyframes ' + name + '{\n' + lines.join('\n') + '\n}';
  }

  /** Compute animation shorthand. */
  function animationShorthand(motion, name) {
    const MT = _MT();
    const animDur = totalSpanMs(motion);
    const ease = MT ? MT.resolveEase(motion.ease) : 'ease';
    let fill = motion.fillMode || 'both';
    // Entrance load + fill both locks transform/opacity after play, which
    // blocks companion hover transitions. backwards releases to the cascade.
    if ((motion.trigger || 'load') === 'load' && fill === 'both') {
      const from = motion.fromPreset;
      const preset = (from && typeof MotionPresets !== 'undefined' && MotionPresets.get)
        ? MotionPresets.get(from) : null;
      if (!preset || preset.category !== 'exit') fill = 'backwards';
    }
    let iter = 1;
    (motion.tracks || []).forEach(/** Update iter from the current entry. */ function (tr) {
      if (tr.iterations === 'infinite') iter = 'infinite';
    });
    // Delays are baked into keyframe timing — no separate animation-delay.
    return 'animation:' + name + ' ' + animDur + 'ms ' + ease + ' ' + iter + ' ' + fill;
  }

  /** Compute scrub summary absolute. Returns the result of map.join. */
  function scrubSummaryAbsolute(motion, t01) {
    const MT = _MT();
    if (!MT || !motion) return '';
    const total = totalSpanMs(motion);
    const absMs = Math.max(0, Math.min(1, Number(t01) || 0)) * total;
    return (motion.tracks || []).map(/** Complete map; run trackDelayMs and Number. */ function (tr) {
      const d = trackDelayMs(motion, tr);
      const dur = Math.max(1, Number(tr.durationMs) || 500);
      let localT;
      if (absMs <= d) localT = 0;
      else if (absMs >= d + dur) localT = 1;
      else localT = (absMs - d) / dur;
      const v = Math.round(MT.sampleTrack(tr, localT) * 1000) / 1000;
      return tr.prop + '=' + v;
    }).join(' · ');
  }

  /** Compute reduced motion css. */
  function reducedMotionCSS() {
    return '@media (prefers-reduced-motion:reduce){'
      + '*,*::before,*::after{'
      + 'animation-duration:.01ms!important;'
      + 'animation-iteration-count:1!important;'
      + 'transition-duration:.01ms!important;'
      + 'scroll-behavior:auto!important;'
      + '}'
      + '}';
  }

  /** Compute hover end decls. Returns the result of MT.declsAt. */
  function hoverEndDecls(motion) {
    const MT = _MT();
    if (!MT) return '';
    return MT.declsAt(motion, 1);
  }

  /** Compute hover transition. */
  function hoverTransition(motion) {
    const MT = _MT();
    const dur = MT ? MT.primaryDuration(motion) : 200;
    const ease = MT ? MT.resolveEase(motion.ease) : 'ease';
    const props = ['opacity', 'transform', 'filter'];
    return 'transition:' + props.map(/** Complete props.map. */ function (p) {
      return p + ' ' + dur + 'ms ' + ease;
    }).join(',');
  }

  /**
   * Inline CSS declarations for _buildCSSProps (animation or transition line).
   * Returns array of CSS lines (without trailing issues).
   */
  function cssPropLines(el, className) {
    const motion = resolveMotion(el);
    const lines = [];
    if (motion) {
      const name = animNameFor(el, className);
      const trigger = motion.trigger || 'load';

      if (trigger === 'hover') {
        const line = hoverTransition(motion);
        if (line) lines.push(line + ';');
      } else {
        const short = animationShorthand(motion, name);
        if (needsRuntimeTrigger(trigger)) {
          lines.push(short + ';');
          lines.push('animation-play-state:paused;');
        } else {
          lines.push(short + ';');
        }
      }
    }

    // Companion hover transition when entrance timeline is primary
    if ((!motion || motion.trigger !== 'hover')
        && typeof MotionPresets !== 'undefined' && MotionPresets.resolveApplied) {
      const applied = MotionPresets.resolveApplied(el);
      for (var i = 0; i < applied.length; i++) {
        const preset = MotionPresets.get(applied[i]);
        if (!preset || preset.category !== 'hover') continue;
        if (preset.rule) {
          const base = preset.rule(preset.duration || 200);
          if (base) lines.push(base.replace(/;$/, '') + ';');
        }
        break;
      }
    }
    return lines;
  }

  /**
   * Full CSS block: keyframes + class rules (hover, play-state).
   */
  function cssForElement(el, className) {
    const motion = resolveMotion(el);
    if (!motion) {
      // Legacy fallback via MotionPresets string keyframes
      if (el && el.motionPreset && typeof MotionPresets !== 'undefined' && MotionPresets.cssForElement) {
        return MotionPresets.cssForElementLegacy
          ? MotionPresets.cssForElementLegacy(el, className)
          : '';
      }
      return '';
    }
    const cls = className || ('sv-' + String(el.label || 'el').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''));
    const name = animNameFor(el, cls);
    const trigger = motion.trigger || 'load';
    let css = '';

    if (trigger === 'hover') {
      // Multi-step hover (e.g. shake): prefer animation on :hover
      const hasMid = (motion.tracks || []).some(/** Compute some. */ function (tr) {
        return (tr.keyframes || []).some(/** Check kf.t against 0 and check kf.t against 1. */ function (kf) { return kf.t > 0 && kf.t < 1; });
      });
      if (hasMid) {
        css += buildKeyframes(motion, name) + '\n';
        css += '.' + cls + '{' + hoverTransition(motion) + ';}\n';
        css += '.' + cls + ':hover{animation:' + name + ' ' + (_MT() ? _MT().primaryDuration(motion) : 400) + 'ms '
          + (_MT() ? _MT().resolveEase(motion.ease) : 'ease') + ' both;}\n';
      } else {
        css += '.' + cls + '{' + hoverTransition(motion) + ';}\n';
        const end = hoverEndDecls(motion);
        if (end) css += '.' + cls + ':hover{' + end + ';}\n';
      }
      return css;
    }

    css += buildKeyframes(motion, name) + '\n';
    const short = animationShorthand(motion, name);
    if (needsRuntimeTrigger(trigger)) {
      css += '.' + cls + '{' + short + ';animation-play-state:paused;}\n';
      css += '.' + cls + '.sv-motion-play{animation-play-state:running;}\n';
    } else {
      css += '.' + cls + '{' + short + ';}\n';
    }
    return css;
  }

  /** Compute hover companion ids. Returns a derived array. */
  function _hoverCompanionIds(el) {
    if (!el || typeof MotionPresets === 'undefined' || !MotionPresets.resolveApplied) return [];
    return MotionPresets.resolveApplied(el).filter(/** Reuse preset and check preset.category against hover. */ function (presetId) {
      const preset = MotionPresets.get(presetId);
      return preset && preset.category === 'hover';
    });
  }

  /** Compute companion hover css. Returns the result of blocks.join. */
  function _companionHoverCSS(el, cls) {
    const ids = _hoverCompanionIds(el);
    if (!ids.length) return '';
    const blocks = [];
    ids.forEach(/** Update css from ids. */ function (presetId) {
      const preset = MotionPresets.get(presetId);
      if (!preset) return;
      const dur = preset.duration || 200;
      let css = '';
      if (preset.keyframes) css += preset.keyframes + '\n';
      // Base transition (no animation lock)
      if (preset.rule && preset.rule(dur)) {
        css += '.' + cls + '{' + preset.rule(dur) + '}\n';
      }
      if (preset.hoverRule) {
        // !important so hover wins over a lingering entrance animation
        const hoverDecls = String(preset.hoverRule).replace(/;?\s*$/, '');
        const important = hoverDecls
          .split(';')
          .map(/** Trim the supplied value. */ function (d) { return d.trim(); })
          .filter(Boolean)
          .map(/** Choose the value for the matching condition. */ function (d) { return /!important/.test(d) ? d : (d + ' !important'); })
          .join(';');
        css += '.' + cls + ':hover{' + important + ';}\n';
        // After entrance settles, keep hover animations able to run
        css += '.' + cls + '.sv-motion-settled:hover{' + important + ';}\n';
      }
      if (css) blocks.push(css);
    });
    return blocks.join('');
  }

  /**
   * Page-level CSS: @keyframes + hover :hover extras + .sv-motion-play.
   * Base animation/transition declarations live on the element via cssPropLines.
   * Entrance + hover presets can both be on the same element — emit both.
   */
  function collectPageCSS(elements, elCls) {
    const blocks = [];
    const seenAnim = {};
    let needsSettle = false;
    Object.keys(elements || {}).forEach(/** Update needsSettle, seenAnim, seenAnim.name from Object.keys. */ function (id) {
      const el = elements[id];
      if (!el) return;
      const motion = resolveMotion(el);
      const cls = typeof elCls === 'function' ? elCls(el) : (elCls || '');

      const hoverCss = _companionHoverCSS(el, cls);
      if (hoverCss) {
        blocks.push(hoverCss);
        if (motion && (motion.trigger || 'load') !== 'hover') needsSettle = true;
      }

      if (!motion) {
        if (el.motionPreset && typeof MotionPresets !== 'undefined' && MotionPresets.get) {
          const preset = MotionPresets.get(el.motionPreset);
          if (preset && preset.keyframes && !seenAnim[el.motionPreset]) {
            seenAnim[el.motionPreset] = true;
            blocks.push(preset.keyframes);
          }
          if (preset && preset.category === 'hover' && typeof elCls === 'function'
              && MotionPresets._legacyCssForElement) {
            blocks.push(MotionPresets._legacyCssForElement(el, elCls(el)));
          }
        }
        return;
      }
      const name = animNameFor(el, cls);
      const trigger = motion.trigger || 'load';

      if (trigger === 'hover') {
        blocks.push(cssForElement(el, cls));
        return;
      }

      if (!seenAnim[name]) {
        seenAnim[name] = true;
        blocks.push(buildKeyframes(motion, name));
      }
      if (needsRuntimeTrigger(trigger)) {
        blocks.push('.' + cls + '.sv-motion-play{animation-play-state:running;}');
      }
    });
    if (needsSettle) {
      blocks.push('.sv-motion-settled{animation-name:none !important;}');
    }
    const body = blocks.filter(Boolean).join('\n');
    if (!body) return '';
    return body + '\n' + reducedMotionCSS();
  }

  /** Compute page needs runtime. Returns need. */
  function pageNeedsRuntime(elements) {
    let need = false;
    Object.keys(elements || {}).forEach(/** Update need from Object.keys. */ function (id) {
      const el = elements[id];
      const m = resolveMotion(el);
      if (m && needsRuntimeTrigger(m.trigger)) need = true;
      // Entrance + hover: settle entrance after it ends so hover can play
      if (m && (m.trigger || 'load') !== 'hover' && _hoverCompanionIds(el).length) need = true;
    });
    return need;
  }

  /** Compute motion data attr. */
  function motionDataAttr(el) {
    const m = resolveMotion(el);
    if (!m) return '';
    if (needsRuntimeTrigger(m.trigger)) {
      return ' data-sv-motion-trigger="' + m.trigger + '"';
    }
    if ((m.trigger || 'load') !== 'hover' && _hoverCompanionIds(el).length) {
      return ' data-sv-motion-trigger="load" data-sv-motion-settle="1"';
    }
    return '';
  }

  /** Tiny runtime: click + inView play, and settle entrance so hover can run. */
  function runtimeScript() {
    return [
      '(function(){',
      'function play(el){if(!el||el.classList.contains("sv-motion-play"))return;el.classList.add("sv-motion-play");}',
      'function settle(el){',
      'if(!el||el.classList.contains("sv-motion-settled"))return;',
      'el.classList.add("sv-motion-settled");',
      'MoreExportStyles.forElement(el).setProperty("animation","none","important");',
      '}',
      'function arm(el){',
      'var t=el.getAttribute("data-sv-motion-trigger");',
      'if(t==="click"){el.addEventListener("click",function(){play(el);},{once:true});}',
      'else if(t==="inView"){',
      'if(!("IntersectionObserver" in window)){play(el);return;}',
      'var io=new IntersectionObserver(function(entries){',
      'entries.forEach(function(e){if(e.isIntersecting){play(e.target);io.unobserve(e.target);}});',
      '},{threshold:0.2});',
      'io.observe(el);',
      '}',
      'else if(t==="load"||el.getAttribute("data-sv-motion-settle")==="1"){',
      'el.addEventListener("animationend",function(ev){',
      'if(ev.target!==el)return;',
      'settle(el);',
      '},{once:true});',
      'if(typeof el.getAnimations==="function"&&!el.getAnimations().some(function(animation){return animation.playState==="running"||animation.playState==="pending";}))settle(el);',
      '}',
      '}',
      'document.querySelectorAll("[data-sv-motion-trigger]").forEach(arm);',
      '})();',
    ].join('');
  }

  const MotionCompile = {
    animNameFor: animNameFor,
    resolveMotion: resolveMotion,
    cssPropLines: cssPropLines,
    cssForElement: cssForElement,
    collectPageCSS: collectPageCSS,
    pageNeedsRuntime: pageNeedsRuntime,
    motionDataAttr: motionDataAttr,
    runtimeScript: runtimeScript,
    needsRuntimeTrigger: needsRuntimeTrigger,
    buildKeyframes: buildKeyframes,
    totalSpanMs: totalSpanMs,
    trackDelayMs: trackDelayMs,
    declsAtAbsolute: declsAtAbsolute,
    scrubSummaryAbsolute: scrubSummaryAbsolute,
    reducedMotionCSS: reducedMotionCSS,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MotionCompile;
  }
  root.MotionCompile = MotionCompile;
})(typeof globalThis !== 'undefined' ? globalThis : this);
