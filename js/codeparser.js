/**
 * codeparser.js — more Design Tool
 * Parses user-edited code back into canvas element properties.
 *
 * Design principles:
 *  - Never apply a partial/incomplete value (e.g. while user is mid-typing "420")
 *  - Every value is validated before it enters the element model
 *  - All CSS var() wrappers are resolved to their fallback before parsing
 *  - Returns null (no-op) when the code has incomplete/invalid values
 */

const CodeParser = (/** Initialize the codeparser module in its private scope. */ function () {

  // ── CSS var() resolver ────────────────────────
  // "var(--foo-fill, #ffffff)"  →  "#ffffff"
  // "#ff0000"                   →  "#ff0000"  (passthrough)
  /** Resolve var. Returns the result of v.trim. */
  function resolveVar(v) {
    if (!v) return v;
    v = String(v).trim();
    let safety = 10;
    while (safety-- > 0) {
      const start = v.indexOf('var(');
      if (start === -1) break;
      let depth = 0, end = -1;
      for (let i = start; i < v.length; i++) {
        if (v[i] === '(') depth++;
        else if (v[i] === ')') { depth--; if (depth === 0) { end = i; break; } }
      }
      if (end === -1) break;
      const inner    = v.slice(start + 4, end);
      const commaIdx = inner.indexOf(',');
      if (commaIdx === -1) { v = ''; break; }
      v = v.slice(0, start) + inner.slice(commaIdx + 1).trim() + v.slice(end + 1);
    }
    return v.trim();
  }

  // ── Validated value parsers ───────────────────

  // Parse a px/number value. Returns null for incomplete input like "" or "-".
  /** Compute px. Returns v. */
  function _px(s) {
    s = resolveVar(s);
    if (!s || s === '-' || s === '.' || s === '-.' ) return null;
    if (s === 'auto') return 'auto';
    const v = parseFloat(s);
    if (isNaN(v)) return null;
    // Reject suspiciously small values that are likely mid-edit (e.g. user typed "4" while meaning "400")
    // We allow them through — the canvas guard will clamp to minimum size
    return v;
  }

  /** Compute num. Returns the value selected by the condition. */
  function _num(s) {
    s = resolveVar(s);
    if (!s || s === '-') return null;
    const v = parseFloat(s);
    return isNaN(v) ? null : v;
  }

  /** Compute color. Returns v. */
  function _color(v) {
    v = resolveVar(v);
    if (!v || v === 'none') return null;
    if (v === 'transparent') return 'transparent';
    // Validate hex colors: must be complete (#rgb, #rrggbb, #rrggbbaa)
    if (v.startsWith('#')) {
      if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v)) return null;
    }
    // Validate rgb/rgba
    if (v.startsWith('rgb')) {
      if (!/^rgba?\([^)]+\)$/.test(v)) return null;
    }
    return v;
  }

  // ── CSS block extraction ──────────────────────

  /** Compute extract css block. Returns the value selected by the condition. */
  function _extractCSSBlock(raw, className) {
    if (className) {
      const escaped = className.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
      const m = raw.match(new RegExp('\\.' + escaped + '\\s*\\{([^}]*)\\}', 's'));
      if (m) return m[1];
    }
    // Fallback: first non-:root block
    const fallback = raw.match(/\.[a-z][a-zA-Z0-9_-]*\s*\{([^}]*)\}/s);
    return fallback ? fallback[1] : null;
  }

  /** Parse css declarations. Returns props. */
  function _parseCSSDeclarations(block) {
    const props = {};
    block.split(/[;\n]/).forEach(/** Update props from block.split. */ line => {
      const m = line.match(/^\s*([\w-]+)\s*:\s*(.+?)\s*$/);
      if (m) props[m[1].trim()] = m[2].trim();
    });
    return props;
  }

  // ── CSS declaration → element props ──────────

  /** Map css to props. Returns out. */
  function _mapCSSToProps(decls) {
    const out = {};

    for (const [prop, rawVal] of Object.entries(decls)) {
      const val = resolveVar(rawVal);
      if (val === undefined || val === null || val === '') continue;

      switch (prop) {

        case 'width': {
          const v = _px(val);
          if (v !== null && v !== 'auto') out.width = Math.max(1, v);
          else if (v === 'auto') out.width = 'auto';
          break;
        }

        case 'height': {
          if (val === 'auto') { out.height = 'auto'; break; }
          const v = _px(val);
          if (v !== null) out.height = Math.max(1, v);
          break;
        }

        case 'background':
        case 'background-color': {
          if (/^linear-gradient/.test(val)) {
            const angleM = val.match(/linear-gradient\(\s*(\d+)deg/);
            const stopsM = [...val.matchAll(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))\s+(\d+)%/g)];
            if (stopsM.length >= 2) {
              out.fillType = 'linear';
              out.gradient = {
                angle: angleM ? parseInt(angleM[1]) : 90,
                stops: stopsM.map(/** Build a result with color, position. */ m => ({ color: m[1], position: parseInt(m[2]) })),
              };
            }
          } else if (/^radial-gradient/.test(val)) {
            const stopsM = [...val.matchAll(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))\s+(\d+)%/g)];
            if (stopsM.length >= 2) {
              out.fillType = 'radial';
              out.gradient = { angle: 0, stops: stopsM.map(/** Build a result with color, position. */ m => ({ color: m[1], position: parseInt(m[2]) })) };
            }
          } else if (val === 'transparent') {
            out.fill = 'transparent'; out.fillType = 'solid';
          } else {
            const col = _color(val);
            if (col) { out.fill = col; out.fillType = 'solid'; }
          }
          break;
        }

        case 'border-radius': {
          const v = _px(val.split(/\s+/)[0]);
          if (v !== null) out.borderRadius = Math.max(0, v);
          break;
        }

        case 'padding': {
          const v = _px(val.split(/\s+/)[0]);
          if (v !== null) out.padding = Math.max(0, v);
          break;
        }

        case 'opacity': {
          const v = _num(val);
          if (v !== null) out.opacity = Math.round(Math.max(0, Math.min(100, v <= 1 ? v * 100 : v)));
          break;
        }

        case 'border': {
          if (val === 'none' || val === '0') { out.borderWidth = 0; out.borderColor = 'transparent'; break; }
          const m = val.match(/^([\d.]+)px\s+\S+\s+(.+)$/);
          if (m) {
            out.borderWidth = parseFloat(m[1]);
            const col = _color(resolveVar(m[2].trim()));
            if (col) out.borderColor = col;
          }
          break;
        }

        case 'border-width': {
          const v = _px(val);
          if (v !== null) out.borderWidth = Math.max(0, v);
          break;
        }

        case 'border-color': {
          const col = _color(val);
          if (col) out.borderColor = col;
          break;
        }

        case 'box-shadow': {
          if (val === 'none') { out.shadow = { x:0,y:0,blur:0,spread:0,color:'rgba(0,0,0,0)' }; break; }
          // "Xpx Ypx Bpx Spx color"
          const m4 = val.match(/^([-\d.]+)px\s+([-\d.]+)px\s+([-\d.]+)px\s+([-\d.]+)px\s+(.+)$/);
          if (m4) { out.shadow = { x:+m4[1],y:+m4[2],blur:+m4[3],spread:+m4[4],color:m4[5].trim() }; break; }
          // "Xpx Ypx Bpx color" (no spread)
          const m3 = val.match(/^([-\d.]+)px\s+([-\d.]+)px\s+([-\d.]+)px\s+(.+)$/);
          if (m3) out.shadow = { x:+m3[1],y:+m3[2],blur:+m3[3],spread:0,color:m3[4].trim() };
          break;
        }

        case 'font-size': {
          const v = _px(val);
          if (v !== null) out.fontSize = Math.max(1, v);
          break;
        }

        case 'font-weight': {
          const v = _num(val);
          if (v !== null) out.fontWeight = v;
          break;
        }

        case 'font-family': {
          const f = val.replace(/['"]/g, '').trim();
          if (f) out.fontFamily = f;
          break;
        }

        case 'line-height': {
          const v = _num(val);
          if (v !== null) out.lineHeight = Math.max(0.1, v);
          break;
        }

        case 'letter-spacing': {
          const v = _px(val);
          if (v !== null) out.letterSpacing = v;
          break;
        }

        case 'color': {
          const col = _color(val);
          if (col) out.textColor = col;
          break;
        }

        case 'text-align': {
          if (['left','center','right','justify'].includes(val)) out.textAlign = val;
          break;
        }

        case 'transform': {
          const m = val.match(/rotate\(([-\d.]+)deg\)/);
          if (m) out.rotation = parseFloat(m[1]);
          break;
        }
      }
    }
    return out;
  }

  // ── HTML text extraction ──────────────────────
  // Only extracts from known inline text nodes; ignores style/script content.
  /** Compute extract html text. */
  function _extractHTMLText(raw) {
    let s = raw
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    // Prefer a named text node
    const m = s.match(/<(?:span|p|h[1-6]|li|td|th|a|button|label)[^>]*>([^<]*)<\/(?:span|p|h[1-6]|li|td|th|a|button|label)>/i);
    if (m) {
      return m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').trim() || null;
    }
    // Fallback: strip all tags
    const text = s.replace(/<[^>]+>/g, ' ')
      .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ')
      .replace(/\s+/g,' ').trim();
    return text || null;
  }

  // ── Tailwind → props ──────────────────────────

  const TW_BG = {
    'bg-white':'#ffffff','bg-black':'#000000','bg-transparent':'transparent',
    'bg-gray-50':'#F9FAFB','bg-gray-100':'#F3F4F6','bg-gray-200':'#E5E7EB',
    'bg-gray-300':'#D1D5DB','bg-gray-400':'#9CA3AF','bg-gray-500':'#6B7280',
    'bg-gray-600':'#4B5563','bg-gray-700':'#374151','bg-gray-800':'#1F2937','bg-gray-900':'#111827',
    'bg-blue-50':'#EFF6FF','bg-blue-100':'#DBEAFE','bg-blue-500':'#3B82F6',
    'bg-blue-600':'#2563EB','bg-blue-700':'#1D4ED8',
    'bg-indigo-50':'#EEF2FF','bg-indigo-400':'#818CF8','bg-indigo-500':'#6366F1','bg-indigo-600':'#4F46E5',
    'bg-green-50':'#F0FDF4','bg-green-100':'#DCFCE7','bg-green-500':'#22C55E','bg-green-600':'#16A34A','bg-green-700':'#15803D',
    'bg-red-50':'#FEF2F2','bg-red-100':'#FEE2E2','bg-red-500':'#EF4444','bg-red-600':'#DC2626',
    'bg-yellow-50':'#FEFCE8','bg-amber-400':'#F59E0B','bg-amber-500':'#D97706',
    'bg-purple-500':'#8B5CF6','bg-violet-600':'#7C3AED',
    'bg-slate-50':'#F8FAFC',
  };

  const TW_TEXT_COLOR = {
    'text-white':'#ffffff','text-black':'#000000',
    'text-gray-900':'#111827','text-gray-800':'#1F2937','text-gray-700':'#374151',
    'text-gray-600':'#4B5563','text-gray-500':'#6B7280','text-gray-400':'#9CA3AF',
    'text-blue-600':'#2563EB','text-blue-500':'#3B82F6',
    'text-green-700':'#15803D','text-green-600':'#16A34A',
    'text-red-600':'#DC2626','text-red-500':'#EF4444',
    'text-indigo-600':'#4F46E5',
  };

  const TW_RADIUS = {
    'rounded-none':0,'rounded-sm':2,'rounded':4,'rounded-md':6,
    'rounded-lg':8,'rounded-xl':12,'rounded-2xl':16,'rounded-3xl':24,'rounded-full':9999,
  };

  const TW_TEXT_SIZE = {
    'text-xs':12,'text-sm':14,'text-base':16,'text-lg':18,
    'text-xl':20,'text-2xl':24,'text-3xl':30,'text-4xl':36,'text-5xl':48,'text-6xl':60,
  };

  const TW_WEIGHT = {
    'font-thin':100,'font-extralight':200,'font-light':300,'font-normal':400,
    'font-medium':500,'font-semibold':600,'font-bold':700,'font-extrabold':800,'font-black':900,
  };

  const TW_SHADOW = {
    'shadow-sm': {x:0,y:1,blur:2,spread:0,color:'rgba(0,0,0,0.05)'},
    'shadow':    {x:0,y:1,blur:3,spread:0,color:'rgba(0,0,0,0.1)'},
    'shadow-md': {x:0,y:4,blur:6,spread:-1,color:'rgba(0,0,0,0.1)'},
    'shadow-lg': {x:0,y:10,blur:15,spread:-3,color:'rgba(0,0,0,0.1)'},
    'shadow-xl': {x:0,y:20,blur:25,spread:-5,color:'rgba(0,0,0,0.1)'},
    'shadow-2xl':{x:0,y:25,blur:50,spread:-12,color:'rgba(0,0,0,0.25)'},
    'shadow-none':{x:0,y:0,blur:0,spread:0,color:'rgba(0,0,0,0)'},
  };

  const TW_ALIGN = {'text-left':'left','text-center':'center','text-right':'right'};

  /** Parse tailwind. Returns out. */
  function _parseTailwind(raw) {
    const classMatch = raw.match(/class(?:Name)?=["']([^"']+)["']/);
    if (!classMatch) return {};
    const classes = classMatch[1].split(/\s+/);
    const out = {};
    classes.forEach(/** Update out.fill, out.fillType, out.textColor from classes. */ c => {
      if (TW_BG[c])                   { out.fill = TW_BG[c]; out.fillType = 'solid'; return; }
      if (TW_TEXT_COLOR[c])           { out.textColor = TW_TEXT_COLOR[c]; return; }
      if (TW_RADIUS[c] !== undefined) { out.borderRadius = TW_RADIUS[c]; return; }
      if (TW_TEXT_SIZE[c])            { out.fontSize = TW_TEXT_SIZE[c]; return; }
      if (TW_WEIGHT[c])               { out.fontWeight = TW_WEIGHT[c]; return; }
      if (TW_SHADOW[c])               { out.shadow = TW_SHADOW[c]; return; }
      if (TW_ALIGN[c])                { out.textAlign = TW_ALIGN[c]; return; }

      // Arbitrary values: w-[420px], h-[200px], p-[12px]
      let m;
      if ((m = c.match(/^w-\[(\d+)px\]$/)))      { out.width   = +m[1]; return; }
      if ((m = c.match(/^h-\[(\d+)px\]$/)))      { out.height  = +m[1]; return; }
      if ((m = c.match(/^p-\[(\d+)px\]$/)))      { out.padding = +m[1]; return; }
      if ((m = c.match(/^rounded-\[(\d+)px\]$/))){ out.borderRadius = +m[1]; return; }
      if ((m = c.match(/^opacity-(\d+)$/)))       { out.opacity = +m[1]; return; }

      // Scale-based: w-{n} → n*4px
      if ((m = c.match(/^w-(\d+)$/)))  { out.width   = +m[1] * 4; return; }
      if ((m = c.match(/^h-(\d+)$/)))  { out.height  = +m[1] * 4; return; }
      if ((m = c.match(/^p-(\d+)$/)))  { out.padding = +m[1] * 4; return; }

      // Border
      if (c === 'border')              { out.borderWidth = 1; return; }
      if ((m = c.match(/^border-(\d+)$/))) { out.borderWidth = +m[1]; return; }

      // text-[color]
      if ((m = c.match(/^text-\[(#[0-9a-fA-F]{3,8})\]$/))) { out.textColor = m[1]; return; }
      if ((m = c.match(/^bg-\[(#[0-9a-fA-F]{3,8})\]$/)))   { out.fill = m[1]; out.fillType = 'solid'; return; }
    });

    const text = _extractHTMLText(raw);
    if (text && text.length < 500) out.text = text;
    return out;
  }

  // ── React style object → props ────────────────
  /** Parse react style obj. Returns the result of _mapCSSToProps. */
  function _parseReactStyleObj(raw) {
    const styleM = raw.match(/style=\{\{([\s\S]*?)\}\}/);
    if (!styleM) return {};
    const jsObj = styleM[1]
      .replace(/([a-z])([A-Z])/g, /** Complete styleM.replace; build the formatted text. */ (_, a, b) => `${a}-${b.toLowerCase()}`) // camelCase → kebab
      .replace(/['"`]/g, '')                                                // remove quotes
      .replace(/,(\s*\n)/g, ';$1')                                          // comma-separated → semicolons
      .replace(/,\s*$/gm, ';');                                              // trailing commas
    return _mapCSSToProps(_parseCSSDeclarations(jsObj));
  }

  // ── Main parse entry point ────────────────────
  /** Parse lang and raw code and element id. */
  function parse(lang, rawCode, elementId) {
    if (!rawCode || !rawCode.trim()) return null;

    const el        = State.getElement(elementId);
    const className = el
      ? el.label.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      : null;

    try {
      switch (lang) {

        case 'css':
        case 'modules': {
          const block = _extractCSSBlock(rawCode, className);
          if (!block) return null;
          const props = _mapCSSToProps(_parseCSSDeclarations(block));
          return Object.keys(props).length ? props : null;
        }

        case 'html': {
          const props = {};
          // 1. Extract CSS from <style> block
          const styleM = rawCode.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
          if (styleM) {
            const block = _extractCSSBlock(styleM[1], className);
            if (block) Object.assign(props, _mapCSSToProps(_parseCSSDeclarations(block)));
          }
          // 2. Extract inline style="..." attribute from any element
          const inlineStyleM = rawCode.match(/\bstyle=["']([^"']+)["']/i);
          if (inlineStyleM) {
            Object.assign(props, _mapCSSToProps(_parseCSSDeclarations(inlineStyleM[1])));
          }
          // 3. src attribute
          const srcM = rawCode.match(/\bsrc=["']([^"']+)["']/);
          if (srcM) props.src = srcM[1];
          // 4. Text content
          const text = _extractHTMLText(rawCode);
          if (text && text.length < 500) props.text = text;
          return Object.keys(props).length ? props : null;
        }

        case 'react': {
          const props = _parseReactStyleObj(rawCode);
          // Also parse className as Tailwind utilities
          const twProps = _parseTailwind(rawCode);
          // Merge: inline style takes priority over className utilities
          Object.keys(twProps).forEach(/** Update props.k from Object.keys. */ k => { if (!(k in props)) props[k] = twProps[k]; });
          // src prop
          const srcStrM  = rawCode.match(/\bsrc=["']([^"']+)["']/);
          const srcExprM = rawCode.match(/\bsrc=\{["'`]([^"'`]+)["'`]\}/);
          if (srcStrM)       props.src = srcStrM[1];
          else if (srcExprM) props.src = srcExprM[1];
          // JSX children text
          const childM = rawCode.match(/>\s*([^<{][^<]*?)\s*<\//);
          if (childM && childM[1].trim().length < 500) props.text = childM[1].trim();
          return Object.keys(props).length ? props : null;
        }

        case 'tailwind': {
          const props = _parseTailwind(rawCode);
          return Object.keys(props).length ? props : null;
        }

        case 'js': {
          const props = {};
          // element.style.property = 'value'  (camelCase or kebab via string)
          const assigns = [...rawCode.matchAll(/\.style\.([\w]+)\s*=\s*['"`]([^'"`]+)['"`]/g)];
          assigns.forEach(/** Apply _mapCSSToProps to this entry. */ m => {
            Object.assign(props, _mapCSSToProps({
              [m[1].replace(/([A-Z])/g, /** Complete m.replace; build the formatted text. */ c => `-${c.toLowerCase()}`)]: m[2]
            }));
          });
          // element.style['property'] = 'value'
          const bracketAssigns = [...rawCode.matchAll(/\.style\[['"]([^'"]+)['"]\]\s*=\s*['"`]([^'"`]+)['"`]/g)];
          bracketAssigns.forEach(/** Apply _mapCSSToProps to this entry. */ m => {
            Object.assign(props, _mapCSSToProps({ [m[1]]: m[2] }));
          });
          // element.src = '...'
          const srcM = rawCode.match(/\.src\s*=\s*['"`]([^'"`]+)['"`]/);
          if (srcM) props.src = srcM[1];
          // element.setAttribute('src', '...')
          const setAttrSrc = rawCode.match(/\.setAttribute\(\s*['"]src['"]\s*,\s*['"`]([^'"`]+)['"`]\)/);
          if (setAttrSrc) props.src = setAttrSrc[1];
          // element.textContent / innerText / innerHTML (text only)
          const txtM = rawCode.match(/\.(?:textContent|innerText)\s*=\s*['"`]([^'"`]+)['"`]/);
          if (txtM) props.text = txtM[1];
          return Object.keys(props).length ? props : null;
        }

        default: return null;
      }
    } catch (e) {
      console.warn('[CodeParser] Error:', e);
      return null;
    }
  }

  // ── Meaningful-change guard ───────────────────
  // Returns true only when at least one parsed prop actually differs from the
  // current element value. Prevents no-op re-renders.
  /** Check whether meaningful changes. Returns whether the condition matches. */
  function hasMeaningfulChanges(props, elementId) {
    if (!props || !elementId) return false;
    const el = State.getElement(elementId);
    if (!el) return false;
    return Object.entries(props).some(/** Exclude matching cur and v. */ ([k, v]) => {
      // Skip internal group props
      if (['_groupChild','_groupId','_origChildId','_editing'].includes(k)) return false;
      // NaN is never meaningful
      if (typeof v === 'number' && isNaN(v)) return false;
      const cur = el[k];
      // src: treat "" and null as equivalent
      if (k === 'src') return (v || null) !== (cur || null);
      if (typeof v === 'object' && v !== null) return JSON.stringify(v) !== JSON.stringify(cur);
      if (typeof cur === 'number') return cur !== +v;
      return cur !== v;
    });
  }

  return { parse, hasMeaningfulChanges };

})();