/**
 * canvas-preview.js — more Design Tool
 * Live Context Rendering (LCR) — v2
 *
 * The canvas is the design tool. This pane is the browser.
 * Not a simulation — the real layout engine, running your real HTML+CSS.
 *
 * Modes
 *   editor  — canvas only (default)
 *   split   — editor left, live browser right
 *   preview — full-width live browser
 *
 * v2 features
 *   - State injection  (:hover, :focus, :active, reduced-motion, viewport presets)
 *   - Breakpoint overlay (active breakpoint badge)
 *   - Bridge script    (iframe → parent postMessage for interaction events)
 *   - Viewport width scrubber with live breakpoint indicator
 */

const CanvasPreview = (/** Initialize the canvas preview module in its private scope. */ function () {

  // ── State ─────────────────────────────────────────────────────────────
  let _mode          = 'editor';
  let _syncPending   = false;
  let _lastHtml      = '';
  let _lastCss       = '';
  let _lastJs        = '';
  let _syncT0        = 0;
  let _liveUrl        = null;
  let _injectedState  = null;
  let _injectedTarget = null;
  let _syncTimer      = null;
  let _syncQueued     = false;
  let _lastSrcdocHash = 0;
  let _genBusy        = false;

  const DEFAULT_BREAKPOINTS = [
    { id: 'mobile',  label: 'Mobile',  width: 390  },
    { id: 'tablet',  label: 'Tablet',  width: 768  },
    { id: 'desktop', label: 'Desktop', width: 1440 },
  ];

  /** Read preview breakpoints. Returns default breakpoints. */
  function _getPreviewBreakpoints() {
    const bps = (typeof State !== 'undefined' && State.get && State.get('breakpoints')) || [];
    if (Array.isArray(bps) && bps.length) {
      return bps.map(/** Build a result with id, label, width. */ b => ({
        id: b.id,
        label: b.name || (b.id.charAt(0).toUpperCase() + b.id.slice(1)),
        width: b.width || DEFAULT_BREAKPOINTS.find(/** Match d.id to b.id. */ d => d.id === b.id)?.width || 1440,
      }));
    }
    return DEFAULT_BREAKPOINTS;
  }

  /** Compute preview width map. Returns map. */
  function _previewWidthMap() {
    const map = { desktop: 1440, tablet: 768, mobile: 390 };
    _getPreviewBreakpoints().forEach(/** Update map from _getPreviewBreakpoints. */ b => { if (b.id) map[b.id] = b.width; });
    return map;
  }

  // ── DOM refs ──────────────────────────────────────────────────────────
  let _iframe        = null;
  let _pane          = null;
  let _divider       = null;
  let _badge         = null;
  let _widthTip      = null;
  let _bpBadge       = null;
  let _stateBar      = null;
  let _canvasWrapper = null;
  let _btnEditor     = null;
  let _btnSplit      = null;
  let _btnPreview    = null;

  // ── Preview tail — hover/resize/inject only; nav lives in template-nav.js ──
  /** Compute preview tail script. Returns the value selected by the condition. */
  function _previewTailScript() {
    var parts = [];
    if (typeof TemplateNav !== 'undefined' && TemplateNav.buildPreviewTailScript) {
      parts.push(TemplateNav.buildPreviewTailScript());
    }
    var stamp = _elementStampScript();
    if (stamp) parts.push(stamp);
    return (typeof TemplateNav !== 'undefined' && TemplateNav.composeTailScript)
      ? TemplateNav.composeTailScript(parts) : parts.join('\n');
  }

  /** Compute absolute media html. Returns the transformed text. */
  function _absoluteMediaHtml(html) {
    var origin = (typeof location !== 'undefined' && location.origin) ? location.origin : '';
    if (!origin) return html;
    return String(html || '').replace(/(\s(?:src|poster)\s*=\s*)(["'])(\/(?!\/)[^"']+)\2/gi, /** Complete String.replace. */ function (_m, pre, q, path) {
      return pre + q + origin + path + q;
    });
  }

  /** Compute passthrough iframe html. Returns the result of _absoluteMediaHtml. */
  function _passthroughIframeHtml(rawHtml) {
    var doc = rawHtml;
    // Prepend so proto clicks are marked before the template nav bridge runs.
    var prepend = _buildInteractionJs();
    if (typeof TemplateNav !== 'undefined' && TemplateNav.prepareEditorIframeHtml) {
      doc = TemplateNav.prepareEditorIframeHtml(rawHtml, _previewTailScript(), prepend ? { prepend: prepend } : undefined);
    } else if (prepend) {
      doc = String(doc || '').replace(/<\/body>/i, '<script>' + prepend + '<\/script>\n</body>');
    }
    if (typeof HtmlResponsive !== 'undefined' && HtmlResponsive.injectIntoHtml) {
      doc = HtmlResponsive.injectIntoHtml(doc);
    }
    return _absoluteMediaHtml(doc);
  }

  // Legacy alias used by _buildSrcdoc (codegen fragments — preview UX only, no nav duplicate)
  /** Compute codegen preview bridge. */
  function _codegenPreviewBridge() {
    if (typeof TemplateNav !== 'undefined' && TemplateNav.buildPreviewTailScript) {
      return TemplateNav.buildPreviewTailScript();
    }
    return '';
  }

  /** Compute element stamp script. */
  function _elementStampScript() {
    if (typeof State === 'undefined' || !State.peekElements) return '';
    var els = State.peekElements();
    var map = [];
    Object.keys(els).forEach(/** Apply String to this entry. */ function (id) {
      var el = els[id];
      var t = String(el.text || el.label || '').trim().slice(0, 64);
      if (t.length < 2) return;
      map.push({ id: id, t: t });
    });
    if (!map.length) return '';
    return '(function(){var map=' + JSON.stringify(map) + ';' +
      'document.querySelectorAll("*").forEach(function(node){' +
      'if(node.dataset&&node.dataset.moreId)return;' +
      'var t=(node.textContent||"").trim();' +
      'if(!t||t.length>300||node.children.length>8)return;' +
      'for(var i=0;i<map.length;i++){' +
      'if(t===map[i].t||t.indexOf(map[i].t)===0||map[i].t.indexOf(t.slice(0,Math.min(40,t.length)))>=0){' +
      'node.setAttribute("data-more-id",map[i].id);break;}}' +
      '});})();';
  }

  /** Hash str. */
  function _hashStr(str) {
    var h = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** Compute canvas busy. */
  function _canvasBusy() {
    return typeof Canvas !== 'undefined' && typeof Canvas.isBusy === 'function' && Canvas.isBusy();
  }

  /** Debounced codegen + iframe reload. Trailing edge waits until drag/resize settles. */
  function _scheduleGenerateAndSync(opts) {
    opts = opts || {};
    if (_mode === 'editor') return;
    if (_liveUrl && !opts.force) return;
    _syncQueued = true;
    clearTimeout(_syncTimer);
    var delay = opts.immediate ? 0 : (_mode === 'preview' ? 360 : 280);
    _syncTimer = setTimeout(/** Defer _canvasBusy and _scheduleGenerateAndSync until this scheduled callback. */ function () {
      _syncTimer = null;
      if (!_syncQueued) return;
      if (_canvasBusy()) {
        _scheduleGenerateAndSync({ immediate: false });
        return;
      }
      if (_genBusy) {
        _scheduleGenerateAndSync({ immediate: false });
        return;
      }
      _syncQueued = false;
      _generateAndSync();
    }, delay);
  }

  // ── srcdoc builder ────────────────────────────────────────────────────
  /** Build srcdoc. */
  function _buildSrcdoc(html, css, js) {
    var stateCSS = '';
    if (_injectedState === 'reduced-motion') {
      stateCSS = '*,*::before,*::after{animation-duration:0.001ms!important;transition-duration:0.001ms!important;}';
    } else if (_injectedState && _injectedTarget) {
      var s = _injectedTarget;
      if (_injectedState === 'hover')  stateCSS = s+'{filter:brightness(0.93);cursor:pointer;}';
      if (_injectedState === 'focus')  stateCSS = s+'{outline:2px solid #1A56DB!important;outline-offset:2px!important;}';
      if (_injectedState === 'active') stateCSS = s+'{filter:brightness(0.85)!important;transform:scale(0.97)!important;}';
    }

    var pageScript = js ? '\n<script>' + js + '<\/script>' : '';
    var stampScript = _elementStampScript() ? '\n<script>' + _elementStampScript() + '<\/script>' : '';
    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width,initial-scale=1.0">\n<style>\n*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}\nbody{font-family:system-ui,-apple-system,sans-serif;background:#fff;min-height:100%;}\n' + (css||'') + '\n' + stateCSS + '\n</style>\n</head>\n<body>\n' + (html||'<div style="padding:40px 32px;color:#9C9A91;font-family:system-ui;font-size:13px;line-height:1.6;">Add elements to the canvas — the live preview will appear here.</div>') + '\n<script>' + _codegenPreviewBridge() + '<\/script>' + stampScript + pageScript + '\n</body>\n</html>';
  }

  // ── Sync ──────────────────────────────────────────────────────────────
  /** Synchronize html and css and js. */
  function sync(html, css, js) {
    if (_liveUrl) return;
    _lastHtml = html || '';
    _lastCss  = css  || '';
    _lastJs   = js   || '';
    if (_mode === 'editor') return;
    if (_syncPending) return;
    _syncPending = true;
    requestAnimationFrame(/** Defer _flush until this scheduled callback. */ function() {
      _syncPending = false;
      _flush();
    });
  }

  /** Flush live. */
  function _flushLive() {
    if (!_iframe || !_liveUrl) return;
    _iframe.removeAttribute('srcdoc');
    _syncT0 = performance.now();
    _iframe.src = _liveUrl;
    _iframe.onload = /** Compute iframe.onload. */ function() {
      var ms = Math.round(performance.now() - _syncT0);
      if (_badge) {
        _badge.textContent = 'live deploy \u00b7 ' + ms + 'ms';
        _badge.classList.add('lcr-badge-flash');
        setTimeout(/** Defer _badge.classList.remove until this scheduled callback. */ function(){ _badge && _badge.classList.remove('lcr-badge-flash'); }, 700);
      }
      _updateBpBadge(_iframe.clientWidth);
    };
  }

  /** Set live url. */
  function setLiveUrl(url) {
    if (!url) { clearLiveUrl(); return; }
    _liveUrl = url;
    if (_mode === 'editor') setMode('split');
    _flushLive();
  }

  /** Clear live url. */
  function clearLiveUrl() {
    _liveUrl = null;
    if (_iframe) _iframe.removeAttribute('src');
  }

  /** Flush the supplied value. */
  function _flush() {
    if (!_iframe) return;
    var doc = _buildSrcdoc(_lastHtml, _lastCss, _lastJs);
    var hash = _hashStr(doc);
    if (hash === _lastSrcdocHash && _iframe.hasAttribute('srcdoc')) return;
    _lastSrcdocHash = hash;
    _syncT0 = performance.now();
    _iframe.srcdoc = doc;
    _iframe.onload = /** Compute iframe.onload. */ function() {
      var ms = Math.round(performance.now() - _syncT0);
      if (_badge) {
        _badge.textContent = 'real browser \u00b7 ' + ms + 'ms';
        _badge.classList.add('lcr-badge-flash');
        setTimeout(/** Defer _badge.classList.remove until this scheduled callback. */ function(){ _badge && _badge.classList.remove('lcr-badge-flash'); }, 700);
      }
      _updateBpBadge(_iframe.clientWidth);
    };
  }

  /** Generate and sync. */
  function _generateAndSync() {
    if (_liveUrl) return;
    if (typeof CodeGen === 'undefined') return;
    if (_genBusy) {
      _scheduleGenerateAndSync();
      return;
    }
    _genBusy = true;
    try {
      // ── HTML Passthrough ────────────────────────────────────────────────
      // When the user imports a template, importHTMLTemplate() stores the
      // original HTML string in State as 'rawPageHtml'. SiteTruth: if live
      // HTML is present, that string IS the site — inject it verbatim.
      // Freeform / handmade pages (no rawPageHtml) use CodeGen.generatePage.
      if (typeof State !== 'undefined') {
        var rawHtml = (typeof SiteTruth !== 'undefined' && SiteTruth.getLiveHtml)
          ? SiteTruth.getLiveHtml()
          : State.get('rawPageHtml');
        if (rawHtml) {
          var bridgedHtml = _passthroughIframeHtml(rawHtml);
          _lastHtml = bridgedHtml;
          _lastCss  = '';
          _lastJs   = '';
          if (_mode === 'editor') return;
          if (_syncPending) return;
          _syncPending = true;
          requestAnimationFrame(/** Defer _hashStr and _iframe.hasAttribute until this scheduled callback. */ function () {
            _syncPending = false;
            // Bypass _buildSrcdoc (which would add its own reset CSS on top
            // of the template's) and write srcdoc directly.
            if (_iframe) {
              var hash = _hashStr(bridgedHtml);
              if (hash === _lastSrcdocHash && _iframe.hasAttribute('srcdoc')) return;
              _lastSrcdocHash = hash;
              _syncT0 = performance.now();
              _iframe.srcdoc = bridgedHtml;
              _iframe.onload = /** Compute iframe.onload. */ function () {
                var ms = Math.round(performance.now() - _syncT0);
                if (_badge) {
                  _badge.textContent = 'real browser \u00b7 ' + ms + 'ms';
                  _badge.classList.add('lcr-badge-flash');
                  setTimeout(/** Defer _badge.classList.remove until this scheduled callback. */ function () { _badge && _badge.classList.remove('lcr-badge-flash'); }, 700);
                }
                _updateBpBadge(_iframe.clientWidth);
              };
            }
          });
          return;
        }
      }

      var full = CodeGen.generatePage('html') || '';
      // Handmade pages already ship as a complete document (artboard CSS +
      // absolutely placed layers). Re-wrapping that in _buildSrcdoc used to
      // drop the wrapper / :root tokens and leave icons sitting on a blank page.
      var interactionJs = _buildInteractionJs();
      if (interactionJs) {
        full = full.replace(/<\/body>/i, '<script>' + interactionJs + '<\/script>\n</body>');
      }
      if (typeof moreLottie !== 'undefined' && moreLottie.hasLottieElements()) {
        full = full.replace(/<\/body>/i, '<script>' + moreLottie.exportBootstrap() + '<\/script>\n</body>');
      }
      if (_mode === 'editor') return;
      if (_iframe) {
        var hash = _hashStr(full);
        if (hash === _lastSrcdocHash && _iframe.hasAttribute('srcdoc')) return;
        _lastSrcdocHash = hash;
        _syncT0 = performance.now();
        _iframe.srcdoc = full;
        _iframe.onload = /** Compute iframe.onload. */ function () {
          var ms = Math.round(performance.now() - _syncT0);
          if (_badge) {
            _badge.textContent = 'real browser \u00b7 ' + ms + 'ms';
            _badge.classList.add('lcr-badge-flash');
            setTimeout(/** Defer _badge.classList.remove until this scheduled callback. */ function () { _badge && _badge.classList.remove('lcr-badge-flash'); }, 700);
          }
          _updateBpBadge(_iframe.clientWidth);
        };
      }
    } catch (e) {
      console.error('[CanvasPreview] Preview sync failed:', e);
      if (typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Live preview failed — check the console for details');
      }
    } finally {
      _genBusy = false;
    }
  }

  // Geometry + link list for the preview iframe. Selectors use data-more-id
  // (and the sv- class as a fallback) so nested layers still resolve.
  /** Compute interaction payload. Returns an object containing links, nodes, screens. */
  function _interactionPayload(links, elements) {
    var byId = elements || {};
    var nodes = [];
    Object.keys(byId).forEach(/** Update cls from Object.keys. */ function (id) {
      var el = byId[id];
      if (!el || !el.id || el._groupChild) return;
      var cls = '';
      if (typeof CodeGen !== 'undefined' && CodeGen.elementClass) cls = CodeGen.elementClass(el);
      var w = typeof el.width === 'number' ? el.width : 0;
      var h = typeof el.height === 'number' ? el.height : 0;
      nodes.push({ id: el.id, x: el.x || 0, y: el.y || 0, w: w, h: h, cls: cls, type: el.type || '' });
    });
    var nodeById = {};
    nodes.forEach(/** Update nodeById from nodes. */ function (n) { nodeById[n.id] = n; });

    /** Compute area. */
    function area(n) { return Math.abs((n.w || 0) * (n.h || 0)) || 0; }
    /** Check whether. */
    function contains(frame, node) {
      if (!frame || !node || frame.id === node.id) return false;
      var cx = node.x + node.w / 2;
      var cy = node.y + node.h / 2;
      return cx >= frame.x && cy >= frame.y && cx <= frame.x + frame.w && cy <= frame.y + frame.h;
    }
    /** Compute smallest container. Returns best. */
    function smallestContainer(node, candidates) {
      var best = null;
      candidates.forEach(/** Update best from candidates. */ function (f) {
        if (contains(f, node) && (!best || area(f) < area(best))) best = f;
      });
      return best;
    }

    var screenIds = {};
    links.forEach(/** Update screenIds from links. */ function (l) {
      if ((l.action === 'navigate' || l.action === 'overlay') && l.targetFrameId && nodeById[l.targetFrameId]) {
        screenIds[l.targetFrameId] = true;
      }
    });
    var frames = nodes.filter(/** Check n.type against frame. */ function (n) { return n.type === 'frame'; });
    links.forEach(/** Update screenIds from links. */ function (l) {
      var src = nodeById[l.sourceId];
      if (!src) return;
      var owner = smallestContainer(src, frames);
      if (owner) screenIds[owner.id] = true;
    });
    var screenNodes = nodes.filter(/** Select screen ids. */ function (n) { return screenIds[n.id]; });
    var screens = screenNodes.map(/** Build a result with id, x, y, w, h, members. */ function (s) {
      var members = [];
      nodes.forEach(/** Apply smallestContainer to this entry. */ function (n) {
        if (n.id === s.id) return;
        var owner = smallestContainer(n, screenNodes);
        if (owner && owner.id === s.id) members.push(n.id);
      });
      return { id: s.id, x: s.x, y: s.y, w: s.w, h: s.h, members: members };
    });

    return {
      links: links.map(/** Build a result with sourceId, trigger, action, targetFrameId, targetPageId, url. */ function (l) {
        return {
          sourceId: l.sourceId,
          trigger: l.trigger || 'click',
          action: l.action || 'navigate',
          targetFrameId: l.targetFrameId || '',
          targetPageId: l.targetPageId || '',
          url: typeof CodeGen!=='undefined'&&CodeGen.safeLinkHref?(CodeGen.safeLinkHref(l.url)||''):(l.url||''),
          externalTarget: l.externalTarget || '_blank',
          scrollTargetId: l.scrollTargetId || '',
          scrollBehavior: l.scrollBehavior || 'smooth',
          anchor: l.anchor || '',
          validationTargetId: l.validationTargetId || '',
          variableName: l.variableName || '',
          overlayPosition: l.overlayPosition || 'center',
          overlayBackground: l.overlayBackground || 'rgba(0,0,0,0.4)',
          delay: l.delay || 0,
          key: l.key || '',
          variantProp: l.variantProp || '',
          variantVal: l.variantVal || '',
          validate: l.validate !== false,
        };
      }),
      nodes: nodes.map(/** Build a result with id, x, y, cls. */ function (n) { return { id: n.id, x: n.x, y: n.y, cls: n.cls }; }),
      screens: screens,
    };
  }

  /** Compute interaction runtime. Returns the result of join. */
  function _interactionRuntime(payload) {
    var json = JSON.stringify(payload).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return [
      '/* more-proto-interactions */',
      '(function(){',
      'var P=' + json + ';',
      'var linksBySource={};',
      'var clsToId={};',
      'var nodesById={};',
      'var screensById={};',
      '(P.links||[]).forEach(function(l){(linksBySource[l.sourceId]=linksBySource[l.sourceId]||[]).push(l);});',
      '(P.nodes||[]).forEach(function(n){nodesById[n.id]=n;if(n.cls)clsToId[n.cls]=n.id;});',
      '(P.screens||[]).forEach(function(s){screensById[s.id]=s;});',
      'var hist=[];',
      'function find(id){',
      '  if(!id)return null;',
      '  var safe=String(id).replace(/"/g,"");',
      '  var node=document.querySelector(\'[data-more-id="\'+safe+\'"]\');',
      '  if(node)return node;',
      '  var meta=nodesById[id];',
      '  if(meta&&meta.cls)return document.querySelector("."+meta.cls);',
      '  return null;',
      '}',
      'function hit(target){',
      '  var n=target&&target.nodeType===1?target:(target&&target.parentElement);',
      '  while(n&&n.nodeType===1){',
      '    var id=n.getAttribute&&n.getAttribute("data-more-id");',
      '    if(id&&linksBySource[id])return {el:n,id:id};',
      '    if(n.classList){',
      '      var keys=Object.keys(clsToId);',
      '      for(var i=0;i<keys.length;i++){',
      '        if(n.classList.contains(keys[i])&&linksBySource[clsToId[keys[i]]])return {el:n,id:clsToId[keys[i]]};',
      '      }',
      '    }',
      '    n=n.parentElement;',
      '  }',
      '  return null;',
      '}',
      'function post(msg){if(window.parent&&window.parent!==window)parent.postMessage(msg,"*");}',
      'function setVar(name,value){',
      '  if(!name)return;',
      '  try{var data=JSON.parse(localStorage.getItem("__sv_form_vars")||"{}");data[name]=value;localStorage.setItem("__sv_form_vars",JSON.stringify(data));}catch(err){}',
      '}',
      'function clearScreens(){',
      '  Object.keys(screensById).forEach(function(sid){',
      '    var ids=(screensById[sid].members||[]).concat([sid]);',
      '    ids.forEach(function(mid){var node=find(mid);if(node)node.style.visibility="";});',
      '  });',
      '  window.__svFrameOx=0;window.__svFrameOy=0;window.__svFrameW=0;window.__svFrameH=0;',
      '  if(window.__svRefit)window.__svRefit();',
      '}',
      'function applyScreen(id){',
      '  var screen=screensById[id];if(!screen)return false;',
      '  var active={};active[id]=true;(screen.members||[]).forEach(function(mid){active[mid]=true;});',
      '  Object.keys(screensById).forEach(function(sid){',
      '    var ids=(screensById[sid].members||[]).concat([sid]);',
      '    ids.forEach(function(mid){var node=find(mid);if(!node)return;node.style.visibility=active[mid]?"visible":"hidden";});',
      '  });',
      '  window.__svFrameOx=screen.x||0;window.__svFrameOy=screen.y||0;window.__svFrameW=screen.w||0;window.__svFrameH=screen.h||0;',
      '  if(window.__svRefit)window.__svRefit();',
      '  else{var el=find(id);if(el&&el.scrollIntoView)el.scrollIntoView({behavior:"smooth",block:"start"});}',
      '  return true;',
      '}',
      'function showScreen(id){',
      '  if(!id)return;',
      '  if(!screensById[id]){var meta=nodesById[id];var el=find(id);if(meta){window.__svFrameOx=meta.x||0;window.__svFrameOy=meta.y||0;if(window.__svRefit)window.__svRefit();}if(el&&el.scrollIntoView)el.scrollIntoView({behavior:"smooth",block:"start"});return;}',
      '  if(hist[hist.length-1]!==id)hist.push(id);',
      '  applyScreen(id);',
      '}',
      'function goBack(){',
      '  if(hist.length>1){hist.pop();applyScreen(hist[hist.length-1]);return;}',
      '  if(hist.length){hist=[];clearScreens();return;}',
      '  post({type:"lcr:back"});',
      '  if(!(window.parent&&window.parent!==window))history.back();',
      '}',
      'function openOverlay(link){',
      '  var existing=document.getElementById("__sv_overlay");',
      '  if(existing){existing.remove();return;}',
      '  var el=find(link.targetFrameId);if(!el)return;',
      '  var layer=document.createElement("div");',
      '  layer.id="__sv_overlay";',
      '  var pos=link.overlayPosition||"center";',
      '  var align=pos==="top"?"flex-start":(pos==="bottom"?"flex-end":"center");',
      '  var justify=pos==="left"?"flex-start":(pos==="right"?"flex-end":"center");',
      '  layer.style.cssText="position:fixed;inset:0;z-index:99999;display:flex;align-items:"+align+";justify-content:"+justify+";background:"+(link.overlayBackground||"rgba(0,0,0,0.4)")+";";',
      '  var clone=el.cloneNode(true);',
      '  clone.style.position="relative";clone.style.left="auto";clone.style.top="auto";clone.style.visibility="visible";clone.style.transform="none";',
      '  layer.addEventListener("click",function(e){if(e.target===layer)layer.remove();});',
      '  layer.appendChild(clone);',
      '  document.body.appendChild(layer);',
      '}',
      'function run(link,sourceEl){',
      '  var action=link.action;',
      '  if(action==="navigate"){showScreen(link.targetFrameId);return;}',
      '  if(action==="overlay"){openOverlay(link);return;}',
      '  if(action==="navigate_page"){',
      '    if(!link.targetPageId)return;',
      '    if(window.parent&&window.parent!==window)post({type:"lcr:navigate-page",pageId:link.targetPageId});',
      '    else if(window.moreNavigatePage)window.moreNavigatePage(link.targetPageId);',
      '    return;',
      '  }',
      '  if(action==="url"){',
      '    if(!link.url)return;',
      '    if((link.externalTarget||"_blank")==="_self"){window.location.href=link.url;return;}',
      '    if(window.parent&&window.parent!==window)post({type:"lcr:open-url",url:link.url});',
      '    else window.open(link.url,"_blank","noopener");',
      '    return;',
      '  }',
      '  if(action==="scroll"){',
      '    var sid=link.scrollTargetId;',
      '    var meta=nodesById[sid];',
      '    var el=find(sid);',
      '    if(!el&&link.anchor)el=document.querySelector(link.anchor.charAt(0)==="#"?link.anchor:"#"+link.anchor);',
      '    if(meta){window.__svFrameOx=meta.x||0;window.__svFrameOy=meta.y||0;if(window.__svRefit)window.__svRefit();}',
      '    if(el&&el.scrollIntoView)el.scrollIntoView({behavior:link.scrollBehavior||"smooth",block:"start"});',
      '    return;',
      '  }',
      '  if(action==="back"){goBack();return;}',
      '  if(action==="show_validation"||action==="hide_validation"){',
      '    var v=find(link.validationTargetId);if(v)v.style.display=action==="hide_validation"?"none":"flex";return;',
      '  }',
      '  if(action==="set_variable"){',
      '    var field=sourceEl?((sourceEl.querySelector&&sourceEl.querySelector("input,textarea,select"))||sourceEl):null;',
      '    var val=field?(field.type==="checkbox"?field.checked:field.value):"";',
      '    setVar(link.variableName,val);return;',
      '  }',
      '  if(action==="swap_component"){',
      '    if(!sourceEl)return;',
      '    if(link.variantProp)sourceEl.setAttribute("data-variant-"+link.variantProp,link.variantVal||"");',
      '    else sourceEl.classList.toggle("proto-swapped");',
      '  }',
      '}',
      'function forTrigger(id,name){',
      '  return (linksBySource[id]||[]).filter(function(l){',
      '    var t=l.trigger||"click";',
      '    if(name==="click")return t==="click";',
      '    if(name==="mouseenter")return t==="hover"||t==="mouseenter";',
      '    return t===name;',
      '  });',
      '}',
      'function handle(e,name){',
      '  var src=hit(e.target);if(!src)return;',
      '  var list=forTrigger(src.id,name);if(!list.length)return;',
      '  e.__svProtoHandled=true;',
      '  if(name==="click"||name==="dblclick"||name==="submit")e.preventDefault();',
      '  list.forEach(function(l){',
      '    if(name==="submit"&&l.validate!==false){',
      '      var form=e.target&&e.target.tagName==="FORM"?e.target:(src.el.closest&&src.el.closest("form"));',
      '      if(form&&form.checkValidity&&!form.checkValidity()){form.reportValidity();return;}',
      '    }',
      '    run(l,src.el);',
      '  });',
      '}',
      'document.addEventListener("click",function(e){handle(e,"click");},true);',
      'document.addEventListener("dblclick",function(e){handle(e,"dblclick");},true);',
      'document.addEventListener("mouseover",function(e){',
      '  var src=hit(e.target);if(!src)return;',
      '  var from=hit(e.relatedTarget);if(from&&from.id===src.id)return;',
      '  handle(e,"mouseenter");',
      '},true);',
      'document.addEventListener("mouseout",function(e){',
      '  var src=hit(e.target);if(!src)return;',
      '  var to=hit(e.relatedTarget);if(to&&to.id===src.id)return;',
      '  handle(e,"mouseleave");',
      '},true);',
      'document.addEventListener("submit",function(e){handle(e,"submit");},true);',
      'document.addEventListener("change",function(e){handle(e,"change");},true);',
      'document.addEventListener("invalid",function(e){handle(e,"invalid");},true);',
      'document.addEventListener("keydown",function(e){',
      '  if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;',
      '  (P.links||[]).forEach(function(l){',
      '    if((l.trigger||"")!=="keypress"||!l.key)return;',
      '    var parts=String(l.key).split("+");',
      '    var main=parts[parts.length-1].toLowerCase();',
      '    var ok=(e.key.toLowerCase()===main||e.code.toLowerCase()===main);',
      '    if(parts.indexOf("Ctrl")>=0&&!e.ctrlKey)ok=false;',
      '    if(parts.indexOf("Alt")>=0&&!e.altKey)ok=false;',
      '    if(parts.indexOf("Shift")>=0&&!e.shiftKey)ok=false;',
      '    if(!ok)return;',
      '    e.preventDefault();e.__svProtoHandled=true;',
      '    run(l,find(l.sourceId));',
      '  });',
      '});',
      'setTimeout(function(){',
      '  Object.keys(linksBySource).forEach(function(id){',
      '    var el=find(id);if(!el)return;',
      '    var pointer=(linksBySource[id]||[]).some(function(l){var t=l.trigger||"click";return t==="click"||t==="dblclick"||t==="hover"||t==="mouseenter";});',
      '    if(pointer)el.style.cursor="pointer";',
      '    (linksBySource[id]||[]).forEach(function(l){',
      '      if(l.trigger==="load")setTimeout(function(){run(l,el);},30);',
      '      if(l.trigger==="after_delay")setTimeout(function(){run(l,el);},l.delay||0);',
      '    });',
      '  });',
      '},0);',
      '})();',
    ].join('\n');
  }

  // Wire proto links inside preview / open-in-tab documents.
  // moreFormRuntime lives on the editor window, not in the iframe, so it must
  // not gate this script — that skip left every interaction unwired.
  // Project forms use a narrow relay because the preview intentionally has an opaque origin.
  function _projectFormClient(){
    if(parent===window)return;
    window.moreProjectFormSubmit=function(formName,body){
      return new Promise(function(resolve,reject){
        const requestId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
        const timer=setTimeout(function(){window.removeEventListener('message',receive);reject(new Error('Submission timed out'));},14000);
        function receive(event){if(event.source!==parent||event.data?.type!=='lcr:form-result'||event.data.requestId!==requestId)return;clearTimeout(timer);window.removeEventListener('message',receive);resolve({ok:event.data.ok===true});}
        window.addEventListener('message',receive);
        parent.postMessage({type:'lcr:project-form',requestId,formName,body},'*');
      });
    };
  }
  let _projectSubmitBusy=false;
  async function _submitProjectForm(source,message){
    const reply=ok=>source.postMessage({type:'lcr:form-result',requestId:message.requestId,ok},'*');
    if(typeof message.requestId!=='string'||message.requestId.length>80||typeof message.body!=='string'||message.body.length>50000){reply(false);return;}
    const elements=State.peekElements(),fields=Object.values(elements);
    const form=fields.find(n=>n.type==='form-container'&&n.formDestination==='project'&&!n.formAction&&n.formName===message.formName);
    const connection=typeof Forms!=='undefined'&&Forms.projectConnection?.();
    if(!form||!connection||new URLSearchParams(message.body).get('_more_form')!==form.formName||_projectSubmitBusy){reply(false);return;}
    _projectSubmitBusy=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
    try{const response=await fetch(connection.url,{method:'POST',body:new URLSearchParams(message.body),credentials:'omit',headers:{Accept:'application/json'},signal:controller.signal});reply(response.ok);}
    catch(_){reply(false);}
    finally{clearTimeout(timer);_projectSubmitBusy=false;}
  }

  /** Build interaction js. Returns the transformed text. */
  function _buildInteractionJs() {
    if (typeof State === 'undefined') return '';
    var links = State.getProtoLinks ? State.getProtoLinks() : [];
    var elements = State.peekElements ? State.peekElements() : (State.getAllElements ? State.getAllElements() : {});
    var parts = [];

    if (typeof Forms !== 'undefined' && Forms.pageHasForms(elements) && Forms.buildPageInitScript) {
      parts.push('('+_projectFormClient.toString()+')();');
      parts.push(Forms.buildPageInitScript(links, elements));
    }
    if (links.length) parts.push(_interactionRuntime(_interactionPayload(links, elements)));
    return parts.join('\n\n').replace(/<\/script/gi, '<\\/script');
  }

  // ── Breakpoint badge ──────────────────────────────────────────────────
  /** Update bp badge. */
  function _updateBpBadge(w) {
    if (!_bpBadge) return;
    const bps = _getPreviewBreakpoints().slice().sort(/** Complete _getPreviewBreakpoints.slice.sort. */ (a, b) => (b.width || 0) - (a.width || 0));
    let label = bps[bps.length - 1]?.label || 'Desktop';
    for (let i = 0; i < bps.length; i++) {
      if (w <= (bps[i].width || 0)) { label = bps[i].label; break; }
    }
    _bpBadge.textContent = label;
    _bpBadge.dataset.bp = label.toLowerCase();
  }

  // ── State injection toolbar ───────────────────────────────────────────
  /** Build state bar. Returns bar. */
  function _buildStateBar() {
    var bar = document.createElement('div');
    bar.id = 'lcr-state-bar';
    bar.className = 'lcr-state-bar';
    var vpButtons = _getPreviewBreakpoints().map(/** Complete _getPreviewBreakpoints.map. */ function (bp) {
      return '<button class="lcr-vp-btn" data-width="' + bp.width + '" title="' + bp.label + ' ' + bp.width + 'px">' + bp.width + '</button>';
    }).join('');
    bar.innerHTML =
      '<span class="lcr-state-label">Inject</span>' +
      '<button class="lcr-state-btn" data-state="hover" title="Simulate :hover on selected element">:hover</button>' +
      '<button class="lcr-state-btn" data-state="focus" title="Simulate :focus on selected element">:focus</button>' +
      '<button class="lcr-state-btn" data-state="active" title="Simulate :active on selected element">:active</button>' +
      '<div class="lcr-state-sep"></div>' +
      '<button class="lcr-state-btn" data-state="reduced-motion" title="prefers-reduced-motion">no-motion</button>' +
      '<div class="lcr-state-sep"></div>' +
      '<span class="lcr-state-label">Viewport</span>' +
      vpButtons +
      '<button class="lcr-clear-btn" id="lcr-clear-state" title="Clear injected state" style="display:none;">\u00d7 clear</button>';

    bar.querySelectorAll('.lcr-state-btn').forEach(/** Apply btn.addEventListener to this entry. */ function(btn) {
      btn.addEventListener('click', /** Handle click for btn; run btn.classList.contains and _clearInjectedState. */ function() {
        var state = btn.dataset.state;
        if (btn.classList.contains('active')) { _clearInjectedState(); return; }
        bar.querySelectorAll('.lcr-state-btn').forEach(/** Apply b.classList.remove to this entry. */ function(b){ b.classList.remove('active'); });
        btn.classList.add('active');

        var selEl = (typeof State !== 'undefined') ? State.getSelectedElement() : null;
        if (selEl && state !== 'reduced-motion') {
          var name = selEl.label.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'').replace(/^-+|-+$/g,'') || 'element';
          _injectedTarget = '.sv-' + name;
        } else {
          _injectedTarget = null;
        }
        _injectedState = state;
        var clrBtn = document.getElementById('lcr-clear-state');
        if (clrBtn) clrBtn.style.display = 'inline-flex';
        _flush();
      });
    });

    bar.querySelectorAll('.lcr-vp-btn').forEach(/** Apply btn.addEventListener to this entry. */ function(btn) {
      btn.addEventListener('click', /** Handle click for btn; run _setPreviewWidth and parseInt. */ function() {
        _setPreviewWidth(parseInt(btn.dataset.width));
        bar.querySelectorAll('.lcr-vp-btn').forEach(/** Apply b.classList.remove to this entry. */ function(b){ b.classList.remove('active'); });
        btn.classList.add('active');
      });
    });

    var clrBtn = bar.querySelector('#lcr-clear-state');
    if (clrBtn) clrBtn.addEventListener('click', _clearInjectedState);

    return bar;
  }

  /** Clear injected state. */
  function _clearInjectedState() {
    _injectedState  = null;
    _injectedTarget = null;
    if (_stateBar) {
      _stateBar.querySelectorAll('.lcr-state-btn').forEach(/** Apply b.classList.remove to this entry. */ function(b){ b.classList.remove('active'); });
      var c = document.getElementById('lcr-clear-state');
      if (c) c.style.display = 'none';
    }
    _flush();
  }

  /** Reset split layout. */
  function _resetSplitLayout() {
    if (_pane) {
      _pane.style.removeProperty('flex');
      _pane.style.removeProperty('width');
    }
    if (_canvasWrapper) {
      _canvasWrapper.style.removeProperty('flex');
      _canvasWrapper.style.removeProperty('width');
    }
  }

  /** Clear preview viewport styles. */
  function _clearPreviewViewportStyles() {
    document.body.classList.remove('lcr-bp-tablet', 'lcr-bp-mobile');
    if (_iframe) {
      _iframe.style.maxWidth = '';
      _iframe.style.width = '';
      _iframe.style.margin = '';
    }
    if (_pane) {
      _pane.style.alignItems = '';
      _pane.style.justifyContent = '';
    }
  }

  /** Resolve preview width. */
  function _resolvePreviewWidth(bpId) {
    var map = _previewWidthMap();
    return map[bpId] || map.desktop || 1440;
  }

  // ── Viewport preset ───────────────────────────────────────────────────
  /** Set preview width. */
  function _setPreviewWidth(targetW) {
    if (!_pane) return;
    _pane.style.flex = '0 0 ' + targetW + 'px';
    if (_canvasWrapper) {
      var appBody = document.getElementById('app-body');
      var total   = appBody ? appBody.clientWidth : window.innerWidth;
      var sidebar = document.getElementById('sidebar-left');
      var sideW   = sidebar ? sidebar.getBoundingClientRect().width : 0;
      _canvasWrapper.style.flex = '0 0 ' + Math.max(300, total - sideW - targetW - 4) + 'px';
    }
    _updateBpBadge(targetW);
    if (_widthTip) {
      _widthTip.textContent = targetW + 'px';
      _widthTip.style.opacity = '1';
      setTimeout(/** Defer set preview width work until this scheduled callback. */ function(){ if (_widthTip) _widthTip.style.opacity = '0'; }, 1400);
    }
  }

  // ── Mode ──────────────────────────────────────────────────────────────
  /** Set mode. */
  function setMode(mode) {
    if (!['editor','split','preview'].includes(mode)) return;
    if (mode === 'editor') _resetSplitLayout();
    _mode = mode;
    document.body.classList.remove('lcr-mode-editor','lcr-mode-split','lcr-mode-preview');
    document.body.classList.add('lcr-mode-' + mode);
    [_btnEditor, _btnSplit, _btnPreview].forEach(/** Apply b.classList.remove to this entry. */ function(b){ b && b.classList.remove('active'); });
    if (mode === 'editor'  && _btnEditor)  _btnEditor.classList.add('active');
    if (mode === 'split'   && _btnSplit)   _btnSplit.classList.add('active');
    if (mode === 'preview' && _btnPreview) _btnPreview.classList.add('active');
    if (mode !== 'editor') {
      var bpId = (typeof State !== 'undefined' && State.get) ? (State.get('activeBreakpointId') || 'desktop') : 'desktop';
      setBreakpointWidth(bpId);
      _scheduleGenerateAndSync({ immediate: true });
    }
  }

  // ── Divider drag ──────────────────────────────────────────────────────
  var _divDragging = false, _divStartX = 0, _divStartCW = 0;

  /** Initialize divider drag. */
  function _initDividerDrag() {
    if (!_divider) return;
    _divider.addEventListener('mousedown', /** Handle mousedown for _divider; run e.preventDefault and _canvasWrapper.getBoundingClientRect. */ function(e) {
      e.preventDefault();
      _divDragging = true;
      _divStartX   = e.clientX;
      _divStartCW  = _canvasWrapper ? _canvasWrapper.getBoundingClientRect().width : 0;
      _divider.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });
    document.addEventListener('mousemove', /** Handle mousemove for document; run document.getElementById and sidebar.getBoundingClientRect. */ function(e) {
      if (!_divDragging) return;
      var dx       = e.clientX - _divStartX;
      var appBody  = document.getElementById('app-body');
      var totalW   = appBody ? appBody.clientWidth : window.innerWidth;
      var sidebar  = document.getElementById('sidebar-left');
      var panelR   = document.getElementById('panel-right');
      var sideW    = sidebar ? sidebar.getBoundingClientRect().width : 0;
      var rightW   = panelR  ? panelR.getBoundingClientRect().width  : 0;
      var avail    = totalW - sideW - rightW - 4;
      var newCW    = Math.max(300, Math.min(_divStartCW + dx, avail - 300));
      var newPW    = Math.max(300, avail - newCW);
      if (_canvasWrapper) _canvasWrapper.style.flex = '0 0 ' + newCW + 'px';
      if (_pane)          _pane.style.flex          = '0 0 ' + newPW + 'px';
      if (_widthTip) { _widthTip.textContent = Math.round(newPW) + 'px'; _widthTip.style.opacity = '1'; }
      _updateBpBadge(Math.round(newPW));
      if (_stateBar) _stateBar.querySelectorAll('.lcr-vp-btn').forEach(/** Apply b.classList.remove to this entry. */ function(b){ b.classList.remove('active'); });
    });
    document.addEventListener('mouseup', /** Handle mouseup for document; run _divider.classList.remove and setTimeout. */ function() {
      if (!_divDragging) return;
      _divDragging = false;
      _divider && _divider.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setTimeout(/** Defer init divider drag work until this scheduled callback. */ function(){ if (_widthTip) _widthTip.style.opacity = '0'; }, 1200);
    });
  }

  // ── Bridge message listener ───────────────────────────────────────────
  /** Initialize bridge listener. */
  function _initBridgeListener() {
    window.addEventListener('message', /** Handle message for window; run _updateBpBadge and window.open. */ function(e) {
      // Sandboxed srcdoc has an opaque origin; trust its WindowProxy, not an origin string.
      if (!_iframe || e.source !== _iframe.contentWindow) return;
      if (!e.data || typeof e.data !== 'object') return;
      var d = e.data;
      if(d.type==='lcr:project-form'){_submitProjectForm(e.source,d);return;}
      if (d.type === 'lcr:resize')     { _updateBpBadge(d.width); return; }
      if (d.type === 'lcr:open-url') {
        const url = typeof CodeGen !== 'undefined' && CodeGen.safeLinkHref ? CodeGen.safeLinkHref(d.url) : null;
        if (url) window.open(url, '_blank', 'noopener');
        return;
      }
      if (d.type === 'lcr:navigate-slug' && d.slug) {
        if (typeof TemplateNav !== 'undefined' && TemplateNav.navigateToSlug) {
          TemplateNav.navigateToSlug(d.slug);
        }
        return;
      }
      if (d.type === 'lcr:navigate-page' && d.pageId) {
        if(globalThis.SitePages?.navigate(d.pageId))return;
        if (typeof TemplateNav !== 'undefined' && TemplateNav.navigateToPageId) {
          TemplateNav.navigateToPageId(d.pageId);
        } else if (typeof State !== 'undefined' && State.switchPage) {
          State.switchPage(d.pageId);
          if (typeof Pages !== 'undefined' && Pages.render) Pages.render();
          if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
          if (_mode !== 'editor') _generateAndSync();
        }
        return;
      }
      if (d.type === 'lcr:back') {
        if (_iframe) {
          try { _iframe.contentWindow.history.back(); } catch(ex) {}
        }
        return;
      }
      if (d.type === 'lcr:form-submit') {
        if (_badge) { _badge.textContent = 'form submitted'; }
        return;
      }
    });
  }

  // ── Keyboard ──────────────────────────────────────────────────────────
  /** Initialize keyboard. */
  function _initKeyboard() {
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and setMode. */ function(e) {
      if (e.ctrlKey && e.shiftKey && e.key === 'L') {
        e.preventDefault();
        var next = { editor:'split', split:'preview', preview:'editor' };
        setMode(next[_mode] || 'editor');
      }
      if (e.key === 'Escape' && _injectedState) _clearInjectedState();
    });
  }

  // ── Hook renderAll ────────────────────────────────────────────────────
  /** Compute hook render all. */
  function _hookRenderAll() {
    var tries = 0;
    var attempt = /** Compute attempt. */ function() {
      tries++;
      if (typeof Canvas !== 'undefined' && typeof Canvas.renderAll === 'function') {
        var orig = Canvas.renderAll.bind(Canvas);
        Canvas.renderAll = /** Compute canvas.render all. */ function() {
          orig.apply(this, arguments);
          if (_liveUrl) clearLiveUrl();
          if (_mode !== 'editor') _scheduleGenerateAndSync();
        };
        return;
      }
      if (tries < 40) setTimeout(attempt, 200);
    };
    attempt();
  }

  // Retired: never auto-flip a live HTML page into “layers mode”.
  /** Compute watch for first edit. */
  function _watchForFirstEdit() {
    /* no-op — SiteTruth keeps rawPageHtml as the site */
  }

  // ── Init ──────────────────────────────────────────────────────────────
  /** Initialize the supplied value. */
  function init() {
    _iframe        = document.getElementById('lcr-iframe');
    _pane          = document.getElementById('lcr-pane');
    _divider       = document.getElementById('lcr-divider');
    _badge         = document.querySelector('.lcr-badge');
    _widthTip      = document.querySelector('.lcr-width-tip');
    _bpBadge       = document.querySelector('.lcr-bp-badge');
    _canvasWrapper = document.getElementById('canvas-wrapper');
    _btnEditor     = document.getElementById('btn-lcr-editor');
    _btnSplit      = document.getElementById('btn-lcr-split');
    _btnPreview    = document.getElementById('btn-lcr-preview');

    if (!_iframe || !_pane) { console.warn('CanvasPreview: DOM not ready.'); return; }

    _stateBar = _buildStateBar();
    _pane.appendChild(_stateBar);

    _btnEditor  && _btnEditor.addEventListener('click',  /** Handle click for _btnEditor; run setMode. */ function(){ setMode('editor');  });

    var _btnOpenTab = document.getElementById('lcr-open-tab');
    _btnOpenTab && _btnOpenTab.addEventListener('click', openInTab);

    /* Close / minimise button — returns to editor mode */
    var _btnClose = document.getElementById('lcr-close-btn');
    _btnClose && _btnClose.addEventListener('click', /** Handle click for _btnClose; run setMode. */ function(){ setMode('editor'); });
    _btnSplit   && _btnSplit.addEventListener('click',   /** Handle click for _btnSplit; run setMode. */ function(){ setMode('split');   });
    _btnPreview && _btnPreview.addEventListener('click', /** Handle click for _btnPreview; run setMode. */ function(){ setMode('preview'); });

    _initDividerDrag();
    _initKeyboard();
    _initBridgeListener();
    _hookRenderAll();

    if (typeof State !== 'undefined' && State.on) {
      State.on('activeBreakpointId', /** Handle activeBreakpointId for State; run setBreakpointWidth and _scheduleGenerateAndSync. */ function () {
        var bpId = State.get('activeBreakpointId') || 'desktop';
        setBreakpointWidth(bpId);
        if (_mode !== 'editor') _scheduleGenerateAndSync({ immediate: true });
      });
      State.on('frameWidth', /** Handle frameWidth for State; run _updateBpBadge and _scheduleGenerateAndSync. */ function () {
        if ((State.get('activeBreakpointId') || 'desktop') === 'desktop') {
          _updateBpBadge(State.get('frameWidth') || 1440);
        }
        if (_mode !== 'editor') _scheduleGenerateAndSync();
      });
      State.on('pages', /** Handle pages for State; run _scheduleGenerateAndSync. */ function () {
        if (_mode !== 'editor') _scheduleGenerateAndSync({ immediate: true });
      });
    }

    if (typeof State !== 'undefined' && typeof State.on === 'function') {
      State.on('rawPageHtml', /** Handle rawPageHtml for State; run _watchForFirstEdit. */ function () {
        if (State.get('rawPageHtml')) {
          _watchForFirstEdit();
        }
      });
      State.on('htmlResponsive', /** Handle htmlResponsive for State; run syncNow. */ function () {
        if (_mode !== 'editor' && State.get('rawPageHtml')) {
          syncNow();
        }
      });
    }

    setMode('editor');
  }

  // ── Open in real browser tab ─────────────────────────────────────────
  // Writes the current srcdoc to a Blob URL and window.opens it.
  // The user sees their own OS browser chrome — proof it is a real browser.
  /** Open in tab. */
  function openInTab() {
    if (typeof CodeGen === 'undefined') return;

    // ── HTML Passthrough (same logic as _generateAndSync) ───────────────
    if (typeof State !== 'undefined') {
      if (typeof State._flushActivePage === 'function') State._flushActivePage();
      var rawHtml = State.get('rawPageHtml');
      var pageData = (typeof TemplateNav !== 'undefined' && TemplateNav.collectPageData)
        ? TemplateNav.collectPageData() : [];
      var canExport = !!rawHtml;
      if (!canExport && pageData.length) canExport = true;
      if (canExport) {
        var exportHtml = (typeof TemplateNav !== 'undefined' && TemplateNav.buildOpenTabHtml)
          ? TemplateNav.buildOpenTabHtml()
          : (rawHtml || '');
        var tabInteractions = _buildInteractionJs();
        if (tabInteractions && exportHtml) {
          if (/<body[^>]*>/i.test(exportHtml)) {
            exportHtml = exportHtml.replace(/<body([^>]*)>/i, '<body$1>\n<script>' + tabInteractions + '<\/script>\n');
          } else {
            exportHtml += '<script>' + tabInteractions + '<\/script>';
          }
        }
        if (openInTab._prevUrl) { URL.revokeObjectURL(openInTab._prevUrl); openInTab._prevUrl = null; }
        exportHtml = _absoluteMediaHtml(exportHtml);
        var blob = new Blob([exportHtml], { type: 'text/html' });
        var url  = URL.createObjectURL(blob);
        openInTab._prevUrl = url;
        window.open(url, '_blank', 'noopener');
        var btn = document.getElementById('lcr-open-tab');
        if (btn) {
          btn.classList.add('lcr-open-tab-flash');
          setTimeout(/** Defer btn.classList.remove until this scheduled callback. */ function(){ btn && btn.classList.remove('lcr-open-tab-flash'); }, 900);
        }
        return;
      }
    }

    var full = '';
    try { full = CodeGen.generatePage('html'); } catch(e) { return; }
    if (!full) return;

    // Inject the proto-link interaction JS (scroll, navigate, etc.)
    // CodeGen.generatePage() outputs the visual HTML/CSS but omits
    // the interaction wiring that _buildInteractionJs() provides.
    var interactionJs = _buildInteractionJs();
    if (interactionJs) {
      full = full.replace(/<\/body>/i, '<script>' + interactionJs + '<\/script>\n</body>');
    }

    // Revoke any previous blob to avoid memory leaks
    if (openInTab._prevUrl) {
      URL.revokeObjectURL(openInTab._prevUrl);
      openInTab._prevUrl = null;
    }

    var blob = new Blob([full], { type: 'text/html' });
    var url  = URL.createObjectURL(blob);
    openInTab._prevUrl = url;
    window.open(url, '_blank', 'noopener');

    // Flash the button briefly
    var btn = document.getElementById('lcr-open-tab');
    if (btn) {
      btn.classList.add('lcr-open-tab-flash');
      setTimeout(/** Defer btn.classList.remove until this scheduled callback. */ function(){ btn && btn.classList.remove('lcr-open-tab-flash'); }, 900);
    }
  }
  openInTab._prevUrl = null;

  /** Synchronize now. */
  function syncNow() {
    if (_mode === 'editor') return;
    clearTimeout(_syncTimer);
    _syncTimer = null;
    _syncQueued = false;
    _generateAndSync();
  }

  /** Set breakpoint width. */
  function setBreakpointWidth(bpId) {
    if (!bpId || bpId === 'desktop') {
      _clearPreviewViewportStyles();
      _resetSplitLayout();
      var fw = (typeof State !== 'undefined' && State.get) ? (State.get('frameWidth') || 1440) : 1440;
      _updateBpBadge(fw);
      return;
    }

    var w = _resolvePreviewWidth(bpId);
    document.body.classList.toggle('lcr-bp-mobile', bpId === 'mobile');
    document.body.classList.toggle('lcr-bp-tablet', bpId === 'tablet');
    _updateBpBadge(w);

    if (_mode === 'split') {
      _setPreviewWidth(w);
      return;
    }

    if (_mode === 'preview' && _iframe) {
      _iframe.style.maxWidth = w + 'px';
      _iframe.style.width = '100%';
      _iframe.style.margin = '0 auto';
      if (_pane) {
        _pane.style.alignItems = 'center';
        _pane.style.justifyContent = 'flex-start';
      }
    }
  }

  return { init: init, sync: sync, syncNow: syncNow, setMode: setMode, setBreakpointWidth: setBreakpointWidth, openInTab: openInTab, setLiveUrl: setLiveUrl, clearLiveUrl: clearLiveUrl, getLiveUrl: /** Read live url. Returns live url. */ function() { return _liveUrl; } };

})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', /** Handle DOMContentLoaded for document; run CanvasPreview.init. */ function(){ CanvasPreview.init(); });
} else {
  CanvasPreview.init();
}
