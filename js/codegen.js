/**
 * codegen.js — more Design Tool
 * Shared canvas resolution, style rules and export dispatch.
 * React component rendering is delegated to CodeGenReact.
 *
 * Supported outputs:
 *   html     — Semantic HTML5 + companion CSS
 *   css      — Standalone CSS class
 *   modules  — CSS Modules + JSX usage comment
 *   react    — React functional component with TypeScript-ready prop types
 *   tailwind — Tailwind CSS utility classes
 *   js       — Vanilla JS interaction layer
 */

const CodeGen = (/** Initialize the codegen module in its private scope. */ function () {

  // ── Syntax highlighter ────────────────────────
  const Highlight = {
    /** Compute html. Returns the transformed text. */ html(raw) {
      return raw
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/(&lt;\/?)([\w-]+)/g, /** Complete raw.replace.replace.replace.replace; build the formatted text. */ (_, p, t) => `${p}<span class="tok-tag">${t}</span>`)
        .replace(/ ([\w-:@.#]+)=/g, ' <span class="tok-attr">$1</span>=')
        .replace(/"([^"]*)"/g, '"<span class="tok-val">$1</span>"')
        .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-cmt">$1</span>');
    },
    /** Compute css. Returns the transformed text. */ css(raw) {
      return raw
        .replace(/\/\*[\s\S]*?\*\//g, /** Complete raw.replace; build the formatted text. */ m => `<span class="tok-cmt">${m}</span>`)
        .replace(/([\w-]+)(?=\s*:(?!:))/g, '<span class="tok-prop">$1</span>')
        .replace(/:\s*([^;{\n]+)/g, /** Complete raw.replace.replace.replace; build the formatted text. */ (_, v) => {
          const val = v
            .replace(/#[0-9a-fA-F]{3,8}/g, /** Complete v.replace; build the formatted text. */ c => `<span class="tok-str">${c}</span>`)
            .replace(/rgba?\([^)]+\)/g,      /** Complete v.replace.replace; build the formatted text. */ c => `<span class="tok-str">${c}</span>`)
            .replace(/\b(\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|deg|s|ms)?)\b/g,
                     /** Complete v.replace.replace.replace; build the formatted text. */ n => `<span class="tok-num">${n}</span>`);
          return `: ${val}`;
        });
    },
    /** Compute js. Returns out. */ js(raw) {
      const kws = ['const','let','var','function','return','if','else','for','while',
                   'class','import','export','default','from','new','this','true',
                   'false','null','undefined','async','await','typeof','instanceof',
                   'interface','type','extends','implements'];
      let out = raw
        .replace(/\/\/.*/g,            /** Complete raw.replace; build the formatted text. */ m => `<span class="tok-cmt">${m}</span>`)
        .replace(/\/\*[\s\S]*?\*\//g,  /** Complete raw.replace.replace; build the formatted text. */ m => `<span class="tok-cmt">${m}</span>`)
        .replace(/`([^`]*)`/g,         /** Complete raw.replace.replace.replace; build the formatted text. */ (_, s) => `<span class="tok-str">\`${s}\`</span>`)
        .replace(/'([^']*)'/g,         /** Complete raw.replace.replace.replace.replace; build the formatted text. */ (_, s) => `<span class="tok-str">'${s}'</span>`)
        .replace(/"([^"]*)"/g,         /** Complete raw.replace.replace.replace.replace.replace; build the formatted text. */ (_, s) => `<span class="tok-str">"${s}"</span>`)
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
      kws.forEach(/** Update out from kws. */ k => {
        out = out.replace(new RegExp(`\\b(${k})\\b`, 'g'), '<span class="tok-kw">$1</span>');
      });
      return out;
    },
    /** Compute react. Returns the transformed text. */ react(raw) {
      return this.js(raw)
        .replace(/(&lt;\/?)([\w.]+)/g, /** Complete this.js.replace; build the formatted text. */ (m, s, t) => {
          const cls = /^[A-Z]/.test(t) ? 'tok-fn' : 'tok-tag';
          return `${s}<span class="${cls}">${t}</span>`;
        });
    },
  };

  // ── Shared helpers ────────────────────────────

  /** Convert px number to clean CSS string. */
  function px(v) {
    if (v === 'auto') return 'auto';
    if (v === 0) return '0';
    return `${v}px`;
  }

  /** Primary tablet breakpoint width from State.breakpoints (fallback 768). */
  function _tabletMaxWidth() {
    const bps = (typeof State !== 'undefined' && State.get('breakpoints')) || [];
    const tablet = bps.find(/** Check b.id against tablet. */ b => b.id === 'tablet')
      || bps.filter(/** Select b.id and exclude b.id against desktop. */ b => b.id && b.id !== 'desktop').sort(/** Complete bps.filter.sort. */ (a, b) => (b.width || 0) - (a.width || 0))[0];
    return tablet?.width || 768;
  }

  /** Compute responsive width block. */
  function _responsiveWidthBlock(className, el) {
    return `\n\n@media (max-width: ${_tabletMaxWidth()}px) {\n  .${className} {\n    width: 100%;\n    max-width: ${px(el.width)};\n  }\n}`;
  }

  /** Element label → valid CSS class name (unique per element id). */
  function cls(el) {
    const label = (el && el.label) ? el.label : 'element';
    const base = label
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '') || 'element';
    if (!el || !el.id) return base;
    const idSuffix = String(el.id).toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(-12);
    return idSuffix ? `${base}-${idSuffix}` : base;
  }

  /** Exported class used in page HTML (`sv-*`). */
  function elementClass(el) {
    return 'sv-' + cls(el);
  }

  /** Compute safe link href. */
  function safeLinkHref(value) {
    if(typeof value!=='string')return null;
    const href=value.trim();if(!href||/[\x00-\x1f\x7f]/.test(href))return null;
    try{const url=new URL(href,'https://more.invalid/');return ['http:','https:','mailto:','tel:'].includes(url.protocol)?href:null;}catch(_){return null;}
  }
  /** Compute native link. */
  function _nativeLink(el) {
    if(el.pageTargetId){const route=globalThis.SitePages?.routes().find(p=>p.id===el.pageTargetId);return route?{href:route.href,pageId:route.id}:null;}
    const links=typeof State!=='undefined'&&State.getProtoLinksFrom?State.getProtoLinksFrom(el.id):[];
    const link=links.find(/** Complete links.find; run includes. */ link=>(link.trigger||'click')==='click'&&['url','scroll'].includes(link.action));
    if(link?.action==='url'){const href=safeLinkHref(link.url);return href?{href,blank:link.externalTarget!=='_self'}:null;}
    if(link?.action==='scroll'){
      const target=link.scrollTargetId&&State.getElement(link.scrollTargetId);
      const href=target?'#'+encodeURIComponent(target.type==='form-container'?(target.formName||'form-'+target.id):'more-'+target.id):link.anchor?(link.anchor.startsWith('#')?link.anchor:'#'+link.anchor):null;
      return href?{href,scroll:true,smooth:link.scrollBehavior!=='instant'&&link.scrollBehavior!=='auto'}:null;
    }
    if(!links.length&&el.link){const href=safeLinkHref(el.link);return href?(href.startsWith('#')?{href,scroll:true,smooth:false}:{href,blank:false}):null;}
    return null;
  }
  /** Compute link attrs. Returns the value selected by the condition. */
  function _linkAttrs(link) {return link?' href="'+_escHtml(link.href)+'"'+(link.blank?' target="_blank" rel="noopener noreferrer"':'')+(link.pageId?' data-more-page="'+_escHtml(link.pageId)+'"':'')+(link.scroll?' data-more-scroll="'+(link.smooth?'smooth':'auto')+'"':''):'';}

  /** Compute data id attr. */
  function dataIdAttr(el) {
    if (!el || !el.id) return '';
    return (globalThis.InteractiveComponents?.attributes(el)||'')+` data-more-id="${String(el.id).replace(/"/g, '')}"` + (typeof State!=='undefined'&&State.getElement?.(el.id)&&!el._groupChild&&el.type!=='form-container'?' id="'+_escHtml('more-'+el.id)+'"':'');
  }

  /** Compute motion attr. */
  function motionAttr(el) {
    if (typeof MotionCompile !== 'undefined' && MotionCompile.motionDataAttr) {
      return MotionCompile.motionDataAttr(el) || '';
    }
    return '';
  }

  /** Deterministic, collision-safe class name for a group's child element.
   *  Used by BOTH the HTML markup (_htmlInner's 'group' case) and the CSS
   *  rule generator for group children in generatePage('html') — the two
   *  must stay in sync, or a child element silently loses its styling. */
  function _resolveExport(el,depth=0,deviceViews={}) {
    if(!el||depth>20)return el;
    const resolved=typeof Components!=='undefined'&&el.mainId?Components.resolve(el):el;
    const responsive={...resolved.responsive};
    // Parent snapshots own the device's child list. Lift their content/visibility
    // into disposable child overrides so markup and media rules use one model.
    for(const [bp,view] of Object.entries(deviceViews)){
      if(!view){responsive[bp]={...responsive[bp],visible:false};continue;}
      const patch={};
      for(const [key,value] of Object.entries(view)){
        if(['id','responsive'].includes(key)||key.startsWith('_'))continue;
        if(value!==resolved[key]&&JSON.stringify(value)!==JSON.stringify(resolved[key]))patch[key]=value;
      }
      if(resolved.visible===false&&view.visible!==false)patch.visible=true;
      responsive[bp]={...patch,...responsive[bp],...view.responsive?.[bp]};
    }
    const children=[...(resolved.children||[])],known=new Set(children.map(child=>child.id));
    for(const variant of Object.values(responsive))for(const child of variant.children||[]){
      if(child&&typeof child==='object'&&!known.has(child.id)){known.add(child.id);children.push({...child,visible:false});}
    }
    const output={...resolved,...(Object.keys(responsive).length?{responsive}:{})};
    if(children.length)output.children=children.map(child=>{
      const views={};for(const [bp,variant] of Object.entries(responsive))if(Array.isArray(variant.children))views[bp]=variant.children.find(node=>node.id===child.id)||null;
      return _resolveExport(child,depth+1,views);
    });
    return output;
  }

  function _shownOnAnyDevice(el){return !!el.componentPart||el.visible!==false||Object.values(el.responsive||{}).some(override=>override.visible===true);}

  /** Compute group child class. */
  function groupChildClass(parentName, child, idx) {
    return `${parentName}-${cls(child)}-${idx + 1}`;
  }

  /** Check whether nesting container. */
  function _isNestingContainer(el) {
    return !!(el && el.children && el.children.length &&
      (el.type === 'group' || el.type === 'frame' || el.type === 'component'));
  }

  /** Compute grid css. Returns an array. */
  function _gridCSS(al) {
    const tracks=al.columnMode==='auto'?'auto-fit, minmax(min(100%, '+px(Math.max(40,+al.minColumnWidth||240))+'), 1fr)':Math.max(1,Math.min(12,Math.round(+al.columns||3)))+', minmax(0, 1fr)';
    return ['display: grid;','grid-template-columns: repeat('+tracks+');','grid-auto-rows: max-content;','align-content: start;'];
  }
  function _layoutGapCSS(al) {
    const common=Math.max(0,+al.gap||0);
    return ['row-gap: '+px(al.rowGap==null?common:Math.max(0,+al.rowGap||0))+';','column-gap: '+px(al.columnGap==null?common:Math.max(0,+al.columnGap||0))+';'];
  }
  /** Compute grid child css. Returns an array. */
  function _gridChildCSS(child,al) {
    return ['grid-column: span '+(al.columnMode==='auto'?1:Math.max(1,Math.min(12,Math.round(+al.columns||3),Math.round(+child.gridColumnSpan||1))))+';','position: relative;','left: 0;','top: 0;','min-width: 0;','width: '+(child.alSizing==='fill'?'100%':child.alSizing==='hug'?'fit-content':px(child.width))+';','height: '+(child.type==='image'&&+child.layoutAspectRatio>0?'auto':child.alCounterSizing==='stretch'?'100%':px(child.height))+';','aspect-ratio: '+(child.type==='image'&&+child.layoutAspectRatio>0?Number(child.layoutAspectRatio):'auto')+';','justify-self: '+(al.justify==='center'?'center':al.justify==='flex-end'?'end':'start')+';','align-self: '+(al.align==='center'?'center':al.align==='flex-end'?'end':'start')+';'];
  }
  /** Compute child auto layout. Returns the value selected by the condition. */
  function _childAutoLayout(el) {
    return el && el.autoLayout && el.autoLayout.enabled ? el.autoLayout : null;
  }

  /** Render a group's children as HTML, recursing for nested groups
   *  (e.g. a "Card" group sitting inside a "Pricing Row" group — groupElements()
   *  in state.js deep-clones whatever was selected into el.children, so a child
   *  can itself be a full group with its own children array).
   *
   *  parentAL is the auto-layout config of the DIRECT parent containing this
   *  list of children (or null if that parent has auto layout off) — it
   *  decides whether each child here is a flex item (no inline position) or
   *  an absolutely-positioned freehand element. See the matching CSS builder
   *  _buildGroupChildCSS, which must stay in lockstep with this function. */
  function _renderGroupChildrenHTML(children, parentName, parentAL, opts) {
    opts = opts || {};
    return children.map(/** Build the formatted text. */ (child, ci) => {
      if (!_shownOnAnyDevice(child)) return '';
      const cn = groupChildClass(parentName, child, ci);
      // Geometry belongs in CSS so breakpoint rules can override desktop values.
      const style = '';
      const inner = _htmlInner(child, cn, opts);
      const nativeLink=_nativeLink(child);
      const tag = nativeLink?'a':child.type === 'text' ? 'span' : semanticTag(child.type,false,child);
      const buttonAttr = tag==='button' ? ' type="'+(child.buttonType||'button')+'"' : '';
      return `<${tag} class="${cn}"${dataIdAttr(child)}${_linkAttrs(nativeLink)}${buttonAttr}${style}>${_bodyOf(child, inner)}</${tag}>`;
    }).filter(Boolean).join('\n');
  }

  /** Render the matching CSS rules for a group's children, recursing for
   *  nested groups exactly like _renderGroupChildrenHTML above. Returns a
   *  flat array of CSS rule strings (one or more per child). */
  function _buildGroupChildCSS(children, parentName, parentAL) {
    const isRow = parentAL ? (parentAL.direction || 'row') !== 'column' : true;
    let out = [];

    children.forEach(/** Update out from children. */ (child, ci) => {
      if (!_shownOnAnyDevice(child)) return;
      const cn            = groupChildClass(parentName, child, ci);
      const isNestedGroup  = _isNestingContainer(child);
      const childAL        = _childAutoLayout(child);
      const lines = [];
      if(_nativeLink(child))lines.push('text-decoration: none;','color: inherit;','cursor: pointer;');
      if(semanticTag(child.type,false,child)==='button')lines.push('appearance: none;', 'padding: 0;', 'border: none;', 'font: inherit;', 'text-align: left;', 'cursor: pointer;');
      const vectorChild = child.type === 'svg' || child.type === 'pen' || child.type === 'polygon'
        || child.type === 'star' || child.type === 'line' || child.type === 'arrow' || child.type === 'ellipse';

      if (parentAL) {
        // Flex item — sizing is governed by auto layout, never absolute
        // position. Mirrors AutoLayout.applyToChild (autolayout.js) and
        // generateCSS()'s single-element child-rule logic so the live
        // canvas, the standalone CSS export, and this page export all
        // agree on how fill/hug/stretch render.
        lines.push(`position: relative;`);
        const sizing  = child.alSizing        || 'fixed';
        const crossSz = child.alCounterSizing || 'fixed';
        if (sizing === 'fill') {
          lines.push(`flex: 1;`);
          lines.push(`min-${isRow ? 'width' : 'height'}: 0;`);
        } else if (sizing === 'hug') {
          lines.push(`${isRow ? 'width' : 'height'}: fit-content;`);
        } else if (isRow) {
          lines.push(`width: ${px(child.width)};`);
        } else {
          lines.push(`height: ${px(child.height)};`);
        }
        if (crossSz === 'stretch') {
          lines.push(`align-self: stretch;`);
        } else if (isRow) {
          lines.push(`height: ${px(child.height)};`);
        } else {
          lines.push(`width: ${px(child.width)};`);
        }
        lines.push(`flex-shrink: 0;`);
        if(parentAL.direction==='grid')lines.push(..._gridChildCSS(child,parentAL));
      } else {
        // Freehand child — absolute, relative to its own group's box
        // Breakpoint rules override these desktop declarations.
        lines.push(`position: absolute;`);
        lines.push(`left: ${px(child.x)};`);
        lines.push(`top: ${px(child.y)};`);
        lines.push(`width: ${px(child.width)};`);
        lines.push(`height: ${px(child.height)};`);
      }

      if (isNestedGroup) {
        // The nested group is itself a container — give it its own flex
        // rules (mirrors the top-level group container CSS in cssBlocks).
        if (childAL) {
          lines.push(...(childAL.direction==='grid'?_gridCSS(childAL):['display: flex;']));
          const dir = childAL.direction || 'row';
          if (dir === 'column')   lines.push(`flex-direction: column;`);
          if (dir === 'row-wrap') lines.push(`flex-wrap: wrap;`, `align-content: flex-start;`);
          lines.push(..._layoutGapCSS(childAL));
          if (childAL.align && childAL.align !== 'flex-start') lines.push(`align-items: ${childAL.align};`);
          const spacingMode = childAL.spacingMode || 'packed';
          const justify = spacingMode === 'space-between' ? 'space-between' : (childAL.justify || 'flex-start');
          if (justify !== 'flex-start') lines.push(`justify-content: ${justify};`);
          const pad = childAL.padding || { top:0, right:0, bottom:0, left:0 };
          const t = pad.top||0, r = pad.right||0, b = pad.bottom||0, l = pad.left||0;
          if (t||r||b||l) {
            lines.push(t===r && r===b && b===l ? `padding: ${px(t)};` : `padding: ${px(t)} ${px(r)} ${px(b)} ${px(l)};`);
          }
        }
        const fill = fillCSS(child);
        if (fill && fill !== 'transparent') lines.push(`background: ${fill};`);
        if (child.borderRadius) lines.push(`border-radius: ${px(child.borderRadius)};`);
        const hasBorder = child.borderWidth > 0 && child.borderColor && child.borderColor !== 'transparent';
        if (hasBorder) lines.push(`border: ${child.borderWidth}px solid ${child.borderColor};`);
        lines.push(`box-sizing: border-box;`);
        lines.push(`overflow: ${child.clipContent === true ? 'hidden' : 'visible'};`);

        if(child.visible===false)lines.push('display: none;');
        out.push(`/* ${child.label || cn} */\n.${cn} {\n${lines.map(/** Complete lines.map. */ l => '  ' + l).join('\n')}\n}`);
        out = out.concat(_buildGroupChildCSS(child.children, cn, childAL));
      } else {
        if (child.type === 'text') {
          lines.push(..._buildCSSProps(child));
        } else if (vectorChild) {
          lines.push(`background: transparent;`);
          if (child.type === 'svg') {
            const iconColor = (typeof Geometry !== 'undefined' && Geometry.iconPaintColor)
              ? Geometry.iconPaintColor(child)
              : (child.strokeColor || child.textColor || '#111827');
            lines.push(`color: ${iconColor};`);
          }
        } else {
          const fill = fillCSS(child);
          lines.push(`background: ${fill && fill !== 'transparent' ? fill : 'transparent'};`);
        }
        const hasChildBorder = child.borderWidth > 0 && child.borderColor && child.borderColor !== 'transparent';
        if (hasChildBorder) lines.push(`border: ${child.borderWidth}px solid ${child.borderColor};`);
        if (child.type === 'ellipse') lines.push(`border-radius: 50%;`);
        else if (child.borderRadius) lines.push(`border-radius: ${px(child.borderRadius)};`);
        lines.push(`box-sizing: border-box;`);
        lines.push(`overflow: ${child.clipContent === true && !vectorChild ? 'hidden' : 'visible'};`);

        if(child.visible===false)lines.push('display: none;');
        out.push(`/* ${child.label || cn} */\n.${cn} {\n${lines.map(/** Complete lines.map. */ l => '  ' + l).join('\n')}\n}`);
        if (child.type === 'image') out.push(_imageFillRule(cn, child));
        if (child.type === 'video') out.push(_videoFillRule(cn, child));
        if (child.type === 'svg') {
          out.push(`.${cn} svg {\n  width: 100%;\n  height: 100%;\n  overflow: visible;\n  display: block;\n}`);
        }
        if (typeof Forms !== 'undefined' && Forms.isFormType(child.type) && Forms.exportFieldCSS) {
          out.push(Forms.exportFieldCSS(cn, child));
        }
      }
    });

    return out;
  }

  /** Element label → valid JS/React identifier. */
  function camel(el) {
    return el.label
      .replace(/\s+(.)/g, /** Complete el.label.replace; convert to upper case. */ (_, c) => c.toUpperCase())
      .replace(/^(.)/, /** Complete el.label.replace.replace; convert to lower case. */ c => c.toLowerCase())
      .replace(/[^a-zA-Z0-9]/g, '') || 'element';
  }

  /** Element label → PascalCase React component name. */
  function pascal(el) {
    const c = camel(el);
    const name = c.charAt(0).toUpperCase() + c.slice(1) || 'Component';
    return /^[a-zA-Z_$]/.test(name) ? name : 'Component' + name;
  }

  /** CSS background value from element fill/gradient. */
  function fillCSS(el) {
    if (el.fillType === 'linear' && el.gradient && el.gradient.stops) {
      const stops = el.gradient.stops.map(/** Build the formatted text. */ s => `${s.color} ${s.position}%`).join(', ');
      return `linear-gradient(${el.gradient.angle ?? 90}deg, ${stops})`;
    }
    if (el.fillType === 'radial' && el.gradient && el.gradient.stops) {
      const stops = el.gradient.stops.map(/** Build the formatted text. */ s => `${s.color} ${s.position}%`).join(', ');
      return `radial-gradient(circle at center, ${stops})`;
    }
    // Token-bound fill: emit var(--token-name) so generated code uses the token
    const f = el.fill || 'transparent';
    return f.startsWith('--') ? `var(${f})` : f;
  }

  /** box-shadow string from shadow object. */
  function shadowCSS(sh) {
    if (!sh || (!sh.blur && !sh.x && !sh.y)) return null;
    return `${sh.x}px ${sh.y}px ${sh.blur}px ${sh.spread}px ${sh.color}`;
  }

  /** Compute abs asset url. Returns s. */
  function _absAssetUrl(src) {
    const s = String(src || '');
    if (!s || /^(?:data:|blob:|https?:)/i.test(s)) return s;
    if (typeof location !== 'undefined' && location.origin) {
      try { return new URL(s, location.origin).href; } catch (_) { return s; }
    }
    return s;
  }

  /** Keep an exported <img> inside the same box the canvas paints. */
  function _imageFillRule(className, el) {
    const fit = el && el.imageFit;
    const objectFit = (fit === 'contain' || fit === 'fill' || fit === 'none' || fit === 'scale-down')
      ? fit : 'cover';
    const ox = el && el.imageOffsetX != null ? Math.max(0,Math.min(100,Number.isFinite(Number(el.imageOffsetX))?Number(el.imageOffsetX):50)) : 50;
    const oy = el && el.imageOffsetY != null ? Math.max(0,Math.min(100,Number.isFinite(Number(el.imageOffsetY))?Number(el.imageOffsetY):50)) : 50;
    return `.${className} {\n  overflow: hidden;\n}\n.${className} img {\n  width: 100%;\n  height: 100%;\n  object-fit: ${objectFit};\n  object-position: ${ox}% ${oy}%;\n  display: block;\n}`;
  }

  /** Compute video fill rule. */
  function _videoFillRule(className, el) {
    const fit = el && el.imageFit;
    const objectFit = (fit === 'contain' || fit === 'fill' || fit === 'none' || fit === 'scale-down')
      ? fit : 'cover';
    const ox = el && el.imageOffsetX != null ? Number(el.imageOffsetX) : 50;
    const oy = el && el.imageOffsetY != null ? Number(el.imageOffsetY) : 50;
    const color = (el && el.textColor) || '#fafaf9';
    const size = (el && el.fontSize) || 16;
    const weight = (el && el.fontWeight) || 600;
    const align = (el && el.textAlign) || 'center';
    const family = (el && el.fontFamily) || 'Inter, system-ui, sans-serif';
    const vAlign = (el && el.verticalAlign) || 'center';
    const place = vAlign === 'top'
      ? 'top: 8px;'
      : vAlign === 'bottom'
        ? 'bottom: 36px;'
        : 'top: 50%; transform: translateY(-50%);';
    return `.${className} {\n  overflow: hidden;\n}\n.${className} video {\n  width: 100%;\n  height: 100%;\n  object-fit: ${objectFit};\n  object-position: ${ox}% ${oy}%;\n  display: block;\n  background: #111;\n}\n.${className} .sv-video-caption {\n  position: absolute;\n  left: 0;\n  right: 0;\n  ${place}\n  padding: 8px 10px;\n  color: ${color};\n  font-family: ${family};\n  font-size: ${size}px;\n  font-weight: ${weight};\n  text-align: ${align};\n  pointer-events: none;\n  white-space: pre-wrap;\n}`;
  }

  /** Indent every line by `n` spaces. */
  function indent(str, n = 2) {
    const pad = ' '.repeat(n);
    return str.split('\n').map(/** Combine pad and l or build the formatted text. */ l => (l.trim() ? pad + l : '')).join('\n');
  }

  /** Semantic HTML tag for element type. Optional el.htmlTag / el.exportTag override. */
  function semanticTag(type, semantic, el) {
    const override = el && (el.htmlTag || el.exportTag);
    if (override && /^[a-z][a-z0-9]*$/i.test(String(override))) return String(override).toLowerCase();
    if(['frame','component'].includes(type)&&el&&['button','submit','reset'].includes(el.buttonType))return 'button';
    if (type === 'form-container') return 'form';
    if (!semantic) return 'div';
    return { frame: 'section', text: 'p', component: 'article' }[type] || 'div';
  }

  /** Compute element text align. */
  function elementTextAlign(el) {
    if (el.type === 'text') return el.textAlign || 'left';
    return el.textAlign || 'left';
  }

  // ── CSS property builder ──────────────────────
  // Returns only the CSS lines that are non-default / meaningful.

  /** Build css props. Returns lines. */
  function _buildCSSProps(el, opts = {}) {
    const lines = [];
    if(_nativeLink(el))lines.push('text-decoration: none;','color: inherit;','cursor: pointer;');
    if(semanticTag(el.type,false,el)==='button')lines.push('appearance: none;', 'padding: 0;', 'border: none;', 'font: inherit;', 'text-align: left;', 'cursor: pointer;');
    const al    = el.autoLayout && el.autoLayout.enabled ? el.autoLayout : null;

    // Display
    if (al) {
      lines.push(...(al.direction==='grid'?_gridCSS(al):['display: flex;']));
      const dir = al.direction || 'row';
      if (dir === 'column')   lines.push(`flex-direction: column;`);
      if (dir === 'row-wrap') lines.push(`flex-wrap: wrap;`, `align-content: flex-start;`);
      lines.push(..._layoutGapCSS(al));
      if (al.align   && al.align   !== 'flex-start') lines.push(`align-items: ${al.align};`);
      if (al.justify && al.justify !== 'flex-start') lines.push(`justify-content: ${al.justify};`);
    } else if (el.type === 'text') {
      const vAlign = el.verticalAlign || 'center';
      const plain = !(el.textSpans && el.textSpans.length);
      if (plain && typeof el.height === 'number' && vAlign !== 'top') {
        lines.push(`display: flex;`);
        lines.push(`flex-direction: column;`);
        lines.push(`justify-content: ${vAlign === 'bottom' ? 'flex-end' : 'center'};`);
      } else {
        lines.push(`display: inline-block;`);
      }
    } else if ((el.text && el.text.trim()) || _hasDeviceCopy(el)) {
      // Non-autoLayout elements with text (e.g. buttons, rect/frame with label):
      // use flex to replicate the canvas's visual alignment.
      lines.push(`display: flex;`);
      const hAlign = elementTextAlign(el);
      const justifyMap = { left: 'flex-start', center: 'center', right: 'flex-end' };
      const justifyVal = justifyMap[hAlign] || 'flex-start';
      if (justifyVal !== 'flex-start') lines.push(`justify-content: ${justifyVal};`);
      // Vertical alignment: default center (matches canvas), overridable via verticalAlign property
      const vAlign = el.verticalAlign || 'center';
      const alignMap = { top: 'flex-start', center: 'center', bottom: 'flex-end' };
      lines.push(`align-items: ${alignMap[vAlign] || 'center'};`);
    }

    // Dimensions
    lines.push(`width: ${px(el.width)};`);
    if (el.height !== 'auto') lines.push(`height: ${px(el.height)};`);
    else lines.push(`height: auto;`);

    // Background
    // SVG-based elements (polygon, star, pen, line, arrow) render their fill
    // inside an inline <svg> child — the wrapper div must stay transparent.
    // Text elements never get a background from fill — they use textColor.
    const _svgTypes = new Set(['polygon', 'star', 'pen', 'line', 'arrow', 'svg']);
    const fill = fillCSS(el);
    if (_svgTypes.has(el.type) || el.type === 'text') {
      lines.push(`background: transparent;`);
    } else if (fill && fill !== 'transparent') {
      lines.push(`background: ${fill};`);
    } else if (el.type !== 'text') {
      lines.push(`background: transparent;`);
    }

    if (el.type === 'svg') {
      const iconColor = (typeof Geometry !== 'undefined' && Geometry.iconPaintColor)
        ? Geometry.iconPaintColor(el)
        : (el.strokeColor || el.textColor || '#111827');
      lines.push(`color: ${iconColor};`);
    }

    // Border
    const hasBorder = el.borderWidth > 0 && el.borderColor && el.borderColor !== 'transparent';
    if (hasBorder) lines.push(`border: ${el.borderWidth}px solid ${el.borderColor};`);

    // Border radius
    if (el.type === 'ellipse') {
      lines.push(`border-radius: 50%;`);
    } else if (el.borderRadius) {
      lines.push(`border-radius: ${px(el.borderRadius)};`);
    }

    // Padding
    if (al && al.padding) {
      const p = al.padding;
      const t = p.top||0, r = p.right||0, b = p.bottom||0, l = p.left||0;
      if (t||r||b||l) {
        if (t===r && r===b && b===l) lines.push(`padding: ${px(t)};`);
        else lines.push(`padding: ${px(t)} ${px(r)} ${px(b)} ${px(l)};`);
      }
    } else if (el.padding) {
      lines.push(`padding: ${px(el.padding)};`);
    }

    lines.push(`box-sizing: border-box;`);

    // Shadow
    const shadow = shadowCSS(el.shadow);
    if (shadow) lines.push(`box-shadow: ${shadow};`);

    // Opacity
    if ((el.opacity ?? 100) !== 100) lines.push(`opacity: ${(el.opacity / 100).toFixed(2).replace(/\.?0+$/, '')};`);

    // Rotation
    if (el.rotation) lines.push(`transform: rotate(${el.rotation}deg);`);

    // Typography — pure text elements only.
    // rect/frame/ellipse/etc with text are flex containers — their typography
    // goes on the inner <span> child (built in _htmlInner), NOT the container.
    if (el.type === 'text') {
      if (window.TextEngine) {
        TextEngine.toCSS(el).forEach(/** Collect this entry in lines. */ decl => lines.push(decl + ';'));
      } else {
        if (el.fontFamily && el.fontFamily !== 'Inter, system-ui') lines.push(`font-family: ${el.fontFamily};`);
        if (el.fontSize   && el.fontSize   !== 14)  lines.push(`font-size: ${px(el.fontSize)};`);
        if (el.fontWeight && el.fontWeight !== 400)  lines.push(`font-weight: ${el.fontWeight};`);
        lines.push(`line-height: ${el.lineHeight || 1.5};`);
        if (el.letterSpacing)                        lines.push(`letter-spacing: ${el.letterSpacing}px;`);
        lines.push(`color: ${el.textColor || '#111827'};`);
        if (elementTextAlign(el) !== 'left') lines.push(`text-align: ${elementTextAlign(el)};`);
        lines.push(`font-feature-settings: "kern" 0, "liga" 0, "calt" 0;`);
        lines.push(el.textWrap === true ? `white-space: pre-wrap;` : `white-space: pre;`);
        lines.push(`word-break: normal;`);
        lines.push(`overflow-wrap: normal;`);
      }
      if (el.italic)        lines.push(`font-style: italic;`);
      if (el.underline && !el.strikethrough) lines.push(`text-decoration: underline;`);
      if (el.strikethrough && !el.underline) lines.push(`text-decoration: line-through;`);
      if (el.underline && el.strikethrough)  lines.push(`text-decoration: underline line-through;`);
      if (el.textTransform && el.textTransform !== 'none') lines.push(`text-transform: ${el.textTransform};`);
    }

    // Responsive override
    if (opts.responsive && el.type !== 'text') {
      // handled separately as @media block
    }

    // Interaction cursor — add cursor:pointer if element has a link/interaction
    if (_getLink(el)) lines.push(`cursor: pointer;`);

    if (typeof MotionCompile !== 'undefined' && MotionCompile.cssPropLines) {
      MotionCompile.cssPropLines(el, opts.motionClass).forEach(/** Collect this entry in lines. */ function (line) { lines.push(line); });
    } else if (el.motionPreset && typeof MotionPresets !== 'undefined') {
      const preset = MotionPresets.get(el.motionPreset);
      if (preset) {
        const dur = el.motionDuration || preset.duration || 500;
        const trigger = el.motionTrigger || (preset.category === 'hover' ? 'hover' : 'load');
        if (trigger === 'hover' && preset.rule) {
          const base = preset.rule(dur);
          if (base) lines.push(base.replace(/;$/, '') + ';');
        } else if (preset.rule && preset.rule(dur)) {
          lines.push(preset.rule(dur).replace(/;$/, '') + ';');
        }
      }
    }

    if(el.visible===false)lines.push('display: none;');
    return lines;
  }

  // ── HTML generator ────────────────────────────

  /** Generate html. */
  function generateHTML(el, opts) {
    el=_resolveExport(el);
    const name    = cls(el);
    const nativeLink=_nativeLink(el);
    const tag     = nativeLink?'a':semanticTag(el.type, opts.semantic, el);
    const cssLines = _buildCSSProps(el, Object.assign({}, opts, { motionClass: name }));

    // Build CSS
    let css = `/* ── ${el.label} ── */\n`;
    if (opts.cssTokens) {
      const tok = [];
      if (el.fill && el.fill !== 'transparent') tok.push(`  --${name}-bg: ${fillCSS(el)};`);
      if (el.borderColor && el.borderColor !== 'transparent') tok.push(`  --${name}-border: ${el.borderColor};`);
      if (el.textColor && el.textColor !== '#111827') tok.push(`  --${name}-text: ${el.textColor};`);
      if (tok.length) css += `:root {\n${tok.join('\n')}\n}\n\n`;
    }

    css += `.${name} {\n${cssLines.map(/** Complete cssLines.map. */ l => '  ' + l).join('\n')}\n}`;

    if (typeof Forms !== 'undefined' && Forms.isFormType(el.type)) css += '\n' + Forms.exportFieldCSS(name, el);
    if (el.type === 'image') css += '\n\n' + _imageFillRule(name, el);
    if (el.type === 'video') css += '\n\n' + _videoFillRule(name, el);
    if (el.type === 'lottie') {
      css += `\n\n.${name} .sv-lottie-host,\n.${name} [data-sv-lottie] {\n  width: 100%;\n  height: 100%;\n  display: block;\n}`;
    }
    if (typeof MotionCompile !== 'undefined' && MotionCompile.collectPageCSS) {
      const motionCss = MotionCompile.collectPageCSS({ [el.id]: el }, /** Complete MotionCompile.collectPageCSS; reuse name. */ function () { return name; });
      if (motionCss) css += '\n\n' + motionCss;
    } else if (el.motionPreset && typeof MotionPresets !== 'undefined') {
      const preset = MotionPresets.get(el.motionPreset);
      if (preset && preset.keyframes) css += '\n\n' + preset.keyframes;
      if (preset && preset.category === 'hover') {
        const motionCss = MotionPresets.cssForElementLegacy
          ? MotionPresets.cssForElementLegacy(el, name)
          : MotionPresets.cssForElement(el, name);
        if (motionCss) css += '\n\n' + motionCss;
      }
    }

    if (opts.responsive) {
      css += _responsiveWidthBlock(name, el);
      css += _generateBreakpointResponsiveCSS({[el.id]:el},/** Scope standalone element overrides to its exported class. */ ()=>name);
    }
    if (opts.darkMode) {
      css += `\n\n@media (prefers-color-scheme: dark) {\n  .${name} {\n    background: #1e293b;\n    color: #f1f5f9;\n  }\n}`;
    }

    // Build HTML
    const ariaAttr = opts.a11y && !['button','a'].includes(tag) ? ` aria-label="${_escHtml(el.label || '')}"` : '';
    const buttonAttr = tag==='button' ? ` type="${el.buttonType || 'button'}"` : '';
    const content  = _htmlInner(el, name, {...opts,_deviceCopy:!!opts.responsive});
    const linkComment = _linkCommentHTML(_getLink(el));

    let html = `<!-- ${el.label} -->\n`;
    if (linkComment) html += `${linkComment}\n`;
    const formAttr = el.type === 'form-container' && typeof Forms !== 'undefined' ? Forms.formAttributes(el) : '';
    html += `<${tag} class="${name}"${formAttr}${dataIdAttr(el)}${_linkAttrs(nativeLink)}${motionAttr(el)}${ariaAttr}${buttonAttr}>${_bodyOf(el, content)}</${tag}>`;

    // Wrap in <a> for URL / scroll / back actions that make sense as native links
    const link = _getLink(el);
    if (link && link.action === 'back') {
      html = _wrapHTMLWithLink(el, html);
    }

    return `${html}\n\n<style>\n${css}\n</style>`;
  }

  // Build HTML for rich inline text spans
  /** Compute rich text html. Returns the result of segments.map.join. */
  function _richTextHTML(el) {
    const text = el.text ?? 'Text content';
    if (!window.TextStyles || !el.textSpans || !el.textSpans.length) return _escHtml(text);
    const segments = TextStyles.buildSegments(el);
    return segments.map(/** Build the formatted text. */ ({ text: t, props: p }) => {
      if (!Object.keys(p).length) return _escHtml(t);
      const styles = [];
      if (p.bold)        styles.push('font-weight:700');
      if (p.italic)      styles.push('font-style:italic');
      const deco = [p.underline && 'underline', p.strike && 'line-through'].filter(Boolean).join(' ');
      if (deco)          styles.push(`text-decoration:${deco}`);
      if (p.color)       styles.push(`color:${p.color}`);
      if (p.highlight)   styles.push(`background:${p.highlight}`);
      if (p.fontSize)    styles.push(`font-size:${p.fontSize}px`);
      if (p.fontFamily)  styles.push(`font-family:${p.fontFamily}`);
      if (p.code)        styles.push('font-family:monospace;background:rgba(0,0,0,0.06);padding:0 3px;border-radius:3px');
      if (p.sup)         styles.push('vertical-align:super;font-size:0.75em');
      if (p.sub)         styles.push('vertical-align:sub;font-size:0.75em');
      const styleAttr = styles.length ? ` style="${_escHtml(styles.join(';'))}"` : '';
      if (p.link)  return `<a href="${_escHtml(p.link)}"${styleAttr}>${_escHtml(t)}</a>`;
      if (p.code)  return `<code${styleAttr}>${_escHtml(t)}</code>`;
      if (p.sup)   return `<sup${styleAttr}>${_escHtml(t)}</sup>`;
      if (p.sub)   return `<sub${styleAttr}>${_escHtml(t)}</sub>`;
      return `<span${styleAttr}>${_escHtml(t)}</span>`;
    }).join('');
  }

  /** Compute esc html. Returns the transformed text. */
  function _escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /** Geometry-backed SVG when available (matches canvas boolean paths). */
  function _geometryExportSvg(el) {
    if (typeof Geometry === 'undefined' || !Geometry.elementToExportSvg) return null;
    return Geometry.elementToExportSvg(el);
  }

  /** Compute pen fill rule. */
  function _penFillRule(el) {
    if (typeof Geometry !== 'undefined' && Geometry.penNeedsEvenOdd) {
      return Geometry.penNeedsEvenOdd(el) ? 'evenodd' : 'nonzero';
    }
    if (el.penEvenOdd || (el.points && el.points.some(/** Select p.move to. */ p => p.moveTo))) return 'evenodd';
    return 'nonzero';
  }

  /** Compute pen is filled shape. */
  function _penIsFilledShape(el) {
    return !!(el.penClosed && (el.penFill || el.fill) && (el.borderWidth == null || el.borderWidth === 0));
  }

  /** Compute pen css path block. */
  function _penCssPathBlock(el, name) {
    const fillRule = _penFillRule(el);
    const fill = el.penFill || el.fill || '#374151';
    if (_penIsFilledShape(el)) {
      return `.${name} path {\n  fill: ${fill};\n  fill-rule: ${fillRule};\n  stroke: none;\n}`;
    }
    const stroke = el.borderColor || el.fill || '#111827';
    const sw = el.borderWidth != null ? el.borderWidth : 2;
    return `.${name} path {\n  fill: ${el.penClosed ? (el.penFill || 'none') : 'none'};\n  fill-rule: ${fillRule};\n  stroke: ${stroke};\n  stroke-width: ${sw}px;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}`;
  }

  /** React/JSX variant — same path geometry as canvas booleans and HTML export. */
  function _geometryExportJsx(el) {
    if (_isStrokeIconSvg(el)) return null;
    const html = _geometryExportSvg(el);
    if (!html) return null;
    const dMatch = html.match(/\sd="([^"]+)"/);
    if (!dMatch) return null;
    const fillMatch = html.match(/<path[^>]*\sfill="([^"]+)"/);
    const ruleMatch = html.match(/fill-rule="([^"]+)"/);
    const w = Math.max(1, el.width || 1);
    const h = Math.max(1, el.height || 1);
    const d = dMatch[1];
    const fill = fillMatch ? fillMatch[1] : '#374151';
    const fillRule = ruleMatch ? ruleMatch[1] : 'evenodd';
    return `<svg viewBox="0 0 ${w} ${h}" fill="none" style={{ width: '100%', height: '100%' }}>\n      <path d="${d}" fill="${fill}" fillRule="${fillRule}" />\n    </svg>`;
  }

  /** Match Canvas2D's top baseline within a CSS line box without moving the layer. */
  function _labelBaselineOffset(el) {
    if (typeof document === 'undefined') return 0;
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return 0;
    const size = el.fontSize || 14;
    context.font = `${el.italic ? 'italic ' : ''}${el.fontWeight || 400} ${size}px ${el.fontFamily || 'Inter, system-ui, sans-serif'}`;
    context.textBaseline = 'alphabetic';
    const font = context.measureText('Mg');
    context.textBaseline = 'top';
    const top = context.measureText('Mg');
    const offset = -top.fontBoundingBoxAscent - ((el.lineHeight || 1.5) * size - font.fontBoundingBoxAscent - font.fontBoundingBoxDescent) / 2;
    return Number.isFinite(offset) ? Math.round(offset * 1000) / 1000 : 0;
  }

  /** Keep plain copy inherited so responsive typography also moves its baseline. */
  function _plainTextHTML(el) {
    const offset = Math.round(_labelBaselineOffset(el) / (el.fontSize || 14) * 1000000) / 1000000;
    const style = 'display:block;width:100%' + (offset ? ';position:relative;top:' + offset + 'em' : '');
    return '<span style="' + style + '">' + _richTextHTML(el) + '</span>';
  }

  /** Compute text span html. */
  function _textSpanHTML(el) {
    const styles = [];
    styles.push(`display:block`);
    styles.push(`width:100%`);
    if (el.fontFamily && el.fontFamily !== 'Inter, system-ui') styles.push(`font-family:${el.fontFamily}`);
    if (el.fontSize)   styles.push(`font-size:${el.fontSize}px`);
    if (el.fontWeight && el.fontWeight !== 400) styles.push(`font-weight:${el.fontWeight}`);
    styles.push(`line-height:${el.lineHeight || 1.5}`);
    const baselineOffset = _labelBaselineOffset(el);
    if (baselineOffset) styles.push(`position:relative`, `top:${baselineOffset}px`);
    if (el.letterSpacing) styles.push(`letter-spacing:${el.letterSpacing}px`);
    styles.push(`color:${el.textColor || '#111827'}`);
    styles.push(`text-align:${elementTextAlign(el)}`);
    styles.push(`font-feature-settings:"kern" 0,"liga" 0,"calt" 0`);
    styles.push(el.textWrap===true?'white-space:pre-wrap':'white-space:pre');
    if (el.italic)        styles.push(`font-style:italic`);
    if (el.underline && !el.strikethrough) styles.push(`text-decoration:underline`);
    if (el.strikethrough && !el.underline) styles.push(`text-decoration:line-through`);
    if (el.underline && el.strikethrough)  styles.push(`text-decoration:underline line-through`);
    if (el.textTransform && el.textTransform !== 'none') styles.push(`text-transform:${el.textTransform}`);
    const styleAttr = ` style="${_escHtml(styles.join(';'))}"`;
    return `<span${styleAttr}>${_escHtml(el.text)}</span>`;
  }

  /** Check whether stroke icon svg. */
  function _isStrokeIconSvg(el) {
    if (typeof Geometry !== 'undefined' && Geometry.svgLooksStrokeIcon) {
      return Geometry.svgLooksStrokeIcon(el);
    }
    const raw = el.svgContent || '';
    if (/stroke=["']currentColor["']/i.test(raw)) return true;
    return /fill=["']none["']/i.test(raw) && /stroke=/i.test(raw) && !/stroke=["']none["']/i.test(raw);
  }

  /** Normalize export svg. Returns the transformed text. */
  function _normalizeExportSvg(raw) {
    return String(raw || '').replace(/<svg\b([^>]*)>/i, /** Complete String.replace; run String and test. */ function (_, attrs) {
      var a = String(attrs)
        .replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '');
      a += ' style="width:100%;height:100%;overflow:visible;display:block"';
      if (!/\sxmlns=/i.test(a)) a += ' xmlns="http://www.w3.org/2000/svg"';
      if (!/\soverflow=/i.test(a)) a += ' overflow="visible"';
      return '<svg' + a + '>';
    });
  }

  /** Export svg markup. Returns the result of _normalizeExportSvg. */
  function _exportSvgMarkup(el) {
    if (el.svgContent && _isStrokeIconSvg(el)) return _normalizeExportSvg(el.svgContent);
    const geo = _geometryExportSvg(el);
    if (geo && el.svgContent && geo !== el.svgContent) return geo;
    let raw = geo || el.svgContent || '';
    if (!raw) return '<!-- svg -->';
    return _normalizeExportSvg(raw);
  }

  // Text renders with white-space: pre / pre-wrap, so its body must not be pretty-printed.
  /** Compute body of. Returns the value selected by the condition. */
  function _bodyOf(el, content) {
    return el.type==='text'||el.text||_hasDeviceCopy(el)?content:`\n${indent(content)}\n`;
  }

  /** Identify plain text or leaf labels whose device-specific copy/typography needs distinct markup. */
  function _hasDeviceCopy(el){
    if(!['text','rect','ellipse','frame','group','component'].includes(el.type)||el.children?.length)return false;
    const keys=el.type==='text'?['text']:['text','fontSize','fontWeight','textColor','textWrap'];
    return ['tablet','mobile'].some(/** Only the supported export devices contribute variants. */ bp=>keys.some(/** Explicit empty copy is a real override. */ key=>Object.hasOwn(el.responsive?.[bp]||{},key)));
  }

  /** Generate CSS-switched text variants; inactive copy stays hidden without requiring JavaScript. */
  function _deviceCopyHTML(el,name,opts){
    return ['base','tablet','mobile'].map(/** Render each device with inherited base values and its explicit changes. */ bp=>{
      const auto=bp==='base'?null:typeof CanvasFeatures!=='undefined'?CanvasFeatures.getAutoLayoutMap(bp)?.[el.id]:null;
      const resolved=bp==='base'?el:{...el,...auto,...el.responsive?.[bp]};
      return '<span data-more-device-copy="'+bp+'">'+_htmlInner(resolved,name,{...opts,_skipDeviceCopy:true})+'</span>';
    }).join('');
  }

  /** Compute html inner. Returns the value selected by the condition. */
  function _htmlInner(el, name, opts) {
    if(opts?._deviceCopy&&!opts._skipDeviceCopy&&_hasDeviceCopy(el))return _deviceCopyHTML(el,name,opts);
    switch (el.type) {
      case 'text':
        return el.textSpans?.length ? _richTextHTML(el) : _plainTextHTML(el);
      case 'image': {
        const lazy = opts.a11y ? ' loading="lazy"' : '';
        return `<img src="${_escHtml(_absAssetUrl(el.src))}" alt="${_escHtml(el.alt ?? el.label ?? '')}"${lazy}>`;
      }
      case 'video': {
        const src = _escHtml(_absAssetUrl(el.src));
        const poster = el.poster ? ` poster="${_escHtml(_absAssetUrl(el.poster))}"` : '';
        const auto = el.videoPaused ? '' : ' autoplay';
        const muted = el.videoMuted !== false ? ' muted' : '';
        const loop = el.videoLoop !== false ? ' loop' : '';
        const caption = el.text && String(el.text).trim()
          ? `\n<span class="sv-video-caption">${_escHtml(el.text)}</span>`
          : '';
        return `<video src="${src}"${poster}${auto}${muted}${loop} playsinline controls></video>${caption}`;
      }
      case 'lottie': {
        if (typeof moreLottie !== 'undefined') return moreLottie.htmlInner(el);
        const src = el.lottieSrc || el.src || '';
        return `<div class="sv-lottie-host" data-sv-lottie="${_escHtml(src)}" style="width:100%;height:100%;"></div>`;
      }
      case 'pen': {
        const geo = _geometryExportSvg(el);
        if (geo) return geo;
        if (!el.points || el.points.length < 2) return `<!-- SVG path -->`;
        let d = '';
        el.points.forEach(/** Update d from el.points. */ (p, i) => {
          if (i === 0) { d += `M${p.x} ${p.y}`; return; }
          const prev = el.points[i - 1];
          const cp1x = (prev.cpOut && prev.cpOut.x != null) ? prev.cpOut.x : prev.x;
          const cp1y = (prev.cpOut && prev.cpOut.y != null) ? prev.cpOut.y : prev.y;
          const cp2x = (p.cpIn  && p.cpIn.x  != null) ? p.cpIn.x  : p.x;
          const cp2y = (p.cpIn  && p.cpIn.y  != null) ? p.cpIn.y  : p.y;
          if (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y) {
            d += ` L${p.x} ${p.y}`;
          } else {
            d += ` C${cp1x} ${cp1y} ${cp2x} ${cp2y} ${p.x} ${p.y}`;
          }
        });
        if (el.penClosed) d += ' Z';
        return `<svg viewBox="0 0 ${el.width || 100} ${el.height || 100}" fill="none" xmlns="http://www.w3.org/2000/svg">\n  <path d="${d}" stroke="${el.fill || '#111827'}" stroke-width="${el.borderWidth || 2}" fill="${el.penClosed ? (el.penFill || 'none') : 'none'}" stroke-linecap="round" stroke-linejoin="round"/>\n</svg>`;
      }

      case 'polygon':
      case 'star': {
        const geo = _geometryExportSvg(el);
        if (geo) return geo;
        const w = el.width || 100;
        const h = el.height || 100;
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(cx, cy) * 0.95;
        let d = '';
        if (el.polygonType === 'star' || el.type === 'star') {
          const pts = el.starPoints || 5;
          const inner_r = el.innerRadius != null ? (r * el.innerRadius / 100) : r * 0.4;
          const startAngle = -Math.PI / 2;
          for (let i = 0; i < pts * 2; i++) {
            const rr = i % 2 === 0 ? r : inner_r;
            const a = startAngle + (Math.PI * i) / pts;
            const x = cx + rr * Math.cos(a);
            const y = cy + rr * Math.sin(a);
            d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
          }
          d += 'Z';
        } else {
          const sides = el.sides || 3;
          const startAngle = ((-90) * Math.PI) / 180;
          for (let i = 0; i < sides; i++) {
            const a = startAngle + (2 * Math.PI * i) / sides;
            const x = cx + r * Math.cos(a);
            const y = cy + r * Math.sin(a);
            d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
          }
          d += 'Z';
        }
        return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;overflow:visible;display:block">\n  <path d="${d}" fill="${el.fill || 'transparent'}" stroke="${el.borderWidth ? (el.borderColor || 'none') : 'none'}" stroke-width="${el.borderWidth || 0}" />\n</svg>`;
      }

      case 'line':
      case 'arrow': {
        const w = el.width || 100;
        const h = el.height || 2;
        const stroke = el.fill || el.strokeColor || '#111827';
        const strokeW = el.strokeWidth || el.borderWidth || 2;
        const arrowStart = el.arrowStart || false;
        const arrowEnd = el.arrowEnd === true || (el.arrowEnd === undefined && el.type === 'arrow');
        const pad = 12;
        let defs = '';
        if (arrowStart || arrowEnd) {
          defs = `<defs>`;
          if (arrowEnd) defs += `<marker id=\"arrow-end-${el.id}\" markerWidth=\"8\" markerHeight=\"8\" refX=\"6\" refY=\"4\" orient=\"auto\"><polygon points=\"2,1 2,7 8,4\" fill=\"${stroke}\"/></marker>`;
          if (arrowStart) defs += `<marker id=\"arrow-start-${el.id}\" markerWidth=\"8\" markerHeight=\"8\" refX=\"2\" refY=\"4\" orient=\"auto\"><polygon points=\"8,1 8,7 2,4\" fill=\"${stroke}\"/></marker>`;
          defs += `</defs>`;
        }
        const markerAttrs = `${arrowStart ? `marker-start="url(#arrow-start-${el.id})"` : ''} ${arrowEnd ? `marker-end="url(#arrow-end-${el.id})"` : ''}`.trim();
        return `<svg viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;overflow:visible;display:block">\n  ${defs}\n  <line x1=\"0\" y1=\"${h / 2}\" x2=\"${w}\" y2=\"${h / 2}\" stroke=\"${stroke}\" stroke-width=\"${strokeW}\" stroke-linecap=\"${el.lineCap || 'round'}\" ${markerAttrs} />\n</svg>`;
      }
      case 'group':
      case 'frame':
      case 'component': {
        if (_isNestingContainer(el)) {
          return _renderGroupChildrenHTML(el.children, name, _childAutoLayout(el), opts);
        }
        if (el.text || _hasDeviceCopy(el)) return _textSpanHTML(el);
        return el.type === 'group' ? '<!-- no children -->' : '<!-- content -->';
      }
      case 'svg':
        return _exportSvgMarkup(el);
      case 'ellipse':
      case 'rect': {
        // CSS already paints plain boxes; a fixed-viewBox path would distort at other breakpoints.
        const geoShape = el.clipMask ? _geometryExportSvg(el) : null;
        if (geoShape && !el.text) return geoShape;
        return el.text || _hasDeviceCopy(el) ? _textSpanHTML(el) : '<!-- content -->';
      }
      case 'form-container':
      case 'form-input':
      case 'form-textarea':
      case 'form-select':
      case 'form-checkbox':
      case 'form-radio':
      case 'form-button':
      case 'form-validation':
      case 'form-db':
        return (typeof Forms !== 'undefined' && Forms.exportInnerHTML)
          ? Forms.exportInnerHTML(el, name)
          : '<!-- form -->';
      default:
        return el.text || _hasDeviceCopy(el) ? _textSpanHTML(el) : '<!-- content -->';
    }
  }

  // ── CSS generator ─────────────────────────────

  /** Generate css. Returns css. */
  function generateCSS(el, opts) {
    el=_resolveExport(el);
    const name = cls(el);

    if (el.type === 'pen' || el.type === 'polygon' || el.type === 'star') {
      const geo = _geometryExportSvg(el);
      if (geo && _penIsFilledShape(el)) {
        return `/* ${el.label} — filled vector path */\n.${name} {\n  width: ${px(el.width)};\n  height: ${px(el.height)};\n  overflow: visible;\n}\n\n${_penCssPathBlock(el, name)}`;
      }
      if (geo) {
        const fillRule = _penFillRule(el);
        const fill = el.penFill || el.fill || '#374151';
        return `/* ${el.label} — SVG shape */\n.${name} {\n  width: ${px(el.width)};\n  height: ${px(el.height)};\n  overflow: visible;\n}\n\n.${name} path {\n  fill: ${fill};\n  fill-rule: ${fillRule};\n  stroke: none;\n}`;
      }
      // Pen / Polygon / Star -> export as inline SVG with path styling
      return `/* ${el.label} — SVG shape */\n.${name} {\n  width: ${px(el.width)};\n  height: ${px(el.height)};\n  overflow: visible;\n}\n\n${_penCssPathBlock(el, name)}`;
    }

    if (el.type === 'line' || el.type === 'arrow') {
      return `/* ${el.label} — SVG line */\n.${name} {\n  width: ${px(el.width)};\n  height: ${px(el.height)};\n  overflow: visible;\n}\n\n.${name} line {\n  stroke: ${el.fill || el.strokeColor || '#111827'};\n  stroke-width: ${el.strokeWidth || el.borderWidth || 2};\n  fill: none;\n  stroke-linecap: ${el.lineCap || 'round'};\n}`;
    }

    if (el.type === 'group' || el.type === 'component') {
      const al     = el.autoLayout && el.autoLayout.enabled ? el.autoLayout : null;
      const alDir  = al ? (al.direction || 'row') : null;
      const isRow  = alDir !== 'column';
      const pad    = al && al.padding ? al.padding : { top:0, right:0, bottom:0, left:0 };
      const containerSizing = el.alSizing || 'fixed';

      // Container CSS
      const containerLines = [];
      if (al) {
        containerLines.push(...(al.direction==='grid'?_gridCSS(al):['display: flex;']).map(/** Complete map. */ line=>'  '+line));
        if (alDir === 'column')   containerLines.push(`  flex-direction: column;`);
        if (alDir === 'row-wrap') containerLines.push(`  flex-wrap: wrap;`);
        containerLines.push(..._layoutGapCSS(al).map(line=>'  '+line));
        const spacingMode = al.spacingMode || 'packed';
        const justify = spacingMode === 'space-between' ? 'space-between' : (al.justify || 'flex-start');
        if (al.align   && al.align   !== 'flex-start') containerLines.push(`  align-items: ${al.align};`);
        if (justify !== 'flex-start') containerLines.push(`  justify-content: ${justify};`);
        const t = pad.top||0, r = pad.right||0, b = pad.bottom||0, l = pad.left||0;
        if (t||r||b||l) {
          if (t===r && r===b && b===l) containerLines.push(`  padding: ${px(t)};`);
          else containerLines.push(`  padding: ${px(t)} ${px(r)} ${px(b)} ${px(l)};`);
        }
        containerLines.push(`  position: relative;`);
      } else {
        containerLines.push(`  position: relative;`);
      }
      if (containerSizing === 'hug') {
        containerLines.push(`  width: fit-content;`);
        containerLines.push(`  height: fit-content;`);
      } else {
        containerLines.push(`  width: ${px(el.width)};`);
        containerLines.push(`  height: ${px(el.height)};`);
      }
      containerLines.push(`  box-sizing: border-box;`);
      const containerRule = `/* ${el.label} */\n.${name} {\n${containerLines.join('\n')}\n}`;

      // Child CSS
      const childRules = (el.children || []).map(/** Build the formatted text. */ (child, ci) => {
        // Append index to avoid class name collisions when siblings share a label
        const cn     = cls(child) + (ci > 0 ? '-' + (ci + 1) : '');
        const sizing = child.alSizing        || 'fixed';
        const crossSz= child.alCounterSizing || 'fixed';
        const lines  = [];

        if (al) {
          // Flex item — only use fill/hug when explicitly set; default is always fixed
          const mainSizing  = (sizing  === 'fill' || sizing  === 'hug') ? sizing  : 'fixed';
          const crossSizing = (crossSz === 'stretch')                   ? 'stretch' : 'fixed';
          if (mainSizing === 'fill') {
            lines.push(`  flex: 1;`);
            lines.push(`  min-${isRow ? 'width' : 'height'}: 0;`);
          } else if (mainSizing === 'hug') {
            lines.push(`  ${isRow ? 'width' : 'height'}: fit-content;`);
          } else {
            // fixed — always explicit px
            if (isRow) {
              lines.push(`  width: ${px(child.width)};`);
            } else {
              lines.push(`  height: ${px(child.height)};`);
            }
          }
          if (crossSizing === 'stretch') {
            lines.push(`  align-self: stretch;`);
          } else {
            if (isRow) {
              lines.push(`  height: ${px(child.height)};`);
            } else {
              lines.push(`  width: ${px(child.width)};`);
            }
          }
        } else {
          lines.push(`  position: absolute;`);
          lines.push(`  left: ${px(child.x)};`);
          lines.push(`  top: ${px(child.y)};`);
          lines.push(`  width: ${px(child.width)};`);
          lines.push(`  height: ${px(child.height)};`);
        }

        if(al?.direction==='grid')lines.push(..._gridChildCSS(child,al).map(/** Complete _gridChildCSS.map. */ line=>'  '+line));
        const cf = fillCSS(child);
        if (cf && cf !== 'transparent') lines.push(`  background: ${cf};`);
        if (child.type === 'ellipse') lines.push(`  border-radius: 50%;`);
        else if (child.borderRadius) lines.push(`  border-radius: ${px(child.borderRadius)};`);
        if (child.borderWidth) lines.push(`  border: ${child.borderWidth}px solid ${child.borderColor};`);
        const cs = shadowCSS(child.shadow);
        if (cs) lines.push(`  box-shadow: ${cs};`);
        if (child.text) {
          if (window.TextEngine) {
            TextEngine.toCSS(child).forEach(/** Collect this entry in lines. */ decl => lines.push('  ' + decl + ';'));
          } else {
            lines.push(`  color: ${child.textColor || '#111827'};`);
            if (child.fontSize   && child.fontSize   !== 14)  lines.push(`  font-size: ${px(child.fontSize)};`);
            if (child.fontWeight && child.fontWeight  !== 400) lines.push(`  font-weight: ${child.fontWeight};`);
            if (child.textAlign  && child.textAlign  !== 'left') lines.push(`  text-align: ${child.textAlign};`);
            if (child.lineHeight && child.lineHeight !== 1.5) lines.push(`  line-height: ${child.lineHeight};`);
            lines.push(`  font-feature-settings: "kern" 0, "liga" 0, "calt" 0;`);
            lines.push(`  white-space: pre;`);
            lines.push(`  word-break: normal;`);
            lines.push(`  overflow-wrap: normal;`);
          }
        }
        lines.push(`  box-sizing: border-box;`);
        return `.${cn} {\n${lines.join('\n')}\n}`;
      }).join('\n\n');

      return childRules ? `${containerRule}\n\n${childRules}` : containerRule;
    }

    let css = '';

    if (opts.cssTokens) {
      const tok = [];
      if (fillCSS(el) !== 'transparent') tok.push(`  --${name}-bg: ${fillCSS(el)};`);
      if (el.borderColor && el.borderColor !== 'transparent') tok.push(`  --${name}-border: ${el.borderColor};`);
      const shadow = shadowCSS(el.shadow);
      if (shadow) tok.push(`  --${name}-shadow: ${shadow};`);
      if (tok.length) css += `:root {\n${tok.join('\n')}\n}\n\n`;
    }

    const lines = _buildCSSProps(el, Object.assign({}, opts, { motionClass: name }));
    css += `/* ${el.label} */\n.${name} {\n${lines.map(/** Complete lines.map. */ l => '  ' + l).join('\n')}\n}`;

    if (typeof Forms !== 'undefined' && Forms.isFormType(el.type)) css += '\n' + Forms.exportFieldCSS(name, el);
    if (el.type === 'image') css += '\n\n' + _imageFillRule(name, el);
    if (el.type === 'video') css += '\n\n' + _videoFillRule(name, el);

    if (opts.responsive) {
      css += _responsiveWidthBlock(name, el);
    }
    if (opts.darkMode) {
      css += `\n\n@media (prefers-color-scheme: dark) {\n  .${name} {\n    background: #1e293b;\n    color: #f1f5f9;\n  }\n}`;
    }

    return css;
  }

  // ── CSS Modules generator ─────────────────────

  /** Generate css modules. Returns css. */
  function generateCSSModules(el, opts) {
    el=_resolveExport(el);
    const name  = pascal(el);
    const lines = _buildCSSProps(el, opts);
    let css = `/* ${el.label}.module.css */\n\n.root {\n${lines.map(/** Complete lines.map. */ l => '  ' + l).join('\n')}\n}`;

    if (el.type === 'image') {
      css += `\n\n.img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  display: block;\n}`;
    }

    if (opts.responsive) {
      css += _responsiveWidthBlock('root', el);
    }
    if (opts.darkMode) {
      css += `\n\n@media (prefers-color-scheme: dark) {\n  .root {\n    background: #1e293b;\n    color: #f1f5f9;\n  }\n}`;
    }

    // Usage comment
    const childProp = el.text ? `children = '${el.text}'` : 'children';
    const inner = el.type === 'image'
      ? `<img className={styles.img} src={src} alt={label} />`
      : `{children}`;
    css += `\n\n/*\n * Usage:\n *\n * import styles from './${name}.module.css';\n *\n * export default function ${name}({ ${childProp} }) {\n *   return <div className={styles.root}>${inner}</div>;\n * }\n */`;

    return css;
  }

  // ── React generator ───────────────────────────

  let _reactGenerator = null;
  let _reactPageCSS = '';

  /** Adapt shared canvas/style helpers to the isolated React renderer. */
  function generateReact(el, opts, forMultiExport = false) {
    if (!_reactGenerator) {
      _reactGenerator = CodeGenReact.create({
        resolveElement: _resolveExport,
        componentName: pascal,
        cssProperties: _buildCSSProps,
        geometryJsx: _geometryExportJsx,
        svgMarkup: _exportSvgMarkup,
        linkProps: _generateReactLinkProps,
        fillCss: fillCSS,
        childClass: groupChildClass,
        labelMarkup: el => el.type === 'text' ? _plainTextHTML(el) : _textSpanHTML(el),
        imageCSS: _imageFillRule,
      });
    }
    return _reactGenerator(el, opts, forMultiExport);
  }

  // ── Tailwind generator ────────────────────────

  /** Generate tailwind. Returns the value selected by the condition. */
  function generateTailwind(el) {
    el=_resolveExport(el);
    const link    = _getLink(el);
    const classes = _tailwindClasses(el) + _tailwindLinkClasses(el);
    const tag     = el.type === 'image' ? 'img' : el.type === 'text' ? 'p' : 'div';
    const content = el.text ? `\n  ${el.text}\n` : el.type === 'image' ? '' : `\n  <!-- ${el.label} -->\n`;
    const linkComment = link ? `\n${_linkCommentHTML(link)}` : '';

    if (el.type === 'polygon' || el.type === 'star') {
      const w = el.width || 100;
      const h = el.height || 100;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(cx, cy) * 0.95;
      let d = '';
      if (el.polygonType === 'star' || el.type === 'star') {
        const pts = el.starPoints || 5;
        const inner_r = el.innerRadius != null ? (r * el.innerRadius / 100) : r * 0.4;
        const startAngle = -Math.PI / 2;
        for (let i = 0; i < pts * 2; i++) {
          const rr = i % 2 === 0 ? r : inner_r;
          const a = startAngle + (Math.PI * i) / pts;
          const x = cx + rr * Math.cos(a);
          const y = cy + rr * Math.sin(a);
          d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
        }
        d += 'Z';
      } else {
        const sides = el.sides || 3;
        const startAngle = ((-90) * Math.PI) / 180;
        for (let i = 0; i < sides; i++) {
          const a = startAngle + (2 * Math.PI * i) / sides;
          const x = cx + r * Math.cos(a);
          const y = cy + r * Math.sin(a);
          d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
        }
        d += 'Z';
      }
      const base = `<!-- ${el.label} -->${linkComment}\n<svg class="${classes}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;overflow:visible;display:block">\n  <path d="${d}" fill="${el.fill || 'transparent'}" stroke="${el.borderWidth ? (el.borderColor || 'none') : 'none'}" stroke-width="${el.borderWidth || 0}" />\n</svg>`;
      return link && (link.action === 'url' || link.action === 'scroll' || link.action === 'back')
        ? _wrapHTMLWithLink(el, base)
        : base;
    }

    if (el.type === 'line' || el.type === 'arrow') {
      const w = el.width || 100;
      const h = el.height || 2;
      const stroke = el.fill || el.strokeColor || '#111827';
      const strokeW = el.strokeWidth || el.borderWidth || 2;
      const arrowStart = el.arrowStart || false;
      const arrowEnd = el.arrowEnd === true || (el.arrowEnd === undefined && el.type === 'arrow');
      const pad = 12;
      let defs = '';
      if (arrowEnd || arrowStart) {
        defs = `<defs>`;
        if (arrowEnd) defs += `<marker id="arrow-end-${el.id}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><polygon points="2,1 2,7 8,4" fill="${stroke}"/></marker>`;
        if (arrowStart) defs += `<marker id="arrow-start-${el.id}" markerWidth="8" markerHeight="8" refX="2" refY="4" orient="auto"><polygon points="8,1 8,7 2,4" fill="${stroke}"/></marker>`;
        defs += `</defs>`;
      }
      const markerAttrs = `${arrowStart ? `marker-start=\"url(#arrow-start-${el.id})\"` : ''} ${arrowEnd ? `marker-end=\"url(#arrow-end-${el.id})\"` : ''}`.trim();
      const base = `<!-- ${el.label} -->${linkComment}\n<svg class="${classes}" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;overflow:visible;display:block">\n  ${defs}\n  <line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="${stroke}" stroke-width="${strokeW}" stroke-linecap="${el.lineCap || 'round'}" ${markerAttrs} />\n</svg>`;
      return link && (link.action === 'url' || link.action === 'scroll' || link.action === 'back')
        ? _wrapHTMLWithLink(el, base)
        : base;
    }

    if (el.type === 'image') {
      const base = `<!-- ${el.label} -->${linkComment}\n<${tag}\n  class="${classes}"\n  src="${el.src || ''}"\n  alt="${_escHtml(el.alt ?? el.label ?? '')}"\n/>`;
      return link && (link.action === 'url' || link.action === 'scroll' || link.action === 'back')
        ? _wrapHTMLWithLink(el, base)
        : base;
    }

    const base = `<!-- ${el.label} -->${linkComment}\n<${tag} class="${classes}">${content}</${tag}>`;
    return link && (link.action === 'url' || link.action === 'scroll' || link.action === 'back')
      ? _wrapHTMLWithLink(el, base)
      : base;
  }

  /** Compute tailwind classes. Returns the result of classes.filter.join. */
  function _tailwindClasses(el) {
    const classes = [];
    const al = el.autoLayout && el.autoLayout.enabled ? el.autoLayout : null;

    // Layout
    if (al) {
      classes.push(al.direction==='grid'?'grid':'flex');
      if(al.direction==='grid')classes.push(al.columnMode==='auto'?'grid-cols-[repeat(auto-fit,minmax(min(100%,'+Math.max(40,+al.minColumnWidth||240)+'px),1fr))]':'grid-cols-'+Math.max(1,Math.min(12,Math.round(+al.columns||3))));
      if(al.rowGap!=null)classes.push(_twSpacing('gap-y',al.rowGap));
      if(al.columnGap!=null)classes.push(_twSpacing('gap-x',al.columnGap));
      if (al.direction === 'column')   classes.push('flex-col');
      if (al.direction === 'row-wrap') classes.push('flex-wrap');
      if (al.gap) classes.push(_twSpacing('gap', al.gap));
      if (al.align && al.align !== 'flex-start') {
        const m = {'center':'items-center','flex-end':'items-end','stretch':'items-stretch','baseline':'items-baseline'};
        classes.push(m[al.align] || `items-[${al.align}]`);
      }
      if (al.justify && al.justify !== 'flex-start') {
        const m = {'center':'justify-center','flex-end':'justify-end','space-between':'justify-between','space-around':'justify-around','space-evenly':'justify-evenly'};
        classes.push(m[al.justify] || `justify-[${al.justify}]`);
      }
      if (al.padding) {
        const p = al.padding;
        const allSame = p.top===p.right && p.right===p.bottom && p.bottom===p.left;
        if (allSame && p.top) classes.push(_twSpacing('p', p.top));
        else {
          if (p.top)    classes.push(_twSpacing('pt', p.top));
          if (p.right)  classes.push(_twSpacing('pr', p.right));
          if (p.bottom) classes.push(_twSpacing('pb', p.bottom));
          if (p.left)   classes.push(_twSpacing('pl', p.left));
        }
      }
    }

    // Width / Height
    classes.push(_twSize('w', el.width));
    classes.push(_twSize('h', el.height));

    // Background
    if (el.fillType === 'linear' && el.gradient && el.gradient.stops) {
      const dir = _twGradientDir(el.gradient.angle || 90);
      classes.push(dir);
      const from = el.gradient.stops[0];
      const to   = el.gradient.stops[el.gradient.stops.length - 1];
      classes.push(_twColor('from', from.color) || `from-[${from.color}]`);
      classes.push(_twColor('to',   to.color)   || `to-[${to.color}]`);
    } else {
      classes.push(_twColor('bg', el.fill || 'transparent') || (el.fill ? `bg-[${el.fill}]` : 'bg-transparent'));
    }

    // Border radius
    if (el.type === 'ellipse') {
      classes.push('rounded-full');
    } else if (el.borderRadius !== undefined) {
      classes.push(_twRadius(el.borderRadius));
    }

    // Padding (scalar)
    if (!al && el.padding) classes.push(_twSpacing('p', el.padding));

    // Border
    if (el.borderWidth) {
      const bwMap = {1:'border',2:'border-2',4:'border-4',8:'border-8'};
      classes.push(bwMap[el.borderWidth] || `border-[${el.borderWidth}px]`);
      classes.push(_twColor('border', el.borderColor) || (el.borderColor ? `border-[${el.borderColor}]` : ''));
    }

    // Shadow
    if (el.shadow && el.shadow.blur) {
      const sMap = {2:'shadow-sm',4:'shadow-sm',8:'shadow',12:'shadow-md',16:'shadow-md',20:'shadow-lg',24:'shadow-lg',32:'shadow-xl',40:'shadow-2xl'};
      classes.push(sMap[el.shadow.blur] || 'shadow');
    }

    // Opacity
    if (el.opacity && el.opacity !== 100) {
      const opMap = {0:'opacity-0',5:'opacity-5',10:'opacity-10',20:'opacity-20',25:'opacity-25',
        30:'opacity-30',40:'opacity-40',50:'opacity-50',60:'opacity-60',70:'opacity-70',
        75:'opacity-75',80:'opacity-80',90:'opacity-90',95:'opacity-95'};
      const nearest = Object.keys(opMap).reduce(/** Reuse c or reuse p. */ (p, c) =>
        Math.abs(+c - el.opacity) < Math.abs(+p - el.opacity) ? c : p);
      classes.push(opMap[nearest]);
    }

    // Typography
    if (el.fontSize) classes.push(_twFontSize(el.fontSize));
    if (el.fontWeight) classes.push(_twFontWeight(el.fontWeight));
    if (el.textColor && el.textColor !== '#111827') {
      classes.push(_twColor('text', el.textColor) || `text-[${el.textColor}]`);
    }
    if (el.textAlign === 'center') classes.push('text-center');
    else if (el.textAlign === 'right') classes.push('text-right');
    // Text engine: no OpenType features, no wrap engine
    // (Tailwind doesn't have built-in classes for these — emit as arbitrary values)
    classes.push('[font-feature-settings:"kern"_0,"liga"_0,"calt"_0]');
    classes.push('[white-space:pre]');
    // Variable font axes — emit as arbitrary CSS var if axes present
    if (el.variationAxes && Object.keys(el.variationAxes).length > 0 && window.TextEngine) {
      const v = TextEngine.buildVariationSettings(el);
      if (v && v !== 'normal') classes.push(`[font-variation-settings:${v.replace(/,\s*/g, '_')}]`);
    }

    classes.push('box-border');
    return classes.filter(Boolean).join(' ');
  }

  // Tailwind color mapping
  const TW_COLORS = {
    '#ffffff':'white','#fff':'white','#000000':'black','#000':'black',
    '#f9fafb':'gray-50','#f3f4f6':'gray-100','#e5e7eb':'gray-200','#d1d5db':'gray-300',
    '#9ca3af':'gray-400','#6b7280':'gray-500','#4b5563':'gray-600',
    '#374151':'gray-700','#1f2937':'gray-800','#111827':'gray-900',
    '#eff6ff':'blue-50','#dbeafe':'blue-100','#bfdbfe':'blue-200',
    '#3b82f6':'blue-500','#2563eb':'blue-600','#1d4ed8':'blue-700','#1a56db':'blue-600',
    '#eef2ff':'indigo-50','#818cf8':'indigo-400','#6366f1':'indigo-500','#4f46e5':'indigo-600',
    '#f0fdf4':'green-50','#dcfce7':'green-100',
    '#22c55e':'green-500','#16a34a':'green-600','#15803d':'green-700',
    '#fef2f2':'red-50','#fee2e2':'red-100',
    '#ef4444':'red-500','#dc2626':'red-600',
    '#fefce8':'yellow-50','#f59e0b':'amber-400','#d97706':'amber-500',
    '#eef2ff':'indigo-50','#8b5cf6':'purple-500','#7c3aed':'violet-600',
    '#f8fafc':'slate-50','transparent':'transparent',
  };

  /** Compute tw color. */
  function _twColor(prefix, color) {
    if (!color) return null;
    const key = TW_COLORS[color.toLowerCase()];
    if (!key) return null;
    if (key === 'transparent') return `${prefix}-transparent`;
    if (key === 'white' || key === 'black') return `${prefix}-${key}`;
    return `${prefix}-${key}`;
  }

  const TW_SPACING = {0:'0',2:'0.5',4:'1',6:'1.5',8:'2',10:'2.5',12:'3',14:'3.5',
    16:'4',20:'5',24:'6',28:'7',32:'8',36:'9',40:'10',48:'12',56:'14',64:'16',
    72:'18',80:'20',96:'24'};

  /** Compute tw spacing. Returns the value selected by the condition. */
  function _twSpacing(prefix, val) {
    if (val === 0) return `${prefix}-0`;
    return TW_SPACING[val] ? `${prefix}-${TW_SPACING[val]}` : `${prefix}-[${val}px]`;
  }

  const TW_SIZES_W = {'auto':'w-auto','16':'w-4','32':'w-8','48':'w-12','64':'w-16',
    '80':'w-20','96':'w-24','112':'w-28','128':'w-32','144':'w-36','160':'w-40',
    '176':'w-44','192':'w-48','208':'w-52','224':'w-56','240':'w-60','256':'w-64',
    '288':'w-72','320':'w-80','384':'w-96'};
  const TW_SIZES_H = {'auto':'h-auto','16':'h-4','24':'h-6','28':'h-7','32':'h-8',
    '40':'h-10','44':'h-11','48':'h-12','56':'h-14','64':'h-16','80':'h-20',
    '96':'h-24','128':'h-32','160':'h-40','192':'h-48','256':'h-64','320':'h-80','384':'h-96'};

  /** Compute tw size. */
  function _twSize(axis, val) {
    if (val === 'auto') return `${axis}-auto`;
    const map = axis === 'w' ? TW_SIZES_W : TW_SIZES_H;
    return map[String(val)] || `${axis}-[${val}px]`;
  }

  /** Compute tw radius. */
  function _twRadius(r) {
    if (!r) return 'rounded-none';
    const m = {0:'rounded-none',2:'rounded-sm',4:'rounded',6:'rounded-md',8:'rounded-lg',
               10:'rounded-xl',12:'rounded-xl',16:'rounded-2xl',20:'rounded-2xl',
               24:'rounded-3xl',9999:'rounded-full',999:'rounded-full'};
    return m[r] || `rounded-[${r}px]`;
  }

  /** Compute tw gradient dir. */
  function _twGradientDir(angle) {
    const dirs = [[0,'to-t'],[45,'to-tr'],[90,'to-r'],[135,'to-br'],
                  [180,'to-b'],[225,'to-bl'],[270,'to-l'],[315,'to-tl']];
    const nearest = dirs.reduce(/** Reuse c or reuse p. */ (p, c) =>
      Math.abs(c[0] - angle) < Math.abs(p[0] - angle) ? c : p);
    return `bg-gradient-${nearest[1]}`;
  }

  /** Compute tw font size. */
  function _twFontSize(fs) {
    const m = {10:'text-[10px]',11:'text-[11px]',12:'text-xs',13:'text-[13px]',
               14:'text-sm',15:'text-[15px]',16:'text-base',18:'text-lg',
               20:'text-xl',24:'text-2xl',28:'text-[28px]',30:'text-3xl',
               32:'text-[32px]',36:'text-4xl',40:'text-[40px]',48:'text-5xl',
               60:'text-6xl',72:'text-7xl'};
    return m[fs] || `text-[${fs}px]`;
  }

  /** Compute tw font weight. */
  function _twFontWeight(fw) {
    const m = {100:'font-thin',200:'font-extralight',300:'font-light',400:'font-normal',
               500:'font-medium',600:'font-semibold',700:'font-bold',800:'font-extrabold',900:'font-black'};
    return m[fw] || `font-[${fw}]`;
  }

  // ── JS interaction generator ──────────────────

  /** Generate js. Returns the value selected by the condition. */
  function generateJS(el) {
    const name  = cls(el);
    const ref   = camel(el);

    const snippets = {
      rect: /** Compute rect. */ () => `  // Hover lift
  ${ref}.addEventListener('mouseenter', () => {
    MoreExportStyles.forElement(${ref}).transition = 'transform 0.18s ease, box-shadow 0.18s ease';
    MoreExportStyles.forElement(${ref}).transform  = 'translateY(-2px)';
    MoreExportStyles.forElement(${ref}).boxShadow  = '0 8px 24px rgba(0, 0, 0, 0.12)';
  });
  ${ref}.addEventListener('mouseleave', () => {
    MoreExportStyles.forElement(${ref}).transform = '';
    MoreExportStyles.forElement(${ref}).boxShadow = '';
  });`,

      component: /** Compute component. */ () => `  // Ripple click effect
  MoreExportStyles.forElement(${ref}).position = 'relative';
  MoreExportStyles.forElement(${ref}).overflow = 'hidden';
  ${ref}.addEventListener('click', (e) => {
    const rect   = ${ref}.getBoundingClientRect();
    const size   = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    Object.assign(MoreExportStyles.forElement(ripple), {
      position: 'absolute',
      width: size + 'px',
      height: size + 'px',
      borderRadius: '50%',
      background: 'rgba(255, 255, 255, 0.35)',
      transform: 'scale(0)',
      left: (e.clientX - rect.left - size / 2) + 'px',
      top:  (e.clientY - rect.top  - size / 2) + 'px',
      animation: 'ripple 0.5s ease-out forwards',
      pointerEvents: 'none',
    });
    ${ref}.appendChild(ripple);
    ripple.addEventListener('animationend', () => { MoreExportStyles.release(ripple); ripple.remove(); });
  });`,

      text: /** Compute text. */ () => `  // Typewriter reveal on scroll
  const originalText  = ${ref}.textContent;
  ${ref}.textContent  = '';
  let charIndex = 0;

  function typeNext() {
    if (charIndex < originalText.length) {
      ${ref}.textContent += originalText[charIndex++];
      setTimeout(typeNext, 35);
    }
  }

  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      typeNext();
      observer.disconnect();
    }
  });
  observer.observe(${ref});`,

      image: /** Compute image. */ () => `  // Zoom on hover + lightbox
  MoreExportStyles.forElement(${ref}).transition = 'transform 0.3s ease';
  MoreExportStyles.forElement(${ref}).cursor     = 'zoom-in';

  ${ref}.addEventListener('mouseenter', () => { MoreExportStyles.forElement(${ref}).transform = 'scale(1.04)'; });
  ${ref}.addEventListener('mouseleave', () => { MoreExportStyles.forElement(${ref}).transform = ''; });

  ${ref}.addEventListener('click', () => {
    const overlay = document.createElement('div');
    Object.assign(MoreExportStyles.forElement(overlay), {
      position: 'fixed', inset: '0',
      background: 'rgba(0, 0, 0, 0.88)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: '9999', cursor: 'zoom-out',
    });
    const img = new Image();
    img.src = ${ref}.src || MoreExportStyles.forElement(${ref}).backgroundImage.slice(5, -2);
    Object.assign(MoreExportStyles.forElement(img), {
      maxWidth: '90vw', maxHeight: '90vh',
      borderRadius: '8px', objectFit: 'contain',
    });
    overlay.appendChild(img);
    overlay.addEventListener('click', () => { MoreExportStyles.release(img); MoreExportStyles.release(overlay); overlay.remove(); });
    document.body.appendChild(overlay);
  });`,

      ellipse: /** Compute ellipse. */ () => `  // Pulse on hover
  MoreExportStyles.forElement(${ref}).transition = 'transform 0.2s ease, box-shadow 0.2s ease';
  ${ref}.addEventListener('mouseenter', () => {
    MoreExportStyles.forElement(${ref}).transform = 'scale(1.08)';
    MoreExportStyles.forElement(${ref}).boxShadow = '0 0 0 6px ${el.fill || '#E5E7EB'}40';
  });
  ${ref}.addEventListener('mouseleave', () => {
    MoreExportStyles.forElement(${ref}).transform = '';
    MoreExportStyles.forElement(${ref}).boxShadow = '';
  });`,

      frame: /** Compute frame. */ () => `  // Fade-in on scroll
  Object.assign(MoreExportStyles.forElement(${ref}), {
    opacity: '0',
    transform: 'translateY(20px)',
    transition: 'opacity 0.5s ease, transform 0.5s ease',
  });
  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      MoreExportStyles.forElement(${ref}).opacity   = '1';
      MoreExportStyles.forElement(${ref}).transform = '';
      observer.disconnect();
    }
  }, { threshold: 0.15 });
  observer.observe(${ref});`,
    };

    const body = (snippets[el.type] || snippets.rect)();

    const base = `// ${el.label}
const ${ref} = document.querySelector('.${name}');

if (${ref}) {
${body}
}`;

    // Append interaction handler if this element has a proto link
    const linkJS = _generateLinkJS(el);
    return linkJS ? `${base}
${linkJS}` : base;
  }

  // ── Breakpoint-aware responsive CSS (from State.breakpoints + el.responsive) ──

  /** Generate breakpoint responsive css. Returns the value selected by the condition. */
  function _generateBreakpointResponsiveCSS(elements, elClsFn) {
    const bps = (typeof State !== 'undefined' && State.get('breakpoints')) || [];
    const targets = bps.filter(/** Select b.id and exclude b.id against desktop and select b.width. */ b => b.id && b.id !== 'desktop' && b.width).sort(/** Compare b.width with a.width. */ (a,b)=>b.width-a.width);
    if (!targets.length) return '';

    const clsFn = elClsFn || cls;
    let css = '\n    /* more breakpoint overrides */\n';
    css+='\n    [data-more-device-copy] { display: none; }\n    [data-more-device-copy="base"] { display: contents; }\n';
    targets.forEach(/** Update css from targets. */ bp => {
      const rules = [];
      // Auto-fit produces the same geometry the canvas shows; manual overrides win.
      const auto = (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.getAutoLayoutMap)
        ? CanvasFeatures.getAutoLayoutMap(bp.id) : null;
      /** Emit el and derived and name and parent width and parent layout. */
      function emit(el, derived, name, parentWidth, parentLayout, interactiveFlow=false) {
        const manual = el.responsive && el.responsive[bp.id];
        const ov = Object.assign({}, derived, manual);
        const lines = [];
        const hasOverride=/** Restate base values on devices without an override, avoiding media-query leakage. */ key=>Object.values(el.responsive||{}).some(/** Check for an explicitly stored property. */ value=>Object.hasOwn(value||{},key));
        if(_hasDeviceCopy(el))rules.push('  .'+name+' > [data-more-device-copy] { display: none; }\n  .'+name+' > [data-more-device-copy="'+bp.id+'"] { display: contents; }');
        if(el.autoLayout?.enabled && (manual?.autoLayout || Object.values(el.responsive||{}).some(value=>value.autoLayout))){
          const al={...el.autoLayout,...manual?.autoLayout,padding:{...el.autoLayout?.padding,...manual?.autoLayout?.padding}};
          if(al.direction==='grid')lines.push(..._gridCSS(al));
          else lines.push('display: flex;','grid-template-columns: none;','flex-direction: '+(al.direction==='column'?'column':'row')+';','flex-wrap: '+(al.direction==='row-wrap'?'wrap':'nowrap')+';');
          lines.push(..._layoutGapCSS(al),'padding: '+['top','right','bottom','left'].map(/** Serialize device-specific four-sided spacing. */ side=>px(al.padding[side]||0)).join(' ')+';');
        }
        const stateFlow=(interactiveFlow||!!el.interactive)&&parentLayout?.enabled;
        if(stateFlow)lines.push('position: relative;','left: 0;','top: 0;');
        else if(derived&&parentLayout?.enabled)lines.push('position: absolute;');
        // Edge-to-edge elements stay fluid so widths between breakpoints still fit.
        // Explicit device widths preserve the user's sizing; only derived edge-to-edge layouts become fluid.
        const fullBleed = manual?.width == null && ov.width != null && ov.width >= parentWidth - 1;
        if (fullBleed) lines.push('width: 100%;', 'left: 0;');
        else if (ov.width != null) lines.push(`width: ${px(ov.width)};`);
        if (ov.height != null && ov.height !== 'auto') lines.push(`height: ${px(ov.height)};`);
        if (ov.x != null && !fullBleed && !stateFlow) lines.push(`left: ${px(ov.x)};`);
        if (ov.y != null && !stateFlow) lines.push(`top: ${px(ov.y)};`);
        if(ov.fontSize!=null||hasOverride('fontSize'))lines.push('font-size: '+px(ov.fontSize??el.fontSize??14)+';');
        if(hasOverride('fontWeight'))lines.push('font-weight: '+(ov.fontWeight??el.fontWeight??400)+';');
        if(hasOverride('opacity')){const value=Number(ov.opacity??el.opacity??100);lines.push('opacity: '+(Number.isFinite(value)?Math.max(0,Math.min(100,value))/100:1)+';');}
        if(Object.values(el.responsive||{}).some(/** Restate per-device rotation so a tablet angle cannot cascade into mobile inheritance. */ override=>override.rotation!=null))lines.push('transform: rotate('+(Number(ov.rotation??el.rotation)||0)+'deg);');

        if(el.type==='text'&&(ov.textWrap!=null||hasOverride('textWrap'))){const wrap=ov.textWrap??el.textWrap;lines.push(wrap?'white-space: pre-wrap;':'white-space: pre;',wrap?'overflow-wrap: anywhere;':'overflow-wrap: normal;');}
        if(ov.fill!=null||hasOverride('fill'))lines.push('background: '+((ov.fill??(el.type==='text'?'transparent':el.fill))||'transparent')+';');
        if(ov.textColor!=null||hasOverride('textColor'))lines.push('color: '+(ov.textColor??el.textColor??'#111827')+';');
        if(Object.values(el.responsive||{}).some(/** Visibility must be restated at each device to avoid cascading tablet hiding onto mobile. */ override=>typeof override.visible==='boolean')){
          const shown=(ov.visible??el.visible)!==false;
          const display=_buildCSSProps({...el,visible:true,autoLayout:{...el.autoLayout,...manual?.autoLayout}}).filter(/** Recover the element's natural display mode when showing it again. */ line=>line.startsWith('display:')).at(-1)||'display: block;';
          lines.push(shown?display:'display: none;');
        }else if(ov.visible===false)lines.push('display: none;');
        if (ov.padding != null) lines.push(`padding: ${px(ov.padding)};`);
        if (ov.borderRadius != null) lines.push(`border-radius: ${px(ov.borderRadius)};`);
        if(parentLayout?.enabled&&parentLayout.direction==='grid'&&parentLayout.columnMode==='auto')lines.push(..._gridChildCSS({...el,...ov},parentLayout));
        if (lines.length) rules.push(`  .${name} {\n    ${lines.join('\n    ')}\n  }`);
        if (_isNestingContainer(el)) (el.children || []).forEach(/** Apply children.find and emit to this entry. */ (child, index) => {
          const children=ov.children || [];
          const patch=children.find(/** Match candidate.id to child.id. */ candidate=>candidate.id===child.id) || children[index];
          emit(child,patch,groupChildClass(name,child,index),ov.width || el.width || parentWidth,{...el.autoLayout,...manual?.autoLayout},interactiveFlow||!!el.interactive);
        });
      }
      Object.values(elements).forEach(/** Apply emit and clsFn to this entry. */ el=>emit(el,auto && auto[el.id],clsFn(el),bp.width));
      if (rules.length) {
        css += `\n    @media (max-width: ${Number(bp.maxWidth) || bp.width}px) {\n${rules.join('\n')}\n    }\n`;
      }
    });
    return css.trim() ? css : '';
  }

  /**
   * Artboard box per breakpoint. Reflowed pages get taller rather than being
   * scaled down, so exported text stays the size it is on the canvas.
   */
  function _breakpointArtboardCSS(selector, elements) {
    const hasAutoLayout = typeof CanvasFeatures !== 'undefined' && CanvasFeatures.getAutoLayoutHeight;
    const bps = (typeof State !== 'undefined' && State.get('breakpoints')) || [];
    const nodes = Object.values(elements);
    let css = '';
    const targets = bps.filter(bp => bp.id && bp.id !== 'desktop' && bp.width)
      .sort((a, b) => b.width - a.width);
    for (const bp of targets) {
      const hasStoredLayout = nodes.some(node => node.responsive?.[bp.id]);
      if (!hasAutoLayout && !hasStoredLayout) continue;
      const height = hasAutoLayout ? CanvasFeatures.getAutoLayoutHeight(bp.id) : 0;
      css += `\n    @media (max-width: ${Number(bp.maxWidth) || bp.width}px) {\n      ${selector} {\n` +
             `        width: ${bp.width}px;\n        max-width: none;\n` +
             (height ? `        min-height: ${height + 48}px;\n` : '') +
             (!hasAutoLayout ? `        height: auto;\n        min-height: ${bp.height || 0}px;\n` : '') +
             `      }\n    }`;
    }
    return css;
  }

  /**
   * Fill the browser width with the active artboard, preserving proportions.
   * Pages start at the top and scroll vertically instead of being letterboxed.
   */
  function _artboardFitScript(artW, artH) {
    const w = Number(artW) || 1440;
    const h = Number(artH) || 900;
    return '(function(){var W=' + w + ',H=' + h + ';' +
      'var art=document.querySelector(".more-freehand");' +
      'var host=document.querySelector(".more-freehand-host");' +
      'if(!art)return;' +
      'var artStyle=MoreExportStyles.forElement(art),hostStyle=host?MoreExportStyles.forElement(host):null,documentStyle=MoreExportStyles.forElement(document.documentElement);' +
      'function vp(){var vv=window.visualViewport;return{' +
        'w:(vv&&vv.width)||document.documentElement.clientWidth||window.innerWidth||W,' +
        'h:(vv&&vv.height)||document.documentElement.clientHeight||window.innerHeight||H};}' +
      // Measure the artboard the active breakpoint produced (media queries
      // change its width and children), not the desktop constants.
      'function box(){artStyle.transform="";artStyle.marginRight="";artStyle.marginBottom="";artStyle.minHeight="";' +
        'var w=art.offsetWidth||W,h=art.offsetHeight||H,k=art.children,b=0;' +
        'for(var i=0;i<k.length;i++){if(!k[i].offsetWidth&&!k[i].offsetHeight)continue;var e=k[i].offsetTop+k[i].offsetHeight;if(e>b)b=e;}' +
        'if(b>h){h=b;artStyle.minHeight=b+"px";}return{w:w,h:h};}' +
      'function fit(){var v=vp(),d=box(),aw=d.w,ah=d.h,inset=0,s=v.w/aw;' +
      'if(!isFinite(s)||s<=0)s=1;documentStyle.overflowX="hidden";documentStyle.overflowY="auto";' +
      'artStyle.transformOrigin="top left";' +
      'var ox=window.__svFrameOx||0,oy=window.__svFrameOy||0,fw=window.__svFrameW||aw,fh=window.__svFrameH||ah;' +
      'if(window.__svFrameW){s=Math.min(1,(v.w-inset)/fw,(v.h-inset)/fh);if(!isFinite(s)||s<=0)s=1;if(s<0.2)s=0.2;}' +
      'var shift=(ox||oy)?("translate("+(-ox)+"px,"+(-oy)+"px)"):"";' +
      'var zoom=s===1?"":("scale("+s+")");' +
      'artStyle.transform=(shift&&zoom)?(shift+" "+zoom):(shift||zoom);' +
      'if(host){var hw=Math.floor((window.__svFrameW?fw:aw)*s),hh=Math.floor((window.__svFrameH?fh:ah)*s);' +
      'hostStyle.width=hw+"px";hostStyle.height=hh+"px";hostStyle.overflow=window.__svFrameW?"hidden":"visible";' +
      'hostStyle.marginLeft="0";hostStyle.marginRight="0";' +
      'hostStyle.marginTop="0";}' +
      'artStyle.marginRight=(aw*(s-1))+"px";artStyle.marginBottom=(ah*(s-1))+"px";}' +
      'var pinned=Array.from(art.querySelectorAll("[data-more-scroll-position]"));' +
      'function pin(){if(!pinned.length)return;var rect=art.getBoundingClientRect(),scale=rect.width/(art.offsetWidth||W);' +
      'if(!scale)return;for(var i=0;i<pinned.length;i++){var el=pinned[i],y=-rect.top/scale;' +
      'if(el.dataset.moreScrollPosition==="sticky")y=Math.max(0,Math.min(y-el.offsetTop,art.offsetHeight-el.offsetTop-el.offsetHeight));' +
      'MoreExportStyles.forElement(el).translate="0 "+y+"px";}}' +
      'if(pinned.length){window.addEventListener("scroll",pin,{passive:true});window.addEventListener("resize",pin);}' +
      'function refresh(){fit();pin();}refresh();window.__svRefit=refresh;window.addEventListener("resize",refresh);' +
      'if(window.visualViewport){window.visualViewport.addEventListener("resize",refresh);window.visualViewport.addEventListener("scroll",refresh);}' +
      '})();';
  }

  /** Desktop artboard size, even while the editor shows a narrower breakpoint. */
  function _desktopFrameSize() {
    const saved = (typeof State !== 'undefined' && State.get('desktopFrameSize')) || null;
    const live  = {
      width:  (typeof State !== 'undefined' && State.get('frameWidth'))  || 1440,
      height: (typeof State !== 'undefined' && State.get('frameHeight')) || 900,
    };
    const active = (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.getActiveBreakpointId)
      ? CanvasFeatures.getActiveBreakpointId() : 'desktop';
    if (active === 'desktop') return live;
    if (saved && saved.width) return { width: saved.width, height: saved.height || live.height };
    const bps = (typeof State !== 'undefined' && State.get('breakpoints')) || [];
    const desk = bps.find(/** Check b.id against desktop. */ b => b.id === 'desktop');
    return desk ? { width: desk.width, height: desk.height } : live;
  }

  // ── Full-page export ──────────────────────────

  /** Generate page. */
  function generatePage(lang) {
    if(State.getActiveFrameEdit?.())State.exitGroupEdit();
    const elements   = Object.fromEntries(Object.entries(State.getAllElements()).map(/** Build a result tuple. */ ([id,el])=>[id,_resolveExport(el)]));
    const layerOrder = State.getLayerOrder();
    // Skip internal group children
    const ids = layerOrder.filter(/** Reuse el and exclude el.visible against false and exclude el. group child. */ id => {
      const el = elements[id];
      return el && (el.visible !== false || Object.values(el.responsive||{}).some(/** Keep hidden base layers that are explicitly shown on a smaller device. */ override=>override.visible===true)) && !el._groupChild;
    });
    if (!ids.length) { if (lang === 'react') _reactPageCSS = ''; return ''; }

    // Export the desktop base — narrower breakpoints ship as media queries.
    const deskFrame = _desktopFrameSize();
    const fw     = deskFrame.width;
    const fh     = deskFrame.height;
    const firstEl = elements[ids[0]];
    const opts = { ..._defaultCodeOptions(), ...(firstEl?.codeOptions || {}) };

    switch (lang) {

      case 'html': {
        // Use a prefixed class for each element so names like "frame" or "button"
        // never collide with the wrapper or with each other.
        const elCls = elementClass;

        // Canvas-faithful page export: every top-level element is absolute on
        // one artboard at its canvas (x,y). Auto-layout only affects *internal*
        // flex children — never page placement. (Earlier bbox "containment"
        // reparented freehand into AL frames in document flow; that matched
        // neither the canvas DOM nor handmade layouts, and clipped overlays.)
        // The artboard defines the page width and origin. Off-artboard layers
        // must not zoom out or shift the visible design. Content below the
        // desktop frame may extend the page vertically, as it does in canvas.
        const originX = 0, originY = 0, canvasW = fw;
        let canvasH = fh;
        ids.forEach(id => {
          const el = elements[id];
          if ((el.y || 0) > Math.max(fh, 1) * 6) return;
          canvasH = Math.max(canvasH, (el.y || 0) + (Number(el.height) || 0));
        });

        const cssBlocks = ids.map(/** Reuse block. */ id => {
          const el   = elements[id];
          const name = elCls(el);
          const lines = _buildCSSProps(el, Object.assign({}, opts, { motionClass: name }));

          // Honour clipContent — frame elements clip their *true* children
          // (groups / embedded), matching canvas. Sibling freehand stays
          // outside those frames in the DOM, so it is not clipped.
          if (el.type === 'frame' || el.type === 'component') {
            // New frames default clipContent=true in state, which hides
            // handmade icons that sit on the frame edge. Export stays
            // visible unless this is a component the author clipped.
            const clip = el.type === 'component' && el.clipContent === true;
            lines.push(clip ? 'overflow: hidden;' : 'overflow: visible;');
          }
          if (el.type === 'polygon' || el.type === 'star' || el.type === 'pen' ||
              el.type === 'line'    || el.type === 'arrow' || el.type === 'svg' ||
              el.type === 'ellipse') {
            lines.push('overflow: visible;');
          }
          // Text boxes: never clip glyphs that overhang the measured box
          // (font metrics differ slightly between canvas and browser).
          if (el.type === 'text') {
            lines.push('overflow: visible;');
          }

          // Same coordinate model as canvas.js — absolute on the artboard.
          // position:absolute is already a containing block for group children.
          lines.push(`position: absolute;`);
          lines.push(`left: ${px((el.x || 0) - originX)};`);
          lines.push(`top: ${px((el.y || 0) - originY)};`);

          const tok  = [];
          if (opts.cssTokens) {
            const fill = fillCSS(el);
            if (fill && fill !== 'transparent') tok.push(`  --${name}-bg: ${fill};`);
            if (el.borderColor && el.borderColor !== 'transparent') tok.push(`  --${name}-border: ${el.borderColor};`);
            const sh = shadowCSS(el.shadow);
            if (sh) tok.push(`  --${name}-shadow: ${sh};`);
          }
          const tokBlock = tok.length ? `:root {\n${tok.join('\n')}\n}\n\n` : '';
          let block = tokBlock + `/* ${el.label} */\n.${name} {\n${lines.map(/** Complete lines.map. */ l => '  ' + l).join('\n')}\n}`;
          // Canvas paints images as a background clipped to the element box.
          // A bare <img> would use the file's intrinsic size and spill across the page.
          if (el.type === 'image') block += '\n' + _imageFillRule(name, el);
          if (el.type === 'video') block += '\n' + _videoFillRule(name, el);
          if (el.type === 'svg') {
            block += `\n.${name} svg {\n  width: 100%;\n  height: 100%;\n  overflow: visible;\n  display: block;\n}`;
          }
          if (typeof Forms !== 'undefined' && Forms.isFormType(el.type) && Forms.exportFieldCSS) {
            block += '\n\n' + Forms.exportFieldCSS(name, el);
          }
          return block;
        });

        // ── Group children — matching CSS rules ──────────────────────────
        let groupChildCSSBlocks = [];
        ids.forEach(/** Update groupChildCSSBlocks from ids. */ id => {
          const el = elements[id];
          if (!_isNestingContainer(el)) return;
          const groupAL = _childAutoLayout(el);
          const pname   = elCls(el);
          groupChildCSSBlocks = groupChildCSSBlocks.concat(_buildGroupChildCSS(el.children, pname, groupAL));
        });

        const artboardBlocks = ids.map(/** Build the formatted text. */ (id, idx) => {
          const el      = elements[id];
          const name    = elCls(el);
          const nativeLink=_nativeLink(el);
          const tag     = nativeLink?'a':semanticTag(el.type, opts.semantic, el);
          const aria    = opts.a11y && !['button','a'].includes(tag) ? ` aria-label="${_escHtml(el.label || '')}"` : '';
          const buttonAttr = tag==='button' ? ` type="${el.buttonType || 'button'}"` : '';
          const formAttr = el.type === 'form-container' && typeof Forms !== 'undefined' ? Forms.formAttributes(el) : '';
          const content = _htmlInner(el, name, {...opts,_deviceCopy:true});
          const pinned = ['sticky', 'fixed'].includes(el.scrollPosition);
          const scrollAttr = pinned ? ` data-more-scroll-position="${el.scrollPosition}"` : '';
          return `<${tag} class="${name}"${dataIdAttr(el)}${_linkAttrs(nativeLink)}${motionAttr(el)}${aria}${buttonAttr}${formAttr}${scrollAttr} style="z-index:${idx + 1 + (pinned ? ids.length : 0)};">${_bodyOf(el, content)}</${tag}>`;
        });

        const bpArtboardCSS = _breakpointArtboardCSS('.more-freehand', elements);
        const freehandCSS = `
    /* Artboard: canvas coordinates for every top-level element */
    html, body { margin: 0; min-height: 100%; background: #fff; }
    :where(button, input, textarea, select, a[href]):focus-visible { outline: 2px solid #7253c9; outline-offset: 3px; }
    .more-freehand-host {
      overflow: visible;
    }
    .more-freehand {
      position: relative;
      width: ${canvasW}px;
      height: ${canvasH}px;
      min-height: ${canvasH}px;
      overflow: visible;
      transform-origin: top left;
    }${bpArtboardCSS || ''}`;

        const motionCSS = (typeof MotionCompile !== 'undefined')
          ? MotionCompile.collectPageCSS(elements, elCls)
          : ((typeof MotionPresets !== 'undefined')
            ? MotionPresets.collectPageCSS(elements, elCls)
            : '');
        const motionRuntime = (typeof MotionCompile !== 'undefined' && MotionCompile.pageNeedsRuntime(elements))
          ? '<script>' + MotionCompile.runtimeScript() + '<\/script>'
          : '';
        const hasLottie = ids.some(/** Select elements.id and check elements.id.type against lottie. */ function (id) { return elements[id] && elements[id].type === 'lottie'; });
        const lottieBoot = (hasLottie && typeof moreLottie !== 'undefined') ? moreLottie.exportBootstrap() : '';
        const hasForms = typeof Forms !== 'undefined' && Forms.pageHasForms(elements);
        const protoLinks = (typeof State !== 'undefined' && State.getProtoLinks) ? State.getProtoLinks() : [];
        const formBoot = hasForms && typeof Forms !== 'undefined'
          ? '<script>' + Forms.buildPageInitScript(protoLinks, elements) + Forms.exportSubmissionScript() + '<\/script>'
          : '';

        const scrollBoot='<script>document.addEventListener("click",function(event){var page=event.target.closest("a[data-more-page]");if(page&&parent!==window){event.preventDefault();parent.postMessage({type:"lcr:navigate-page",pageId:page.dataset.morePage},"*");return;}var link=event.target.closest("a[data-more-scroll]");if(!link)return;var id;try{id=decodeURIComponent(link.hash.slice(1));}catch(_){return;}var target=document.getElementById(id);if(target){event.preventDefault();target.scrollIntoView({behavior:link.dataset.moreScroll,block:"start"});}});<\/script>';
        const fitBoot = scrollBoot+'<script>' + _artboardFitScript(canvasW, canvasH) + '<\/script>';
        const hasVideo = ids.some(/** Select elements.id and check elements.id.type against video. */ function (id) { return elements[id] && elements[id].type === 'video'; });
        const videoBoot = hasVideo
          ? '<script>(function(){function start(){document.querySelectorAll("video").forEach(function(v){v.playsInline=true;if(v.hasAttribute("autoplay")&&v.paused){var p=v.play();if(p&&p.catch)p.catch(function(){});}});}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();})();<\/script>'
          : '';

        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>more Export</title>
  <style data-more-style-runtime>:root { --more-export-runtime: 1; }</style>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    svg, svg * { overflow: visible; }
    body { font-family: system-ui, -apple-system, sans-serif; background: #fff; }
    ${freehandCSS}
    [data-more-ui] [data-more-part="trigger"]:focus-visible { outline: 2px solid #3157d5; outline-offset: 3px; z-index: 1; }
    ${motionCSS ? '\n    ' + motionCSS + '\n    ' : ''}
    ${cssBlocks.join('\n\n    ')}
    ${groupChildCSSBlocks.length ? '\n    ' + groupChildCSSBlocks.join('\n\n    ') : ''}
    ${_generateBreakpointResponsiveCSS(elements, elCls)}
  </style>
</head>
<body>
  <div class="more-freehand-host">
  <div class="more-freehand">
    ${artboardBlocks.join('\n\n    ')}
  </div>
  </div>
<script data-more-style-runtime>${ExportStyleRuntime.source()}<\/script>
${lottieBoot ? '<script>' + lottieBoot + '<\/script>' : ''}
${videoBoot}
${hasForms ? '<script data-more-form-runtime src="js/form-runtime.js"><\/script>' : ''}
${formBoot}
${globalThis.InteractiveComponents?.hasComponents(elements)?'<script>'+InteractiveComponents.source()+'<\/script>':''}
${motionRuntime}
${fitBoot}
</body>
</html>`;
      }

      case 'react': {
        const validate = el => {
          if (el.interactive || /^form-/.test(el.type) || ['video', 'lottie'].includes(el.type) || el.textSpans?.length || el.motion?.tracks?.length || el.motionPreset || Object.values(el.responsive || {}).some(override => override.text !== undefined)) {
            throw Object.assign(new Error('React export cannot yet preserve this page’s interactive components, forms, rich text, media or motion. Choose HTML export for this design.'), { userMessage: 'This design needs HTML export to preserve its interactive components, forms, rich text, media or motion.' });
          }
          (el.children || []).forEach(validate);
        };
        ids.forEach(id => validate(elements[id]));
        const motionCSS = (typeof MotionCompile !== 'undefined')
          ? MotionCompile.collectPageCSS(elements, elementClass)
          : '';
        if (_reactGenerator) _reactGenerator.resetCSS();
        const pageKey = String(State.get('exportPageId') || State.getActivePageId?.() || 'page').replace(/[^a-zA-Z0-9_-]/g, '-');
        const pageClass = 'more-page-' + pageKey;
        const classes = new Map(ids.map(id => [id, pageClass + '-' + elementClass(elements[id])]));
        const names = ids.map((id, index) => pascal(elements[id]) + 'Layer' + (index + 1));
        const originX = 0, originY = 0, canvasWidth = fw;
        let canvasHeight = fh;
        ids.forEach(id => {
          const el = elements[id];
          if ((el.y || 0) > Math.max(fh, 1) * 6) return;
          canvasHeight = Math.max(canvasHeight, (el.y || 0) + (Number(el.height) || 0));
        });
        const blocks = ids.map((id, index) => generateReact(elements[id], { ...opts, reactName: names[index], reactCSSClass: classes.get(id), reactPlacement: ['position: absolute;', 'left: ' + ((elements[id].x || 0) - originX) + 'px;', 'top: ' + ((elements[id].y || 0) - originY) + 'px;', 'z-index: ' + (index + 1) + ';'] }, true).replace(/^import React from 'react';\n\n/, ''));
        _reactPageCSS = (_reactGenerator?.getCSS() || '') + '\n' + ids.flatMap(id => _isNestingContainer(elements[id]) ? _buildGroupChildCSS(elements[id].children, classes.get(id), _childAutoLayout(elements[id])) : []).join('\n') + '\n' + _generateBreakpointResponsiveCSS(elements, el => classes.get(el.id) || elementClass(el)) +
          `\n.${pageClass} { position: relative; width: ${canvasWidth}px; height: ${canvasHeight}px; min-height: ${canvasHeight}px; overflow: visible; }\n` + _breakpointArtboardCSS('.' + pageClass, elements) + (motionCSS ? '\n' + motionCSS : '') + `\n.${pageClass}--viewport { --more-page-id: ${pageKey}; transform-origin: top left; }\n.${pageClass}-host { --more-page-host: ${pageKey}; overflow: visible; }`;
        return "import React from 'react';\nimport useArtboardFit from '../useArtboardFit.js';\n\n" + blocks.join('\n\n') + `\n\nexport default function Page() {\n  const artboard = useArtboardFit(${JSON.stringify(pageClass)});\n  return <div className=${JSON.stringify(pageClass + '-host')}><main ref={artboard} className=${JSON.stringify(pageClass + ' ' + pageClass + '--viewport')}>\n${names.map(name => '    <' + name + ' />').join('\n')}\n  </main></div>;\n}\n`;
      }

      case 'css': {
        const blocks = ids.map(/** Combine generate css and pos block. */ id => {
          const el   = elements[id];
          const name = cls(el);
          const isAL = el.autoLayout && el.autoLayout.enabled;
          // Auto-layout frames live in document flow — no canvas coordinates needed.
          // Freehand elements keep their absolute position inside the artboard.
          const posBlock = isAL
            ? `\n\n/* Auto-layout frame — flows in document order */\n.${name} { display: ${el.autoLayout.direction==='grid'?'grid':'flex'}; }`
            : `\n\n/* Freehand position — place inside a position:relative artboard */\n.${name} { position: absolute; left: ${el.x}px; top: ${el.y}px; }`;
          return generateCSS(el, opts) + posBlock;
        });
        const bpCss = _generateBreakpointResponsiveCSS(elements);
        const motionCSS = (typeof MotionCompile !== 'undefined')
          ? MotionCompile.collectPageCSS(elements, /** Complete MotionCompile.collectPageCSS; compute cls. */ (e) => cls(e))
          : ((typeof MotionPresets !== 'undefined')
            ? MotionPresets.collectPageCSS(elements, /** Complete MotionPresets.collectPageCSS; compute cls. */ (e) => cls(e))
            : '');
        return `/* more CSS Export — ${ids.length} element${ids.length > 1 ? 's' : ''} */\n/* Canvas: ${fw}×${fh}px */\n\n/* Freehand artboard — freehand elements are absolute inside this */\n.frame {\n  position: relative;\n  width: 100%;\n  max-width: ${fw}px;\n  height: ${fh}px;\n  margin: 0 auto;\n}\n\n${motionCSS ? motionCSS + '\n\n' : ''}${blocks.join('\n\n')}${bpCss ? '\n\n' + bpCss.trim() : ''}`;
      }

      case 'js': {
        return ids.map(/** Generate js. */ id => generateJS(elements[id])).join('\n\n');
      }

      case 'tailwind': {
        const twEls = ids.map(/** Select elements.id. */ id => elements[id]);
        const twCanvasW = Math.max(fw, ...twEls.map(/** Complete twEls.map. */ el => (el.x || 0) + (el.width  || 0)));
        const twCanvasH = Math.max(fh, ...twEls.map(/** Complete twEls.map. */ el => (el.y || 0) + (el.height || 0)));

        const _isAL = /** Check whether al. */ el => el.autoLayout && el.autoLayout.enabled;

        const autoLayoutBlocks = ids.filter(/** Check whether al. */ id => _isAL(elements[id])).map(/** Build the formatted text. */ id => {
          const el    = elements[id];
          const tw    = _tailwindClasses(el);
          const tag   = el.type === 'image' ? 'img' : 'div';
          const inner = el.text ? `\n  ${el.text}\n` : '';
          const attrs = el.type === 'image' ? ` src="${el.src || ''}" alt="${_escHtml(el.alt ?? el.label ?? '')}"` : '';
          return `<${tag} class="${tw}"${attrs}>${inner}</${tag}>`;
        });

        const freehandBlocks = ids.filter(/** Exclude is al. */ id => !_isAL(elements[id])).map(/** Build the formatted text. */ id => {
          const el    = elements[id];
          const tw    = _tailwindClasses(el);
          const tag   = el.type === 'image' ? 'img' : 'div';
          const inner = el.text ? `\n  ${el.text}\n` : '';
          const attrs = el.type === 'image' ? ` src="${el.src || ''}" alt="${_escHtml(el.alt ?? el.label ?? '')}"` : '';
          return `<${tag} class="${tw}" style="position:absolute;left:${el.x}px;top:${el.y}px;"${attrs}>${inner}</${tag}>`;
        });

        const freehandSection = freehandBlocks.length ? `
  <!-- Freehand artboard: preserves canvas coordinates, scales on resize -->
  <div class="relative w-full mx-auto overflow-visible" style="max-width:${twCanvasW}px;height:${twCanvasH}px;">
    ${freehandBlocks.join('\n\n    ')}
  </div>` : '';

        const autoSection = autoLayoutBlocks.length
          ? `\n  ${autoLayoutBlocks.join('\n\n  ')}` : '';

        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://cdn.tailwindcss.com"><\/script>
</head>
<body>${autoSection}${freehandSection}
</body>
</html>`;
      }

      default: return '';
    }
  }

  // ── Public API ────────────────────────────────

  // ── Interaction / link helpers ─────────────────
  // Returns the first proto-link for this element (if any)
  /** Read link. Returns the value selected by the condition. */
  function _getLink(el) {
    if (!el || !State.getProtoLinksFrom) return null;
    const links = State.getProtoLinksFrom(el.id);
    return links.length ? links[0] : null;
  }

  // Build a human-readable href string from a link
  /** Compute link href. */
  function _linkHref(link) {
    if (!link) return null;
    switch (link.action) {
      case 'url':      return safeLinkHref(link.url);
      case 'scroll':   return link.anchor ? (link.anchor.startsWith('#') ? link.anchor : '#' + link.anchor) : '#';
      case 'navigate': return '#'; // handled by JS event listener
      case 'back':     return 'javascript:history.back()';
      default:         return '#';
    }
  }

  // Wrap HTML string in <a> if element has a link interaction
  /** Wrap html with link. */
  function _wrapHTMLWithLink(el, inner) {
    const link = _getLink(el);
    if (!link) return inner;
    const href   = _linkHref(link);
    if(!href)return inner;
    const target = (link.action === 'url' && link.externalTarget === '_blank') ? ' target="_blank" rel="noopener noreferrer"' : '';
    const cursor = ' style="cursor:pointer;text-decoration:none;display:contents;"';
    return `<a href="${_escHtml(href)}"${target}${cursor}>\n  ${inner.split('\n').join('\n  ')}\n</a>`;
  }

  // Generate onClick / event handler comment for HTML/CSS output
  /** Compute link comment html. */
  function _linkCommentHTML(link) {
    if (!link) return '';
    switch (link.action) {
      case 'navigate': {
        const tgt = link.targetFrameId ? State.getElement(link.targetFrameId) : null;
        return `<!-- Navigates to: ${tgt ? tgt.label : link.targetFrameId || 'frame'} on ${link.trigger} -->`;
      }
      case 'url':
        return `<!-- Opens ${String(link.url || '#').replace(/--/g,'—').replace(/[<>]/g,'')} in ${link.externalTarget === '_blank' ? 'new tab' : 'same tab'} on ${link.trigger} -->`;
      case 'scroll':
        return `<!-- Scrolls to ${link.anchor || '#section'} (${link.scrollBehavior || 'smooth'}) on ${link.trigger} -->`;
      case 'back':
        return `<!-- Goes back in history on ${link.trigger} -->`;
      default:
        return '';
    }
  }

  // Generate clean JS interaction handler for an element
  /** Generate link js. */
  function _generateLinkJS(el) {
    const link = _getLink(el);
    if (!link) return '';
    const ref    = camel(el);
    const evtMap = { click: 'click', hover: 'mouseenter', mouseenter: 'mouseenter', mouseleave: 'mouseleave', dblclick: 'dblclick' };
    const evt    = evtMap[link.trigger] || 'click';
    const anim   = link.animation && link.animation !== 'none' ? link.animation : null;

    let body = '';
    switch (link.action) {
      case 'navigate': {
        const tgt = link.targetFrameId ? State.getElement(link.targetFrameId) : null;
        const tgtLabel = tgt ? cls(tgt) : 'target-screen';
        if (anim === 'fade') {
          body = `  MoreExportStyles.forElement(document.querySelector('.${tgtLabel}')).opacity = '0';\n  MoreExportStyles.forElement(document.querySelector('.${tgtLabel}')).display = 'block';\n  requestAnimationFrame(() => {\n    MoreExportStyles.forElement(document.querySelector('.${tgtLabel}')).transition = 'opacity 0.25s ease';\n    MoreExportStyles.forElement(document.querySelector('.${tgtLabel}')).opacity = '1';\n  });`;
        } else if (anim && anim.startsWith('slide')) {
          const dir = anim.replace('slide-', '');
          const axisMap = { left: ['100%', '0', 'translateX'], right: ['-100%', '0', 'translateX'], up: ['100%', '0', 'translateY'], down: ['-100%', '0', 'translateY'] };
          const [from, to, fn] = axisMap[dir] || ['100%', '0', 'translateX'];
          body = `  const target = document.querySelector('.${tgtLabel}');\n  MoreExportStyles.forElement(target).transform = '${fn}(${from})';\n  MoreExportStyles.forElement(target).display = 'block';\n  requestAnimationFrame(() => {\n    MoreExportStyles.forElement(target).transition = 'transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)';\n    MoreExportStyles.forElement(target).transform = '${fn}(${to})';\n  });`;
        } else {
          // Auto-layout frames are in document flow; freehand frames are inside
          // the .more-freehand artboard. In both cases, scrollIntoView is the
          // safest cross-structure navigation strategy.
          body = `  var tgt=document.querySelector('.${tgtLabel}');\n  if(tgt) tgt.scrollIntoView({behavior:'smooth',block:'start'});`;
        }
        break;
      }
      case 'url':
        body = `  window.open(${JSON.stringify(safeLinkHref(link.url)||'#')}, ${JSON.stringify(link.externalTarget||'_blank')}, 'noopener');`;
        break;
      case 'scroll':
        body = `  document.querySelector(${JSON.stringify(link.anchor || '#section')})?.scrollIntoView({ behavior: ${JSON.stringify(link.scrollBehavior || 'smooth')} });`;
        break;
      case 'back':
        body = `  history.back();`;
        break;
    }

    return `\n// ${el.label} — ${link.action} interaction\nconst ${ref} = document.querySelector('.${cls(el)}');\nif (${ref}) {\n  MoreExportStyles.forElement(${ref}).cursor = 'pointer';\n  ${ref}.addEventListener('${evt}', () => {\n${body}\n  });\n}`;
  }

  // Generate React onClick/handler for an element
  /** Generate react link props. Returns an object containing handlerCode, props, evtProp, fnName. */
  function _generateReactLinkProps(el) {
    const link = _getLink(el);
    if (!link) return { handlerCode: '', props: '' };

    const fnName = `handle${pascal(el)}${link.trigger.charAt(0).toUpperCase() + link.trigger.slice(1)}`;
    const evtProp = { click: 'onClick', hover: 'onMouseEnter', mouseenter: 'onMouseEnter', mouseleave: 'onMouseLeave', dblclick: 'onDoubleClick' }[link.trigger] || 'onClick';

    let body = '';
    switch (link.action) {
      case 'navigate': {
        if (link.targetPageId) body = `  window.moreNavigatePage?.(${JSON.stringify(link.targetPageId)});`;
        else if (link.targetFrameId) body = `  document.querySelector('[data-more-id="' + CSS.escape(${JSON.stringify(link.targetFrameId)}) + '"]')?.scrollIntoView({ behavior: 'smooth' });`;
        break;
      }
      case 'url':
        body = `  window.open(${JSON.stringify(safeLinkHref(link.url)||'#')}, ${JSON.stringify(link.externalTarget||'_blank')}, 'noopener');`;
        break;
      case 'scroll':
        body = `  document.querySelector(${JSON.stringify(link.anchor || '#section')})?.scrollIntoView({ behavior: ${JSON.stringify(link.scrollBehavior || 'smooth')} });`;
        break;
      case 'back':
        body = `  window.history.back();`;
        break;
    }

    return {
      handlerCode: `\n  const ${fnName} = () => {\n${body}\n  };\n`,
      props: `\n      ${evtProp}={${fnName}}\n`,
      evtProp,
      fnName,
    };
  }

  // Tailwind cursor class for linked elements
  /** Compute tailwind link classes. Returns the value selected by the condition. */
  function _tailwindLinkClasses(el) {
    const link = _getLink(el);
    return link ? ' cursor-pointer' : '';
  }

  /** Read raw. */
  /** Resolve global export defaults; explicit layer options still take priority. */
  function _defaultCodeOptions() {
    if (typeof Settings === 'undefined') return { responsive: true, semantic: true, darkMode: false, cssTokens: true, a11y: true };
    return {
      responsive: Settings.get('responsive') !== false,
      semantic: Settings.get('semanticHTML') !== false,
      darkMode: Settings.get('darkMode') === true,
      cssTokens: Settings.get('cssTokens') !== false,
      a11y: Settings.get('ariaAttrs') !== false,
    };
  }

  function _getRaw(lang, elementId) {
    const el = State.getElement(elementId) || State.getSelectedElement();
    if (!el) return '';
    const opts = { ..._defaultCodeOptions(), ...(el.codeOptions || {}) };
    switch (lang) {
      case 'html':     return generateHTML(el, opts);
      case 'css':      return generateCSS(el, opts);
      case 'modules':  return generateCSSModules(el, opts);
      case 'js':       return generateJS(el);
      case 'react':    return generateReact(el, opts, false);
      case 'tailwind': return generateTailwind(el);
      default:         return '';
    }
  }

  return {
    /** Generate lang and element id. Returns raw. */ generate(lang, elementId) {
      let raw;
      try { raw = _getRaw(lang, elementId); } catch (error) { if (!error.userMessage) throw error; raw = '// ' + error.userMessage; }
      if (!raw) return '<span class="tok-cmt">// Select an element to generate code</span>';
      switch (lang) {
        case 'html': case 'tailwind': return Highlight.html(raw);
        case 'css':  case 'modules': return Highlight.css(raw);
        case 'js':                   return Highlight.js(raw);
        case 'react':                return Highlight.react(raw);
        default:                     return raw;
      }
    },

    /** Generate page highlighted. Returns raw. */ generatePageHighlighted(lang) {
      let raw;
      try { raw = generatePage(lang); } catch (error) { if (!error.userMessage) throw error; raw = '// ' + error.userMessage; }
      if (!raw) return '<span class="tok-cmt">// No elements on canvas</span>';
      switch (lang) {
        case 'html': case 'tailwind': return Highlight.html(raw);
        case 'css':  case 'modules': return Highlight.css(raw);
        case 'js':                   return Highlight.js(raw);
        case 'react':                return Highlight.react(raw);
        default:                     return raw;
      }
    },

    safeLinkHref,
    getRaw(lang, elementId) {
      try { return _getRaw(lang, elementId); } catch (error) { if (!error.userMessage) throw error; return '// ' + error.userMessage; }
    },
    generatePage(lang, options = {}) {
      try { return generatePage(lang); } catch (error) {
        if (options.strict || !error.userMessage) throw error;
        _reactPageCSS = ''; return '// ' + error.userMessage;
      }
    },
    getReactCSS: () => _reactPageCSS,
    cls,
    elementClass,

    /** Read line count. Returns length from _getRaw.split. */ getLineCount(lang, elementId) {
      return _getRaw(lang, elementId).split('\n').length;
    },
  };

})();
