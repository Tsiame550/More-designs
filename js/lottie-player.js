/**
 * lottie-player.js — Lottie embed helper for canvas, LCR preview, and export.
 */
const moreLottie = (/** Initialize the lottie player module in its private scope. */ function () {
  'use strict';

  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js';
  const _instances = new WeakMap();

  /** Load lib. Returns a new Promise value. */
  function loadLib() {
    if (window.lottie) return Promise.resolve(window.lottie);
    return new Promise(/** Connect completion and rejection for the load lib promise. */ function (resolve, reject) {
      const s = document.createElement('script');
      s.src = CDN;
      s.onload = /** Compute s.onload. */ function () { resolve(window.lottie); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  /** Parse data url. */
  function _parseDataUrl(src) {
    if (!src || src.indexOf('data:') !== 0) return null;
    try {
      const raw = src.indexOf(',') >= 0 ? src.split(',')[1] : src;
      const json = src.indexOf('base64') >= 0 ? atob(raw) : decodeURIComponent(raw);
      return JSON.parse(json);
    } catch (_) {
      return null;
    }
  }

  /** Parse src. Returns an object containing path, data. */
  function _parseSrc(src) {
    if (!src) return { path: null, data: null };
    if (src.charAt(0) === '{') {
      try { return { path: null, data: JSON.parse(src) }; } catch (_) {}
    }
    const data = _parseDataUrl(src);
    if (data) return { path: null, data: data };
    return { path: src, data: null };
  }

  /** Compute placeholder. */
  function placeholder(label) {
    return '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#eef2ff,#fae8ff);color:#5b21b6;font:12px system-ui,sans-serif;border-radius:inherit;">' +
      (label || 'Lottie') + '</div>';
  }

  /** Mount host and el. */
  async function mount(host, el) {
    if (!host) return;
    destroy(host);
    const src = el.lottieSrc || el.src || '';
      if (!src) {
        host.innerHTML = placeholder(el.label || 'Lottie');
        return;
      }
      host.innerHTML = '';
      host.style.overflow = 'hidden';
      try {
        const lottie = await loadLib();
        const parsed = _parseSrc(src);
        const opts = {
          container: host,
          renderer: 'svg',
          loop: el.lottieLoop !== false,
          autoplay: el.lottieAutoplay !== false,
        };
        if (parsed.data) opts.animationData = parsed.data;
        else opts.path = parsed.path;
      const anim = lottie.loadAnimation(opts);
      const speed = Number(el.lottieSpeed);
      if (speed && speed !== 1) anim.setSpeed(speed);
      _instances.set(host, anim);
    } catch (_) {
      host.innerHTML = placeholder('Lottie error');
    }
  }

  /** Destroy host. */
  function destroy(host) {
    const anim = _instances.get(host);
    if (anim) {
      try { anim.destroy(); } catch (_) {}
      _instances.delete(host);
    }
    if (host) host.innerHTML = '';
  }

  /** Check whether lottie elements. Returns whether the condition matches. */
  function hasLottieElements() {
    if (typeof State === 'undefined') return false;
    return Object.values(State.peekElements()).some(/** Check el.type against lottie and select el.lottie src or select el.src. */ function (el) {
      return el.type === 'lottie' && (el.lottieSrc || el.src);
    });
  }

  /** Export bootstrap. Returns the result of join. */
  function exportBootstrap() {
    return [
      '(function(){',
      'function parseDataUrl(src){',
      '  if(!src||src.indexOf("data:")!==0)return null;',
      '  try{',
      '    var raw=src.indexOf(",")>=0?src.split(",")[1]:src;',
      '    var json=src.indexOf("base64")>=0?atob(raw):decodeURIComponent(raw);',
      '    return JSON.parse(json);',
      '  }catch(e){return null;}',
      '}',
      'function bootLotties(){',
      '  if(!window.lottie)return;',
      '  document.querySelectorAll("[data-sv-lottie]").forEach(function(node){',
      '    if(node.dataset.svLottieBooted)return;',
      '    node.dataset.svLottieBooted="1";',
      '    var src=node.getAttribute("data-sv-lottie");',
      '    var loop=node.getAttribute("data-sv-lottie-loop")!=="0";',
      '    var autoplay=node.getAttribute("data-sv-lottie-autoplay")!=="0";',
      '    var speed=parseFloat(node.getAttribute("data-sv-lottie-speed")||"1")||1;',
      '    var host=document.createElement("div");',
      '    host.style.width="100%";host.style.height="100%";',
      '    node.appendChild(host);',
      '    var opts={container:host,renderer:"svg",loop:loop,autoplay:autoplay};',
      '    var data=parseDataUrl(src);',
      '    if(data)opts.animationData=data; else opts.path=src;',
      '    var anim=lottie.loadAnimation(opts);',
      '    if(speed!==1)anim.setSpeed(speed);',
      '  });',
      '}',
      'function boot(){',
      '  if(window.lottie){bootLotties();return;}',
      '  var s=document.createElement("script");',
      '  s.src="' + CDN + '";',
      '  s.onload=bootLotties;',
      '  document.head.appendChild(s);',
      '}',
      'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);',
      'else boot();',
      '})();',
    ].join('\n');
  }

  /** Compute html inner. */
  function htmlInner(el) {
    let src = el.lottieSrc || el.src || '';
    const loop = el.lottieLoop !== false ? '1' : '0';
    const autoplay = el.lottieAutoplay !== false ? '1' : '0';
    const speed = Number(el.lottieSpeed) || 1;
    if (src && src.charAt(0) === '{') {
      try {
        src = 'data:application/json;base64,' + btoa(unescape(encodeURIComponent(src)));
      } catch (_) {}
    }
    return '<div class="sv-lottie-host" data-sv-lottie="' + String(src).replace(/"/g, '&quot;') + '" data-sv-lottie-loop="' + loop + '" data-sv-lottie-autoplay="' + autoplay + '" data-sv-lottie-speed="' + speed + '" style="width:100%;height:100%;"></div>';
  }

  return { loadLib, mount, destroy, hasLottieElements, exportBootstrap, htmlInner, CDN };
})();

globalThis.moreLottie = moreLottie;
