/**
 * html-import-rich.js — Rich HTML / multi-page template import (iframe measure).
 * Registers with moreHtmlImport; used by Templates panel and cloud bundle load.
 */
(/** Initialize the html import rich module in its private scope. */ function () {
  /* ─── helpers ─────────────────────────────────────────────────────────── */
  /** Read api. Returns the value selected by the condition. */
  function getAPI() {
    var h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    return window.location.origin;
  }
  /** Read token. */
  function getToken() { return localStorage.getItem('more_api_token') || ''; }

  /** Show toast. */
  function showToast(msg, duration) {
    if (typeof UI !== 'undefined' && UI.showToast) {
      UI.showToast(msg, !!duration && duration > 5000);
      return;
    }
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.style.contentVisibility = 'visible';
    t.classList.remove('hidden');
    clearTimeout(t._toastTimer);
    t._toastTimer = setTimeout(/** Defer t.classList.add until this scheduled callback. */ function () {
      t.classList.add('hidden');
      t.style.contentVisibility = 'hidden';
    }, duration || 2600);
  }

  /** Compute uid. */
  function uid() {
    return 'tpl_' + Math.random().toString(36).slice(2, 10) +
           Math.random().toString(36).slice(2, 10);
  }

  /** Compute px to num. Returns the value selected by the condition. */
  function pxToNum(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }

  /** Compute rgba or null. Returns c. */
  function rgbaOrNull(c) {
    if (!c || c === 'transparent') return null;
    var m = c.match(/rgba?\([\d.]+,\s*[\d.]+,\s*[\d.]+(?:,\s*([\d.]+))?\)/);
    if (m && m[1] !== undefined && parseFloat(m[1]) === 0) return null;
    return c;
  }

  /** Compute bg image url. Returns from m. */
  function bgImageUrl(cs, baseURI) {
    var bg = cs.backgroundImage;
    if (!bg || bg === 'none') return null;
    var m = bg.match(/url\((['"]?)(.*?)\1\)/);
    if (!m) return null;
    try { return new URL(m[2], baseURI).href; } catch (e) { return m[2]; }
  }

  /** Parse gradient. Returns an object containing type, angle, stops. */
  function parseGradient(cs) {
    var bg = cs.backgroundImage;
    if (!bg || !/linear-gradient|radial-gradient/.test(bg)) return null;
    var stops = [];
    var stopRe = /(rgba?\([^)]+\)|#[0-9a-fA-F]{3,8})\s*([\d.]+%)?/g;
    var sm; var pos = 0;
    while ((sm = stopRe.exec(bg)) !== null) {
      stops.push({ color: sm[1], position: sm[2] ? parseFloat(sm[2]) : (pos === 0 ? 0 : 100) });
      pos++;
      if (stops.length >= 8) break;
    }
    if (stops.length < 2) return null;
    var angleM = bg.match(/(\d+)deg/);
    return {
      type: /radial-gradient/.test(bg) ? 'radial' : 'linear',
      angle: angleM ? parseInt(angleM[1]) : 135,
      stops: stops,
    };
  }

  /** Parse shadow. Returns an object containing x, y, blur, spread, color. */
  function parseShadow(cs) {
    var def = { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)' };
    if (!cs.boxShadow || cs.boxShadow === 'none') return def;
    var sm = cs.boxShadow.match(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?/);
    var cm = cs.boxShadow.match(/rgba?\([^)]+\)/);
    if (!sm) return def;
    return {
      x: pxToNum(sm[1]), y: pxToNum(sm[2]), blur: pxToNum(sm[3]),
      spread: sm[4] ? pxToNum(sm[4]) : 0, color: cm ? cm[0] : 'rgba(0,0,0,0.15)',
    };
  }

  /** Compute infer section label. */
  function inferSectionLabel(node, y, totalH) {
    var tag = node.tagName.toLowerCase();
    if (tag === 'nav' || tag === 'header') return 'Nav Bar';
    if (tag === 'footer')                  return 'Footer';
    var hint = ((node.className || '') + ' ' + (node.id || '')).toLowerCase();
    if (/hero|banner|jumbotron/.test(hint))   return 'Hero Section';
    if (/feature|service|benefit/.test(hint)) return 'Features Section';
    if (/pricing|plan|tier/.test(hint))       return 'Pricing Section';
    if (/testimonial|review/.test(hint))      return 'Testimonials Section';
    if (/cta|call.to.action/.test(hint))      return 'CTA Section';
    if (/about/.test(hint))                   return 'About Section';
    if (/contact/.test(hint))                 return 'Contact Section';
    if (/faq/.test(hint))                     return 'FAQ Section';
    if (y < 80)                               return 'Nav Bar';
    if (y < totalH * 0.15)                    return 'Hero Section';
    if (y > totalH * 0.85)                    return 'Footer';
    return 'Section';
  }

  var SKIP_TAGS = /^(script|style|link|meta|noscript|template|svg|head)$/;

  /* ─── main importer ───────────────────────────────────────────────────── */
  /** Import html template. */
  async function importHTMLTemplate(html, opts) {
    opts = opts || {};
    var frameWidth = State.get('frameWidth') || 1440;

    // Measure HTML without running template scripts in the editor's origin.
    var iframe = document.createElement('iframe');
    iframe.style.cssText = [
      'position:fixed', 'top:-99999px', 'left:0',
      'width:' + frameWidth + 'px', 'height:10px',
      'border:0', 'pointer-events:none', 'visibility:hidden',
    ].join(';');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('sandbox', 'allow-same-origin');
    iframe.setAttribute('referrerpolicy', 'no-referrer');
    document.body.appendChild(iframe);

    try {
      // Load
      await new Promise(/** Connect completion and rejection for the import html template promise. */ function (resolve) {
        iframe.onload = resolve;
        iframe.srcdoc = html;
        setTimeout(resolve, 6000);
      });

      var doc  = iframe.contentDocument;
      var body = doc && doc.body;
      if (!body) throw new Error('Template produced no document body');

      // Wait for fonts
      if (doc.fonts && doc.fonts.ready) {
        await Promise.race([doc.fonts.ready, new Promise(/** Connect completion and rejection for the import html template promise. */ function (r) { setTimeout(r, 2000); })]);
      }
      await new Promise(/** Connect completion and rejection for the import html template promise. */ function (r) { setTimeout(r, 200); });

      // Measure full height
      var fullH = Math.max(body.scrollHeight, doc.documentElement.scrollHeight,
                           body.offsetHeight, doc.documentElement.offsetHeight, 600);

      // Resize so vh/sticky elements reflow, then re-measure
      iframe.style.height = (fullH + 400) + 'px';
      await new Promise(/** Connect completion and rejection for the import html template promise. */ function (r) {
        try { (iframe.contentWindow || window).requestAnimationFrame(/** Defer setTimeout until this scheduled callback. */ function () { setTimeout(r, 150); }); }
        catch (e) { setTimeout(r, 300); }
      });
      fullH = Math.max(body.scrollHeight, doc.documentElement.scrollHeight,
                       body.offsetHeight, doc.documentElement.offsetHeight, fullH);

      var win      = doc.defaultView;
      var bodyRect = body.getBoundingClientRect();
      var ox = bodyRect.left, oy = bodyRect.top;

      /** Compute node rect. Returns an object containing x, y, w, h. */
      function nodeRect(node) {
        var r = node.getBoundingClientRect();
        return { x: Math.round(r.left - ox), y: Math.round(r.top - oy),
                 w: Math.round(r.width),     h: Math.round(r.height) };
      }

      /** Check whether hidden. */
      function isHidden(node) {
        if (!node || node.nodeType !== 1) return true;
        var cs = win.getComputedStyle(node);
        return cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0;
      }

      // ── Detect top-level sections ─────────────────────────────────────────
      var SKIP_TAGS = /^(script|style|link|meta|noscript|template|svg|head)$/;

      /** Check whether section. */
      function isSection(node) {
        if (isHidden(node)) return false;
        var cs = win.getComputedStyle(node);
        var r  = nodeRect(node);
        if (r.w < frameWidth * 0.85 || r.h < 30) return false;
        var pos = cs.position;
        if (pos === 'fixed' || pos === 'absolute') return false;
        var d = cs.display;
        if (d === 'inline' || d === 'inline-block') return false;
        return true;
      }

      var sections = [];
      Array.from(body.children).forEach(/** Apply isSection to this entry. */ function (n) { if (isSection(n)) sections.push(n); });
      // One wrapper? Dive one level.
      if (sections.length <= 1) {
        var deeper = [];
        Array.from(body.children).forEach(/** Apply isHidden to this entry. */ function (wrapper) {
          if (isHidden(wrapper)) return;
          Array.from(wrapper.children).forEach(/** Apply isSection to this entry. */ function (child) {
            if (isSection(child)) deeper.push(child);
          });
        });
        if (deeper.length > sections.length) sections = deeper;
      }

      // ── Canvas offset (place right of existing elements) ──────────────────
      var offsetX = 0;
      var layerOrder = State.getLayerOrder ? State.getLayerOrder() : [];
      if (layerOrder.length) {
        var maxRight = -Infinity;
        layerOrder.forEach(/** Update maxRight from layerOrder. */ function (id) {
          var e = State.getElement(id);
          if (e) maxRight = Math.max(maxRight, (e.x || 0) + (e.width || 0));
        });
        if (maxRight > -Infinity) offsetX = maxRight + 100;
      }

      // ── Helpers ───────────────────────────────────────────────────────────
      /** Compute uid. Returns the result of Math.random.toString.slice. */
      function uid() { return Math.random().toString(36).slice(2, 10); }
      /** Compute px to num. */
      function pxToNum(v) { return parseFloat(v) || 0; }
      /** Compute rgba or null. Returns the value selected by the condition. */
      function rgbaOrNull(v) { return (v && v !== 'rgba(0, 0, 0, 0)' && v !== 'transparent') ? v : null; }

      /** Parse shadow. Returns an object containing x, y, blur, spread, color. */
      function parseShadow(cs) {
        var s = cs.boxShadow;
        if (!s || s === 'none') return { x:0, y:0, blur:0, spread:0, color:'rgba(0,0,0,0)' };
        var cm = s.match(/rgba?\([^)]+\)/);
        var nm = s.match(/([-\d.]+)px\s+([-\d.]+)px\s+([-\d.]+)px(?:\s+([-\d.]+)px)?/);
        if (!nm) return { x:0, y:0, blur:0, spread:0, color:'rgba(0,0,0,0)' };
        return { x: pxToNum(nm[1]), y: pxToNum(nm[2]), blur: pxToNum(nm[3]),
                 spread: nm[4] ? pxToNum(nm[4]) : 0, color: cm ? cm[0] : 'rgba(0,0,0,0.15)' };
      }

      /** Split top level. Returns parts. */
      function splitTopLevel(str) {
        var parts = [], depth = 0, cur = '';
        for (var i = 0; i < str.length; i++) {
          var ch = str[i];
          if (ch === '(') depth++;
          else if (ch === ')') depth--;
          if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; }
          else cur += ch;
        }
        parts.push(cur);
        return parts;
      }

      /** Parse gradient. Returns an object containing type, angle, stops. */
      function parseGradient(cs) {
        var bg = cs.backgroundImage || '';
        if (!bg.includes('gradient')) return null;

        // Find the gradient function and extract its argument list using
        // real paren-depth tracking (a single regex can't reliably balance
        // parens once stops contain nested functions like rgba()/hsla()).
        var typeM = bg.match(/(\w+-gradient)\(/);
        if (!typeM) return null;
        var openIdx = typeM.index + typeM[0].length - 1;
        var depth = 0, closeIdx = -1;
        for (var i = openIdx; i < bg.length; i++) {
          if (bg[i] === '(') depth++;
          else if (bg[i] === ')') { depth--; if (depth === 0) { closeIdx = i; break; } }
        }
        if (closeIdx === -1) return null;
        var type = typeM[1].includes('radial') ? 'radial' : 'linear';
        var inner = bg.slice(openIdx + 1, closeIdx);
        var angleM = inner.match(/(-?\d+(?:\.\d+)?)deg/);

        // Drop a leading descriptor chunk — angle ("135deg"), direction
        // ("to right"), or radial shape/size/position ("circle at center")
        // — so it's never mistaken for a colour stop by the \w+ fallback.
        var parts = splitTopLevel(inner);
        if (parts.length > 1 && /^\s*(?:-?\d+(?:\.\d+)?(?:deg|grad|rad|turn)\b|to\s+(?:top|bottom|left|right)\b|circle\b|ellipse\b|closest-|farthest-|at\s+)/i.test(parts[0])) {
          parts.shift();
        }
        inner = parts.join(',');

        var stops = [];
        var stopRe = /(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,8}|\w+)\s*([\d.]+%)?/g;
        var sm;
        while ((sm = stopRe.exec(inner)) !== null && stops.length < 5) {
          stops.push({ color: sm[1], position: sm[2] ? parseFloat(sm[2]) : (stops.length === 0 ? 0 : 100) });
        }
        if (stops.length < 2) return null;
        return { type: type, angle: angleM ? parseInt(angleM[1]) : 135, stops: stops };
      }

      /** Compute bg image url. Returns from m. */
      function bgImageUrl(cs, baseURI) {
        var bg = cs.backgroundImage || '';
        var m = bg.match(/url\(["']?([^"')]+)["']?\)/);
        if (!m) return null;
        try { return new URL(m[1], baseURI).href; } catch (e) { return m[1]; }
      }

      // ── Build propsArray — walkChild + maybeRowWrap preserve flex rows ──
      var propsArray = [];

      if (sections.length === 0) {
        // Fallback: one big frame for the whole page, walk top-level children
        var fallbackId = uid();
        var pageBg2 = rgbaOrNull(win.getComputedStyle(body).backgroundColor) || '#ffffff';
        propsArray.push({
          id: fallbackId, type: 'frame',
          x: offsetX, y: 0, width: frameWidth, height: fullH,
          fill: pageBg2, label: 'Page', clipContent: false,
        });
        var bodyCs = win.getComputedStyle(body);
        var bodyKidsParent = maybeRowWrap(body, bodyCs, fallbackId, propsArray, win, ox, oy, offsetX, 'Page');
        Array.from(body.children).forEach(/** Apply isHidden and walkChild to this entry. */ function (child) {
          if (!isHidden(child)) walkChild(child, 0, bodyKidsParent, propsArray, win, ox, oy, offsetX, doc.baseURI);
        });
      } else {
        sections.forEach(/** Apply win.getComputedStyle and nodeRect to this entry. */ function (sec) {
          var cs  = win.getComputedStyle(sec);
          var r   = nodeRect(sec);
          var bg  = rgbaOrNull(cs.backgroundColor);
          var gr  = parseGradient(cs);
          var bgi = bgImageUrl(cs, doc.baseURI);
          var bRad = pxToNum(cs.borderTopLeftRadius);
          var bW   = pxToNum(cs.borderTopWidth);
          var bC   = bW > 0 ? rgbaOrNull(cs.borderTopColor) : null;

          var secId = uid();
          propsArray.push({
            id:           secId,
            type:         'frame',
            x:            offsetX,
            y:            r.y,
            width:        frameWidth,
            height:       Math.max(r.h, 40),
            fill:         gr ? (bg || '#ffffff') : (bg || '#ffffff'),
            fillType:     gr ? gr.type : (bgi ? 'image' : 'solid'),
            gradient:     gr  || undefined,
            fillImage:    bgi || undefined,
            borderRadius: bRad,
            borderColor:  bC || 'transparent',
            borderWidth:  bW,
            clipContent:  false,
            label:        inferSectionLabel(sec, r.y, fullH),
          });

          var secKidsParent = maybeRowWrap(sec, cs, secId, propsArray, win, ox, oy, offsetX, inferSectionLabel(sec, r.y, fullH));
          Array.from(sec.children).forEach(/** Apply isHidden and walkChild to this entry. */ function (child) {
            if (!isHidden(child)) walkChild(child, 0, secKidsParent, propsArray, win, ox, oy, offsetX, doc.baseURI);
          });
        });
      }

      // ── walkNode: add visible child elements as flat canvas rects/text ────
      /** Push with motion. */
      function pushWithMotion(props, node, cs) {
        if (typeof MotionPresets !== 'undefined' && MotionPresets.motionPropsFromDom) {
          var motion = MotionPresets.motionPropsFromDom(node, cs);
          if (motion) Object.assign(props, motion);
        }
        propsArray.push(props);
      }

      /** Walk node. */
      function walkNode(node, depth) {
        if (depth > 8 || propsArray.length > 600) return;
        if (!node || node.nodeType !== 1) return;
        var tag = node.tagName.toLowerCase();
        if (SKIP_TAGS.test(tag)) return;
        if (isHidden(node)) return;

        var cs = win.getComputedStyle(node);
        var r  = nodeRect(node);
        if (r.w < 2 || r.h < 2) return;

        var x = r.x + offsetX, y = r.y;

        // Direct text content?
        var directText = '';
        node.childNodes.forEach(/** Update directText from node.childNodes. */ function (n) {
          if (n.nodeType === 3) directText += n.textContent.trim() + ' ';
        });
        directText = directText.trim();
        if (!directText && node.childNodes.length === 1 && node.firstChild && node.firstChild.nodeType === 3) {
          directText = node.textContent.trim();
        }

        var bg  = rgbaOrNull(cs.backgroundColor);
        var gr  = parseGradient(cs);
        var bgi = (tag === 'img') ? node.src : bgImageUrl(cs, doc.baseURI);
        var bRad = pxToNum(cs.borderTopLeftRadius);
        var bW   = pxToNum(cs.borderTopWidth);
        var bC   = bW > 0 ? rgbaOrNull(cs.borderTopColor) : null;
        var opa  = Math.round(parseFloat(cs.opacity) * 100);
        var hasShadow = cs.boxShadow && cs.boxShadow !== 'none';

        if (tag === 'img' || bgi) {
          pushWithMotion({
            id: uid(), type: 'image',
            x: x, y: y, width: r.w, height: r.h,
            src: bgi, fill: 'transparent',
            borderRadius: bRad, opacity: opa,
            label: (tag === 'img' && node.alt) ? node.alt : 'Image',
          }, node, cs);
          return; // don't recurse into img children
        }

        var fs = pxToNum(cs.fontSize) || 14;
        var lh = pxToNum(cs.lineHeight);
        if (directText && !node.querySelector('div,section,article,header,footer,nav,main')) {
          // Styled text container (button, heading, p, span with background)
          if (bg || gr || bW > 0 || hasShadow) {
            pushWithMotion({
              id: uid(), type: 'frame',
              x: x, y: y, width: r.w, height: r.h,
              fill: bg || 'transparent', fillType: gr ? gr.type : 'solid',
              gradient: gr || undefined,
              borderRadius: bRad, borderColor: bC || 'transparent', borderWidth: bW,
              shadow: parseShadow(cs), opacity: opa, label: tag, clipContent: false,
            }, node, cs);
          }
          pushWithMotion({
            id: uid(), type: 'text',
            x: x, y: y, width: r.w, height: r.h,
            text: directText,
            fontFamily: (cs.fontFamily.split(',')[0] || 'Inter').replace(/['"]/g, '').trim(),
            fontSize: fs, fontWeight: pxToNum(cs.fontWeight) || 400,
            lineHeight: lh ? (lh / fs) : 1.4,
            letterSpacing: cs.letterSpacing === 'normal' ? 0 : pxToNum(cs.letterSpacing),
            textColor: cs.color || '#111827',
            textAlign: cs.textAlign === 'start' ? 'left' : cs.textAlign === 'end' ? 'right' : (cs.textAlign || 'left'),
            textTransform: cs.textTransform || 'none',
            fill: 'transparent', opacity: 100, label: directText.slice(0, 28),
          }, node, cs);
          return;
        }

        // Container with visual style
        if (bg || gr || bW > 0 || hasShadow || bgi) {
          pushWithMotion({
            id: uid(), type: 'frame',
            x: x, y: y, width: r.w, height: r.h,
            fill: gr ? (bg || 'transparent') : (bg || 'transparent'),
            fillType: gr ? gr.type : 'solid',
            gradient: gr || undefined,
            borderRadius: bRad, borderColor: bC || 'transparent', borderWidth: bW,
            shadow: parseShadow(cs), opacity: opa, label: tag, clipContent: false,
          }, node, cs);
        }

        // Recurse into children
        Array.from(node.children).forEach(/** Apply walkNode to this entry. */ function (child) {
          walkNode(child, depth + 1);
        });
      }

      if (propsArray.length === 0) throw new Error('No visible elements found in template');

      // Keep original HTML for Preview / canvas passthrough. Stamp stable edit ids
      // and image slots so the Web inspector can target elements without converting.
      if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.prepareTemplateHtml) {
        html = HtmlWebEdit.prepareTemplateHtml(html);
      }
      if (opts.layersMode) {
        // Measuring into layers only — caller owns dirty/html flags.
        State.addElements(propsArray);
      } else {
        State.set('rawPageHtml', html);
        State.set('rawPageHtmlDirty', false);
        var activePg = State.getActivePage && State.getActivePage();
        if (activePg) {
          activePg.rawPageHtml = html;
          activePg.rawPageHtmlDirty = false;
        }
        State.addElements(propsArray);
      }

      Canvas.renderAll();
      // Layers stay as a convert backup; don't select them — inspector shows Web fields.
      State.setSelectedIds([]);
      if (!opts.layersMode) {
        if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.clearSelection) {
          HtmlWebEdit.clearSelection({ silent: true });
        }
        if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.renderPanel) {
          HtmlWebEdit.renderPanel();
        }
      }
      if (Canvas.suspendViewportCulling) Canvas.suspendViewportCulling(5000);
      if (!opts.skipZoom) {
        if (Canvas.zoomToFit) Canvas.zoomToFit();
        else if (Canvas.zoomToSelection) Canvas.zoomToSelection();
      }
      if (!opts.silent && !opts.layersMode && typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Template ready — click to select · double-click text to edit · double-click photos to replace');
      }
      return true;

    } finally {
      iframe.remove();
    }
  }

  /* ─── detectRowChildren ────────────────────────────────────────────────── */
  /** Compute detect row children. */
  function detectRowChildren(children, parentCs, win) {
    if (children.length < 2) return false;
    var disp    = parentCs.display;
    var flexDir = parentCs.flexDirection;
    if (disp === 'flex' && (flexDir === 'row' || flexDir === 'row-reverse' || !flexDir)) return true;
    if (disp === 'grid') return true;
    // Heuristic: do children share a y-band?
    var rects  = children.map(/** Read bounding client rect. */ function (c) { return c.getBoundingClientRect(); });
    var minY   = Math.min.apply(null, rects.map(/** Select r.top. */ function (r) { return r.top; }));
    var maxY   = Math.max.apply(null, rects.map(/** Select r.top. */ function (r) { return r.top; }));
    return (maxY - minY) < 24;
  }

  /* ─── maybeRowWrap ──────────────────────────────────────────────────────
   * Section-level row detection only covers a section's *direct* children.
   * Nested flex/grid rows (e.g. a 3-col card grid sitting inside a section
   * that itself stacks header + grid vertically) were previously flattened
   * straight into the section's column auto-layout as plain siblings, which
   * caused the column layout engine to re-stack them vertically — losing the
   * side-by-side arrangement entirely ("scattered" cards/columns).
   *
   * This re-runs the same row/grid heuristic for ANY container node as we
   * recurse into it. If its visible children form a row (flex-row, grid, or
   * share a y-band), wrap them in a transparent row frame with row
   * auto-layout, sized to their combined bounding box, and link the children
   * to that frame instead of to `parentId` directly.
   * ────────────────────────────────────────────────────────────────────── */
  /** Compute maybe row wrap. Returns row id. */
  function maybeRowWrap(node, cs, parentId, propsArray, win, ox, oy, offsetX, label) {
    var visKids = Array.from(node.children).filter(/** Check math.round against 4 and check math.round against 4. */ function (c) {
      if (c.nodeType !== 1) return false;
      var ccs = win.getComputedStyle(c);
      if (ccs.display === 'none' || ccs.visibility === 'hidden' || parseFloat(ccs.opacity) === 0) return false;
      var r = c.getBoundingClientRect();
      return Math.round(r.width) >= 4 && Math.round(r.height) >= 4;
    });
    if (!detectRowChildren(visKids, cs, win) || visKids.length < 2) return parentId;

    var rects = visKids.map(/** Build a result with x, y, w, h. */ function (c) {
      var r = c.getBoundingClientRect();
      return {
        x: Math.round(r.left - ox) + offsetX,
        y: Math.round(r.top  - oy),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    });
    var minX = Math.min.apply(null, rects.map(/** Select rr.x. */ function (rr) { return rr.x; }));
    var minY = Math.min.apply(null, rects.map(/** Select rr.y. */ function (rr) { return rr.y; }));
    var maxX = Math.max.apply(null, rects.map(/** Combine rr.x and rr.w. */ function (rr) { return rr.x + rr.w; }));
    var maxY = Math.max.apply(null, rects.map(/** Combine rr.y and rr.h. */ function (rr) { return rr.y + rr.h; }));
    var gap  = pxToNum(cs.gap) || pxToNum(cs.columnGap) || 0;
    if (!gap && rects.length >= 2) {
      var gapSum = 0, gapCount = 0;
      for (var gi = 1; gi < rects.length; gi++) {
        var g = rects[gi].x - (rects[gi - 1].x + rects[gi - 1].w);
        if (g > 0) { gapSum += g; gapCount++; }
      }
      if (gapCount) gap = Math.round(gapSum / gapCount);
    }

    var rowId = uid();
    propsArray.push({
      id:           rowId,
      parentId:     parentId,
      type:         'frame',
      x:            minX,
      y:            minY,
      width:        Math.max(1, maxX - minX),
      height:       Math.max(1, maxY - minY),
      fill:         'transparent',
      borderRadius: 0,
      clipContent:  false,
      label:        (label || 'Group') + ' Row',
      // Absolute positions only — enabling autoLayout reflows measured
      // coordinates and scatters imported templates on the canvas.
      codeOptions: { responsive: true, semantic: true, darkMode: false, cssTokens: true, a11y: true },
    });
    return rowId;
  }

  /* ─── walkChild: recursive element builder with parentId ──────────────── */
  /** Compute template meta. Returns meta. */
  function _templateMeta(node) {
    var meta = {};
    if (!node || !node.getAttribute) return meta;
    var nav = node.getAttribute('data-more-nav');
    var slot = node.getAttribute('data-more-image');
    var edit = node.getAttribute('data-sv-edit');
    if (nav) meta.templateNav = nav;
    if (slot) meta.templateImageSlot = slot;
    if (edit) meta.templateEditId = edit;
    return meta;
  }

  /** Walk child. */
  function walkChild(node, depth, parentId, propsArray, win, ox, oy, offsetX, baseURI) {
    if (propsArray.length >= 600) return;
    if (!node || node.nodeType !== 1) return;
    var tag = node.tagName.toLowerCase();
    if (SKIP_TAGS.test(tag)) return;

    var cs = win.getComputedStyle(node);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return;

    var rect = node.getBoundingClientRect();
    var x = Math.round(rect.left - ox) + offsetX;
    var y = Math.round(rect.top  - oy);
    var w = Math.round(rect.width);
    var h = Math.round(rect.height);
    if (w < 2 || h < 2) return;

    var directText = '';
    node.childNodes.forEach(/** Update directText from node.childNodes. */ function (n) {
      if (n.nodeType === 3) directText += n.textContent;
    });
    directText = directText.trim();

    var bgColor = rgbaOrNull(cs.backgroundColor);
    var bgImg   = (tag === 'img') ? node.src : bgImageUrl(cs, baseURI);
    var bRad    = pxToNum(cs.borderTopLeftRadius);
    var bW      = pxToNum(cs.borderTopWidth);
    var bC      = bW > 0 ? rgbaOrNull(cs.borderTopColor) : null;
    var opa     = Math.round(parseFloat(cs.opacity) * 100);
    var myId    = uid();
    var meta    = _templateMeta(node);

    if (bgImg) {
      // Image element — children may sit on top of it (e.g. hero with overlaid text)
      propsArray.push(Object.assign({
        id: myId, parentId: parentId,
        type: 'image', x: x, y: y, width: w, height: h,
        src: bgImg, fill: 'transparent', borderRadius: bRad, opacity: opa,
        label: tag === 'img' ? (node.alt || 'Image') : 'Image',
      }, meta));
      if (tag !== 'img') {
        // Walk overlaid children, linking them to the same parent (not the image)
        Array.from(node.children).forEach(/** Apply walkChild to this entry. */ function (c) {
          walkChild(c, depth + 1, parentId, propsArray, win, ox, oy, offsetX, baseURI);
        });
      }
      return;
    }

    if (directText && depth < 12) {
      var fs = pxToNum(cs.fontSize) || 14;
      var lh = pxToNum(cs.lineHeight);

      // BUG 2 FIX: nodes with both text AND their own background/border/shadow
      // (buttons, styled links) must emit a frame+text pair, not just a text
      // with transparent fill — otherwise the button color is invisible.
      var ownBg       = rgbaOrNull(cs.backgroundColor);
      var ownGradient = parseGradient(cs);
      var ownBw       = pxToNum(cs.borderTopWidth);
      var ownBc       = ownBw > 0 ? rgbaOrNull(cs.borderTopColor) : null;
      var ownShadow   = cs.boxShadow && cs.boxShadow !== 'none';

      if (ownBg || ownGradient || ownBw > 0 || ownShadow) {
        var btnFill     = ownBg || 'transparent';
        var btnFillType = ownGradient ? ownGradient.type : 'solid';
        propsArray.push(Object.assign({
          id: myId, parentId: parentId,
          type: 'frame',
          x: x, y: y, width: w, height: h,
          fill:         btnFill,
          fillType:     btnFillType,
          gradient:     ownGradient || undefined,
          borderRadius: bRad,
          borderColor:  ownBc || 'transparent',
          borderWidth:  ownBw,
          shadow:       parseShadow(cs),
          opacity:      opa,
          label:        tag,
          clipContent:  false,
        }, meta));
        var textId = uid();
        propsArray.push({
          id: textId, parentId: myId,
          type: 'text', x: x, y: y, width: w, height: h,
          text: directText,
          fontFamily: (cs.fontFamily.split(',')[0] || 'Inter').replace(/['"]/g, '').trim(),
          fontSize:   fs,
          fontWeight: pxToNum(cs.fontWeight) || 400,
          lineHeight: lh ? (lh / fs) : 1.4,
          letterSpacing: cs.letterSpacing === 'normal' ? 0 : pxToNum(cs.letterSpacing),
          textColor:  cs.color || '#111827',
          textAlign:  cs.textAlign === 'start' ? 'left' : (cs.textAlign === 'end' ? 'right' : cs.textAlign),
          textTransform: cs.textTransform || 'none',
          fill: 'transparent', opacity: 100, label: directText.slice(0, 24),
        });
        Array.from(node.children).forEach(/** Apply walkChild to this entry. */ function (c) {
          walkChild(c, depth + 1, myId, propsArray, win, ox, oy, offsetX, baseURI);
        });
        return;
      }

      // Plain text node — no own background
      propsArray.push(Object.assign({
        id: myId, parentId: parentId,
        type: 'text', x: x, y: y, width: w, height: h,
        text: directText,
        fontFamily: (cs.fontFamily.split(',')[0] || 'Inter').replace(/['"]/g, '').trim(),
        fontSize:   fs,
        fontWeight: pxToNum(cs.fontWeight) || 400,
        lineHeight: lh ? (lh / fs) : 1.4,
        letterSpacing: cs.letterSpacing === 'normal' ? 0 : pxToNum(cs.letterSpacing),
        textColor:  cs.color || '#111827',
        textAlign:  cs.textAlign === 'start' ? 'left' : (cs.textAlign === 'end' ? 'right' : cs.textAlign),
        textTransform: cs.textTransform || 'none',
        fill: 'transparent', opacity: opa, label: directText.slice(0, 24),
      }, meta));
      // Text nodes can still have styled children (spans, links)
      Array.from(node.children).forEach(/** Apply walkChild to this entry. */ function (c) {
        walkChild(c, depth + 1, myId, propsArray, win, ox, oy, offsetX, baseURI);
      });
      return;
    }
    var hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
    var gradient  = parseGradient(cs);

    // Push a container rect/frame for this element
    if (bgColor || bW > 0 || hasShadow || gradient) {
      var fill      = gradient ? (bgColor || 'transparent') : (bgColor || 'transparent');
      var fillType  = gradient ? gradient.type : 'solid';
      // Decide frame vs rect: use frame if it has visible children
      var visKids = Array.from(node.children).filter(/** Check math.round against 2 and check math.round against 2. */ function (c) {
        if (c.nodeType !== 1) return false;
        var cs2 = win.getComputedStyle(c);
        if (cs2.display === 'none' || cs2.visibility === 'hidden') return false;
        var r = c.getBoundingClientRect();
        return Math.round(r.width) >= 2 && Math.round(r.height) >= 2;
      });
      var elType = visKids.length > 0 ? 'frame' : 'rect';

      propsArray.push({
        id: myId, parentId: parentId,
        type:         elType,
        x: x, y: y, width: w, height: h,
        fill:         fill,
        fillType:     fillType,
        gradient:     gradient || undefined,
        borderRadius: bRad,
        borderColor:  bC || 'transparent',
        borderWidth:  bW,
        shadow:       parseShadow(cs),
        opacity:      opa,
        label:        tag,
        clipContent:  false,
      });
      var kidsParentId1 = maybeRowWrap(node, cs, myId, propsArray, win, ox, oy, offsetX, tag);
      Array.from(node.children).forEach(/** Apply walkChild to this entry. */ function (c) {
        walkChild(c, depth + 1, kidsParentId1, propsArray, win, ox, oy, offsetX, baseURI);
      });
      return;
    }

    // No visual style on this node — recurse, wrapping flex/grid rows in a row frame
    var kidsParentId2 = maybeRowWrap(node, cs, parentId, propsArray, win, ox, oy, offsetX, tag);
    Array.from(node.children).forEach(/** Apply walkChild to this entry. */ function (c) {
      walkChild(c, depth + 1, kidsParentId2, propsArray, win, ox, oy, offsetX, baseURI);
    });
  }

  /* ─── importFlat: fallback when no sections found ─────────────────────── */
  /** Import flat. */
  async function importFlat(html, doc, body, win, ox, oy, fullH, pageBg, offsetX, frameWidth) {
    var flatEls = [];
    var baseURI = doc.baseURI;

    (/** Walk flat. */ function walkFlat(node, depth) {
      if (flatEls.length >= 300) return;
      if (!node || node.nodeType !== 1) return;
      var tag = node.tagName.toLowerCase();
      if (SKIP_TAGS.test(tag)) return;
      var cs = win.getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return;
      var rect = node.getBoundingClientRect();
      var x = Math.round(rect.left - ox);
      var y = Math.round(rect.top  - oy);
      var w = Math.round(rect.width);
      var h = Math.round(rect.height);
      if (w < 2 || h < 2) return;

      var directText = '';
      node.childNodes.forEach(/** Update directText from node.childNodes. */ function (n) { if (n.nodeType === 3) directText += n.textContent; });
      directText = directText.trim();

      var bgColor = rgbaOrNull(cs.backgroundColor);
      var bgImg   = (tag === 'img') ? node.src : bgImageUrl(cs, baseURI);
      var bRad    = pxToNum(cs.borderTopLeftRadius);
      var bW      = pxToNum(cs.borderTopWidth);
      var bC      = bW > 0 ? rgbaOrNull(cs.borderTopColor) : null;
      var opa     = Math.round(parseFloat(cs.opacity) * 100);

      if (bgImg) {
        flatEls.push({ type: 'image', x: x, y: y, width: w, height: h, src: bgImg,
                       fill: 'transparent', borderRadius: bRad, opacity: opa,
                       label: tag === 'img' ? (node.alt || 'Image') : 'Image' });
        if (tag !== 'img') Array.from(node.children).forEach(/** Apply walkFlat to this entry. */ function (c) { walkFlat(c, depth + 1); });
        return;
      }
      if (directText && depth < 12) {
        var fs = pxToNum(cs.fontSize) || 14;
        var lh = pxToNum(cs.lineHeight);
        flatEls.push({ type: 'text', x: x, y: y, width: w, height: h, text: directText,
                       fontFamily: (cs.fontFamily.split(',')[0] || 'Inter').replace(/['"]/g, '').trim(),
                       fontSize: fs, fontWeight: pxToNum(cs.fontWeight) || 400,
                       lineHeight: lh ? (lh / fs) : 1.4,
                       letterSpacing: cs.letterSpacing === 'normal' ? 0 : pxToNum(cs.letterSpacing),
                       textColor: cs.color || '#111827',
                       textAlign: cs.textAlign === 'start' ? 'left' : (cs.textAlign === 'end' ? 'right' : cs.textAlign),
                       textTransform: cs.textTransform || 'none',
                       fill: 'transparent', opacity: opa, label: directText.slice(0, 24) });
        Array.from(node.children).forEach(/** Apply walkFlat to this entry. */ function (c) { walkFlat(c, depth + 1); });
        return;
      }
      var hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
      if (bgColor || bW > 0 || hasShadow) {
        flatEls.push({ type: 'rect', x: x, y: y, width: w, height: h,
                       fill: bgColor || 'transparent', borderRadius: bRad,
                       borderColor: bC || 'transparent', borderWidth: bW,
                       shadow: parseShadow(cs), opacity: opa, label: tag });
      }
      Array.from(node.children).forEach(/** Apply walkFlat to this entry. */ function (c) { walkFlat(c, depth + 1); });
    })(body, 0);

    if (!flatEls.length) throw new Error('No visible elements found in template');

    // Compute true height from bottom edges of all collected flat elements
    var flatTrueH = fullH;
    flatEls.forEach(/** Update flatTrueH from flatEls. */ function (e) { flatTrueH = Math.max(flatTrueH, e.y + e.height); });

    var pageId = uid();
    var pa = [{ id: pageId, type: 'frame', x: offsetX, y: 0, width: frameWidth,
                height: Math.round(flatTrueH) + 80, fill: pageBg, borderRadius: 0,
                clipContent: true, label: 'Imported Template' }];
    flatEls.forEach(/** Update e.id, e.parentId, e.x from flatEls. */ function (e) {
      e.id       = uid();
      e.parentId = pageId;
      e.x       += offsetX;
      pa.push(e);
    });

    var cr = State.addElements(pa);
    Canvas.renderAll();
    State.setSelectedIds(cr.map(/** Select e.id. */ function (e) { return e.id; }));
    if (Canvas.suspendViewportCulling) Canvas.suspendViewportCulling(5000);
    if (Canvas.zoomToFit) Canvas.zoomToFit();
    else if (Canvas.zoomToSelection) Canvas.zoomToSelection();
    return true;
  }

  /* ─── Multi-page template import (JSON bundle) ───────────────────────── */
  /** Parse template bundle. */
  function parseTemplateBundle(code) {
    if (typeof moreHtmlImport !== 'undefined' && moreHtmlImport.parseTemplateBundle) {
      return moreHtmlImport.parseTemplateBundle(code);
    }
    if (!code || typeof code !== 'string') return null;
    var trimmed = code.trim();
    if (!trimmed.startsWith('{')) return null;
    try {
      var data = JSON.parse(trimmed);
      if (data && !(data.moreTemplate >= 2) && data.saviorTemplate >= 2) data.moreTemplate = data.saviorTemplate;
      if (data && data.moreTemplate >= 2 && Array.isArray(data.pages) && data.pages.length) return data;
    } catch (_) {}
    return null;
  }

  /** Clear active page canvas. */
  function clearActivePageCanvas() {
    if (typeof State._flushActivePage === 'function') State._flushActivePage();
    if (typeof State.clearCanvasSilent === 'function') {
      State.clearCanvasSilent();
    } else {
      var order = (State.getLayerOrder && State.getLayerOrder()) || [];
      order.slice().forEach(/** Apply State.deleteElement to this entry. */ function (id) {
        if (State.deleteElement) State.deleteElement(id);
      });
    }
    State.set('rawPageHtml', null);
    State.set('rawPageHtmlDirty', false);
    var pg = State.getActivePage && State.getActivePage();
    if (pg) {
      pg.rawPageHtml = null;
      pg.rawPageHtmlDirty = false;
      pg.htmlResponsive = {};
    }
    // Drop stale multi-page seeds so Preview cannot resurrect a previous template
    // after this page was intentionally wiped (template apply will re-seed).
    if (State.set) {
      State.set('templateBundlePages', []);
      State.set('templateNavigation', null);
      State.set('moreTemplate', null);
    }
    if (typeof Canvas !== 'undefined' && Canvas.invalidatePassthrough) {
      Canvas.invalidatePassthrough();
    }
    resetDocumentTitleIfEmpty();
  }

  /** Delete canvas elements on the active page without touching rawPageHtml. */
  function clearActivePageElementsOnly() {
    if (typeof State._flushActivePage === 'function') State._flushActivePage();
    if (typeof State.clearCanvasSilent === 'function') {
      State.clearCanvasSilent();
    } else {
      var order = (State.getLayerOrder && State.getLayerOrder()) || [];
      order.slice().forEach(/** Apply State.deleteElement to this entry. */ function (id) {
        if (State.deleteElement) State.deleteElement(id);
      });
    }
  }

  /**
   * Re-measure live HTML into canvas layers (keeps rawPageHtml for Restore).
   * Used by Edit as layers so layers match the page the founder was just editing.
   */
  async function rebuildLayersFromHtml(html, opts) {
    opts = opts || {};
    if (!html) return false;
    clearActivePageElementsOnly();
    var keepHtml = opts.discardHtml
      ? null
      : (State.get('rawPageHtml') || html);
    if (keepHtml && typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.prepareTemplateHtml) {
      keepHtml = HtmlWebEdit.prepareTemplateHtml(keepHtml) || keepHtml;
    }
    await importHTMLTemplate(html, { silent: true, skipZoom: true, layersMode: true });
    if (opts.discardHtml) {
      State.set('rawPageHtml', null);
      State.set('rawPageHtmlDirty', false);
      var pg0 = State.getActivePage && State.getActivePage();
      if (pg0) {
        pg0.rawPageHtml = null;
        pg0.rawPageHtmlDirty = false;
      }
    } else {
      State.set('rawPageHtml', keepHtml);
      // Never flip dirty to hide live HTML — SiteTruth owns display.
      State.set('rawPageHtmlDirty', false);
      var pg = State.getActivePage && State.getActivePage();
      if (pg) {
        pg.rawPageHtml = keepHtml;
        pg.rawPageHtmlDirty = false;
      }
    }
    if (typeof Canvas !== 'undefined') {
      if (Canvas.renderAll) Canvas.renderAll();
      if (Canvas.zoomToFit) Canvas.zoomToFit();
    }
    return true;
  }

  /** Reset pages for template. */
  function resetPagesForTemplate(pageCount) {
    if (typeof State._flushActivePage === 'function') State._flushActivePage();
    var pages = State.get('pages') || [];
    while (pages.length > 1) {
      State.deletePage(pages[pages.length - 1].id);
      pages = State.get('pages') || [];
    }
    if (!pages.length && State.addPage) {
      State.addPage('Page 1');
      pages = State.get('pages') || [];
    }
    var first = pages[0];
    if (first && State.switchPage) State.switchPage(first.id);
    clearActivePageCanvas();
    if (first && State.renamePage) State.renamePage(first.id, 'Page 1');
    for (var i = 1; i < pageCount; i++) {
      if (State.addPage) State.addPage('Page ' + (i + 1));
    }
  }

  /** Find element by text. */
  function findElementByText(pageId, matchText) {
    if (!matchText) return null;
    var needle = String(matchText).toLowerCase();
    var wasActive = State.getActivePageId();
    if (pageId && pageId !== wasActive && State.switchPage) {
      State._flushActivePage && State._flushActivePage();
      State.switchPage(pageId);
      if (typeof Pages !== 'undefined') Pages.render();
      if (typeof Canvas !== 'undefined') Canvas.renderAll();
    }
    var els = State.peekElements ? State.peekElements() : State.getAllElements();
    var order = State.getLayerOrder ? State.getLayerOrder() : Object.keys(els);
    for (var i = 0; i < order.length; i++) {
      var el = els[order[i]];
      if (!el) continue;
      var hay = ((el.text || '') + ' ' + (el.label || '')).toLowerCase();
      if (hay.indexOf(needle) >= 0) return el.id;
    }
    return null;
  }

  /** Connect template navigation. */
  function wireTemplateNavigation(bundle, slugToPageId) {
    if (!bundle.navigation || !bundle.navigation.length || !State.addProtoLink) return;
    bundle.navigation.forEach(/** Apply findElementByText and State.addProtoLink to this entry. */ function (nav) {
      var fromId = slugToPageId[nav.from];
      var toId = slugToPageId[nav.to];
      if (!fromId || !toId) return;
      var sourceId = findElementByText(fromId, nav.match);
      if (!sourceId) return;
      State.addProtoLink({
        sourceId: sourceId,
        action: 'navigate_page',
        targetPageId: toId,
        trigger: nav.trigger || 'click',
      });
    });
  }

  /** Import multi page template. */
  async function importMultiPageTemplate(bundle) {
    var pages = bundle.pages;
    if (!Array.isArray(pages) || !pages.length || pages.some(p => !p || typeof p.html !== 'string' || !p.html.trim().startsWith('<'))) {
      throw new Error('Template bundle contains an invalid page.');
    }
    resetPagesForTemplate(pages.length);
    var slugToPageId = {};
    var pageIds = (State.get('pages') || []).map(/** Select p.id. */ function (p) { return p.id; });

    for (var i = 0; i < pages.length; i++) {
      var spec = pages[i];
      var pageId = pageIds[i];
      if (!pageId) {
        var added = State.addPage(spec.name || ('Page ' + (i + 1)));
        pageId = added && added.id ? added.id : State.getActivePageId();
        pageIds.push(pageId);
      }
      if (State.switchPage) State.switchPage(pageId);
      if (State.renamePage) State.renamePage(pageId, spec.name || ('Page ' + (i + 1)));
      var pgSlug = spec.slug || ('page-' + i);
      var pgEarly = (State.get('pages') || []).find(/** Match p.id to page id. */ function (p) { return p.id === pageId; });
      if (pgEarly) pgEarly.slug = pgSlug;
      slugToPageId[pgSlug] = pageId;
      if (typeof Pages !== 'undefined') Pages.render();
      clearActivePageCanvas();
      await importHTMLTemplate(spec.html);
      var pgRec = State.getActivePage && State.getActivePage();
      if (pgRec) {
        pgRec.rawPageHtml = State.get('rawPageHtml') || spec.html;
        pgRec.rawPageHtmlDirty = false;
      }
    }

    wireTemplateNavigation(bundle, slugToPageId);

    if (bundle.navigation && bundle.navigation.length) {
      State.set('templateNavigation', bundle.navigation.slice());
    }
    State.set('templateBundlePages', pages.map(/** Build a result with name, slug, html. */ function (p) {
      return { name: p.name, slug: p.slug, html: p.html };
    }));
    State.set('moreTemplate', 2);
    var allPages = State.get('pages') || [];
    pageIds.forEach(/** Update pg.templateBundle, pg.slug from pageIds. */ function (pid, i) {
      var pg = allPages.find(/** Match p.id to pid. */ function (p) { return p.id === pid; });
      if (pg) {
        pg.templateBundle = true;
        if (pages[i] && pages[i].slug) pg.slug = pages[i].slug;
      }
    });
    if (typeof State._flushActivePage === 'function') State._flushActivePage();

    var firstId = pageIds[0];
    if (firstId && State.switchPage) {
      State.switchPage(firstId);
      if (typeof Canvas !== 'undefined') { Canvas.renderAll(); Canvas.selectElement(null); }
    }
    if (typeof Pages !== 'undefined') {
      if (Pages.focusPagesRail) Pages.focusPagesRail();
      else Pages.render();
    }
    if (typeof UI !== 'undefined') {
      UI.showToast('Loaded ' + pages.length + ' pages with navigation');
    }
  }

  /* ─── applyTemplate: fetch + delegate to importer ────────────────────── */
  /** Apply document title from template. */
  function applyDocumentTitleFromTemplate(tpl) {
    var name = (tpl && (tpl.name || tpl.title) || '').trim();
    if (!name) return;
    if (typeof State !== 'undefined' && State.set) {
      State.set('fileName', name);
      State.set('fileNameFromTemplate', name);
    }
    var nameEl = document.getElementById('file-name');
    if (nameEl) nameEl.textContent = name;
    try {
      var fid = (typeof ApiBridge !== 'undefined' && ApiBridge.fileId) || null;
      if (fid && typeof API !== 'undefined' && API.files && typeof API.files.rename === 'function') {
        API.files.rename(fid, name).catch(/** Ignore this rejected optional operation. */ function () { /* ignore rename failures */ });
      }
    } catch (_) { /* ignore */ }
  }

  /** Compute page has content. */
  function _pageHasContent(pg) {
    if (!pg) return false;
    if (pg.rawPageHtml && String(pg.rawPageHtml).replace(/<[^>]+>/g, '').replace(/\s+/g, '').length > 0) return true;
    if (pg.layerOrder && pg.layerOrder.length) return true;
    if (pg.elements && typeof pg.elements === 'object') {
      var ids = Object.keys(pg.elements);
      if (ids.length) return true;
    }
    return false;
  }

  /** Compute document has design content. */
  function documentHasDesignContent() {
    if (typeof State === 'undefined' || !State.get) return false;
    var live = State.get('rawPageHtml');
    if (live && String(live).replace(/<[^>]+>/g, '').replace(/\s+/g, '').length > 0) return true;
    var order = (State.getLayerOrder && State.getLayerOrder()) || State.get('layerOrder') || [];
    if (order.length) return true;
    var els = State.peekElements ? State.peekElements() : (State.getAllElements ? State.getAllElements() : State.get('elements'));
    if (els && typeof els === 'object' && Object.keys(els).length) return true;
    var pages = State.get('pages') || [];
    for (var i = 0; i < pages.length; i++) {
      if (_pageHasContent(pages[i])) return true;
    }
    return false;
  }

  /** When the canvas has no design content, keep the title as Untitled (survives refresh via cloud rename). */
  function resetDocumentTitleIfEmpty() {
    if (typeof State === 'undefined' || !State.get) return false;
    if (documentHasDesignContent()) return false;

    var cur = (State.get('fileName') || '').trim();
    var nameEl = document.getElementById('file-name');
    var shown = nameEl ? (nameEl.textContent || '').trim() : cur;
    if (!cur && nameEl && shown) cur = shown;

    if (/^untitled(\s+project)?$/i.test(cur || 'Untitled') && /^untitled(\s+project)?$/i.test(shown || 'Untitled')) {
      if (State.set) State.set('fileNameFromTemplate', null);
      return false;
    }

    if (State.set) {
      State.set('fileNameFromTemplate', null);
      State.set('fileName', 'Untitled');
    }
    if (nameEl) nameEl.textContent = 'Untitled';
    try {
      var fid = (typeof ApiBridge !== 'undefined' && ApiBridge.fileId) || null;
      if (fid && typeof API !== 'undefined' && API.files && typeof API.files.rename === 'function') {
        API.files.rename(fid, 'Untitled').catch(/** Ignore this rejected optional operation. */ function () { /* ignore */ });
      }
    } catch (_) { /* ignore */ }
    return true;
  }

  /** Apply template. Performs a network request and writes the HTTP response. */
  async function applyTemplate(tpl) {
    if (!tpl || !tpl.id) { showToast('Invalid template.'); return; }
    var html = tpl.code || '';
    if (!html) {
      showToast('Loading template…');
      try {
        var res  = await fetch(getAPI() + '/templates/' + encodeURIComponent(tpl.id), {
          headers: { Accept: 'application/json', Authorization: 'Bearer ' + getToken() },
          cache: 'no-store'
        });
        if (!res.ok) throw new Error('Template request failed (' + res.status + ')');
        var data   = await res.json();
        var record = (data && data.template) ? data.template : data;
        html = (record && record.code) ? record.code : '';
        if (record && record.name && !tpl.name) tpl.name = record.name;
      } catch (e) {
        console.error('[Templates] Failed to load template:', e);
        showToast('Could not load template – check the console.');
        return;
      }
    }
    if (!html) { showToast('This template has no HTML code yet.'); return; }
    try {
      let nativeDoc=null;
      try {const parsed=JSON.parse(html);if(parsed.moreNativeTemplate===1)nativeDoc=parsed;}catch(_) {}
      if(nativeDoc && window.NativeLibrary){
        await NativeLibrary.apply(nativeDoc);
        applyDocumentTitleFromTemplate(tpl);
        if(typeof moreAnalytics !== 'undefined')moreAnalytics.track('template_open',{template_id:tpl.id,name:tpl.name||tpl.id,native:true});
        return true;
      }
      if (typeof moreHtmlImport !== 'undefined') {
        var result = await moreHtmlImport.importHtml(html);
        if (!result || !result.ok) throw new Error('The template importer did not complete.');
      } else {
        var bundle = parseTemplateBundle(html);
        if (bundle) await importMultiPageTemplate(bundle);
        else {
          await importHTMLTemplate(html);
          if (typeof UI !== 'undefined') UI.showToast('Template placed on canvas');
        }
      }
      applyDocumentTitleFromTemplate(tpl);
      var bundle = (typeof moreHtmlImport !== 'undefined')
        ? moreHtmlImport.parseTemplateBundle(html) : parseTemplateBundle(html);
      if (typeof moreAnalytics !== 'undefined') {
        moreAnalytics.track('template_open', { template_id: tpl.id, name: tpl.name || tpl.id, multi_page: !!bundle });
      }
      return true;
    } catch (e) {
      console.error('[Templates] Failed to import template:', e);
      showToast('Could not place template on canvas — ' + e.message);
    }
  }

  window.Templates = { use: applyTemplate, resetTitleIfEmpty: resetDocumentTitleIfEmpty };
  window.resetDocumentTitleIfEmpty = resetDocumentTitleIfEmpty;
  window.moreImportBundle = /** Compute window.more import bundle. Returns the result of importMultiPageTemplate. */ function (bundle) {
    if (typeof moreHtmlImport !== 'undefined' && moreHtmlImport.importBundle) {
      return moreHtmlImport.importBundle(bundle);
    }
    return importMultiPageTemplate(bundle);
  };
  window.moreRebuildLayersFromHtml = rebuildLayersFromHtml;
  if (typeof moreHtmlImport !== 'undefined') {
    moreHtmlImport.registerRichImporter(importHTMLTemplate);
    moreHtmlImport.registerBundleImporter(importMultiPageTemplate);
    window.moreImportPendingHtml = /** Compute window.more import pending html. Returns the result of moreHtmlImport.importHtml. */ function (html) {
      return moreHtmlImport.importHtml(html);
    };
  }

  /** Flush pending template bundle. */
  async function flushPendingTemplateBundle() {
    if (!window.__pendingTemplateBundle) return;
    var bundle = window.__pendingTemplateBundle;
    window.__pendingTemplateBundle = null;
    try {
      if (typeof moreHtmlImport !== 'undefined' && moreHtmlImport.importBundle) {
        await moreHtmlImport.importBundle(bundle);
      } else {
        await importMultiPageTemplate(bundle);
      }
    } catch (e) {
      console.error('[Templates] Pending bundle import failed:', e);
      if (typeof UI !== 'undefined') UI.showToast('Could not load template pages — ' + e.message, true);
    }
  }

  /** Flush pending template html. */
  async function flushPendingTemplateHtml() {
    if (!window.__pendingTemplateHtml) return;
    var html = window.__pendingTemplateHtml;
    window.__pendingTemplateHtml = null;
    try {
      if (typeof moreHtmlImport !== 'undefined' && moreHtmlImport.importHtml) {
        await moreHtmlImport.importHtml(html);
      } else {
        await importHTMLTemplate(html);
      }
    } catch (e) {
      console.error('[Templates] Pending HTML import failed:', e);
      if (typeof UI !== 'undefined') UI.showToast('Could not import template HTML — ' + e.message, true);
    }
  }

  // Import template into current file when project limit blocks new file creation
  /** Import template from query. */
  async function importTemplateFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var tid = params.get('importTemplate');
    if (!tid) return;
    // Do not race the authenticated cloud file restore.
    if (typeof ApiBridge !== 'undefined' && !ApiBridge.fileId) {
      await new Promise(resolve => {
        const done = () => { clearTimeout(timer); window.removeEventListener('more:cloud-file-ready', done); resolve(); };
        const timer = setTimeout(done, 20000);
        window.addEventListener('more:cloud-file-ready', done, {once:true});
      });
      if (!ApiBridge.fileId) { showToast('Open your project before importing the template.'); return; }
    }
    if (documentHasDesignContent() && !window.confirm('Replace this project’s pages with the selected template?')) return;
    try {
      if (!await applyTemplate({ id: tid })) return;
      params.delete('importTemplate');
      var qs = params.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
      if (typeof UI !== 'undefined') UI.showToast('Template loaded into current project');
    } catch (e) {
      if (typeof UI !== 'undefined') UI.showToast(e.message || 'Could not import template', true);
    }
  }
  document.addEventListener('DOMContentLoaded', /** Handle DOMContentLoaded for document; run setTimeout. */ function () {
    setTimeout(/** Defer flushPendingTemplateBundle and flushPendingTemplateHtml until this scheduled callback. */ async function () {
      await flushPendingTemplateBundle();
      await flushPendingTemplateHtml();
      await importTemplateFromQuery();
      resetDocumentTitleIfEmpty();
    }, 1200);
  });
})();