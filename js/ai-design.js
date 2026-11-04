/**
 * ai-design.js — Contextual design co-pilot for Webworks.
 *
 * Proposals are native canvas elements or patches. Nothing is applied
 * until the designer chooses, and every apply goes through history.
 */
const AIDesign = (/** Initialize the ai design module in its private scope. */ function () {
  'use strict';

  const TYPES = { frame: 1, rect: 1, ellipse: 1, text: 1, image: 1, video: 1, 'form-input': 1, 'form-textarea': 1, 'form-checkbox': 1, 'form-button': 1 };
  const CONTROL_KEYS = ['inputType', 'placeholder', 'name', 'required', 'buttonType', 'variant', 'color', 'cornerRadius', 'checked', 'accentColor', 'rows', 'autocomplete'];
  const RADIUS_STEPS = [0, 8, 12, 16, 20, 24];
  const TYPE_STEPS = [14, 16, 18, 20, 24, 32, 40, 48, 56];

  const RECIPES = {
    minimal: {
      id: 'minimal',
      label: 'Minimal',
      summary: 'Quieter type, more air, and a single dark accent.',
      fontFamily: 'Geist, system-ui',
      headingFont: 'Geist, system-ui',
      headingWeight: 500,
      bodySize: 16,
      radius: 8,
      letterSpacing: 0,
      lineHeight: 1.55,
      gap: 28,
      colors: { bg: '#FAFAF9', surface: '#FFFFFF', text: '#18181B', muted: '#71717A', accent: '#18181B' },
      shadow: { x: 0, y: 1, blur: 2, spread: 0, color: 'rgba(0,0,0,0.06)' },
    },
    luxury: {
      id: 'luxury',
      label: 'Luxury',
      summary: 'Serif headlines, a warm metal accent, and tighter chrome.',
      fontFamily: 'Geist, system-ui',
      headingFont: 'Fraunces, Georgia, serif',
      headingWeight: 400,
      bodySize: 17,
      radius: 0,
      letterSpacing: 0.6,
      lineHeight: 1.45,
      gap: 24,
      colors: { bg: '#0C0C0D', surface: '#161618', text: '#F7F4EF', muted: '#A39E96', accent: '#C6A15B' },
      shadow: { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)' },
    },
    bold: {
      id: 'bold',
      label: 'Bold',
      summary: 'Heavy type, high contrast, and a strong accent.',
      fontFamily: 'Geist, system-ui',
      headingFont: 'Geist, system-ui',
      headingWeight: 700,
      bodySize: 18,
      radius: 16,
      letterSpacing: -0.6,
      lineHeight: 1.2,
      gap: 16,
      colors: { bg: '#111827', surface: '#1F2937', text: '#F9FAFB', muted: '#9CA3AF', accent: '#F59E0B' },
      shadow: { x: 0, y: 12, blur: 32, spread: 0, color: 'rgba(0,0,0,0.28)' },
    },
    editorial: {
      id: 'editorial',
      label: 'Editorial',
      summary: 'Magazine type, paper ground, and a narrow measure.',
      fontFamily: 'Geist, system-ui',
      headingFont: 'Fraunces, Georgia, serif',
      headingWeight: 400,
      bodySize: 18,
      radius: 0,
      letterSpacing: -0.2,
      lineHeight: 1.45,
      gap: 32,
      colors: { bg: '#F4F0E6', surface: '#FBF8F2', text: '#1C1917', muted: '#78716C', accent: '#9F1239' },
      shadow: { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)' },
    },
    futuristic: {
      id: 'futuristic',
      label: 'Futuristic',
      summary: 'Dark field, a cool accent, and compact geometry.',
      fontFamily: 'Geist, system-ui',
      headingFont: 'Geist, system-ui',
      headingWeight: 600,
      bodySize: 16,
      radius: 12,
      letterSpacing: -0.4,
      lineHeight: 1.4,
      gap: 20,
      colors: { bg: '#070B14', surface: '#101828', text: '#E6F1FF', muted: '#8BA3C7', accent: '#38BDF8' },
      shadow: { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(56,189,248,0.25)' },
    },
    playful: {
      id: 'playful',
      label: 'Playful',
      summary: 'Round corners, bright ground, and friendly type.',
      fontFamily: 'Geist, system-ui',
      headingFont: 'Fraunces, Georgia, serif',
      headingWeight: 600,
      bodySize: 18,
      radius: 24,
      letterSpacing: 0,
      lineHeight: 1.4,
      gap: 20,
      colors: { bg: '#FFF7ED', surface: '#FFFFFF', text: '#1E1B4B', muted: '#6D28D9', accent: '#F97316' },
      shadow: { x: 0, y: 8, blur: 0, spread: 0, color: 'rgba(30,27,75,0.12)' },
    },
  };

  /** Compute hex lum. */
  function hexLum(hex) {
    const m = String(hex || '').trim().match(/^#([0-9a-f]{6})$/i);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  /** Compute as hex. Returns fallback. */
  function asHex(value, fallback) {
    const s = String(value || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s;
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    }
    return fallback;
  }

  /** Compute ink on. Returns the value selected by the condition. */
  function inkOn(hex) {
    const lum = hexLum(hex);
    return lum != null && lum > 0.62 ? '#111827' : '#F7F4EF';
  }

  /** Normalize palette. Returns p. */
  function normalizePalette(palette) {
    const p = {
      bg: asHex(palette && palette.bg, '#0C0C0D'),
      surface: asHex(palette && palette.surface, '#161618'),
      text: asHex(palette && palette.text, '#F7F4EF'),
      muted: asHex(palette && palette.muted, '#A39E96'),
      primary: asHex(palette && palette.primary, '#C6A15B'),
    };
    p.text = inkOn(p.bg);
    p.muted = p.text === '#111827' ? '#4B5563' : '#C4BFB6';
    const bgL = hexLum(p.bg);
    const surfaceL = hexLum(p.surface);
    if (surfaceL == null || Math.abs(surfaceL - bgL) < 0.06) {
      p.surface = p.text === '#111827'
        ? (bgL > 0.93 ? '#E7E5E4' : '#FFFFFF')
        : (bgL < 0.08 ? '#242428' : '#161618');
    }
    if (Math.abs((hexLum(p.primary) || 0) - bgL) < 0.05) {
      p.primary = p.text === '#111827' ? '#1D4ED8' : '#C6A15B';
    }
    return p;
  }
  /** Clamp n and lo and hi. Returns the result of Math.min. */
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
  /** Compute round4. */
  function round4(n) { return Math.round((+n || 0) / 4) * 4; }
  /** Compute num. Returns the value selected by the condition. */
  function num(v, fallback) { const n = Number(v); return Number.isFinite(n) ? n : fallback; }

  /** Compute canvas box. Returns an object containing width, height. */
  function canvasBox() {
    let width = 1440;
    let height = 900;
    try {
      if (typeof State !== 'undefined' && State.get) {
        width = State.get('frameWidth') || width;
        height = State.get('frameHeight') || height;
        const active = State.get('activeBreakpointId');
        const saved = State.get('desktopFrameSize');
        if (active && active !== 'desktop') {
          width = (saved && saved.width) || 1440;
          height = (saved && saved.height) || 900;
        }
      }
    } catch (_) {}
    return { width: width, height: height };
  }

  /** Compute live elements. Returns an array. */
  function liveElements() {
    try {
      if (typeof State !== 'undefined' && State.peekElements) return Object.values(State.peekElements()).filter(Boolean);
    } catch (_) {}
    return [];
  }

  /** Compute selected ids. Returns an array. */
  function selectedIds() {
    try {
      if (typeof State !== 'undefined' && State.getSelectedIds) return State.getSelectedIds();
    } catch (_) {}
    return [];
  }

  /** Compute context. Returns an object containing kind, title, kicker, width, height, elements. */
  function context() {
    const box = canvasBox();
    const all = liveElements();
    const ids = selectedIds();
    const selected = ids.map(/** Find the supplied value. */ function (id) {
      return all.find(/** Match el.id to id. */ function (el) { return el.id === id; });
    }).filter(Boolean);
    let kind = 'page';
    let title = 'Design with AI';
    let kicker = 'Nothing selected';
    if (selected.length > 1) {
      kind = 'multi';
      title = 'Arrange';
      kicker = selected.length + ' elements selected';
    } else if (selected.length === 1) {
      const el = selected[0];
      if (el.type === 'image' || el.imageSrc || el.src) {
        kind = 'image';
        title = 'Improve image';
        kicker = 'Image selected';
      } else if (el.type === 'text') {
        kind = 'text';
        title = 'Fix typography';
        kicker = (el.fontSize || 0) >= 24 ? 'Heading selected' : 'Text selected';
      } else {
        kind = 'section';
        title = 'Redesign section';
        kicker = (el.label || 'Section') + ' selected';
      }
    }
    return {
      kind: kind,
      title: title,
      kicker: kicker,
      width: box.width,
      height: box.height,
      elements: all,
      selected: selected.length ? selected : [],
      scope: selected.length ? sectionMembers(selected, all) : all,
    };
  }

  /** Compute actions for. Returns page actions. */
  function actionsFor(ctx) {
    const review = [
      { id: 'review', label: 'Review design' },
      { id: 'consistency', label: 'Check consistency' },
    ];
    const improve = [
      { id: 'improve', label: 'Surprise Me' },
    ];
    if (ctx.kind === 'image') {
      return [
        { id: 'image', label: 'Balance the hero' },
        { id: 'frame-image', label: 'Frame with the card' },
        { id: 'redesign', label: 'Three variations' },
      ].concat(improve).concat(review);
    }
    if (ctx.kind === 'text') {
      return [
        { id: 'typography', label: 'Fix typography' },
        { id: 'redesign', label: 'Three variations' },
        { id: 'make-like', label: 'Make it like…' },
      ].concat(improve).concat(review);
    }
    if (ctx.kind === 'multi') {
      return [
        { id: 'arrange', label: 'Arrange' },
        { id: 'hierarchy', label: 'Better hierarchy' },
        { id: 'improve', label: 'Surprise Me' },
        { id: 'motion', label: 'Add scroll motion' },
        { id: 'redesign', label: 'Three variations' },
        { id: 'mobile', label: 'Make it work on mobile' },
      ].concat(review);
    }
    if (ctx.kind === 'section') {
      return [
        { id: 'redesign', label: 'Redesign section' },
        { id: 'hierarchy', label: 'Better hierarchy' },
        { id: 'improve', label: 'Surprise Me' },
        { id: 'motion', label: 'Add scroll motion' },
        { id: 'mobile', label: 'Make it work on mobile' },
        { id: 'make-like', label: 'Make it like…' },
      ].concat(review);
    }
    const pageActions = [
      { id: 'generate', label: 'Design with AI' },
      { id: 'style', label: 'Style system' },
      { id: 'make-like', label: 'Make it like…' },
      { id: 'motion', label: 'Add scroll motion' },
      { id: 'add-page', label: 'Add a page' },
      { id: 'screenshot', label: 'From screenshot' },
      { id: 'mobile', label: 'Make it work on mobile' },
    ].concat(review);
    if (ctx.elements && ctx.elements.length) {
      return [{ id: 'improve', label: 'Surprise Me' }].concat(pageActions);
    }
    return pageActions;
  }

  /** Compute wants swap image. */
  function wantsSwapImage(text) {
    const t = String(text || '').toLowerCase();
    if (!/\b(picture|pictures|photo|photos|image|images|pic|pics)\b/.test(t)) return false;
    // "try another picture", "change the photo", "swap image", "new hero image"
    return /\b(another|different|new|other|swap|replace|change|try|next|fresh)\b/.test(t) ||
      /\b(change|replace|swap|update)\s+(the\s+)?(picture|photo|image|pic)\b/.test(t);
  }

  /** Compute infer. */
  function infer(text, ctx) {
    const t = String(text || '').toLowerCase().trim();
    const hasCanvas = !!(ctx && ctx.elements && ctx.elements.length);
    if (!t) return 'ask';
    // Conversation takes precedence over the selected layer and design keywords.
    if (/^(hi|hello|hey|hiya|good (morning|afternoon|evening)|thanks|thank you|ok|okay|great|nice)[.!?,\s]*$/.test(t)) return 'ask';
    if (/^(why|what|how|when|who|where|which)\b|^(can|could|would) you (please )?(explain|tell|remember|describe|help me understand)\b|^(do you|did you|are you|is this|does this|tell me|explain)\b/.test(t)) return 'ask';
    if (/^(i (like|love|think|prefer|said|asked|meant)|that (looks|is)|looks (good|great))\b/.test(t)) return 'ask';
    if (/screenshot/.test(t)) return 'screenshot';
    if (/^(?:please\s+)?(?:create a |give me a )?(?:different design|another design|try another|try a different design)[.!\s]*$/.test(t)) return 'generate';
    if (wantsSwapImage(t)) return 'swap-image';
    if (wantsAddPage(t, ctx)) return 'add-page';
    // Taste / critique prompts: restyle the live canvas; empty page → generate; empty selection → recipe.
    if (wantsImprove(t) || wantsSurprise(t)) {
      if (hasCanvas) return 'improve';
      if (!ctx || ctx.kind === 'page') return 'generate';
      return 'make-like';
    }
    if (isFreshCreate(t)) return 'generate';
    if (wantsMotion(t)) return 'motion';
    if (!/redesign|variation|review|consisten/.test(t) && isEditRequest(t, ctx && ctx.kind)) return 'edit';
    if (/mobile|on my phone|small screen/.test(t)) return 'mobile';
    if (/consistenc|inconsist/.test(t)) return 'consistency';
    if (/review|critic|score/.test(t)) return 'review';
    if (/typograph|line height|letter spacing|too wide/.test(t)) return 'typography';
    if (/arrange|product section/.test(t)) return 'arrange';
    if (/hierarchy/.test(t)) return hasCanvas ? 'improve' : 'hierarchy';
    if (/style system|design system/.test(t)) return 'style';
    if (/make it (feel|look) like|(feel|look) like\b.{0,40}\b(apple|editorial|futuristic|playful|finance)\b|\b(editorial|futuristic|playful)\s+(brand|look|style|feel)\b/.test(t)) {
      return hasCanvas ? 'improve' : 'make-like';
    }
    if (/premium|redesign|variation/.test(t)) return 'redesign';
    if (/create|landing|build|generate|design a|page for|website|pages\b|log ?-?in|sign ?-?(in|up)|contact page/.test(t)) return 'generate';
    const instruction = /^(please\s+)?(?:(?:now|also|and|then)\s+)*(add|remove|change|update|replace|move|resize|make|set|use|keep|delete|adjust|try|turn|fix|improve|polish)\b/.test(t);
    if (ctx && ctx.kind === 'image' && instruction) return 'image';
    if (ctx && ctx.kind === 'text' && /\b(fix|improve|better|clean ?up|polish)\b/.test(t)) return 'typography';
    if (ctx && ctx.kind !== 'page' && instruction) return 'edit';
    if ((hasCanvas || (ctx && ctx.followUp)) && instruction && !isFreshCreate(t)) {
      // Vague follow-ups on a live canvas → diagnose, don't ask "what should change?"
      if (hasCanvas && /\b(better|improve|polish|fix|wrong|off|meh|ugly|boring)\b/.test(t)) return 'improve';
      return 'edit';
    }
    return 'ask';
  }

  /** Compute content bottom. Returns bottom. */
  function contentBottom(elements) {
    let bottom = 0;
    (elements || []).forEach(/** Update bottom from the current entry. */ function (el) {
      bottom = Math.max(bottom, (el.y || 0) + (el.height || 0));
    });
    return bottom;
  }

  /** Compute shift below. Returns the result of map. */
  function shiftBelow(elements, bottom, bpBottoms) {
    /** Compute gap after. Returns the value selected by the condition. */
    function gapAfter(b) { return b > 24 ? round4(b + 48) : 0; }
    const offset = gapAfter(bottom);
    const bpOffsets = {};
    Object.keys(bpBottoms || {}).forEach(/** Update bpOffsets.bp from Object.keys. */ function (bp) { bpOffsets[bp] = gapAfter(bpBottoms[bp]); });
    return (elements || []).map(/** Reuse next. */ function (el) {
      const next = Object.assign({}, el);
      next.y = (el.height || 0) < 4 ? Math.round((el.y || 0) + offset) : round4((el.y || 0) + offset);
      if (el.responsive) {
        next.responsive = {};
        Object.keys(el.responsive).forEach(/** Update o.y, next.responsive.bp from Object.keys. */ function (bp) {
          const o = Object.assign({}, el.responsive[bp]);
          const bpOffset = bp in bpOffsets ? bpOffsets[bp] : offset;
          o.y = (o.y != null ? o.y : (el.y || 0)) + bpOffset;
          next.responsive[bp] = o;
        });
      }
      return next;
    });
  }

  /** Check whether heading. */
  function isHeading(el) {
    if (!el || el.type !== 'text') return false;
    return (el.fontSize || 0) >= 24;
  }

  /** Check whether label. */
  function isLabel(el) {
    return !!(el && el.type === 'text' && (el.fontSize || 16) <= 18 && String(el.text || '').length <= 36 && (el.fontWeight || 400) >= 600);
  }

  /** Check whether button. */
  function isButton(el) {
    if (!el || (el.type !== 'rect' && el.type !== 'frame')) return false;
    const h = el.height || 0;
    const w = el.width || 0;
    return h >= 32 && h <= 64 && w >= 72 && w <= 320;
  }

  /** Check whether image. */
  function isImage(el) {
    return !!(el && (el.type === 'image' || el.imageSrc || el.src));
  }

  /** Compute bounds. Returns an object containing x, y, width, height. */
  function bounds(elements) {
    let x = Infinity, y = Infinity, r = -Infinity, b = -Infinity;
    elements.forEach(/** Update x, y, r from elements. */ function (el) {
      x = Math.min(x, el.x || 0);
      y = Math.min(y, el.y || 0);
      r = Math.max(r, (el.x || 0) + (el.width || 0));
      b = Math.max(b, (el.y || 0) + (el.height || 0));
    });
    if (!elements.length) return { x: 0, y: 0, width: 0, height: 0 };
    return { x: x, y: y, width: r - x, height: b - y };
  }

  /** Check whether. */
  function contains(outer, inner) {
    const pad = 8;
    return (inner.x || 0) >= (outer.x || 0) - pad &&
      (inner.y || 0) >= (outer.y || 0) - pad &&
      (inner.x || 0) + (inner.width || 0) <= (outer.x || 0) + (outer.width || 0) + pad &&
      (inner.y || 0) + (inner.height || 0) <= (outer.y || 0) + (outer.height || 0) + pad;
  }

  /** Compute section members. Returns the value selected by the condition. */
  function sectionMembers(selected, all) {
    if (selected.length !== 1) return selected.slice();
    const root = selected[0];
    if (root.type === 'text' || isImage(root)) return selected.slice();
    const inside = all.filter(/** Exclude matching el.id and root.id and check whether. */ function (el) { return el.id !== root.id && contains(root, el); });
    return inside.length ? [root].concat(inside) : selected.slice();
  }

  /** Compute nearest. Returns best. */
  function nearest(n, steps) {
    let best = steps[0];
    let dist = Infinity;
    steps.forEach(/** Update dist, best from steps. */ function (s) {
      const d = Math.abs(s - n);
      if (d < dist) { dist = d; best = s; }
    });
    return best;
  }

  /** Compute uniq. Returns out. */
  function uniq(list) {
    const out = [];
    list.forEach(/** Apply out.indexOf to this entry. */ function (v) { if (out.indexOf(v) === -1) out.push(v); });
    return out;
  }

  /** Compute audit. Returns an object containing radii, colors, headingSizes, buttonStyles, spacingValues, issues. */
  function audit(elements) {
    const radii = uniq(elements.map(/** Complete elements.map. */ function (el) { return el.borderRadius || 0; }).filter(/** Check n against 0. */ function (n) { return n > 0; }));
    const colors = uniq(elements.map(/** Convert to lower case or build the formatted text. */ function (el) { return (el.fill && el.fill !== 'transparent') ? String(el.fill).toLowerCase() : ''; }).filter(Boolean));
    const headingSizes = uniq(elements.filter(isHeading).map(/** Complete elements.filter.map. */ function (el) { return el.fontSize || 16; }));
    const buttons = elements.filter(isButton);
    const buttonStyles = uniq(buttons.map(/** Complete buttons.map. */ function (el) { return (el.fill || '') + '/' + (el.borderRadius || 0); }));
    const spacingValues = uniq(elements.map(/** Complete elements.map. */ function (el) { return (el.x || 0) % 8; }).filter(/** Exclude n against 0. */ function (n) { return n !== 0; }));
    const issues = [];
    if (buttonStyles.length > 2) issues.push({ title: buttonStyles.length + ' different button styles', detail: 'Buttons use different fills and corner radiuses.' });
    if (radii.length > 3) issues.push({ title: radii.length + ' different border radiuses', detail: 'Corners jump between ' + radii.join(', ') + '.' });
    if (headingSizes.length > 3) issues.push({ title: headingSizes.length + ' inconsistent heading sizes', detail: 'Headings use ' + headingSizes.join(', ') + 'px.' });
    if (spacingValues.length > 4) issues.push({ title: 'Spacing is off the grid', detail: 'Several elements sit off an 8px rhythm.' });
    if (colors.length > 8) issues.push({ title: colors.length + ' different colors', detail: 'The page is mixing more fills than a single palette needs.' });
    return { radii: radii, colors: colors, headingSizes: headingSizes, buttonStyles: buttonStyles, spacingValues: spacingValues, issues: issues };
  }

  /** Compute score list. Returns an object containing hierarchy, spacing, typography, consistency, composition, mobile. */
  function scoreList(elements) {
    if (!elements.length) {
      return { hierarchy: 0, spacing: 0, typography: 0, consistency: 0, composition: 0, mobile: 0 };
    }
    const found = audit(elements);
    const texts = elements.filter(/** Check el.type against text. */ function (el) { return el.type === 'text'; });
    const sizes = texts.map(/** Complete texts.map. */ function (el) { return el.fontSize || 14; });
    const maxS = sizes.length ? Math.max.apply(null, sizes) : 16;
    const minS = sizes.length ? Math.min.apply(null, sizes) : 16;
    const offGrid = elements.filter(/** Complete elements.filter. */ function (el) { return ((el.x || 0) % 4) || ((el.y || 0) % 4); }).length;
    const wideHeads = texts.filter(/** Complete texts.filter. */ function (el) { return (el.fontSize || 0) >= 28 && (el.width || 0) > 680; }).length;
    const tiny = texts.filter(/** Complete texts.filter. */ function (el) { return (el.fontSize || 14) < 14; }).length;
    const hasMobile = elements.some(/** Select el.responsive and select el.responsive.mobile. */ function (el) { return el.responsive && el.responsive.mobile; });
    const wide = elements.filter(/** Complete elements.filter. */ function (el) { return (el.x || 0) + (el.width || 0) > 480; }).length;
    /** Compute one. */
    function one(n) { return Math.round(clamp(n, 0, 10) * 10) / 10; }
    return {
      hierarchy: one(texts.length < 2 ? 7 : 4 + Math.min(5, (maxS / Math.max(minS, 1)) * 1.4)),
      spacing: one(10 - (offGrid / Math.max(elements.length, 1)) * 6 - Math.max(0, found.spacingValues.length - 2) * 0.4),
      typography: one(9 - tiny * 1.1 - wideHeads * 1.4),
      consistency: one(10 - Math.max(0, found.radii.length - 3) * 0.8 - Math.max(0, found.buttonStyles.length - 1) * 1.1 - Math.max(0, found.headingSizes.length - 3) * 0.7 - Math.max(0, found.colors.length - 6) * 0.25),
      composition: one(8 - (elements.length > 4 && maxS < 28 ? 1.5 : 0)),
      mobile: one(hasMobile ? 8.4 : 7.2 - Math.min(3, wide * 0.08)),
    };
  }

  /** Compute consistency patches. Returns an object containing patches, changes. */
  function consistencyPatches(elements) {
    const patches = [];
    const changes = [];
    elements.forEach(/** Update props.borderRadius, props.fontSize from elements. */ function (el) {
      const props = {};
      if (el.borderRadius) {
        const next = nearest(el.borderRadius, RADIUS_STEPS);
        if (next !== el.borderRadius) props.borderRadius = next;
      }
      if (el.type === 'text' && el.fontSize) {
        const next = nearest(el.fontSize, TYPE_STEPS);
        if (next !== el.fontSize) props.fontSize = next;
      }
      ['x', 'y', 'width', 'height'].forEach(/** Update props.key from the current entry. */ function (key) {
        if (el[key] == null) return;
        const next = round4(el[key]);
        if (next !== el[key] && Math.abs(next - el[key]) <= 3) props[key] = next;
      });
      if (Object.keys(props).length) patches.push({ id: el.id, props: props });
    });
    if (patches.length) changes.push('Snapped corners, type sizes, and positions onto one scale.');
    return { patches: patches, changes: changes };
  }

  /** Compute spread. Returns a derived array. */
  function spread(elements, gap) {
    const sorted = elements.filter(/** Complete elements.filter. */ function (el) { return el.type !== 'frame' || (el.height || 0) < 400; })
      .slice()
      .sort(/** Complete elements.filter.slice.sort. */ function (a, b) { return (a.y || 0) - (b.y || 0) || (a.x || 0) - (b.x || 0); });
    if (sorted.length < 2) return [];
    let y = sorted[0].y || 0;
    return sorted.map(/** Reuse patch. */ function (el) {
      const patch = { id: el.id, props: { y: round4(y) } };
      y += (el.height || 40) + gap;
      return patch;
    });
  }

  /** Compute style patch. Returns props. */
  function stylePatch(el, recipe) {
    const c = recipe.colors;
    const props = {};
    if (el.type === 'text') {
      if (isHeading(el)) {
        props.fontFamily = recipe.headingFont;
        props.fontWeight = recipe.headingWeight;
        props.letterSpacing = recipe.letterSpacing;
        props.lineHeight = recipe.id === 'bold' ? 1.15 : 1.2;
        props.textColor = c.text;
        if ((el.fontSize || 16) < 32) props.fontSize = 40;
        return props;
      }
      if (isLabel(el)) {
        props.fontFamily = recipe.fontFamily;
        props.fontWeight = 600;
        props.textColor = c.bg;
        return props;
      }
      props.fontFamily = recipe.fontFamily;
      props.fontSize = recipe.bodySize;
      props.fontWeight = 400;
      props.lineHeight = recipe.lineHeight;
      props.textColor = c.muted;
      return props;
    }
    if (isButton(el)) {
      props.fill = c.accent;
      props.borderRadius = recipe.radius;
      props.borderWidth = 0;
      return props;
    }
    if (isImage(el)) {
      props.borderRadius = recipe.radius;
      return props;
    }
    // Never recolor photo/video placeholders — they become empty slabs and block src binding.
    if (/image|photo|media|video/i.test(String(el.label || ''))) {
      props.borderRadius = recipe.radius;
      return props;
    }
    if (el.type === 'frame' || el.type === 'rect') {
      const large = (el.width || 0) >= 480;
      props.fill = large ? c.bg : c.surface;
      props.borderRadius = large ? 0 : recipe.radius;
      props.shadow = recipe.shadow;
      if (!large) props.borderColor = 'transparent';
    }
    return props;
  }

  /** Compute variation from. Returns an object containing id, label, summary, patches. */
  function variationFrom(elements, recipe) {
    const byId = {};
    elements.forEach(/** Update byId from elements. */ function (el) {
      const props = stylePatch(el, recipe);
      if (Object.keys(props).length) byId[el.id] = props;
    });
    const patches = Object.keys(byId).map(/** Build a result with id, props. */ function (id) { return { id: id, props: byId[id] }; });
    if (elements.length >= 2 && elements.length <= 8) {
      spread(elements, recipe.gap).forEach(/** Update existing.props from spread. */ function (p) {
        const existing = patches.find(/** Match item.id to p.id. */ function (item) { return item.id === p.id; });
        if (existing) existing.props = Object.assign(existing.props, p.props);
        else patches.push(p);
      });
    }
    return {
      id: recipe.id,
      label: recipe.label,
      summary: recipe.summary,
      patches: patches,
    };
  }

  /** Compute recipe for prompt. */
  function recipeForPrompt(prompt) {
    const mood = moodFromPrompt(prompt);
    if (mood && mood.recipe && RECIPES[mood.recipe]) return RECIPES[mood.recipe];
    const t = String(prompt || '').toLowerCase();
    if (/editorial|magazine|newspaper/.test(t)) return RECIPES.editorial;
    if (/futur|finance|fintech/.test(t)) return RECIPES.futuristic;
    if (/playful|children|kids/.test(t)) return RECIPES.playful;
    if (/apple|minimal|quiet|tech/.test(t)) return RECIPES.minimal;
    if (/bold|loud/.test(t)) return RECIPES.bold;
    if (/luxury|premium|watch|fashion/.test(t)) return RECIPES.luxury;
    return null;
  }

  /**
   * Weird / taste prompts → a controlled design direction.
   * Used by Improve, Surprise Me, Make it like, and generate palette bias.
   */
  function moodFromPrompt(prompt) {
    const t = String(prompt || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!t) return null;
    const base = /** Compute base. Returns a merged object. */ function (id, label, summary, extras) {
      return Object.assign({
        id: id,
        label: label,
        summary: summary,
        recipe: 'minimal',
        preserveBrand: true,
        preserveCopy: true,
        noGold: /\bwithout (using )?gold\b|\bno gold\b/.test(t),
        noGradients: /\bwithout gradients?\b|\bno gradients?\b/.test(t),
        noAnimation: /\bwithout (any )?animat|\bdon'?t use animat|\bno animat/.test(t),
        breathe: false,
        hierarchy: false,
        ctaPop: false,
        lighterType: false,
        roundHeavy: false,
        newer: false,
        expensive: false,
      }, extras || {});
    };

    if (/surprise me|i don'?t know what i want|significantly better/.test(t)) {
      return base('surprise', 'Surprise Me', 'Controlled upgrades from what is actually weak on the canvas.', {
        recipe: 'minimal', breathe: true, hierarchy: true, ctaPop: true, surprise: true,
      });
    }
    if (/don'?t know what'?s wrong|look better|make (it|this|the (page|site|website)) better|polish (it|this)|improve (it|this|the design)/.test(t) &&
        !/\b(create|build|generate)\b/.test(t)) {
      return base('diagnose', 'Improve', 'Inspect the canvas, name the problems, then fix them.', {
        recipe: 'minimal', breathe: true, hierarchy: true, ctaPop: true, diagnose: true,
      });
    }
    if (/too crowded|feel crowded|cramped|dense|packed|without removing/.test(t)) {
      return base('breathe', 'Breathing room', 'Open the spacing without deleting any content.', {
        recipe: 'minimal', breathe: true, preserveCopy: true,
      });
    }
    if (/eyes don'?t know|where to go|fix the hierarchy|better hierarchy|weak hierarchy/.test(t)) {
      return base('hierarchy', 'Hierarchy', 'One clear reading path: headline, then body, then action.', {
        recipe: 'minimal', hierarchy: true, ctaPop: true,
      });
    }
    if (/10 years newer|feel newer|more modern|years newer/.test(t)) {
      return base('newer', 'Newer', 'Same words, contemporary type and chrome.', {
        recipe: 'futuristic', newer: true, preserveCopy: true,
      });
    }
    if (/don'?t redesign|more expensive|feel expensive|look expensive|without using gold|feel like a luxury hotel/.test(t)) {
      return base('expensive', 'Expensive', 'Restraint, air, and type — not gold paint.', {
        recipe: 'luxury', expensive: true, noGold: true, breathe: true, hierarchy: true,
      });
    }
    if (/don'?t change the brand|keep the brand|without changing the brand/.test(t)) {
      return base('brand-safe', 'Polish', 'Improve the system; leave the brand wordmark alone.', {
        recipe: 'minimal', preserveBrand: true, hierarchy: true, breathe: true,
      });
    }
    if (/personality|not childish|professional but boring|boring/.test(t) && /pricing|saas|website|page|it|this/.test(t)) {
      return base('personality', 'Personality', 'Sharper voice in type and accent — still adult.', {
        recipe: 'editorial', hierarchy: true, ctaPop: true,
      });
    }
    if (/cta|call to action|button/.test(t) && /noticeable|notice|stand out|pop|without making it bigger|without (making it )?bigger/.test(t)) {
      return base('cta', 'CTA focus', 'Contrast and isolation — not a larger button.', {
        recipe: 'bold', ctaPop: true,
      });
    }
    if (/feel lighter|look lighter|lighter without|without changing the background/.test(t)) {
      return base('lighter', 'Lighter feel', 'Weight and measure change; the ground stays.', {
        recipe: 'minimal', lighterType: true, breathe: true, lockBackground: true,
      });
    }
    if (/2045|2090|futuristic without|futuristic|operating system|mars|spaceship|alien/.test(t)) {
      return base('future', 'Future interface', 'Technical, sparse, high-contrast chrome.', {
        recipe: 'futuristic', newer: true, hierarchy: true,
        colors: { bg: '#070B14', surface: '#0F172A', text: '#E6F1FF', muted: '#7A93B5', accent: '#5EEAD4' },
      });
    }
    if (/apple and nasa|apple.*nasa|nasa.*apple/.test(t)) {
      return base('apple-nasa', 'Apple × NASA', 'Quiet product UI with one engineering blue.', {
        recipe: 'minimal', breathe: true, hierarchy: true,
        colors: { bg: '#F5F5F7', surface: '#FFFFFF', text: '#1D1D1F', muted: '#6E6E73', accent: '#0B3D91' },
      });
    }
    if (/\bquiet\b|whisper|calm|hush/.test(t)) {
      return base('quiet', 'Quiet', 'Less chrome, more air, softer accents.', {
        recipe: 'minimal', breathe: true, lighterType: true,
      });
    }
    if (/\bintelligent\b|smart|cerebral|considered/.test(t)) {
      return base('intelligent', 'Intelligent', 'Narrow measure, precise type, restrained accent.', {
        recipe: 'minimal', hierarchy: true, breathe: true,
        colors: { bg: '#F8F7F4', surface: '#FFFFFF', text: '#111827', muted: '#6B7280', accent: '#111827' },
      });
    }
    if (/secret laboratory|laboratory|lab\b/.test(t)) {
      return base('lab', 'Secret lab', 'Dark instrument panel with a single signal color.', {
        recipe: 'futuristic',
        colors: { bg: '#0B1410', surface: '#132018', text: '#E7F6EC', muted: '#7FA08A', accent: '#3DFF9A' },
      });
    }
    if (/hates rectangles|no rectangles|hate rectangles/.test(t)) {
      return base('round', 'Anti-rectangle', 'Soft geometry everywhere rectangles used to be.', {
        recipe: 'playful', roundHeavy: true,
        colors: { bg: '#0F0F12', surface: '#1C1C22', text: '#F4F4F5', muted: '#A1A1AA', accent: '#F472B6' },
      });
    }
    if (/billionaire|personal notebook|notebook/.test(t)) {
      return base('notebook', 'Private notebook', 'Paper field, ink type, sparse structure.', {
        recipe: 'editorial', breathe: true,
        colors: { bg: '#F3EFE6', surface: '#FFFDF8', text: '#1C1917', muted: '#78716C', accent: '#1C1917' },
      });
    }
    if (/slightly illegal|illegal|conspiracy|knows something|secret\b/.test(t)) {
      return base('illicit', 'Off-record', 'Sparse, sharp, one warning accent.', {
        recipe: 'bold', hierarchy: true,
        colors: { bg: '#0A0A0A', surface: '#141414', text: '#F5F5F5', muted: '#737373', accent: '#CCFF00' },
      });
    }
    if (/newspaper/.test(t)) {
      return base('news2090', 'Paper from 2090', 'Broadsheet type on a cool field.', {
        recipe: 'editorial', hierarchy: true,
        colors: { bg: '#E8EEF5', surface: '#F7FAFC', text: '#0B1220', muted: '#475569', accent: '#0EA5E9' },
      });
    }
    if (/spotify/.test(t)) {
      return base('not-spotify', 'Dark product energy', 'Night UI with a lime signal — not their green.', {
        recipe: 'bold',
        colors: { bg: '#0A0A0A', surface: '#18181B', text: '#FAFAFA', muted: '#A1A1AA', accent: '#B8F26C' },
      });
    }
    if (/\bmoney\b|look like money|10 million users|million users/.test(t)) {
      return base('traction', 'Traction', 'Confident type and a decisive action color.', {
        recipe: 'bold', hierarchy: true, ctaPop: true,
        colors: { bg: '#071510', surface: '#0F241C', text: '#ECFDF5', muted: '#6EE7B7', accent: '#34D399' },
      });
    }
    if (/\$20|only have|cheap|budget/.test(t) && /expensive|look|feel/.test(t)) {
      return base('budget-luxury', 'Expensive on a budget', 'Hierarchy and whitespace only — no new assets.', {
        recipe: 'minimal', expensive: true, noGold: true, breathe: true, hierarchy: true,
      });
    }
    if (/people who don'?t like websites|hate websites/.test(t)) {
      return base('anti-web', 'Anti-website', 'Fewer boxes, clearer words, one action.', {
        recipe: 'minimal', breathe: true, hierarchy: true, ctaPop: true, roundHeavy: true,
      });
    }
    if (/company that doesn'?t exist|does not exist yet|not exist yet/.test(t)) {
      return base('unborn', 'Not-yet company', 'Speculative product UI — calm and unfinished-on-purpose.', {
        recipe: 'futuristic', breathe: true,
        colors: { bg: '#0C0E12', surface: '#151922', text: '#F1F5F9', muted: '#94A3B8', accent: '#A78BFA' },
      });
    }
    if (/moving.*without|without.*animat|feel like it'?s moving/.test(t)) {
      return base('still-motion', 'Motion without motion', 'Diagonal energy from scale and crop — no timeline.', {
        recipe: 'bold', hierarchy: true, noAnimation: true,
      });
    }
    if (/software/.test(t) && /hotel|luxury/.test(t)) {
      return base('soft-hotel', 'Hotel for software', 'Quiet hospitality chrome for a product.', {
        recipe: 'luxury', expensive: true, noGold: true, breathe: true,
        colors: { bg: '#141210', surface: '#1E1B18', text: '#F5F0E8', muted: '#A8A29E', accent: '#E7E5E4' },
      });
    }
    return null;
  }

  /** Compute wants improve. */
  function wantsImprove(text) {
    return !!moodFromPrompt(text);
  }

  /** Compute wants surprise. Returns the result of test. */
  function wantsSurprise(text) {
    const t = String(text || '').toLowerCase();
    return /surprise me|i don'?t know what i want|significantly better|don'?t know what'?s wrong/.test(t);
  }

  /** Concrete canvas problems — not generic “needs polish”. */
  function diagnoseDesign(elements) {
    const list = (elements || []).filter(Boolean);
    const issues = [];
    if (!list.length) {
      return [{ id: 'empty', title: 'The canvas is empty', detail: 'There is nothing to improve yet — start from a brief or paste a screenshot.' }];
    }
    const texts = list.filter(/** Check el.type against text. */ function (el) { return el.type === 'text'; });
    const headings = texts.filter(isHeading).slice().sort(/** Complete texts.filter.slice.sort. */ function (a, b) { return (b.fontSize || 0) - (a.fontSize || 0); });
    const hero = headings[0] || null;
    const bodies = texts.filter(/** Exclude is heading. */ function (el) { return !isHeading(el); });
    const avgBody = bodies.length
      ? bodies.reduce(/** Accumulate the next diagnose design result. */ function (s, el) { return s + (el.fontSize || 14); }, 0) / bodies.length
      : 16;
    const nav = texts.filter(/** Complete texts.filter; run test and String. */ function (el) {
      return /^nav/i.test(String(el.label || '')) || ((el.y || 0) < 120 && (el.fontSize || 16) <= 18 && String(el.text || '').length < 28);
    });
    const buttons = list.filter(isButton);
    const cta = buttons.sort(/** Complete buttons.sort. */ function (a, b) { return (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0); })[0] || null;
    const images = list.filter(isImage);

    if (hero && (hero.fontSize || 0) < Math.max(40, avgBody * 2.4)) {
      issues.push({
        id: 'hierarchy',
        title: 'The hero has weak hierarchy',
        detail: 'The headline is only ' + (hero.fontSize || 0) + 'px — it does not outrank the surrounding copy.',
        elementId: hero.id,
      });
    }
    if (hero && nav.length) {
      const loudNav = nav.filter(/** Complete nav.filter. */ function (el) {
        return (el.fontSize || 14) >= Math.max(16, (hero.fontSize || 48) * 0.28) && (el.fontWeight || 400) >= 600;
      });
      if (loudNav.length >= 2) {
        issues.push({
          id: 'nav-compete',
          title: 'The navigation is competing with the headline',
          detail: 'Nav links are heavy enough to pull the eye before the hero finishes its job.',
          elementId: loudNav[0].id,
        });
      }
    }
    if (cta) {
      const nearby = list.filter(/** Check math.abs against 160. */ function (el) {
        if (el.id === cta.id) return false;
        const cy = (cta.y || 0) + (cta.height || 0) / 2;
        const ey = (el.y || 0) + (el.height || 0) / 2;
        return Math.abs(cy - ey) < 160;
      });
      const ctaFill = String(cta.fill || '').toLowerCase();
      const rival = nearby.filter(/** Select el.fill and match string.to lower case to cta fill and check whether button. */ function (el) {
        return el.fill && String(el.fill).toLowerCase() === ctaFill && isButton(el);
      });
      let lowContrast = false;
      (/** Initialize the local diagnoseDesign subtask immediately. */ function () {
        const bg = list.find(/** Check el.type against frame or check el.type against rect and check whether. */ function (el) {
          return (el.type === 'frame' || el.type === 'rect') && contains(el, cta);
        });
        if (!bg || !ctaFill) return;
        const a = hexLum(asHex(ctaFill, '#000000'));
        const b = hexLum(asHex(bg.fill, '#ffffff'));
        if (a == null || b == null) return;
        lowContrast = Math.abs(a - b) < 0.22;
      })();
      if (rival.length || lowContrast || buttons.length > 4) {
        issues.push({
          id: 'cta-lost',
          title: 'The CTA is visually lost',
          detail: lowContrast
            ? 'The action button sits too close in value to its background.'
            : (buttons.length > 4 ? 'Too many similar buttons dilute the primary action.' : 'Nearby controls share the same weight as the primary CTA.'),
          elementId: cta.id,
        });
      }
    } else if (hero && !buttons.length) {
      issues.push({
        id: 'cta-missing',
        title: 'There is no clear call to action',
        detail: 'The hero asks for attention but never asks for a next step.',
        elementId: hero.id,
      });
    }

    const content = list.filter(/** Complete list.filter. */ function (el) {
      return el.type !== 'frame' || (el.height || 0) < 500;
    }).slice().sort(/** Complete list.filter.slice.sort. */ function (a, b) { return (a.y || 0) - (b.y || 0); });
    let tight = 0;
    for (let i = 1; i < content.length; i++) {
      const prev = content[i - 1];
      const cur = content[i];
      const gap = (cur.y || 0) - ((prev.y || 0) + (prev.height || 0));
      if (gap >= 0 && gap < 12) tight++;
    }
    if (tight >= 3 || (list.length > 18 && tight >= 2)) {
      issues.push({
        id: 'crowded',
        title: 'The page feels too crowded',
        detail: 'Several layers sit within 12px of each other — air will help without removing content.',
      });
    }

    if (hero && (hero.width || 0) > 720 && (hero.fontSize || 0) >= 40) {
      issues.push({
        id: 'measure',
        title: 'The headline measure is too wide',
        detail: 'Long display lines slow the eye. A narrower measure strengthens hierarchy.',
        elementId: hero.id,
      });
    }

    if (images.length && hero) {
      const heroImg = images.find(/** Test the text against this pattern. */ function (el) { return /hero/i.test(String(el.label || '')); }) || images[0];
      if (heroImg && Math.abs((heroImg.y || 0) - (hero.y || 0)) < 40 && (heroImg.width || 0) > 400) {
        // not always an issue — skip unless text overlaps roughly
        const overlap = !(
          (hero.x || 0) + (hero.width || 0) < (heroImg.x || 0) ||
          (heroImg.x || 0) + (heroImg.width || 0) < (hero.x || 0)
        );
        if (overlap && (hero.fontSize || 0) < 56) {
          issues.push({
            id: 'hero-clash',
            title: 'Hero type and media are fighting',
            detail: 'Image and headline share the same band without a clear winner.',
            elementId: hero.id,
          });
        }
      }
    }

    audit(list).issues.forEach(/** Apply String to this entry. */ function (issue) {
      if (issues.length >= 5) return;
      issues.push({
        id: 'audit-' + String(issue.title || 'x').slice(0, 24),
        title: issue.title,
        detail: issue.detail || '',
      });
    });

    const scores = scoreList(list);
    if (issues.length < 2 && scores.hierarchy < 6.5) {
      issues.push({
        id: 'hierarchy-score',
        title: 'Hierarchy is soft across the page',
        detail: 'Display size and body size are too close for a confident first read.',
        elementId: hero && hero.id,
      });
    }
    if (issues.length < 2 && scores.consistency < 6.5) {
      issues.push({
        id: 'system',
        title: 'The page is mixing design systems',
        detail: 'Corners, type sizes, or button styles disagree with each other.',
      });
    }
    return issues.slice(0, 5);
  }

  /** Merge patch map. */
  function mergePatchMap(map, id, props) {
    if (!id || !props || !Object.keys(props).length) return;
    if (!map[id]) map[id] = {};
    Object.assign(map[id], props);
  }

  /** Compute breathe patches. Returns map. */
  function breathePatches(elements, minGap) {
    minGap = minGap == null ? 28 : minGap;
    const skip = {};
    (elements || []).forEach(/** Update skip from the current entry. */ function (el) {
      if (el && el.type === 'frame' && (el.height || 0) >= 500) skip[el.id] = 1;
    });
    const sorted = (elements || []).filter(/** Reuse el and select el.id and exclude skip. */ function (el) { return el && el.id && !skip[el.id]; })
      .slice()
      .sort(/** Complete filter.slice.sort. */ function (a, b) { return (a.y || 0) - (b.y || 0) || (a.x || 0) - (b.x || 0); });
    const map = {};
    let shift = 0;
    for (let i = 0; i < sorted.length; i++) {
      const el = sorted[i];
      if (i > 0) {
        const prev = sorted[i - 1];
        const prevBottom = (prev.y || 0) + (prev.height || 0) + (map[prev.id] ? (map[prev.id].y - (prev.y || 0)) : 0);
        const curY = (el.y || 0) + shift;
        const gap = curY - prevBottom;
        if (gap >= 0 && gap < minGap) shift += (minGap - gap);
      }
      if (shift > 0) mergePatchMap(map, el.id, { y: round4((el.y || 0) + shift) });
    }
    return map;
  }

  /** Compute improve design. Returns an object containing title, summary, changes, issues, patches, scores. */
  function improveDesign(elements, prompt) {
    const list = (elements || []).filter(/** Reuse el and select el.id. */ function (el) { return el && el.id; });
    const mood = moodFromPrompt(prompt) || {
      id: 'diagnose', label: 'Improve', summary: 'Fix what is weak on the canvas.',
      recipe: 'minimal', preserveBrand: true, preserveCopy: true, breathe: true, hierarchy: true, ctaPop: true, diagnose: true,
    };
    const recipe = RECIPES[mood.recipe] || RECIPES.minimal;
    const colors = Object.assign({}, recipe.colors, mood.colors || {});
    if (mood.noGold || mood.expensive) {
      // Expensive without gold: bone / steel accent, never #C6A15B family.
      if (/^#c6a15b$/i.test(colors.accent) || /gold|metal/i.test(String(prompt || ''))) {
        colors.accent = hexLum(colors.bg) != null && hexLum(colors.bg) > 0.5 ? '#111827' : '#E7E5E4';
      }
    }
    const diagnosis = diagnoseDesign(list);
    const map = {};
    const changes = [];
    const texts = list.filter(/** Check el.type against text. */ function (el) { return el.type === 'text'; });
    const headings = texts.filter(isHeading).slice().sort(/** Complete texts.filter.slice.sort. */ function (a, b) { return (b.fontSize || 0) - (a.fontSize || 0); });
    const hero = headings[0];
    const buttons = list.filter(isButton);
    const cta = buttons[0];

    /** Check whether brand el. */
    function isBrandEl(el) {
      return el && el.type === 'text' && /^brand$/i.test(String(el.label || ''));
    }

    // Always tighten consistency lightly.
    consistencyPatches(list).patches.forEach(/** Apply mergePatchMap to this entry. */ function (p) {
      mergePatchMap(map, p.id, p.props || {});
    });

    if (mood.breathe || diagnosis.some(/** Check i.id against crowded. */ function (i) { return i.id === 'crowded'; })) {
      const breathed = breathePatches(list, mood.expensive || mood.id === 'quiet' ? 36 : 28);
      Object.keys(breathed).forEach(/** Apply mergePatchMap to this entry. */ function (id) { mergePatchMap(map, id, breathed[id]); });
      if (Object.keys(breathed).length) changes.push('Opened spacing between layers without removing content.');
    }

    if (mood.hierarchy || diagnosis.some(/** Check i.id against hierarchy or check i.id against hierarchy-score or check i.id against measure or check i.id against nav-compete. */ function (i) { return i.id === 'hierarchy' || i.id === 'hierarchy-score' || i.id === 'measure' || i.id === 'nav-compete'; })) {
      if (hero && !isBrandEl(hero)) {
        const nextSize = Math.min(96, Math.max((hero.fontSize || 40) + 12, 56));
        const props = {
          fontSize: nextSize,
          fontWeight: mood.expensive ? 400 : Math.max(hero.fontWeight || 400, recipe.headingWeight || 600),
          fontFamily: recipe.headingFont,
          letterSpacing: recipe.letterSpacing,
          lineHeight: 1.12,
        };
        if ((hero.width || 0) > 640) props.width = 600;
        mergePatchMap(map, hero.id, props);
        changes.push('Strengthened the hero headline so the eye knows where to start.');
      }
      texts.forEach(/** Apply isBrandEl and test to this entry. */ function (el) {
        if (isBrandEl(el) && mood.preserveBrand) return;
        if (el === hero) return;
        if (/^nav/i.test(String(el.label || '')) || ((el.y || 0) < 120 && (el.fontSize || 16) <= 18)) {
          mergePatchMap(map, el.id, {
            fontWeight: Math.min(el.fontWeight || 400, 500),
            fontSize: Math.min(el.fontSize || 16, 15),
            textColor: colors.muted,
          });
        } else if (!isHeading(el)) {
          mergePatchMap(map, el.id, {
            fontFamily: recipe.fontFamily,
            textColor: colors.muted,
            lineHeight: Math.max(el.lineHeight || 1.4, recipe.lineHeight || 1.5),
          });
        }
      });
      if (diagnosis.some(/** Check i.id against nav-compete. */ function (i) { return i.id === 'nav-compete'; })) {
        changes.push('Quieted the navigation so it stops competing with the headline.');
      }
    }

    if (mood.ctaPop || diagnosis.some(/** Check i.id against cta-lost or check i.id against cta-missing. */ function (i) { return i.id === 'cta-lost' || i.id === 'cta-missing'; })) {
      if (cta) {
        mergePatchMap(map, cta.id, {
          fill: colors.accent,
          borderRadius: mood.roundHeavy ? 999 : recipe.radius,
          borderWidth: 0,
          // Isolation: do not grow the button.
        });
        changes.push('Made the CTA noticeable with contrast and isolation — not a larger hit target.');
        // Soften rival buttons
        buttons.forEach(/** Apply mergePatchMap to this entry. */ function (el) {
          if (el.id === cta.id) return;
          mergePatchMap(map, el.id, {
            fill: colors.surface,
            borderWidth: 1,
            borderColor: colors.muted,
          });
        });
      }
    }

    if (mood.lighterType || mood.lockBackground) {
      texts.forEach(/** Apply isBrandEl and isHeading to this entry. */ function (el) {
        if (isBrandEl(el) && mood.preserveBrand) return;
        if (isHeading(el)) {
          mergePatchMap(map, el.id, {
            fontWeight: Math.min(el.fontWeight || 600, 500),
            letterSpacing: (el.letterSpacing || 0) + 0.2,
          });
        } else {
          mergePatchMap(map, el.id, { fontWeight: Math.min(el.fontWeight || 400, 400), lineHeight: 1.6 });
        }
      });
      list.forEach(/** Apply mergePatchMap to this entry. */ function (el) {
        if (el.shadow) mergePatchMap(map, el.id, { shadow: { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)' } });
      });
      changes.push('Lightened type weight and shadow — background fills left alone.');
    }

    if (mood.expensive || mood.newer || mood.colors || mood.roundHeavy || mood.id === 'future' || mood.id === 'lab' ||
        mood.id === 'illicit' || mood.id === 'notebook' || mood.id === 'news2090' || mood.id === 'not-spotify' ||
        mood.id === 'traction' || mood.id === 'apple-nasa' || mood.id === 'unborn' || mood.id === 'soft-hotel' ||
        mood.id === 'round' || mood.id === 'personality' || mood.id === 'still-motion') {
      const styleRecipe = Object.assign({}, recipe, {
        colors: colors,
        radius: mood.roundHeavy ? 48 : (mood.expensive ? 0 : recipe.radius),
        letterSpacing: mood.expensive ? 0.8 : recipe.letterSpacing,
        headingFont: mood.newer ? 'Geist, system-ui' : recipe.headingFont,
      });
      list.forEach(/** Update selective, selective.fontFamily, selective.fontWeight from list. */ function (el) {
        if (isBrandEl(el) && mood.preserveBrand) return;
        if (mood.lockBackground && (el.type === 'frame' || el.type === 'rect') && (el.width || 0) >= 480) return;
        let selective;
        if (el.type === 'text') {
          // Style only — never rewrite copy.
          selective = {};
          if (isHeading(el)) {
            selective.fontFamily = styleRecipe.headingFont;
            selective.fontWeight = styleRecipe.headingWeight;
            selective.letterSpacing = styleRecipe.letterSpacing;
            selective.textColor = colors.text;
          } else {
            selective.fontFamily = styleRecipe.fontFamily;
            selective.textColor = colors.muted;
          }
        } else {
          selective = stylePatch(el, styleRecipe);
        }
        if (mood.roundHeavy && (isButton(el) || isImage(el) || el.type === 'rect')) {
          selective.borderRadius = isButton(el) ? 999 : 48;
        }
        mergePatchMap(map, el.id, selective);
      });
      changes.push(mood.summary || ('Applied the “' + mood.label + '” direction across type, color, and corners.'));
    }

    if (mood.noAnimation) {
      list.forEach(/** Apply mergePatchMap to this entry. */ function (el) {
        if (el.motion || el.animation || (el.interactions && el.interactions.length)) {
          mergePatchMap(map, el.id, { motion: null, animation: null });
        }
      });
      changes.push('Kept the still composition — no animation timeline added.');
    }

    const patches = Object.keys(map).map(/** Build a result with id, props. */ function (id) { return { id: id, props: map[id] }; });
    const named = diagnosis.filter(/** Exclude i.id against empty. */ function (i) { return i.id !== 'empty'; });
    let summary;
    if (mood.surprise || mood.diagnose || /don'?t know what'?s wrong|look better|improve/i.test(String(prompt || ''))) {
      if (named.length) {
        const titles = named.slice(0, 3).map(/** Replace the supplied value. */ function (i) { return i.title.replace(/\.$/, ''); });
        summary = 'I found ' + named.length + ' problem' + (named.length === 1 ? '' : 's') + ': ' +
          titles.join('; ') +
          (named.length > 3 ? '…' : '') +
          '. Fixing ' + (patches.length ? 'them' : 'what I can') + ' without changing your content.';
      } else {
        summary = 'Nothing was badly broken — tightening hierarchy, space, and CTA focus anyway.';
      }
    } else {
      summary = mood.summary + (patches.length ? ' Preview the controlled changes, then apply or undo.' : '');
    }
    if (!changes.length && patches.length) changes.push('Adjusted type, space, and accent to match the request.');
    if (!patches.length) {
      return {
        title: mood.surprise ? 'Surprise Me' : (mood.label || 'Improve'),
        summary: named.length
          ? ('I found: ' + named.map(/** Select i.title. */ function (i) { return i.title; }).join('; ') + ' — but needed a clearer selection to patch them.')
          : 'The page already matches that direction closely.',
        changes: named.map(/** Select i.title. */ function (i) { return i.title; }),
        issues: named,
        patches: [],
        mode: 'patch',
      };
    }
    return {
      title: mood.surprise ? 'Surprise Me' : (mood.label || 'Improve'),
      summary: summary,
      changes: uniq(changes).slice(0, 6),
      issues: named,
      patches: patches,
      scores: scoreList(applyLocal(list, patches)),
      mode: 'patch',
      preview: true,
    };
  }

  // ── Free-form edits on the selection ("make it have a light background") ──
  const COLOR_NAMES = {
    'off white': '#FAFAF7', 'white': '#FFFFFF', 'ivory': '#FFFDF5', 'cream': '#F5EFE3', 'beige': '#EDE4D3',
    'sand': '#E8DCC4', 'light gray': '#F3F4F6', 'light grey': '#F3F4F6', 'dark gray': '#374151',
    'dark grey': '#374151', 'gray': '#9CA3AF', 'grey': '#9CA3AF', 'charcoal': '#262626', 'black': '#0A0A0A',
    'navy': '#0F1E3D', 'light blue': '#DBEAFE', 'dark blue': '#1E3A8A', 'blue': '#2563EB', 'sky blue': '#0EA5E9',
    'teal': '#0D9488', 'light green': '#DCFCE7', 'dark green': '#14532D', 'green': '#16A34A', 'emerald': '#059669',
    'olive': '#6B7A3A', 'mint': '#D1FAE5', 'yellow': '#FACC15', 'gold': '#C6A15B', 'orange': '#F97316',
    'dark red': '#7F1D1D', 'red': '#DC2626', 'burgundy': '#7F1D1D', 'maroon': '#7F1D1D', 'light pink': '#FCE7F3',
    'pink': '#EC4899', 'lavender': '#EDE9FE', 'purple': '#7C3AED', 'violet': '#7C3AED', 'brown': '#7C4A2D',
    'coffee': '#4B3226', 'espresso': '#2B1B14',
  };
  const COLOR_RE = '(#[0-9a-f]{6}\\b|#[0-9a-f]{3}\\b|' + Object.keys(COLOR_NAMES)
    .sort(/** Compare b.length with a.length. */ function (a, b) { return b.length - a.length; })
    .map(/** Replace the supplied value. */ function (k) { return k.replace(/ /g, '[- ]?'); }).join('|') + ')';
  const SERIF_STACK = 'Fraunces, Georgia, serif';
  const SANS_STACK = 'Geist, system-ui';

  /** Compute color word. Returns the value selected by the condition. */
  function colorWord(word) {
    if (!word) return null;
    const w = String(word).toLowerCase().replace(/[- ]+/g, ' ').trim();
    if (w.charAt(0) === '#') return asHex(w, null);
    if (COLOR_NAMES[w]) return COLOR_NAMES[w];
    const squashed = w.replace(/ /g, '');
    const key = Object.keys(COLOR_NAMES).find(/** Match k.replace to squashed. */ function (k) { return k.replace(/ /g, '') === squashed; });
    return key ? COLOR_NAMES[key] : null;
  }

  // Hex for any solid CSS color the canvas stores; null for transparent.
  /** Compute solid hex. */
  function solidHex(value) {
    const s = String(value || '').trim().toLowerCase();
    if (!s || s === 'transparent' || s === 'none') return null;
    const hex = asHex(s, null);
    if (hex) return hex;
    const m = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
    if (!m) return null;
    if (m[4] != null && parseFloat(m[4]) === 0) return null;
    return '#' + [m[1], m[2], m[3]].map(/** Complete map; run clamp and parseInt. */ function (v) {
      const n = clamp(parseInt(v, 10), 0, 255);
      return (n < 16 ? '0' : '') + n.toString(16);
    }).join('');
  }

  /** Compute saturation. */
  function saturation(hex) {
    const n = parseInt(asHex(hex, '#000000').slice(1), 16);
    const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (max === min) return 0;
    const l = (max + min) / 2;
    return (max - min) / (l > 0.5 ? 2 - max - min : max + min);
  }

  /** Parse edit. Returns e. */
  function parseEdit(text, kind) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[.,!?;]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const e = {};
    /** Compute color. */
    function color(patterns) {
      for (let i = 0; i < patterns.length; i++) {
        const m = t.match(new RegExp(patterns[i], 'i'));
        if (m) return colorWord(m[1]);
      }
      return null;
    }
    const to = '(?:\\s+colou?r)?\\s+(?:to\\s+|in\\s+|as\\s+|of\\s+|=\\s*|:\\s*)?(?:be\\s+)?(?:an?\\s+)?';
    e.bg = color([
      '(?:background|backdrop|bg)' + to + COLOR_RE,
      COLOR_RE + '\\s+(?:background|backdrop|bg)',
    ]);
    e.text = color([
      '(?:text|font|copy|headings?|headlines?|titles?|words|letters)' + to + COLOR_RE,
      COLOR_RE + '\\s+(?:text|font|copy|headings?|headlines?|titles?|letters)',
    ]);
    e.accent = color([
      '(?:buttons?|accents?|ctas?|links?)' + to + COLOR_RE,
      COLOR_RE + '\\s+(?:buttons?|accents?|ctas?|links?)\\b',
    ]);
    if (!e.bg && !e.text && !e.accent) {
      const any = color(['\\b(?:make|turn|change|paint|colou?r|set)\\s+(?:it|this|that|everything|the \\w+)\\s+(?:to\\s+|into\\s+)?(?:an?\\s+)?' + COLOR_RE]);
      if (any) { if (kind === 'text') e.text = any; else e.bg = any; }
    }
    const surface = '(?:background|backdrop|bg|theme|mode|version|scheme|palette|colou?rs|look)';
    if (!e.bg) {
      if (new RegExp('\\b(?:light|lighter|bright|brighter|pale)\\b(?:\\s+\\w+){0,2}?\\s+' + surface + '\\b').test(t) ||
          /\blight[- ]?mode\b|\blighten\b|\b(?:make|turn|switch|change)\s+(?:it|this|the \w+)\s+(?:to\s+|into\s+)?(?:a\s+)?(?:light|lighter|bright|brighter)\b/.test(t)) {
        e.theme = 'light';
      } else if (new RegExp('\\b(?:dark|darker|night)\\b(?:\\s+\\w+){0,2}?\\s+' + surface + '\\b').test(t) ||
          /\bdark[- ]?mode\b|\bdarken\b|\b(?:make|turn|switch|change)\s+(?:it|this|the \w+)\s+(?:to\s+|into\s+)?(?:a\s+)?(?:dark|darker)\b/.test(t)) {
        e.theme = 'dark';
      }
    }
    const typeWord = /\b(text|font|type|typography|headings?|headlines?|titles?|copy|letters|words)\b/.test(t) || kind === 'text';
    if (/\b(bigger|larger|increase|enlarge|bump up|scale up)\b/.test(t) && typeWord) e.size = 1.15;
    else if (/\b(smaller|decrease|reduce|shrink|scale down)\b/.test(t) && typeWord && !/\b(space|spacing|padding|gaps?)\b/.test(t)) e.size = 0.87;
    if (e.size && /\b(headings?|headlines?|titles?)\b/.test(t)) e.sizeHeadings = true;
    if (/\b(sharp|sharper|squared?|straight)\s*(corners?|edges?)?\b|\bno (radius|rounding|rounded corners)\b/.test(t)) e.radius = 'sharp';
    else if (/\b(round|rounded|rounder|pill|curved|soft(er)? corners?)\b/.test(t)) e.radius = 'round';
    if (/\b(more|extra|add|adding|bigger)\s+(white ?space|space|spacing|padding|breathing room|room|gaps?)\b|\b(airier|roomier|less cramped|spread (it |things )?out)\b/.test(t)) e.space = 1.15;
    else if (/\b(less|tighter|reduce|smaller)\s+(white ?space|space|spacing|padding|gaps?)\b|\b(tighten|compact|condense|tighter)\b/.test(t)) e.space = 0.88;
    if (/\b(less bold|not bold|thinner|lighter (weight|font|text|type))\b/.test(t)) e.weight = -200;
    else if (/\bbold(er)?\b|\bheavier\b/.test(t)) e.weight = 200;
    if (/\b(left[- ]?align(ed)?|align(ed)? (to the )?left)\b/.test(t)) e.align = 'left';
    else if (/\b(right[- ]?align(ed)?|align(ed)? (to the )?right)\b/.test(t)) e.align = 'right';
    else if (/\bcent(er|re)(ed)?\b/.test(t)) e.align = 'center';
    if (/\bsans\b/.test(t)) e.font = SANS_STACK;
    else if (/\bserif\b/.test(t)) e.font = SERIF_STACK;
    if (/\b(lower ?case|no caps|sentence case)\b/.test(t)) e.caps = 'none';
    else if (/\b(upper ?case|all caps|capitals|caps)\b/.test(t)) e.caps = 'uppercase';
    const motion = parseMotion(text);
    if (Object.keys(motion).length) e.motion = motion;
    Object.keys(e).forEach(/** Visit each entry while preparing parse edit. */ function (k) { if (e[k] == null) delete e[k]; });
    return e;
  }

  /** Parse motion. Returns m. */
  function parseMotion(text) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[.,!?;]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const m = {};
    if (/\b(no|remove|clear|without|disable)\s+(all\s+)?(motion|animat\w*|transitions?)\b|\b(stop|disable)\s+animat\w*\b/.test(t)) {
      m.clear = true;
      return m;
    }
    const motionWord = /\b(animat\w*|motion|transitions?|fade|slide|scale|blur|bounce|flip|stagger|hover|glow|lift|nudge|brighten|press|pulse|rotate|entrance|exit|spring|pop|on scroll|scroll|into view|in[- ]?view|on load|on click|on hover)\b/.test(t);
    if (!motionWord) return m;

    // Hover / micro-interactions first — "glow animation" must not become fade-in-up.
    if (/\b(hover[- ]?)?glow\b|\bglow (on hover|animat\w*|effect|motion)\b/.test(t)) m.hover = 'hover-glow';
    else if (/\b(hover[- ]?)?lift\b|\blift (on hover|animat\w*|effect)\b/.test(t)) m.hover = 'hover-lift';
    else if (/\b(hover[- ]?)?brighten\b|\bbrighten (on hover|animat\w*)\b/.test(t)) m.hover = 'hover-brighten';
    else if (/\b(hover[- ]?)?press\b|\bpress (on hover|animat\w*)\b/.test(t)) m.hover = 'hover-press';
    else if (/\b(hover[- ]?)?nudge\b|\bshake (on hover|animat\w*)\b|\bnudge\b/.test(t)) m.hover = 'hover-shake';
    else if (/\bhover[- ]?scale\b|\bscale (up )?on hover\b|\bgrow on hover\b/.test(t)) m.hover = 'hover-scale';
    else if (/\bon hover|hover (effect|animat\w*|motion|interaction)\b/.test(t) && !/\b(entrance|fade|slide|scroll|in view)\b/.test(t)) {
      m.hover = 'hover-lift';
    }

    if (/\b(on scroll|scroll[- ]?(in|anim\w*)|when (it |they |you )?scroll|into view|in[- ]?view)\b/.test(t)) m.trigger = 'inView';
    else if (/\bon click|when clicked|tap to\b/.test(t)) m.trigger = 'click';
    else if (/\bon load|page load|when (the )?page loads?\b/.test(t)) m.trigger = 'load';
    else if (m.hover && !/\b(entrance|fade[- ]?in|slide[- ]?in|scale[- ]?in|blur|bounce|flip|stagger)\b/.test(t)) m.trigger = 'hover';
    else m.trigger = 'inView';

    if (/\b(fade|slide|scale)\s*-?\s*out\b|\bexit (anim\w*|motion|transition)\b|\bexit\b/.test(t) && !/\bentrance\b/.test(t)) {
      if (/\bscale\b/.test(t)) m.preset = 'scale-out';
      else if (/\bslide\b/.test(t)) m.preset = 'slide-out-down';
      else m.preset = 'fade-out';
      if (!/\b(on scroll|in[- ]?view|on click|on load|on hover)\b/.test(t)) m.trigger = 'click';
    } else if (/\bfade[- ]?in[- ]?up\b|\bfade in from (the )?bottom\b|\bupward fade\b/.test(t)) m.preset = 'fade-in-up';
    else if (/\bfade[- ]?in[- ]?down\b|\bfade in from (the )?top\b/.test(t)) m.preset = 'fade-in-down';
    else if (/\bfade[- ]?in[- ]?left\b|\bfrom (the )?left\b/.test(t)) m.preset = 'fade-in-left';
    else if (/\bfade[- ]?in[- ]?right\b|\bfrom (the )?right\b/.test(t)) m.preset = 'fade-in-right';
    else if (/\bfade[- ]?in\b/.test(t)) m.preset = m.trigger === 'inView' ? 'fade-in-up' : 'fade-in';
    else if (/\bscale[- ]?in[- ]?spring|spring pop|pop in|spring\b/.test(t)) m.preset = 'scale-in-spring';
    else if (/\bscale[- ]?in\b/.test(t) || (/\bscale\b/.test(t) && !m.hover)) m.preset = 'scale-in';
    else if (/\bblur[- ]?in\b|\bblur\b/.test(t)) m.preset = 'blur-in';
    else if (/\bbounce\b/.test(t)) m.preset = 'bounce-in';
    else if (/\bflip\b/.test(t)) m.preset = 'flip-in';
    else if (/\brotate[- ]?in\b|\brotate\b/.test(t)) m.preset = 'rotate-in';
    else if (/\bpulse\b/.test(t)) m.preset = 'pulse-soft';
    else if (/\bslide[- ]?in[- ]?down\b|\bslide down\b/.test(t)) m.preset = 'slide-in-down';
    else if (/\bslide[- ]?in[- ]?up\b|\bslide up\b|\bslide[- ]?in\b|\bslide\b/.test(t)) m.preset = 'slide-in-up';
    else if (/\bstagger\b/.test(t)) { m.preset = 'fade-in-up'; m.stagger = true; }
    else if (/\bentrance\b|\bfade\b/.test(t)) m.preset = 'fade-in-up';
    else if (m.hover) {
      // Hover-only request: the hover preset is the motion, not an entrance.
      m.preset = m.hover;
      m.trigger = 'hover';
      delete m.hover;
    } else if (/\banimat\w*|motion|transition\b/.test(t)) {
      m.preset = 'fade-in-up';
    } else {
      return {};
    }

    if (m.hover && m.preset && String(m.preset).indexOf('hover-') === 0) {
      m.preset = m.hover;
      m.trigger = 'hover';
      delete m.hover;
    }

    if (/\bstagger\b/.test(t)) m.stagger = true;
    return m;
  }

  /** Compute wants motion. */
  function wantsMotion(text) {
    return Object.keys(parseMotion(text)).length > 0;
  }

  /** Check whether create brief. */
  function isCreateBrief(text) {
    const t = String(text || '').toLowerCase().trim();
    if (!t) return false;
    // Edits like "make it darker" / "make the background light" are not creates.
    if (/^make (it|this)\b/.test(t)) return false;
    // "Make my website look/feel…" is a restyle when content exists (infer routes empty → generate).
    if (/^make\b/.test(t) && /\b(look|feel|seem)\b/.test(t)) return false;
    if (wantsSurprise(t) || (wantsImprove(t) && !/\b(create|build|generate|design)\b/.test(t))) return false;
    if (/^make the\b/.test(t) && !/\b(website|web site|landing page|home page|site)\b/.test(t)) return false;
    if (/^(now|also|and|then|keep|change|update|add|remove)\b/.test(t)) return false;
    if (/^(please\s+)?(create|build|generate|design)\s+(me\s+)?(just\s+|only\s+)?(a|an|the|my|one)\b/.test(t)) return true;
    if (/^(please\s+)?make\s+(me\s+)?(just\s+|only\s+)?(a|an|my|one)\b/.test(t)) return true;
    return /\b(create|build|generate|design)\b/.test(t) && /\b(website|web site|landing|page|site)\b/.test(t);
  }

  /** Check whether edit request. */
  function isEditRequest(text, kind) {
    if (isCreateBrief(text)) return false;
    const e = parseEdit(text, kind);
    return Object.keys(e).length > 0;
  }

  /** Check whether fresh create. Returns the result of isCreateBrief. */
  function isFreshCreate(text) {
    return isCreateBrief(text);
  }

  /** Apply local. Returns the result of map. */
  function applyLocal(elements, patches) {
    const map = {};
    (patches || []).forEach(/** Update map from the current entry. */ function (p) { if (p && p.id) map[p.id] = p; });
    return (elements || []).map(/** Reuse next. */ function (el) {
      const patch = map[el.id];
      if (!patch) return el;
      const next = Object.assign({}, el, patch.props || {});
      if (patch.responsive) {
        next.responsive = Object.assign({}, el.responsive || {});
        Object.keys(patch.responsive).forEach(/** Update next.responsive.bp from Object.keys. */ function (bp) {
          next.responsive[bp] = Object.assign({}, (el.responsive && el.responsive[bp]) || {}, patch.responsive[bp]);
        });
      }
      return next;
    });
  }

  /** Compute revise proposal. Returns an object containing changed. */
  async function reviseProposal(proposal, prompt) {
    if (!proposal) return { changed: false };
    const intent = parseEdit(prompt, 'page');
    /** Pack pages and elements and changes and summary. Returns next. */
    function pack(pages, elements, changes, summary) {
      const next = Object.assign({}, proposal, {
        summary: summary || (changes && changes[0]) || 'Updated the design.',
        changes: changes && changes.length ? changes : ['Updated from your follow-up.'],
        note: '',
        changed: true,
      });
      if (pages) next.pages = pages;
      else {
        next.mode = 'create';
        next.elements = elements;
        next.patches = [];
      }
      return next;
    }
    const pages = proposal.mode === 'site' && proposal.pages && proposal.pages.length ? proposal.pages : null;
    const all = pages
      ? pages.reduce(/** Compute concat. */ function (acc, pg) { return acc.concat(pg.elements || []); }, [])
      : (proposal.elements || []);
    if (!all.length) return { changed: false };
    if (Object.keys(intent).length) {
      const out = editPatches(intent, all);
      if (!out.patches.length) return { changed: false };
      if (pages) {
        return pack(pages.map(/** Compute assign. */ function (pg) {
          return Object.assign({}, pg, { elements: applyLocal(pg.elements || [], out.patches) });
        }), null, out.changes, out.changes.join(' '));
      }
      return pack(null, applyLocal(all, out.patches), out.changes, out.changes.join(' '));
    }
    try {
      const res = await modelEdit(prompt, all);
      if (!res.patches.length) return { changed: false };
      const summary = res.summary || 'Updated the design from your follow-up.';
      if (pages) {
        return pack(pages.map(/** Compute assign. */ function (pg) {
          return Object.assign({}, pg, { elements: applyLocal(pg.elements || [], res.patches) });
        }), null, [summary], summary);
      }
      return pack(null, applyLocal(all, res.patches), [summary], summary);
    } catch (_) {
      return { changed: false };
    }
  }

  /** Compute edit patches. Returns an object containing patches, changes. */
  function editPatches(e, target) {
    const props = {};
    /** Set el and key and value. */
    function set(el, key, value) {
      if (value == null || el[key] === value) return;
      (props[el.id] = props[el.id] || {})[key] = value;
    }
    /** Read el and key. Returns the value selected by the condition. */
    function get(el, key) { return props[el.id] && key in props[el.id] ? props[el.id][key] : el[key]; }
    /** Compute area. */
    function area(el) { return (el.width || 0) * (el.height || 0); }
    const changes = [];
    const texts = target.filter(/** Check el.type against text. */ function (el) { return el.type === 'text'; });
    const isBlock = /** Check whether block. */ function (el) { return (el.type === 'rect' || el.type === 'frame') && !isImage(el); };
    const blocks = target.filter(/** Check whether block and compute solid hex. */ function (el) { return isBlock(el) && solidHex(el.fill); });
    if (!blocks.length && target[0] && isBlock(target[0])) blocks.push(target[0]);
    const largest = blocks.reduce(/** Reuse b or reuse a. */ function (a, b) { return area(b) > area(a) ? b : a; }, blocks[0] || null);
    const bigArea = largest ? area(largest) : 0;
    const isBtn = /** Check whether btn. */ function (el) {
      if (el.type === 'form-button') return true;
      if (!(isBlock(el) && isButton(el))) return false;
      if (target.length === 1) return true;
      return el !== largest;
    };

    const origUnder = {};
    /** Compute under. Returns the value selected by the condition. */
    function under(el, useNew) {
      const cx = (el.x || 0) + (el.width || 0) / 2;
      const cy = (el.y || 0) + (el.height || 0) / 2;
      let best = null;
      target.forEach(/** Update best from target. */ function (b) {
        if (b === el || !(isBlock(b) || b.type === 'form-button')) return;
        const fill = solidHex(useNew ? get(b, 'fill') : b.fill);
        if (!fill) return;
        if (cx < (b.x || 0) || cx > (b.x || 0) + (b.width || 0) || cy < (b.y || 0) || cy > (b.y || 0) + (b.height || 0)) return;
        if (!best || area(b) < area(best.el)) best = { el: b, fill: fill };
      });
      return best ? best.fill : null;
    }
    texts.forEach(/** Update origUnder from texts. */ function (el) { origUnder[el.id] = under(el, false); });

    if (e.bg || e.theme) {
      const bg = e.bg || (e.theme === 'light' ? '#F7F6F3' : '#111111');
      const light = (hexLum(bg) || 0) > 0.55;
      const surface = light ? ((hexLum(bg) || 0) > 0.97 ? '#F1F0EC' : '#FFFFFF') : mix(bg, '#FFFFFF', 0.07);
      const line = light ? mix(bg, '#000000', 0.12) : mix(bg, '#FFFFFF', 0.14);
      blocks.forEach(/** Apply solidHex and set to this entry. */ function (el) {
        const fill = solidHex(el.fill);
        const thin = Math.min(el.width || 0, el.height || 0) <= 2;
        if (thin) { set(el, 'fill', line); return; }
        if (isBtn(el)) {
          if (fill && Math.abs((hexLum(fill) || 0) - (hexLum(bg) || 0)) < 0.18) set(el, 'fill', light ? '#111111' : '#FFFFFF');
          return;
        }
        if (fill && saturation(fill) > 0.45 && area(el) < bigArea * 0.25 && !e.bg) return;
        set(el, 'fill', area(el) >= bigArea * 0.5 ? bg : surface);
        if (el.fillType === 'linear' || el.fillType === 'radial') set(el, 'fillType', 'solid');
        if ((el.borderWidth || 0) > 0) set(el, 'borderColor', line);
      });
      target.forEach(/** Apply isBlock and solidHex to this entry. */ function (el) {
        if (isBlock(el) && !solidHex(el.fill) && (el.borderWidth || 0) > 0) {
          const edge = solidHex(el.borderColor);
          if (!edge || Math.abs((hexLum(edge) || 0) - (hexLum(bg) || 0)) < 0.3) {
            set(el, 'borderColor', isButton(el) ? (light ? '#18181B' : '#FAFAFA') : line);
          }
        }
        if (el.type === 'form-input' || el.type === 'form-textarea') {
          set(el, 'fill', light ? '#FFFFFF' : mix(bg, '#000000', 0.28));
          set(el, 'borderColor', light ? mix(bg, '#000000', 0.18) : mix(bg, '#FFFFFF', 0.22));
          set(el, 'color', light ? '#18181B' : '#FAFAFA');
        } else if (el.type === 'form-checkbox') {
          set(el, 'color', light ? '#52525B' : '#A1A1AA');
        } else if (el.type === 'form-button' && (el.variant === 'outline' || !solidHex(el.fill))) {
          set(el, 'color', light ? '#18181B' : '#FAFAFA');
          set(el, 'borderColor', line);
        }
      });
      changes.push((e.bg ? 'Background set to ' + bg : (light ? 'Light' : 'Dark') + ' background') + ', with surfaces and dividers to match.');
    }

    if (e.accent) {
      target.forEach(/** Apply isBtn and set to this entry. */ function (el) {
        if (!isBtn(el)) { if (el.type === 'form-checkbox') set(el, 'accentColor', e.accent); return; }
        const outline = el.type === 'form-button' ? el.variant === 'outline' : !solidHex(el.fill);
        if (outline) { set(el, 'borderColor', e.accent); return; }
        set(el, 'fill', e.accent);
        if (el.type === 'form-button') set(el, 'color', inkOn(e.accent));
        if (el.type === 'form-checkbox') set(el, 'accentColor', e.accent);
      });
      changes.push('Buttons use ' + e.accent + '.');
    }

    if (e.text) {
      texts.forEach(/** Apply under and target.some to this entry. */ function (el) {
        const box = under(el, true);
        if (box && target.some(/** Check whether btn and check whether. */ function (b) { return isBtn(b) && contains(b, el); })) return;
        if (e.sizeHeadings && !isHeading(el)) return;
        set(el, 'textColor', e.text);
      });
      changes.push('Text set to ' + e.text + '.');
    } else if (e.bg || e.theme || e.accent) {
      let fixed = 0;
      texts.forEach(/** Update fixed from texts. */ function (el) {
        const now = under(el, true) || (e.bg || (e.theme === 'light' ? '#F7F6F3' : '#111111'));
        const ink = solidHex(el.textColor) || '#111827';
        if (Math.abs((hexLum(ink) || 0) - (hexLum(now) || 0)) >= 0.42) return;
        const before = origUnder[el.id];
        const onButton = target.some(/** Check whether btn and compute solid hex and check whether. */ function (b) { return isBtn(b) && solidHex(get(b, 'fill')) && contains(b, el); });
        const muted = !onButton && (el.fontSize || 16) < 28 && before != null &&
          Math.abs((hexLum(ink) || 0) - (hexLum(before) || 0)) < 0.72;
        const onLight = (hexLum(now) || 0) > 0.55;
        set(el, 'textColor', onLight ? (muted ? '#52525B' : '#18181B') : (muted ? '#A1A1AA' : '#FAFAFA'));
        fixed++;
      });
      if (fixed) changes.push(fixed + ' text layer' + (fixed === 1 ? '' : 's') + ' recolored to stay readable.');
    }

    const sizePatches = {};
    if (e.size) {
      texts.forEach(/** Apply isHeading and clamp to this entry. */ function (el) {
        if (e.sizeHeadings && !isHeading(el)) return;
        const fs = clamp(Math.round((el.fontSize || 16) * e.size), 10, 160);
        set(el, 'fontSize', fs);
        if (el.height) set(el, 'height', Math.round(el.height * e.size));
        if (el.responsive) {
          Object.keys(el.responsive).forEach(/** Update bp, sizePatches from Object.keys. */ function (bp) {
            const o = el.responsive[bp];
            if (o && o.fontSize) (sizePatches[el.id] = sizePatches[el.id] || {})[bp] = { fontSize: clamp(Math.round(o.fontSize * e.size), 10, 160) };
          });
        }
      });
      changes.push((e.size > 1 ? 'Larger ' : 'Smaller ') + (e.sizeHeadings ? 'headings.' : 'text.'));
    }

    if (e.radius) {
      const r = e.radius === 'round';
      target.forEach(/** Apply set and isBtn to this entry. */ function (el) {
        if (el === largest && bigArea > 400 * 400) return;
        if (el.type === 'form-button') set(el, 'cornerRadius', r ? 999 : 0);
        else if (el.type === 'form-input' || el.type === 'form-textarea') set(el, 'cornerRadius', r ? 12 : 0);
        else if (isBtn(el)) set(el, 'borderRadius', r ? 999 : 0);
        else if (isImage(el) || el.type === 'video' || isBlock(el)) set(el, 'borderRadius', r ? 16 : 0);
      });
      changes.push(r ? 'Rounded corners on cards, images, buttons, and fields.' : 'Square corners throughout.');
    }

    if (e.space && target.length > 2) {
      const root = largest && target.every(/** Match el to largest or check whether. */ function (el) { return el === largest || contains(largest, el); }) ? largest : null;
      const inner = target.filter(/** Exclude matching el and root. */ function (el) { return el !== root; });
      const box = bounds(inner);
      const cy = box.y + box.height / 2;
      let f = e.space;
      if (root && f > 1) f = Math.min(f, ((root.height || 0) - 32) / Math.max(1, box.height));
      if (f > 1.01 || f < 0.99) {
        inner.forEach(/** Apply set to this entry. */ function (el) {
          const mid = (el.y || 0) + (el.height || 0) / 2;
          set(el, 'y', Math.round(cy + (mid - cy) * f - (el.height || 0) / 2));
        });
        changes.push(f > 1 ? 'More space between the elements.' : 'Tighter spacing between the elements.');
      }
    }

    if (e.weight) {
      texts.forEach(/** Apply set and clamp to this entry. */ function (el) { set(el, 'fontWeight', clamp((el.fontWeight || 400) + e.weight, 300, 900)); });
      changes.push(e.weight > 0 ? 'Bolder text.' : 'Lighter text weight.');
    }
    if (e.align) {
      texts.forEach(/** Apply set to this entry. */ function (el) { set(el, 'textAlign', e.align); });
      changes.push('Text aligned ' + e.align + '.');
    }
    if (e.font) {
      texts.forEach(/** Apply isHeading and set to this entry. */ function (el) { if (!e.sizeHeadings || isHeading(el)) set(el, 'fontFamily', e.font); });
      target.forEach(/** Apply test and set to this entry. */ function (el) { if (/^form-/.test(el.type)) set(el, 'fontFamily', e.font); });
      changes.push(e.font === SERIF_STACK ? 'Serif type.' : 'Sans-serif type.');
    }
    if (e.caps) {
      texts.forEach(/** Apply set to this entry. */ function (el) { if ((el.fontSize || 16) < 40) set(el, 'textTransform', e.caps); });
      changes.push(e.caps === 'uppercase' ? 'Uppercase text.' : 'Sentence case text.');
    }

    if (e.motion) {
      const motionable = target.filter(/** Reuse el and select el.id and exclude el.type against pen and exclude el.type against group and exclude el.type against line. */ function (el) {
        return el && el.id && el.type !== 'pen' && el.type !== 'group' && el.type !== 'line';
      });
      if (e.motion.clear) {
        const clear = motionClearProps();
        motionable.forEach(/** Visit each entry while preparing edit patches. */ function (el) {
          Object.keys(clear).forEach(/** Apply set to this entry. */ function (k) { set(el, k, clear[k]); });
        });
        if (motionable.length) changes.push('Removed motion from ' + motionable.length + ' layer' + (motionable.length === 1 ? '' : 's') + '.');
      } else {
        const preset = e.motion.preset || 'fade-in-up';
        const trigger = e.motion.trigger || 'inView';
        const hover = e.motion.hover || null;
        if (e.motion.stagger && motionable.length > 1 && typeof MotionTimeline !== 'undefined' && MotionTimeline.staggerElements) {
          const rows = MotionTimeline.staggerElements(motionable, 80, {
            template: preset,
            forceTemplate: true,
          });
          rows.forEach(/** Update patch.motion, patch.motionTrigger, patch.motionPresets from rows. */ function (row) {
            const patch = Object.assign({}, row.patch);
            if (patch.motion) {
              patch.motion = Object.assign({}, patch.motion, { trigger: trigger });
              patch.motionTrigger = trigger;
            }
            if (hover) patch.motionPresets = [preset, hover].filter(Boolean);
            const el = motionable.find(/** Match x.id to row.id. */ function (x) { return x.id === row.id; });
            if (el) Object.keys(patch).forEach(/** Apply set to this entry. */ function (k) { set(el, k, patch[k]); });
          });
          changes.push('Staggered ' + preset + ' on scroll across ' + motionable.length + ' layers.');
        } else {
          motionable.forEach(/** Apply motionPropsFor to this entry. */ function (el) {
            const patch = motionPropsFor(preset, trigger, hover, el);
            Object.keys(patch).forEach(/** Apply set to this entry. */ function (k) { set(el, k, patch[k]); });
          });
          const triggerLabel = trigger === 'inView' ? 'on scroll' : (trigger === 'hover' ? 'on hover' : (trigger === 'click' ? 'on click' : 'on load'));
          const moved = Object.keys(props).length;
          if (moved) {
            const label = hover ? (preset + ' + ' + hover) : preset;
            changes.push(label + ' ' + triggerLabel + ' on ' + moved + ' layer' + (moved === 1 ? '' : 's') + '.');
          }
        }
      }
    }

    const patches = Object.keys(props).map(/** Reuse p. */ function (id) {
      const p = { id: id, props: props[id] };
      if (sizePatches[id]) p.responsive = sizePatches[id];
      return p;
    });
    return { patches: patches, changes: changes };
  }

  /** Compute motion clear props. Returns an object containing motion, motionPreset, motionPresets, motionClasses, motionDuration, motionTrigger. */
  function motionClearProps() {
    if (typeof MotionTimeline !== 'undefined' && MotionTimeline.clearMotionPatch) {
      return MotionTimeline.clearMotionPatch();
    }
    return {
      motion: null,
      motionPreset: null,
      motionPresets: null,
      motionClasses: null,
      motionDuration: null,
      motionTrigger: null,
    };
  }

  /** Compute motion props for. Returns patch. */
  function motionPropsFor(presetId, trigger, hoverId, existingEl) {
    const isHoverPreset = String(presetId || '').indexOf('hover-') === 0;
    if (typeof MotionTimeline === 'undefined' || !MotionTimeline.expandPreset) {
      return {
        motionPreset: presetId,
        motionPresets: hoverId ? [presetId, hoverId] : [presetId],
        motionTrigger: isHoverPreset ? 'hover' : (trigger || 'inView'),
        motionDuration: 500,
      };
    }
    // Hover-only on an element that already has entrance: keep entrance timeline, add hover companion.
    if (isHoverPreset && existingEl && existingEl.motionPreset && String(existingEl.motionPreset).indexOf('hover-') !== 0) {
      const entranceId = existingEl.motionPreset;
      const base = existingEl.motion
        ? MotionTimeline.normalizeMotion(existingEl.motion)
        : MotionTimeline.expandPreset(entranceId, {
          trigger: existingEl.motionTrigger || 'inView',
          durationMs: existingEl.motionDuration,
        });
      const patch = MotionTimeline.applyMotionPatch(base, entranceId);
      patch.motionPresets = [entranceId, presetId];
      patch.motionPreset = entranceId;
      return patch;
    }
    const useTrigger = isHoverPreset ? 'hover' : (trigger || 'inView');
    const motion = MotionTimeline.expandPreset(presetId, { trigger: useTrigger });
    const patch = MotionTimeline.applyMotionPatch(motion, presetId);
    if (hoverId && hoverId !== presetId) patch.motionPresets = [presetId, hoverId];
    else patch.motionPresets = [presetId];
    patch.motionPreset = presetId;
    return patch;
  }

  /** Clean motion. Returns an object containing motionPreset, motionPresets, motionTrigger, motionDuration. */
  function cleanMotion(partial) {
    if (!partial) return {};
    if (partial.motion === null && partial.motionPreset === null) return motionClearProps();
    if (typeof MotionTimeline !== 'undefined' && MotionTimeline.normalizeMotion && partial.motion) {
      const n = MotionTimeline.normalizeMotion(partial.motion);
      if (n) {
        const patch = MotionTimeline.applyMotionPatch(n, partial.motionPreset || n.fromPreset || null);
        if (Array.isArray(partial.motionPresets)) {
          patch.motionPresets = partial.motionPresets.filter(/** Complete partial.motionPresets.filter. */ function (id) {
            return typeof id === 'string' && id.length < 40;
          }).slice(0, 4);
        }
        return patch;
      }
    }
    const id = typeof partial.motionPreset === 'string' ? partial.motionPreset.slice(0, 40) : '';
    if (!id) return {};
    const trigger = ['load', 'hover', 'click', 'inView'].indexOf(partial.motionTrigger) >= 0
      ? partial.motionTrigger
      : 'inView';
    if (typeof MotionTimeline !== 'undefined' && MotionTimeline.expandPreset) {
      return motionPropsFor(id, trigger, Array.isArray(partial.motionPresets)
        ? partial.motionPresets.find(/** Check string.index of against 0. */ function (p) { return String(p).indexOf('hover') === 0; })
        : null);
    }
    return {
      motionPreset: id,
      motionPresets: Array.isArray(partial.motionPresets) ? partial.motionPresets.slice(0, 4) : [id],
      motionTrigger: trigger,
      motionDuration: clamp(num(partial.motionDuration, 500), 80, 8000),
    };
  }

  /** Entrance / scroll / hover polish on generated pages. Ships with export via MotionCompile. */
  function dressMotion(elements, opts) {
    opts = opts || {};
    const list = Array.isArray(elements) ? elements : [];
    if (!list.length) return list;
    const trigger = opts.trigger || 'inView';
    const intent = opts.intent || null;
    if (intent && intent.clear) {
      list.forEach(/** Apply motionClearProps to this entry. */ function (el) { Object.assign(el, motionClearProps()); });
      return list;
    }
    const forcePreset = intent && intent.preset;
    const forceTrigger = (intent && intent.trigger) || trigger;
    const forceHover = intent && intent.hover;

    /** Compute skip chrome. */
    function skipChrome(el) {
      const label = String(el.label || '').toLowerCase();
      if (el.type === 'pen' || el.type === 'group' || el.type === 'line') return true;
      if (label === 'navigation' || label === 'nav' || label === 'footer') return true;
      if (/divider|rule|hairline/.test(label)) return true;
      const area = (el.width || 0) * (el.height || 0);
      if ((el.type === 'frame' || el.type === 'rect') && area > 900 * 900 && (el.y || 0) < 8) return true;
      return false;
    }

    /** Compute pick. */
    function pick(el) {
      if (forcePreset) return { preset: forcePreset, hover: forceHover || null };
      const label = String(el.label || '').toLowerCase();
      if (el.type === 'form-button' || isButton(el) || /button|cta/.test(label)) {
        return { preset: 'fade-in-up', hover: 'hover-lift' };
      }
      if (isHeading(el) || /heading|title|brand name/.test(label)) return { preset: 'fade-in-up', hover: null };
      if (isImage(el) || el.type === 'video' || /image|photo|media/.test(label)) return { preset: 'scale-in', hover: null };
      if (/product|card|proof|story|testimonial|feature|offer/.test(label)) return { preset: 'fade-in-up', hover: /card|product image/.test(label) ? 'hover-lift' : null };
      if (el.type === 'text' && (el.fontSize || 16) >= 16) return { preset: 'fade-in', hover: null };
      return null;
    }

    list.forEach(/** Apply skipChrome and pick to this entry. */ function (el) {
      if (!el || skipChrome(el)) return;
      if (!forcePreset && (el.motion || el.motionPreset)) return;
      const choice = pick(el);
      if (!choice) return;
      Object.assign(el, motionPropsFor(choice.preset, forceTrigger, choice.hover));
    });

    const staggerRe = /^(product image|product title|product price|proof value|proof label|story title|feature title|offer card)$/i;
    const staggerGroup = list.filter(/** Reuse el and test the text against this pattern. */ function (el) { return el && staggerRe.test(String(el.label || '')); });
    if (staggerGroup.length >= 2 && typeof MotionTimeline !== 'undefined' && MotionTimeline.expandPreset) {
      const byLabel = {};
      staggerGroup.forEach(/** Update byLabel.key from staggerGroup. */ function (el) {
        const key = String(el.label || '');
        (byLabel[key] = byLabel[key] || []).push(el);
      });
      Object.keys(byLabel).forEach(/** Apply byLabel.key.slice.sort to this entry. */ function (key) {
        const group = byLabel[key].slice().sort(/** Complete byLabel.key.slice.sort. */ function (a, b) { return (a.x || 0) - (b.x || 0); });
        if (group.length < 2) return;
        group.forEach(/** Update motion.tracks, el.motion, el.motionTrigger from group. */ function (el, i) {
          const preset = el.motionPreset || 'fade-in-up';
          const motion = MotionTimeline.expandPreset(preset, { trigger: forceTrigger });
          if (!motion) return;
          motion.tracks = (motion.tracks || []).map(/** Compute assign. */ function (tr) {
            return Object.assign({}, tr, { delayMs: i * 80, id: tr.id });
          });
          const hover = Array.isArray(el.motionPresets)
            ? el.motionPresets.find(/** Check string.index of against 0. */ function (p) { return String(p).indexOf('hover') === 0; })
            : null;
          Object.assign(el, motionPropsFor(preset, forceTrigger, hover));
          el.motion = motion;
          el.motionTrigger = forceTrigger;
        });
      });
    }
    return list;
  }

  /** Compute motion proposal. Returns an object containing title, summary, changes, patches, mode, preview. */
  function motionProposal(elements, prompt) {
    const intent = Object.keys(parseMotion(prompt || '')).length
      ? parseMotion(prompt)
      : { preset: 'fade-in-up', trigger: 'inView', stagger: true };
    let target = (elements || []).filter(Boolean);
    // When a section/hero frame is selected with children in scope, animate the
    // content — not only the large background frame (which looks like "nothing").
    if (target.length > 1) {
      const root = target[0];
      const area = (root.width || 0) * (root.height || 0);
      const label = String(root.label || '').toLowerCase();
      if ((root.type === 'frame' || root.type === 'rect') && (area > 400 * 400 || /hero|section|band/.test(label))) {
        const inner = target.slice(1).filter(/** Check t against text or check t against image or check t against video or check t against form-button or check whether button or check whether heading or test the text against this pattern. */ function (el) {
          const t = el.type;
          return t === 'text' || t === 'image' || t === 'video' || t === 'form-button'
            || isButton(el) || isHeading(el) || /button|cta|heading|title|image|card|product/.test(String(el.label || '').toLowerCase());
        });
        if (inner.length) target = inner;
      }
    }
    if (!target.length) {
      return {
        title: 'Motion',
        summary: 'Add elements first, then ask for scroll or entrance motion.',
        changes: [],
        patches: [],
        mode: 'patch',
      };
    }
    if (!target.some(/** Select el.id. */ function (el) { return el.id; })) {
      dressMotion(target, { intent: intent });
      return {
        title: 'Motion',
        summary: 'Entrance and scroll motion on the current design. Apply keeps it; undo restores.',
        changes: [
          intent.clear ? 'Cleared motion.' : ((intent.preset || 'fade-in-up') + (intent.trigger === 'inView' ? ' on scroll' : '')),
          'Hover lift on buttons and cards where it fits.',
        ],
        elements: target,
        patches: [],
        mode: 'create',
      };
    }
    const out = editPatches({ motion: intent }, target);
    const n = out.patches.length;
    return {
      title: 'Motion',
      summary: n
        ? (out.changes[0] || ('Motion on ' + n + ' layer' + (n === 1 ? '' : 's') + '.'))
        : 'Could not attach motion to the selection. Select text, a button, or an image and try again.',
      changes: out.changes,
      patches: out.patches,
      mode: 'patch',
      preview: true,
      replayMotion: true,
    };
  }

  const EDIT_PROPS = {
    fill: 'color', textColor: 'color', color: 'color', borderColor: 'color', accentColor: 'color',
    fontSize: [8, 200], fontWeight: [100, 900], borderRadius: [0, 999], cornerRadius: [0, 999],
    borderWidth: [0, 16], opacity: [0, 100], letterSpacing: [-6, 20], lineHeight: [0.8, 3],
    textAlign: ['left', 'center', 'right'], textTransform: ['none', 'uppercase', 'lowercase', 'capitalize'],
    fontFamily: 'string', text: 'string', italic: 'bool',
  };

  /** Clean edit props. Returns out. */
  function cleanEditProps(raw) {
    const out = {};
    Object.keys(raw || {}).forEach(/** Update out.k from Object.keys. */ function (k) {
      const rule = EDIT_PROPS[k];
      const v = raw[k];
      if (!rule) return;
      if (rule === 'color') { const c = solidHex(v) || colorWord(v); if (c) out[k] = c; }
      else if (rule === 'string') { if (typeof v === 'string' && v.trim()) out[k] = v.slice(0, k === 'text' ? 400 : 80); }
      else if (rule === 'bool') out[k] = !!v;
      else if (typeof rule[0] === 'string') { if (rule.indexOf(v) !== -1) out[k] = v; }
      else if (Number.isFinite(Number(v))) out[k] = clamp(Number(v), rule[0], rule[1]);
    });
    if (out.fill) out.fillType = 'solid';
    return out;
  }

  /** Compute model edit. Returns an object containing summary, patches. */
  async function modelEdit(prompt, target) {
    const list = target.slice(0, 60).map(/** Reuse o. */ function (el) {
      const o = { id: el.id, type: el.type, label: el.label || '', x: Math.round(el.x || 0), y: Math.round(el.y || 0), w: Math.round(el.width || 0), h: Math.round(el.height || 0) };
      if (solidHex(el.fill)) o.fill = solidHex(el.fill);
      if (el.type === 'text') { o.text = String(el.text || '').slice(0, 80); o.textColor = solidHex(el.textColor); o.fontSize = el.fontSize; o.fontWeight = el.fontWeight; }
      if (el.borderRadius) o.borderRadius = el.borderRadius;
      return o;
    });
    const system = 'You edit only the listed elements. Return only JSON: {"summary":"one sentence","patches":[{"id":"<id>","props":{...}}]}. ' +
      'Allowed props: ' + Object.keys(EDIT_PROPS).join(', ') + '. Colors are #RRGGBB. ' +
      'Do not change, add, or remove any element that is not in the list. Do not move or resize elements.';
    const user = 'Instruction: ' + prompt + '\nElements (topmost last):\n' + JSON.stringify(list);
    const raw = await ask(system, user);
    const data = extractJSON(raw);
    const ids = {};
    target.forEach(/** Update ids from target. */ function (el) { ids[el.id] = true; });
    const patches = (Array.isArray(data.patches) ? data.patches : []).map(/** Choose the value for the matching condition. */ function (p) {
      return p && ids[p.id] ? { id: p.id, props: cleanEditProps(p.props) } : null;
    }).filter(/** Reuse p and select object.keys.length. */ function (p) { return p && Object.keys(p.props).length; });
    return { summary: typeof data.summary === 'string' ? data.summary.slice(0, 200) : '', patches: patches };
  }

  /** Compute overlaps. */
  function overlaps(a, b) {
    if (!a || !b) return 0;
    const ax2 = (a.x || 0) + (a.width || 0);
    const ay2 = (a.y || 0) + (a.height || 0);
    const bx2 = (b.x || 0) + (b.width || 0);
    const by2 = (b.y || 0) + (b.height || 0);
    const ix = Math.max(0, Math.min(ax2, bx2) - Math.max(a.x || 0, b.x || 0));
    const iy = Math.max(0, Math.min(ay2, by2) - Math.max(a.y || 0, b.y || 0));
    return ix * iy;
  }

  /** Find image target. */
  function findImageTarget(ctx) {
    const all = (ctx && ctx.elements) || liveElements();
    const selected = (ctx && ctx.selected) || [];
    const mediaish = /** Compute mediaish. Returns the result of test. */ function (el) {
      if (!el) return false;
      if (isImage(el) || el.type === 'image' || el.type === 'video') return true;
      return /image|photo|media|picture/i.test(String(el.label || ''));
    };
    const direct = selected.find(mediaish);
    if (direct) return direct;
    const candidates = all.filter(mediaish);
    if (!candidates.length) return null;
    if (selected[0]) {
      const s = selected[0];
      let best = null;
      let bestScore = 0;
      candidates.forEach(/** Update bestScore, best from candidates. */ function (img) {
        const area = Math.max(1, (img.width || 0) * (img.height || 0));
        const ov = overlaps(s, img) / area;
        const cx = (s.x || 0) + (s.width || 0) / 2;
        const cy = (s.y || 0) + (s.height || 0) / 2;
        const icx = (img.x || 0) + (img.width || 0) / 2;
        const icy = (img.y || 0) + (img.height || 0) / 2;
        const dist = Math.hypot(cx - icx, cy - icy);
        const score = ov * 4 + Math.max(0, 1 - dist / 900) + (/hero/i.test(img.label || '') ? 0.5 : 0);
        if (score > bestScore) { bestScore = score; best = img; }
      });
      if (best && bestScore >= 0.35) return best;
    }
    const hero = candidates.find(/** Test the text against this pattern. */ function (el) { return /hero/i.test(String(el.label || '')); });
    if (hero) return hero;
    return candidates.slice().sort(/** Complete candidates.slice.sort. */ function (a, b) {
      return ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0));
    })[0] || null;
  }

  /** Compute swap image. Returns an object containing title, summary, changes, patches, mode, preview. */
  async function swapImage(prompt, ctx) {
    ctx = ctx || context();
    const onStatus = ctx && typeof ctx.onStatus === 'function' ? ctx.onStatus : null;
    const target = findImageTarget(ctx);
    if (!target) {
      return {
        title: 'Photo',
        summary: 'No photo layer found on this page. Select an image (or its frame), then ask again.',
        changes: [],
        patches: [],
        mode: 'ask',
      };
    }
    if (onStatus) onStatus('Generating another photo for this page…');
    let spec = null;
    try {
      spec = specFromCanvas(ctx.elements || liveElements(), ctx.brief || prompt || '');
    } catch (_) { spec = null; }
    const brief = (ctx && ctx.brief) || prompt || '';
    const label = String(target.label || '');
    let slotKey = 'hero';
    if (/story/i.test(label)) slotKey = 'story';
    else if (/product/i.test(label)) slotKey = 'product0';
    const slotPrompt = (spec && (
      (slotKey === 'story' && spec.story && spec.story.image) ||
      (slotKey.indexOf('product') === 0 && spec.products && spec.products.items && spec.products.items[0] &&
        (spec.products.items[0].image || spec.products.items[0].name)) ||
      (spec.hero && spec.hero.image) ||
      spec.imageStyle
    )) || 'editorial photograph matching the brand';
    let pick = null;
    try {
      const genPrompt = imagePromptForSlot(slotKey, slotPrompt, spec || { brand: 'Brand', palette: {} }, brief) +
        '. different crop and angle from a typical stock shot';
      pick = await askImage(genPrompt, Math.max(640, target.width || 768), Math.max(640, target.height || 896));
    } catch (_) { pick = null; }
    if (!pick) {
      try {
        const query = photoQueryForSlot(slotPrompt, spec || {}, brief);
        const urls = await stockPhotos(query, 6, { allowRandom: false });
        const current = target.src || '';
        for (let i = 0; i < urls.length; i++) {
          if (urls[i] && urls[i] !== current) { pick = urls[i]; break; }
        }
        if (!pick && urls[0]) pick = urls[0];
      } catch (_) { pick = null; }
    }
    if (!pick) {
      return {
        title: 'Photo',
        summary: 'Could not generate another photo right now. Try again in a moment, or attach your own with the paperclip.',
        changes: [],
        patches: [],
        mode: 'ask',
      };
    }
    const fitted = await withTimeout(fitImage(pick, Math.max(640, target.width || 640), Math.max(640, target.height || 768)), 20000, pick);
    const props = {
      type: 'image',
      src: fitted,
      fill: target.fill && target.fill !== 'transparent' ? target.fill : '#E5E7EB',
      gradient: null,
      imageFit: target.imageFit || 'cover',
    };
    return {
      title: 'New photo',
      summary: 'Replaced ' + (target.label || 'the photo') + ' with a new generated image for this page. Apply keeps it; Undo restores the previous picture.',
      changes: ['Generated a new on-brief photo on “' + (target.label || 'Image') + '”.', 'Other layers stay put.'],
      patches: [{ id: target.id, props: props }],
      mode: 'patch',
      preview: true,
    };
  }

  /** Compute edit. Returns an object containing title, summary, note, changes, patches, mode. */
  async function edit(prompt, ctx) {
    if (wantsSwapImage(prompt)) return swapImage(prompt, ctx);
    const target = (ctx.selected && ctx.selected.length) ? ctx.selected : null;
    if (!target) {
      return {
        title: 'Edit',
        summary: 'Select the element you want to change. Only that element is edited.',
        changes: [],
        patches: [],
        mode: 'patch',
      };
    }
    const where = target.length === 1
      ? (target[0].label || 'the selected element')
      : (target.length + ' selected elements');
    const intent = parseEdit(prompt, ctx.kind);
    if (Object.keys(intent).length) {
      const out = editPatches(intent, target);
      if (out.patches.length) {
        return { title: 'Edit', summary: 'Changed ' + where + ' as asked. Preview it, then apply or undo.', changes: out.changes, patches: out.patches, mode: 'patch' };
      }
      return { title: 'Edit', summary: 'Nothing in ' + where + ' needed to change for that.', changes: [], patches: [], mode: 'patch' };
    }
    if (ctx.onStatus) ctx.onStatus('Working out the change…');
    let note = '';
    try {
      const res = await modelEdit(prompt, target);
      if (res.patches.length) {
        return { title: 'Edit', summary: res.summary || ('Changed ' + where + ' as asked.'), changes: [res.patches.length + ' layer' + (res.patches.length === 1 ? '' : 's') + ' updated.'], patches: res.patches, mode: 'patch' };
      }
      note = 'The model did not return a change for that instruction.';
    } catch (err) {
      note = sentence(aiReason(err)) + '. Edits like these still work without the model.';
    }
    return {
      title: 'Edit',
      summary: 'I could not turn that into a specific change. Try naming what to change, such as “light background”, “blue buttons”, “bigger headings”, or “rounded corners”.',
      note: note,
      changes: [],
      patches: [],
      mode: 'patch',
    };
  }

  /** Compute arrange. Returns an object containing title, summary, changes, patches, mode. */
  function arrange(elements, mode) {
    const list = elements.filter(/** Reuse el and select el.id. */ function (el) { return el && el.id; });
    if (list.length < 2) {
      return { title: 'Arrange', summary: 'Select the heading, text, image, and button together.', changes: [], patches: [], mode: 'patch' };
    }
    const box = bounds(list);
    const heading = list.filter(isHeading).sort(/** Complete list.filter.sort. */ function (a, b) { return (b.fontSize || 0) - (a.fontSize || 0); })[0];
    const image = list.filter(isImage)[0];
    const button = list.filter(isButton)[0];
    const body = list.filter(/** Check el.type against text and exclude matching el and heading. */ function (el) { return el.type === 'text' && el !== heading; })[0];
    const cx = box.x + box.width / 2;
    let y = box.y;
    const patches = [];
    const order = mode === 'hierarchy'
      ? [heading, body, image, button]
      : [heading, body, image, button];
    const used = {};
    /** Compute place. */
    function place(el, widthScale) {
      if (!el || used[el.id]) return;
      used[el.id] = true;
      const w = Math.min(el.width || 200, Math.max(120, box.width * widthScale));
      patches.push({
        id: el.id,
        props: Object.assign(
          { x: round4(cx - w / 2), y: round4(y), width: round4(w) },
          el.type === 'text' ? { textAlign: 'center' } : {}
        ),
      });
      y += (el.height || 40) + (mode === 'hierarchy' ? 20 : 16);
    }
    place(heading, 0.8);
    place(body, 0.62);
    place(image, 0.7);
    place(button, 0.28);
    list.forEach(/** Apply place to this entry. */ function (el) { place(el, 0.7); });
    return {
      title: mode === 'hierarchy' ? 'Visual hierarchy' : 'Arranged section',
      summary: mode === 'hierarchy'
        ? 'Heading and description lead. The product and the action sit underneath.'
        : 'The selection is stacked into one product section.',
      changes: [
        'Heading',
        'Description',
        'Product',
        'Call to action',
      ],
      patches: patches,
      mode: 'patch',
    };
  }

  /** Compute typography. Returns an object containing title, summary, changes, patches, mode. */
  function typography(el) {
    if (!el || el.type !== 'text') {
      return { title: 'Typography', summary: 'Select a heading or paragraph first.', changes: [], patches: [], mode: 'patch' };
    }
    const props = {};
    const changes = [];
    const size = el.fontSize || 16;
    if ((el.width || 0) > 640 && size >= 24) {
      props.width = 560;
      props.lineHeight = 1.15;
      changes.push('The heading is too wide and competes with the rest of the section. Width reduced and line height increased.');
    }
    if (size >= 32 && !(el.letterSpacing < 0)) {
      props.letterSpacing = -0.8;
      changes.push('Tightened letter spacing so the heading reads as one line.');
    }
    if (size < 24 && (el.lineHeight || 1.5) < 1.45) {
      props.lineHeight = 1.55;
      changes.push('Increased the line height so the paragraph can be read.');
    }
    if (size < 15) {
      props.fontSize = 16;
      changes.push('Raised the type to 16px.');
    }
    if (!changes.length) changes.push('The type already has a readable size, measure, and line height.');
    return {
      title: 'Typography',
      summary: changes[0],
      changes: changes,
      patches: Object.keys(props).length ? [{ id: el.id, props: props }] : [],
      mode: 'patch',
    };
  }

  /** Compute place image. Returns an object containing title, summary, changes, patches, mode. */
  function placeImage(image, all, frameW) {
    if (!image) {
      return { title: 'Image', summary: 'Select an image first.', changes: [], patches: [], mode: 'patch' };
    }
    const w = frameW || 1440;
    const imageW = round4(w * 0.45);
    const imageX = round4(w * 0.52);
    const bandTop = (image.y || 0) - 40;
    const bandBottom = (image.y || 0) + (image.height || 300) + 40;
    const patches = [{
      id: image.id,
      props: { x: imageX, y: round4(image.y || 80), width: imageW, height: image.height || 420 },
    }];
    all.forEach(/** Apply round4 to this entry. */ function (el) {
      if (el.id === image.id || el.type !== 'text') return;
      const mid = (el.y || 0) + (el.height || 0) / 2;
      if (mid < bandTop || mid > bandBottom) return;
      patches.push({
        id: el.id,
        props: { x: 80, width: round4(Math.min(el.width || 480, w * 0.38)) },
      });
    });
    return {
      title: 'Image placement',
      summary: 'The image occupies the right 45% of the hero. Text stays in the left column.',
      changes: ['Image moved to the right 45%.', 'Text in that band narrowed to the left column.'],
      patches: patches,
      mode: 'patch',
    };
  }

  /** Compute frame image. Returns an object containing title, summary, changes, patches, mode. */
  function frameImage(image) {
    if (!image) return { title: 'Image', summary: 'Select an image first.', changes: [], patches: [], mode: 'patch' };
    return {
      title: 'Framed image',
      summary: 'The image gets the same corner and shadow language as a card.',
      changes: ['Corner radius set to 20.', 'A soft shadow separates it from the card.'],
      patches: [{
        id: image.id,
        props: {
          borderRadius: 20,
          shadow: { x: 0, y: 16, blur: 40, spread: 0, color: 'rgba(0,0,0,0.18)' },
        },
      }],
      mode: 'patch',
    };
  }

  /** Compute mobile patches. Returns an object containing title, summary, changes, patches, mode, showMobile. */
  function mobilePatches(elements, frameW) {
    const list = elements.filter(/** Reuse el and select el.id. */ function (el) { return el && el.id; });
    if (!list.length) {
      return { title: 'Mobile', summary: 'There is nothing on the canvas to adapt.', changes: [], patches: [], mode: 'patch' };
    }
    const map = {};
    list.forEach(/** Update map from list. */ function (el) { map[el.id] = el; });
    const order = list.map(/** Select el.id. */ function (el) { return el.id; });
    let computed = null;
    if (typeof AutoResponsive !== 'undefined' && AutoResponsive.computeLayout) {
      try {
        computed = AutoResponsive.computeLayout({
          elements: map,
          layerOrder: order,
          baseWidth: frameW || 1440,
          targetWidth: 390,
        });
      } catch (_) { computed = null; }
    }
    const patches = [];
    if (computed && computed.map && Object.keys(computed.map).length) {
      Object.keys(computed.map).forEach(/** Collect this entry in patches. */ function (id) {
        patches.push({ id: id, responsive: { mobile: computed.map[id] } });
      });
    } else {
      const sorted = list.slice().sort(/** Complete list.slice.sort. */ function (a, b) { return (a.y || 0) - (b.y || 0); });
      let y = 16;
      sorted.forEach(/** Update y from sorted. */ function (el) {
        const width = Math.min(el.width || 358, 358);
        patches.push({
          id: el.id,
          responsive: { mobile: { x: 16, y: y, width: width, fontSize: el.type === 'text' ? Math.max(16, Math.round((el.fontSize || 16) * 0.8)) : el.fontSize } },
        });
        y += (el.height || 48) + 12;
      });
    }
    return {
      title: 'Mobile',
      summary: 'Desktop stays as it is. Mobile gets its own positions, widths, and type sizes.',
      changes: ['Stacked the selection for a 390px screen.', 'Type sizes and gaps were reduced for the narrow column.'],
      patches: patches,
      mode: 'patch',
      showMobile: true,
    };
  }

  /** Compute size4. Returns the value selected by the condition. */
  function size4(v, fallback) {
    const n = +v || fallback;
    return n < 4 ? n : round4(n);
  }

  /** Compute ceil4. */
  function ceil4(n) { return Math.ceil((+n || 0) / 4) * 4; }

  /** Compute mix. */
  function mix(a, b, t) {
    const pa = parseInt(asHex(a, '#000000').slice(1), 16);
    const pb = parseInt(asHex(b, '#000000').slice(1), 16);
    return '#' + [16, 8, 0].map(/** Complete map; run v.toString. */ function (s) {
      const v = Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
      return (v < 16 ? '0' : '') + v.toString(16);
    }).join('');
  }

  /** Clean gradient. Returns the value selected by the condition. */
  function cleanGradient(g) {
    if (!g || !Array.isArray(g.stops)) return null;
    const stops = g.stops.filter(/** Reuse s and compute as hex. */ function (s) { return s && asHex(s.color, ''); }).slice(0, 4).map(/** Build a result with color, position. */ function (s) {
      return { color: asHex(s.color, '#000000'), position: clamp(num(s.position, 0), 0, 100) };
    });
    return stops.length >= 2 ? { angle: clamp(num(g.angle, 135), 0, 360), stops: stops } : null;
  }

  /** Clean responsive. Returns the value selected by the condition. */
  function cleanResponsive(r) {
    if (!r || typeof r !== 'object') return null;
    const out = {};
    Object.keys(r).forEach(/** Update o.visible, out.bp from Object.keys. */ function (bp) {
      if (!/^(tablet|mobile|laptop)$/.test(bp) || !r[bp]) return;
      const o = {};
      ['x', 'y', 'width', 'height', 'fontSize', 'letterSpacing'].forEach(/** Update o.k from the current entry. */ function (k) {
        if (r[bp][k] != null && Number.isFinite(Number(r[bp][k]))) o[k] = Number(r[bp][k]);
      });
      if (typeof r[bp].visible === 'boolean') o.visible = r[bp].visible;
      if (Object.keys(o).length) out[bp] = o;
    });
    return Object.keys(out).length ? out : null;
  }

  /** Compute node. Returns out. */
  function node(partial) {
    const type = partial.type || 'rect';
    const isText = type === 'text';
    const fontSize = partial.fontSize || 16;
    let height = size4(partial.height, 40);
    if (isText) height = Math.max(height, round4(fontSize + 8));
    const fill = asHex(partial.fill, '') || (typeof partial.fill === 'string' && /^(white|black|transparent)$/i.test(partial.fill.trim()) ? partial.fill.trim() : '') || (isText ? 'transparent' : '#E5E7EB');
    const gradient = cleanGradient(partial.gradient);
    const out = {
      type: type,
      label: partial.label || 'Element',
      x: round4(partial.x || 0),
      y: height < 4 ? Math.round(partial.y || 0) : round4(partial.y || 0),
      width: partial.exactWidth ? Math.round(partial.width) : size4(partial.width, 100),
      height: height,
      fill: fill,
      fillType: gradient ? 'linear' : 'solid',
      borderRadius: partial.borderRadius || 0,
      borderColor: partial.borderColor || 'transparent',
      borderWidth: partial.borderWidth || 0,
      text: partial.text || '',
      fontSize: fontSize,
      fontWeight: partial.fontWeight || 400,
      fontFamily: partial.fontFamily || 'Geist, system-ui',
      lineHeight: partial.lineHeight || 1.4,
      letterSpacing: partial.letterSpacing || 0,
      textColor: asHex(partial.textColor, '') || '#111827',
      textAlign: partial.textAlign || 'left',
      textTransform: partial.textTransform || 'none',
      italic: !!partial.italic,
      textWrap: partial.textWrap != null ? !!partial.textWrap : isText,
      verticalAlign: partial.verticalAlign || (isText ? 'top' : 'center'),
      opacity: partial.opacity != null ? clamp(num(partial.opacity, 100), 0, 100) : 100,
      visible: partial.visible !== false,
      shadow: partial.shadow || { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)' },
    };
    if (gradient) out.gradient = gradient;
    if (type === 'image') {
      out.src = typeof partial.src === 'string' && /^(data:image\/|https?:\/\/|\/)/.test(partial.src) ? partial.src : null;
      out.imageFit = partial.imageFit || 'cover';
    }
    if (type === 'video') {
      out.src = typeof partial.src === 'string' && /^(data:video\/|https?:\/\/|\/)/.test(partial.src) ? partial.src : null;
      out.imageFit = partial.imageFit || 'cover';
      out.videoMuted = true;
      out.videoLoop = true;
      out.videoPaused = false;
    }
    if (/^form-/.test(type)) {
      CONTROL_KEYS.forEach(/** Update out.k from CONTROL_KEYS. */ function (k) { if (partial[k] != null) out[k] = partial[k]; });
    }
    if (typeof partial.link === 'string' && partial.link) out.link = partial.link;
    const responsive = cleanResponsive(partial.responsive);
    if (responsive) out.responsive = responsive;
    const motion = cleanMotion(partial);
    Object.keys(motion).forEach(/** Update out.k from Object.keys. */ function (k) { out[k] = motion[k]; });
    return out;
  }

  // ── Page content ──────────────────────────────────────────────────────

  const PLACEHOLDER = /^(headline|heading|title|subtitle|text|text content|body|body text|description|brand|brand name|button|cta|link|name|item|lorem.*|\.\.\.|tbd|n\/a|your .*|insert .*)$/i;

  /** Compute pick. Returns the result of replace. */
  function pick(value, fallback, max) {
    const s = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : (typeof value === 'number' ? String(value) : '');
    if (!s || PLACEHOLDER.test(s) || /lorem ipsum|<[^>]+>/i.test(s)) return fallback;
    const limit = max || 220;
    if (s.length <= limit) return s;
    const cut = s.slice(0, limit + 1);
    const space = cut.lastIndexOf(' ');
    return (space > limit * 0.5 ? cut.slice(0, space) : s.slice(0, limit)).replace(/[,;:\-–—\s]+$/, '');
  }

  // Short UI labels are never cut mid-phrase: too long or dangling ("Learn about our") → fallback.
  /** Compute label. Returns s. */
  function label(value, fallback, max) {
    const s = pick(value, '', 400);
    if (!s || s.length > max || /\s(our|the|a|an|of|to|and|for|your|with|in|at|by|on)$/i.test(s)) return fallback;
    return s;
  }

  /** Compute list. Returns out. */
  function list(value, n, fallback, map) {
    const src = Array.isArray(value) ? value : [];
    const out = [];
    for (let i = 0; i < n; i++) out.push(map(src[i], fallback[i % fallback.length], i));
    return out;
  }

  /** Compute subject of. */
  function subjectOf(brief) {
    return String(brief || '')
      .replace(/^(please\s+)?(create|build|design|make|generate)\s+(me\s+)?(?:an|a|the)?\s*/i, '')
      .replace(/^(?:modern\s+|beautiful\s+)?(?:landing page|website|web site|site|homepage|home page|page)\s+(?:for|about)\s+(?:an|a|the)?\s*/i, '')
      .replace(/\b(landing pages?|websites?|web sites?|homepages?|home pages?)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[.!]+$/, '')
      .trim() || 'a modern brand';
  }

  /** Check whether luxury brief. Returns the result of test. */
  function isLuxuryBrief(brief) {
    return /luxury|watch|jewel|fashion|couture|perfume|fragrance|hotel|premium|atelier|wine|editorial/i.test(brief || '');
  }

  // ── Page plan ─────────────────────────────────────────────────────────

  const PAGE_ALIASES = {
    signin: 'login', logon: 'login', register: 'signup', createaccount: 'signup', createanaccount: 'signup',
    joinus: 'signup', contactus: 'contact', getintouch: 'contact', aboutus: 'about', ourstory: 'about', homepage: 'home',
    faq: 'help', faqs: 'help', support: 'help', docs: 'help', documentation: 'help', knowledgebase: 'help',
  };

  // Links resolve by this key, so "Log in", "Sign in" and "login" reach the same page.
  /** Compute page key. */
  function pageKey(text) {
    const k = String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    return PAGE_ALIASES[k] || k;
  }

  const PAGE_TYPES = [
    { kind: 'login', name: 'Log in', re: /\b(log ?-?in|sign ?-?in)\b/ },
    { kind: 'signup', name: 'Sign up', re: /\b(sign ?-?up|registration|register|create (an )?account)\b/ },
    { kind: 'contact', name: 'Contact', re: /\b(contact|get in touch|booking|reservations?)\b/ },
    { kind: 'about', name: 'About', re: /\b(about|our story|team)\b/ },
    { kind: 'help', name: 'Help', re: /\b(help|faq|faqs|support|docs?|documentation|knowledge\s*base)\b/ },
    { kind: 'offer', name: '', re: /\b(services|pricing|plans|menu|shop|products|collections?|portfolio|rooms|classes|gallery|features)\b/ },
  ];

  const OFFER_SLUGS = {
    services: 1, pricing: 1, plans: 1, menu: 1, shop: 1, products: 1, collection: 1, collections: 1,
    portfolio: 1, rooms: 1, classes: 1, gallery: 1, features: 1,
  };

  /** Compute offer name. */
  function offerName(brief, word) {
    if (word) return word.charAt(0).toUpperCase() + word.slice(1);
    const t = String(brief || '').toLowerCase();
    if (/watch|jewel|fashion|couture|perfume|fragrance|furniture|ceramic|wine/.test(t)) return 'Collection';
    if (/restaurant|cafe|café|coffee|bakery|bar\b|bistro|kitchen|pizza|food/.test(t)) return 'Menu';
    if (/hotel|resort|inn\b|lodge/.test(t)) return 'Rooms';
    if (/software|app\b|saas|platform|startup|tool/.test(t)) return 'Features';
    return 'Services';
  }

  /** Compute title page name. Returns the result of String.split.filter.map.join. */
  function titlePageName(name) {
    return String(name || '').split(/[\s_-]+/).filter(Boolean).map(/** Combine w.char at.to upper case and w.slice.to lower case. */ function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(' ');
  }

  /** Create page. Returns an object containing kind, name, slug. */
  function makePage(kind, name) {
    return { kind: kind, name: name, slug: kind === 'landing' ? 'home' : pageKey(name) };
  }

  const PAGE_KIND_ORDER = ['landing', 'about', 'offer', 'help', 'contact', 'login', 'signup'];

  /** Compute kind from page name. */
  function kindFromPageName(name, slug) {
    const k = pageKey(slug || name);
    if (k === 'home' || k === 'landing' || k === 'index') return 'landing';
    if (k === 'about' || k === 'aboutus' || k === 'ourstory') return 'about';
    if (k === 'contact' || k === 'contactus' || k === 'getintouch') return 'contact';
    if (k === 'login' || k === 'signin') return 'login';
    if (k === 'signup' || k === 'register' || k === 'join') return 'signup';
    if (k === 'help' || k === 'faq' || k === 'support' || k === 'docs' || k === 'documentation') return 'help';
    if (OFFER_SLUGS[k]) return 'offer';
    // Keep custom page names as their own kind so Help/Blog don't collide with Services.
    if (k) return k;
    return 'offer';
  }

  /** Check whether site content. */
  function hasSiteContent(ctx) {
    if (ctx && ctx.elements && ctx.elements.length >= 4) return true;
    try {
      if (typeof State !== 'undefined' && State.get) {
        const pages = State.get('pages') || [];
        if (pages.some(/** Reuse pg and select pg.layer order and select pg.layer order.length or select pg.raw page html. */ function (pg) { return pg && ((pg.layerOrder && pg.layerOrder.length) || pg.rawPageHtml); })) return true;
      }
    } catch (_) {}
    return false;
  }

  /** "create a help page" / "create i help page" / "add FAQ page" → one named page. */
  function parseNamedPageRequest(text, brief) {
    const raw = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const m = raw.match(
      /\b(?:add|create|make|build|need|want|include)(?:\s+(?:a|an|the|i|my|our|new|another)){0,4}\s+([a-z][a-z0-9]*(?:\s+[a-z][a-z0-9]*){0,2})\s+pages?\b/
    );
    if (!m) return null;
    const name = String(m[1] || '').trim();
    if (!name || /\band\b/.test(name)) return null;
    const kind = kindFromPageName(name, name);
    if (kind === 'landing') return makePage('landing', 'Home');
    if (kind === 'about') return makePage('about', 'About');
    if (kind === 'contact') return makePage('contact', 'Contact');
    if (kind === 'login') return makePage('login', 'Log in');
    if (kind === 'signup') return makePage('signup', 'Sign up');
    if (kind === 'help') return makePage('help', 'Help');
    if (kind === 'offer') return makePage('offer', offerName(brief || text, name.split(/\s+/)[0]));
    return makePage(kind, titlePageName(name));
  }

  /** Parse add pages. Returns the result of sortPagesCanonically. */
  function parseAddPages(text, brief) {
    const t = ' ' + String(text || '').toLowerCase() + ' ';
    const out = [];
    const seen = {};
    /** Push kind and name. */
    function push(kind, name) {
      if (seen[kind]) return;
      seen[kind] = 1;
      out.push(makePage(kind, name));
    }
    PAGE_TYPES.forEach(/** Apply t.match and push to this entry. */ function (type) {
      if (!type.re.test(t)) return;
      const hit = t.match(type.re);
      push(type.kind, type.name || offerName(brief || text, type.kind === 'offer' && hit ? hit[1] : ''));
    });
    if (!out.length) {
      const named = parseNamedPageRequest(text, brief);
      if (named) push(named.kind, named.name);
    }
    if (!out.length && /\b(another|more|extra|inner|new)\s+pages?\b|\badd (a )?page\b/.test(t)) {
      push('about', 'About');
      push('offer', offerName(brief || text, ''));
      push('contact', 'Contact');
    }
    if (!out.length && /\bcontact\b/.test(t)) push('contact', 'Contact');
    if (!out.length && /\babout\b/.test(t)) push('about', 'About');
    if (!out.length && /\b(help|faq|support)\b/.test(t)) push('help', 'Help');
    return sortPagesCanonically(out);
  }

  /** Compute wants add page. */
  function wantsAddPage(text, ctx) {
    const t = String(text || '').toLowerCase().trim();
    if (!t || !hasSiteContent(ctx)) return false;
    // Full new site / landing for a brand is generate, not add-page.
    if (/\b(website|web site|landing page)\s+for\b/.test(t) && isCreateBrief(t)) return false;
    if (/\b(add|create|make|need|want|build|include)\b.{0,48}\b(page|pages)\b/.test(t)) return true;
    if (/\b(contact|about|services|pricing|plans|menu|shop|products|collection|portfolio|features|login|sign ?-?up|help|faq|support|docs?)\s+page\b/.test(t)) return true;
    if (/\b(another|more|extra|inner)\s+pages?\b|\bpages? for (contact|about|services|help)\b/.test(t)) return true;
    return false;
  }

  /** Compute existing site pages. Returns out. */
  function existingSitePages() {
    const out = [];
    try {
      if (typeof State === 'undefined' || !State.get) return out;
      if (State._flushActivePage) State._flushActivePage();
      (State.get('pages') || []).forEach(/** Apply pageKey and kindFromPageName to this entry. */ function (pg) {
        if (!pg) return;
        const slug = pg.slug || pageKey(pg.name) || 'page';
        out.push({
          id: pg.id,
          name: pg.name || 'Page',
          slug: slug,
          kind: kindFromPageName(pg.name, slug),
        });
      });
    } catch (_) {}
    return out;
  }

  /** Sort pages canonically. Returns the result of slice.sort. */
  function sortPagesCanonically(pages) {
    return (pages || []).slice().sort(/** Compute locale compare. */ function (a, b) {
      const ia = PAGE_KIND_ORDER.indexOf(a.kind);
      const ib = PAGE_KIND_ORDER.indexOf(b.kind);
      const oa = ia < 0 ? 50 : ia;
      const ob = ib < 0 ? 50 : ib;
      if (oa !== ob) return oa - ob;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }

  /** Compute area of. */
  function areaOf(el) {
    return (el && el.width || 0) * (el && el.height || 0);
  }

  /** Pull brand + palette + type from the live canvas so new pages match. */
  function specFromCanvas(elements, brief) {
    const list = Array.isArray(elements) ? elements : [];
    const base = fallbackSpec(brief || 'Continue this brand website.');
    const brandEl = list.find(/** Reuse el and check el.type against text and test the text against this pattern. */ function (el) {
      return el && el.type === 'text' && /^(brand|footer brand|side brand)$/i.test(el.label || '');
    }) || list.find(/** Complete list.find; run String. */ function (el) {
      return el && el.type === 'text' && (el.fontWeight || 400) >= 600 && (el.fontSize || 0) >= 16 && String(el.text || '').length <= 28;
    });
    const brand = pick(brandEl && brandEl.text, base.brand, 28);
    const blocks = list.filter(/** Reuse el and check el.type against frame or check el.type against rect and compute solid hex. */ function (el) {
      return el && (el.type === 'frame' || el.type === 'rect') && solidHex(el.fill);
    }).slice().sort(/** Compare area of with area of. */ function (a, b) { return areaOf(b) - areaOf(a); });
    const bg = solidHex(blocks[0] && blocks[0].fill) || base.palette.bg;
    const surfaceBlock = blocks.find(/** Complete blocks.find; run solidHex and areaOf. */ function (el) {
      const f = solidHex(el.fill);
      return f && f !== bg && areaOf(el) < areaOf(blocks[0]) * 0.85;
    });
    const surface = solidHex(surfaceBlock && surfaceBlock.fill) || base.palette.surface;
    const btn = list.find(/** Reuse el and check el.type against rect or check el.type against form-button and test the text against this pattern and compute solid hex. */ function (el) {
      return el && (el.type === 'rect' || el.type === 'form-button') && /button|cta/i.test(el.label || '') && solidHex(el.fill || el.color);
    });
    const primary = solidHex((btn && (btn.fill || btn.color))) || base.palette.primary;
    const heading = list.find(/** Complete list.find; run test. */ function (el) {
      return el && el.type === 'text' && (/heading/i.test(el.label || '') || (el.fontSize || 0) >= 36);
    });
    const body = list.find(/** Complete list.find; run test. */ function (el) {
      return el && el.type === 'text' && (/body|text|hero text/i.test(el.label || '') || ((el.fontSize || 0) >= 14 && (el.fontSize || 0) <= 20));
    });
    const text = solidHex(heading && heading.textColor) || solidHex(body && body.textColor) || base.palette.text;
    const muted = solidHex(body && body.textColor) && solidHex(body.textColor) !== text
      ? solidHex(body.textColor)
      : base.palette.muted;
    const headingStyle = heading && /serif|fraunces|playfair|garamond|georgia|editorial/i.test(heading.fontFamily || '')
      ? 'serif'
      : (base.headingStyle || 'sans');
    const navLabels = list.filter(/** Reuse el and check el.type against text and test the text against this pattern. */ function (el) {
      return el && el.type === 'text' && /nav link/i.test(el.label || '');
    }).map(/** Trim the supplied value. */ function (el) { return String(el.text || '').trim(); }).filter(Boolean);
    const raw = {
      brand: brand,
      headingStyle: headingStyle,
      palette: { bg: bg, surface: surface, text: text, muted: muted, primary: primary },
      nav: navLabels.length ? navLabels : base.nav,
      hero: {
        heading: pick(heading && heading.text, base.hero.heading, 80),
        body: pick(body && body.text, base.hero.body, 220),
      },
    };
    return normalizeSpec(raw, brief || ('Continue the ' + brand + ' website.'));
  }

  /** Compute plan brief. Returns an object containing site, pages. */
  function planBrief(brief) {
    const t = ' ' + String(brief || '').toLowerCase() + ' ';
    // Explicit single-page / auth-only asks stay one page; everything else ships a real site.
    const single = /\b(landing page|one-?page|single[- ]page|just (a|an|the|one)|only (a|an|the|one))\b/.test(t) ||
      (!/\bpages\b/.test(t) && /\b(log ?-?in|sign ?-?(in|up)|register|registration|contact|about|help|faq|support|services|pricing|menu|shop|products|collection|portfolio|rooms|classes|gallery|features) (page|screen|form)\b/.test(t));
    const listed = [];
    if (/\bpages\b/.test(t) || /\b(website|web site|multi-?page|full site)\b/.test(t)) {
      PAGE_TYPES.map(/** Choose the value for the matching condition. */ function (type) {
        const hit = t.match(type.re);
        return hit ? { type: type, at: hit.index, word: hit[1] } : null;
      }).filter(Boolean).sort(/** Compare a.at with b.at. */ function (a, b) { return a.at - b.at; }).forEach(/** Apply makePage and offerName to this entry. */ function (hit) {
        listed.push(makePage(hit.type.kind, hit.type.name || offerName(brief, hit.type.kind === 'offer' ? hit.word : '')));
      });
    }
    const one = /** Compute one. Returns an object containing site, pages. */ function (kind, name) { return { site: false, pages: [makePage(kind, name)] }; };
    if (single) {
    if (!/\blanding page\b/.test(t)) {
      if (PAGE_TYPES[0].re.test(t)) return one('login', 'Log in');
      if (PAGE_TYPES[1].re.test(t)) return one('signup', 'Sign up');
      if (/\b(contact|get in touch|booking|reservation) (page|form|us)\b/.test(t)) return one('contact', 'Contact');
      if (/\babout( us)? page\b/.test(t)) return one('about', 'About');
        if (/\b(help|faq|support|docs?) page\b/.test(t)) return one('help', 'Help');
      const offer = t.match(/\b(services|pricing|plans|menu|shop|products|collection|portfolio|rooms|classes|gallery|features) page\b/);
      if (offer) return one('offer', offerName(brief, offer[1]));
    }
    return one('landing', 'Home');
    }
    const pages = listed.slice();
    const authOnly = pages.length && pages.every(/** Check p.kind against login or check p.kind against signup. */ function (p) { return p.kind === 'login' || p.kind === 'signup'; });
    if (!pages.length) {
      return { site: false, pages: [makePage('landing', 'Home')] };
    }
    if (!authOnly && /\b(home|homepage|landing|website|site)\b/.test(t)) {
      if (!pages.some(/** Check p.kind against landing. */ function (p) { return p.kind === 'landing'; })) pages.unshift(makePage('landing', 'Home'));
    }
    return { site: pages.length > 1, pages: sortPagesCanonically(pages).slice(0, 6) };
  }

  /** Clone a multi-page proposal under alternate recipes so Apply can offer real design choices. */
  function siteVariations(pages, recipes) {
    return (recipes || []).map(/** Build a result with id, label, summary, pages. */ function (recipe) {
      return {
        id: recipe.id,
        label: recipe.label,
        summary: recipe.summary,
        pages: (pages || []).map(/** Build a result with name, slug, kind, elements. */ function (pg) {
          const els = (pg.elements || []).map(/** Compute assign or reuse el. */ function (el) {
            const patch = stylePatch(el, recipe);
            return Object.keys(patch).length ? Object.assign({}, el, patch) : el;
          });
          return { name: pg.name, slug: pg.slug, kind: pg.kind, elements: els };
        }),
      };
    });
  }

  const SECTIONS = {
    landing: ['nav', 'hero', 'proof', 'products', 'story', 'quote', 'cta', 'footer'],
    about: ['nav', 'intro', 'story', 'proof', 'quote', 'cta', 'footer'],
    offer: ['nav', 'intro', 'products', 'quote', 'cta', 'footer'],
    help: ['nav', 'intro', 'products', 'cta', 'footer'],
    contact: ['nav', 'contact', 'footer'],
    login: ['auth'],
    signup: ['auth'],
  };

  const ALLOWED_SECTIONS = {
    nav: 1, hero: 1, intro: 1, proof: 1, products: 1, story: 1, quote: 1,
    contact: 1, auth: 1, cta: 1, footer: 1,
  };

  const IMAGE_SLOT_RE = /^(hero|story|product\d+)$/;

  /** How many pages the user asked for (0 = unspecified). */
  function requestedPageCount(text) {
    const t = String(text || '').toLowerCase();
    const n = t.match(/\b(\d{1,2})\s*pages?\b/);
    if (n) return clamp(parseInt(n[1], 10), 1, 12);
    const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    const w = t.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b/);
    return w ? words[w[1]] : 0;
  }

  /**
   * Image slots the plan chose — never a fixed set of 5.
   * Prefer raw.imageSlots from the model; else derive from each page's sections
   * and how many product items the model actually returned.
   */
  function imageKeys(pages, raw, spec) {
    raw = raw && typeof raw === 'object' ? raw : {};
    // Explicit imageSlots from the model wins — including [] meaning no photos.
    if (Array.isArray(raw.imageSlots)) {
      return raw.imageSlots.map(/** Trim the supplied value. */ function (s) { return String(s || '').toLowerCase().trim(); })
        .filter(/** Test the text against this pattern. */ function (s) { return IMAGE_SLOT_RE.test(s); })
        .slice(0, 8);
    }
    if (raw.images === false || raw.imageCount === 0) return [];
    const keys = {};
    let productSlots = 0;
    (pages || []).forEach(/** Update keys.hero, keys.story, productSlots from the current entry. */ function (page) {
      const s = Array.isArray(page.sections) && page.sections.length
        ? page.sections
        : [];
      if (s.indexOf('hero') >= 0 || s.indexOf('auth') >= 0) keys.hero = 1;
      if (s.indexOf('story') >= 0) keys.story = 1;
      if (s.indexOf('products') >= 0) productSlots = 1;
    });
    if (productSlots) {
      const items = spec && spec.products && Array.isArray(spec.products.items) ? spec.products.items.length : 0;
      const n = items > 0 ? clamp(items, 1, 6) : 0;
      for (let i = 0; i < n; i++) keys['product' + i] = 1;
    }
    let out = Object.keys(keys);
    if (typeof raw.imageCount === 'number' && isFinite(raw.imageCount)) {
      out = out.slice(0, clamp(Math.round(raw.imageCount), 0, 8));
    }
    return out;
  }

  /** Compute email of. Returns the value selected by the condition. */
  function emailOf(value, domain) {
    const s = pick(value, '', 60);
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s) ? s : 'hello@' + domain;
  }

  /** Normalize extras. Returns out. */
  function normalizeExtras(raw, spec) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const b = spec.brand;
    const domain = (b.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '') || 'studio') + '.com';
    /** Read k. Returns the value selected by the condition. */
    function get(k) { return raw[k] && typeof raw[k] === 'object' ? raw[k] : {}; }
    const about = get('about');
    const offer = get('offer');
    const help = get('help');
    const contact = get('contact');
    const login = get('login');
    const signup = get('signup');
    const out = {
      domain: domain,
      about: {
        kicker: pick(about.kicker, 'About ' + b, 32),
        heading: pick(about.heading, spec.story.heading, 80),
        body: pick(about.body, spec.story.body, 260),
      },
      offer: {
        kicker: pick(offer.kicker, spec.products.kicker, 32),
        heading: pick(offer.heading, spec.products.heading, 80),
        body: pick(offer.body, spec.products.body, 220),
      },
      help: {
        kicker: pick(help.kicker, 'Help center', 32),
        heading: pick(help.heading, 'How can we help?', 80),
        body: pick(help.body, 'Answers to common questions about ' + b + '.', 260),
      },
      contact: {
        kicker: pick(contact.kicker, 'Contact', 32),
        heading: pick(contact.heading, 'We would love to hear from you.', 70),
        body: pick(contact.body, 'Send a note and we will reply within one working day.', 220),
        email: emailOf(contact.email, domain),
        phone: pick(contact.phone, '+1 (555) 014-2290', 24),
        address: pick(contact.address, 'Visits by appointment', 60),
        submit: label(contact.submit, 'Send message', 22),
      },
      login: {
        heading: pick(login.heading, 'Welcome back.', 48),
        body: pick(login.body, 'Sign in to your ' + b + ' account.', 140),
        submit: label(login.submit, 'Sign in', 20),
        alt: pick(login.alt, 'New to ' + b + '?', 48),
        altLink: label(login.altLink, 'Create an account', 24),
      },
      signup: {
        heading: pick(signup.heading, 'Create your account.', 48),
        body: pick(signup.body, 'Join ' + b + ' in under a minute.', 140),
        submit: label(signup.submit, 'Create account', 20),
        alt: pick(signup.alt, 'Already have an account?', 48),
        altLink: label(signup.altLink, 'Sign in', 24),
      },
    };
    // Custom page kinds (blog, careers, …) keep their own intro copy when the model returns it.
    Object.keys(raw).forEach(/** Update out.k from Object.keys. */ function (k) {
      if (out[k] || typeof raw[k] !== 'object' || !raw[k]) return;
      const g = raw[k];
      if (!(g.heading || g.body || g.kicker)) return;
      out[k] = {
        kicker: pick(g.kicker, titlePageName(k), 32),
        heading: pick(g.heading, titlePageName(k), 80),
        body: pick(g.body, '', 260),
      };
    });
    return out;
  }

  /** Compute brief kind. */
  function briefKind(brief) {
    const t = String(brief || '').toLowerCase();
    if (/bakery|bread|pastry|restaurant|cafe|café|coffee|tea\b|bar\b|bistro|kitchen|pizza|food|brew|roaster/.test(t)) return 'food';
    if (/universit|college|campus|academy|school\b|education|admissions?/.test(t)) return 'education';
    if (/yoga|fitness|gym|wellness|spa\b|salon|clinic|dental|dentist|doctor|health|therapy/.test(t)) return 'care';
    if (/law|legal|attorney|accountant|architect|agency|studio|consult/.test(t)) return 'studio';
    if (/shop|store|retail|boutique|florist|flower|clothing/.test(t)) return 'shop';
    if (/software|saas|app\b|platform|startup|dashboard|workflow|project/.test(t)) return 'product';
    return 'general';
  }

  /** Check whether generic brand name. */
  function isGenericBrandName(name) {
    const n = String(name || '').trim();
    if (!n || n.length < 2) return true;
    if (isMetaChatCommand(n) || /try another|follow-up/i.test(n)) return true;
    // "Luxury Watch Company", "Premium Coffee Brand", etc. — category phrases, not names.
    if (/\b(company|brand|business|startup|agency|studio|shop|store|website|page|inc|llc|ltd)\b/i.test(n) &&
        /\b(luxury|premium|modern|best|watch|watches|jewelry|coffee|restaurant|fashion|tech)\b/i.test(n)) {
      return true;
    }
    if (/^(luxury|premium|modern)\s+\w+(\s+\w+)?$/i.test(n) && /\b(watch|watches|jewelry|coffee|fashion)\b/i.test(n)) {
      return true;
    }
    return false;
  }

  /** Compute invent brand. Returns the result of words.map.join.slice. */
  function inventBrand(brief, subject) {
    const s = String(subject || subjectOf(brief) || brief || '');
    if (/watch|horolog/i.test(s) || isLuxuryBrief(brief)) {
      const watchNames = ['Maison Varel', 'Horizon Timepieces', 'Aurelius', 'ChronoLux', 'Nocturne & Co'];
      return watchNames[Math.abs(hashStr(s)) % watchNames.length];
    }
    if (/universit|college|campus|academy|school/i.test(s)) {
      const names = ['Meridian University', 'Northbridge College', 'Harbor Academy', 'Ellison Institute', 'Summit College'];
      return names[Math.abs(hashStr(s)) % names.length];
    }
    if (/coffee|cafe|café|roaster/i.test(s)) return 'Hearth & Rye';
    if (/restaurant|kitchen|bistro/i.test(s)) return 'Field & Ember';
    const stop = { a: 1, an: 1, the: 1, for: 1, and: 1, with: 1, of: 1, to: 1, my: 1, our: 1, in: 1, on: 1,
      luxury: 1, premium: 1, modern: 1, company: 1, brand: 1, business: 1, website: 1, page: 1, landing: 1, site: 1 };
    const words = s.split(/\s+/).filter(/** Reuse w and exclude stop. */ function (w) { return w && !stop[w.toLowerCase()]; }).slice(0, 2);
    if (!words.length) return 'Fieldnote';
    return words.map(/** Combine w.char at.to upper case and w.slice.to lower case. */ function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(' ').slice(0, 28);
  }

  /** Hash str. Returns h. */
  function hashStr(s) {
    let h = 0;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h) + str.charCodeAt(i) | 0;
    return h;
  }

  /** Compute brand from. Returns the result of name.slice. */
  function brandFrom(subject) {
    const stop = { a: 1, an: 1, the: 1, for: 1, and: 1, with: 1, of: 1, to: 1, my: 1, our: 1, in: 1, on: 1,
      luxury: 1, premium: 1, modern: 1, company: 1, brand: 1, business: 1, website: 1, page: 1, landing: 1, site: 1 };
    const words = String(subject || '').split(/\s+/).filter(/** Reuse w and exclude stop. */ function (w) { return w && !stop[w.toLowerCase()]; }).slice(0, 3);
    const name = (words.length ? words : []).map(/** Combine w.char at.to upper case and w.slice. */ function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
    if (!name || isGenericBrandName(name)) return inventBrand(subject, subject);
    return name.slice(0, 28);
  }

  /** Drop chat commands so “try another image” never becomes the brand or footer copy. */
  function isMetaChatCommand(text) {
    const t = String(text || '').replace(/^Follow-up:\s*/i, '').trim();
    if (!t) return true;
    if (wantsSwapImage(t)) return true;
    if (/^(different design|another design|new design|undo|apply)\b/i.test(t)) return true;
    if (/^(try again|one more|next one)\b/i.test(t)) return true;
    return false;
  }

  /** Clean design brief. Returns the result of String.split.map.filter.join.trim. */
  function cleanDesignBrief(brief) {
    return String(brief || '')
      .split(/\n+/)
      .map(/** Trim the supplied value. */ function (line) { return line.replace(/^Follow-up:\s*/i, '').trim(); })
      .filter(/** Reuse line and exclude is meta chat command. */ function (line) { return line && !isMetaChatCommand(line); })
      .join('\n')
      .trim();
  }

  /** Compute brand from canvas. Returns the result of raw.slice. */
  function brandFromCanvas(elements) {
    const brandEl = (elements || []).find(/** Reuse el and check el.type against text and test the text against this pattern. */ function (el) {
      return el && el.type === 'text' && /^brand$/i.test(String(el.label || ''));
    });
    const raw = brandEl && String(brandEl.text || '').trim();
    if (!raw || isMetaChatCommand(raw) || /try another|follow-up/i.test(raw)) return '';
    if (isGenericBrandName(raw)) return '';
    return raw.slice(0, 40);
  }

  /** Prefer a real name; invent one when the brief/LLM returns a category (“Luxury Watch Company”). */
  function resolveBrand(brief, preferred) {
    const clean = cleanDesignBrief(brief);
    const cand = String(preferred || '').trim();
    if (cand && !isGenericBrandName(cand) && !isMetaChatCommand(cand) && !/try another|follow-up/i.test(cand)) {
      return cand.slice(0, 40);
    }
    return inventBrand(clean || brief, subjectOf(clean || brief));
  }

  /** Compute photo domain. Returns an object containing primary, fallbacks, required. */
  function photoDomain(brief, spec) {
    const t = [
      brief || '',
      (spec && spec.imageStyle) || '',
      (spec && spec.brand) || '',
      (spec && spec.hero && spec.hero.image) || '',
    ].join(' ');
    if (/watch|horolog|timepiece|calibre|wristwatch|dial|movement/i.test(t)) {
      return {
        primary: 'luxury mechanical wristwatch',
        fallbacks: [
          'luxury wristwatch product photo',
          'mechanical watch movement macro',
          'gold dress watch dark background',
        ],
        required: /watch|wristwatch|timepiece|horolog|movement|dial|calibre/i,
      };
    }
    if (/universit|college|campus|academy|school|education|admissions|meridian/i.test(t)) {
      return {
        primary: 'university campus architecture',
        fallbacks: [
          'college campus students walking',
          'university library reading room',
          'historic university quad autumn',
        ],
        required: /campus|universit|college|library|student|lecture|academic|school|quad/i,
      };
    }
    if (/coffee|cafe|café|bakery|restaurant|food/i.test(t)) {
      return {
        primary: 'artisan coffee food photography',
        fallbacks: ['coffee cup steam cafe', 'fresh bakery bread', 'restaurant plating'],
        required: /coffee|cafe|bakery|bread|food|restaurant|dish/i,
      };
    }
    return {
      primary: String((spec && spec.imageStyle) || subjectOf(brief) || 'editorial product photography').slice(0, 80),
      fallbacks: ['editorial product photography', 'studio product photo'],
      required: null,
    };
  }

  /** Compute photo query for slot. Returns the result of q.split.slice.join. */
  function photoQueryForSlot(slotPrompt, spec, brief) {
    const domain = photoDomain(brief, spec);
    let q = String(slotPrompt || (spec && spec.imageStyle) || domain.primary || '')
      .replace(/\b(no text|no words|no logo|watermark|dramatic|soft|light|studio|photo|photograph|professional|editorial)\b/gi, ' ')
      .replace(/[^\w\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!q || q.split(/\s+/).length < 2) q = domain.primary;
    if (domain.required && !domain.required.test(q)) {
      q = (domain.primary + ' ' + q).trim();
    }
    // Keep enough signal for the library — not three random tokens from a headline.
    return q.split(/\s+/).slice(0, 8).join(' ');
  }

  // Written from the brief. Each kind is a different page, not one template with new photos.
  /** Compute draft spec. Returns an object containing brand, layout, headingStyle, palette, imageStyle, nav. */
  function draftSpec(brief, subject) {
    const kind = briefKind(brief);
    const brand = brandFrom(subject);
    const thing = subject.charAt(0).toLowerCase() + subject.slice(1);
    if (kind === 'food') {
      return {
        brand: brand, layout: 'poster', headingStyle: 'serif',
        palette: { bg: '#1C1410', surface: '#2A211C', text: '#F6F0E8', muted: '#C4B5A5', primary: '#E7A15A' },
        imageStyle: thing + ', natural light, no text',
        nav: ['Menu', 'Story', 'Visit', 'Catering'], navCta: 'Reserve a table',
        hero: {
          kicker: 'Open from early morning',
          heading: 'Served the day it is made.',
          body: brand + ' prepares ' + thing + ' in small batches and puts it out while it is still fresh.',
          cta: 'See today’s menu', secondary: 'Find the shop',
          image: thing + ' on a wooden counter, morning window light, no text',
        },
        stats: [{ value: 'Daily', label: 'Made in house' }, { value: '40', label: 'Seats in the room' }, { value: '1', label: 'Neighborhood' }],
        products: {
          kicker: 'From the pass',
          heading: 'What leaves the kitchen today.',
          body: 'The board changes with the market. These three stay because people ask for them by name.',
          items: [
            { name: 'The house one', detail: 'What regulars order before they sit', price: '$8', image: thing + ' signature dish, close up, warm light' },
            { name: 'The seasonal', detail: 'Whatever was delivered this morning', price: '$16', image: thing + ' seasonal dish, restaurant light' },
            { name: 'The shared plate', detail: 'For the table, not for later', price: '$12', image: thing + ' shared plate on a table, afternoon light' },
          ],
        },
        story: {
          kicker: 'The room',
          heading: 'A small kitchen with the door open.',
          body: 'We started ' + brand + ' so ' + thing + ' would have a counter of its own, not a line on someone else’s menu.',
          points: [
            { title: 'Bought that morning', body: 'If it is not fresh, it is not on the board.' },
            { title: 'Cooked in view', body: 'The pass faces the room. Nothing is hidden in the back.' },
            { title: 'Enough, then we stop', body: 'When the tray is empty, that item is done for the day.' },
          ],
          image: 'cooks working an open kitchen pass, warm light, no text',
        },
        quote: { text: 'I plan the morning around whatever they pulled out of the oven.', name: 'Luis Ortega', role: 'Lives two streets away' },
        cta: { heading: 'Save a seat for this week.', body: 'Walk-ins are welcome. A note helps on Fridays.', button: 'Request a table' },
        footer: {
          tagline: brand + ' — ' + thing + ', served the day it is made.',
          columns: [
            { title: 'Eat', links: ['Menu', 'Catering', 'Private'] },
            { title: 'Visit', links: ['Hours', 'Map', 'Parking'] },
            { title: 'House', links: ['Story', 'Suppliers', 'Jobs'] },
          ],
        },
      };
    }
    if (kind === 'care') {
      return {
        brand: brand, layout: 'stack', headingStyle: 'serif',
        palette: { bg: '#F3F6F4', surface: '#E4EEE8', text: '#14241C', muted: '#4B6358', primary: '#1F7A4D' },
        imageStyle: thing + ', calm daylight, no text',
        nav: ['Practice', 'Visits', 'Patients', 'Visit'], navCta: 'Book a visit',
        hero: {
          kicker: 'Care, without the rush',
          heading: 'A quieter hour at ' + brand + '.',
          body: 'Appointments run long enough to explain the plan, and short enough that you leave knowing the next step for ' + thing + '.',
          cta: 'Book a visit', secondary: 'How a visit works',
          image: thing + ' treatment room in soft daylight, empty chair, no text',
        },
        stats: [{ value: '45m', label: 'First visits' }, { value: '6', label: 'People on the team' }, { value: 'Same week', label: 'New patient openings' }],
        products: {
          kicker: 'Visits',
          heading: 'Three ways to start.',
          body: 'Pick the visit that matches what you need. We will tell you the price before you sit down.',
          items: [
            { name: 'First consult', detail: 'History, exam, and a written plan', price: '$90', image: thing + ' consultation room, daylight, no people, no text' },
            { name: 'Follow-up', detail: 'For a plan that is already underway', price: '$60', image: thing + ' follow up room, soft light, no text' },
            { name: 'Family hour', detail: 'Two people, one appointment', price: '$150', image: 'bright waiting room with plants, no text' },
          ],
        },
        story: {
          kicker: 'The practice',
          heading: 'You should not have to translate the visit afterward.',
          body: brand + ' writes the plan in plain language and sends it the same day, so ' + thing + ' does not turn into homework.',
          points: [
            { title: 'One clinician', body: 'The person you meet is the person who treats you.' },
            { title: 'A written plan', body: 'Steps, cost, and timing, in one page.' },
            { title: 'A real reply', body: 'Questions after the visit come back to a person, not a queue.' },
          ],
          image: 'clinician writing notes at a wooden desk, soft daylight, no text',
        },
        quote: { text: 'They told me the price and the plan before anything started. I have not had that anywhere else.', name: 'Helen Park', role: 'Patient since last spring' },
        cta: { heading: 'Take the first hour.', body: 'New visits are open this month. Tell us what you want to sort out.', button: 'Request a time' },
        footer: {
          tagline: brand + ' — a small practice for ' + thing + '.',
          columns: [
            { title: 'Visits', links: ['Consult', 'Follow-up', 'Fees'] },
            { title: 'Practice', links: ['Team', 'Approach', 'Questions'] },
            { title: 'Visit', links: ['Hours', 'Map', 'Contact'] },
          ],
        },
      };
    }
    if (kind === 'studio') {
      return {
        brand: brand, layout: 'editorial', headingStyle: 'serif',
        palette: { bg: '#F7F1E8', surface: '#EFE4D4', text: '#1C1917', muted: '#6B5E53', primary: '#9F1239' },
        imageStyle: thing + ', editorial daylight, no text',
        nav: ['Work', 'Studio', 'Notes', 'Contact'], navCta: 'Start a project',
        hero: {
          kicker: 'Selected work',
          heading: 'Fewer projects. Finished properly.',
          body: brand + ' takes a few ' + thing + ' projects a season. Each one gets a named lead and a finish date.',
          cta: 'See the work', secondary: 'Start a project',
          image: thing + ' project spread on a studio table, daylight, no text',
        },
        stats: [{ value: '8', label: 'Projects a year' }, { value: '1', label: 'Lead on every job' }, { value: '12 wk', label: 'Typical engagement' }],
        products: {
          kicker: 'Engagements',
          heading: 'How a project is shaped.',
          body: 'Three ways to begin. The scope is written down before anyone starts drawing.',
          items: [
            { name: 'Identity', detail: 'Name, voice, and a system you can hand to anyone', price: 'From $8k', image: 'printed identity system on cream paper, studio photo, no text' },
            { name: 'Site', detail: 'A small site with pages you can edit', price: 'From $14k', image: 'website design pinned on a studio wall, no readable text' },
            { name: 'Season', detail: 'A quarter of design, on retainer', price: 'From $6k', image: 'design studio desk with sketches, daylight, no text' },
          ],
        },
        story: {
          kicker: 'Studio',
          heading: 'Fewer projects, finished properly.',
          body: 'We started ' + brand + ' after too many jobs that were approved and never shipped. ' + thing + ' is the work we still want to do.',
          points: [
            { title: 'A written scope', body: 'What is in, what is out, and what done means.' },
            { title: 'One lead', body: 'You are not handed between a pitch team and a production team.' },
            { title: 'Files you own', body: 'The work leaves as source, not as a login we control.' },
          ],
          image: 'two people reviewing prints in a small studio, daylight, no text',
        },
        quote: { text: 'They sent the files, the fonts, and a note about how to change the site ourselves.', name: 'Amira Shah', role: 'Founder, client' },
        cta: { heading: 'Tell us what the work is for.', body: 'A short note is enough. We reply within three days.', button: 'Start a project' },
        footer: {
          tagline: brand + ' — a small studio for ' + thing + '.',
          columns: [
            { title: 'Work', links: ['Selected', 'Notes', 'Archive'] },
            { title: 'Studio', links: ['Approach', 'Clients', 'Jobs'] },
            { title: 'Contact', links: ['Email', 'Visit', 'Start'] },
          ],
        },
      };
    }
    if (kind === 'shop') {
      return {
        brand: brand, layout: 'poster', headingStyle: 'sans',
        palette: { bg: '#111827', surface: '#1F2937', text: '#F9FAFB', muted: '#9CA3AF', primary: '#F59E0B' },
        imageStyle: thing + ', product photography, no text',
        nav: ['Shop', 'Lookbook', 'Stockists', 'Visit'], navCta: 'Shop new',
        hero: {
          kicker: 'New this week',
          heading: 'Goods with a use, not a season.',
          body: brand + ' sells ' + thing + ' we would keep. Small runs, restocked when they are ready, not when a calendar says so.',
          cta: 'Shop the edit', secondary: 'Visit the shop',
          image: thing + ' arranged on a dark table, studio light, no text',
        },
        stats: [{ value: '40', label: 'Pieces in the edit' }, { value: '2', label: 'Drops a month' }, { value: 'Free', label: 'Repairs for a year' }],
        products: {
          kicker: 'The edit',
          heading: 'Three pieces in stock now.',
          body: 'When a run sells through, it leaves the page. These are the ones on the shelf.',
          items: [
            { name: 'The daily', detail: 'The piece people buy first', price: '$48', image: thing + ' hero product on linen, studio photo, no text' },
            { name: 'The pair', detail: 'Made to be used together', price: '$86', image: thing + ' set of two products, studio photo, no text' },
            { name: 'The limited', detail: 'A short run, numbered', price: '$120', image: thing + ' limited product, dark studio background, no text' },
          ],
        },
        story: {
          kicker: 'The shop',
          heading: 'We stock less, and we know where it came from.',
          body: 'Every item at ' + brand + ' has a maker we can name. If we cannot, it does not go on the shelf.',
          points: [
            { title: 'Named makers', body: 'The person who made it is on the product page.' },
            { title: 'Repairs', body: 'Bring it back within a year and we will fix it.' },
            { title: 'No filler', body: 'The edit stays small enough to browse in one visit.' },
          ],
          image: 'independent shop interior with a single wooden table of goods, no text',
        },
        quote: { text: 'I came in for one thing and they told me who made it before they told me the price.', name: 'Jonah Ellis', role: 'Regular' },
        cta: { heading: 'The new run is on the table.', body: 'In the shop this week, and packed the same day for orders.', button: 'Shop new' },
        footer: {
          tagline: brand + ' — ' + thing + ', in small runs.',
          columns: [
            { title: 'Shop', links: ['New', 'Edit', 'Gift'] },
            { title: 'Help', links: ['Shipping', 'Repairs', 'Returns'] },
            { title: 'Visit', links: ['Hours', 'Stockists', 'Contact'] },
          ],
        },
      };
    }
    if (kind === 'product') {
      return {
        brand: brand, layout: 'stack', headingStyle: 'sans',
        palette: { bg: '#F8FAFC', surface: '#E2E8F0', text: '#0F172A', muted: '#475569', primary: '#0F766E' },
        imageStyle: thing + ', product interface in a real room, no readable text',
        nav: ['Product', 'Method', 'Pricing', 'Customers'], navCta: 'Try it',
        hero: {
          kicker: 'For the people doing the work',
          heading: 'The work stays in one list.',
          body: brand + ' is for ' + thing + '. It replaces the spreadsheet and the status meeting, with an owner on every line.',
          cta: 'Start a workspace', secondary: 'See the method',
          image: 'laptop on a desk showing a simple task list, bright room, screen text illegible',
        },
        stats: [{ value: '1 list', label: 'For the whole team' }, { value: '0', label: 'Status meetings required' }, { value: '14 days', label: 'To know if it fits' }],
        products: {
          kicker: 'Included',
          heading: 'What a team actually uses.',
          body: 'Three parts. They share one list, so nothing has to be copied between them.',
          items: [
            { name: 'The list', detail: 'Work, owner, and the next date', price: 'Included', image: 'notebook and laptop with a short task list, bright desk, no readable text' },
            { name: 'The week', detail: 'What moved, in one Friday note', price: 'Included', image: 'printed weekly note on a desk, text out of focus' },
            { name: 'The record', detail: 'Decisions kept next to the work', price: 'Plus', image: 'archive boxes and a laptop in a small office, no text' },
          ],
        },
        story: {
          kicker: 'Method',
          heading: 'Put the work in the list. Stop narrating it.',
          body: 'Teams adopt ' + brand + ' when they are tired of telling the same update in three places. ' + thing + ' gets a line, a person, and a date.',
          points: [
            { title: 'Import the pile', body: 'Bring the sheet you already have. We do not make you retype it.' },
            { title: 'Name an owner', body: 'Every line has one person. Not a committee.' },
            { title: 'Read the week', body: 'Friday’s note is generated from what moved, not from a meeting.' },
          ],
          image: 'small team at a table with laptops closed, one notebook open, daylight',
        },
        quote: { text: 'We stopped rewriting the same update for chat, email, and the deck.', name: 'Priya Raman', role: 'Ops lead' },
        cta: { heading: 'Run one real week on it.', body: 'Fourteen days with your own list. Leave with the export if you do not stay.', button: 'Start a workspace' },
        footer: {
          tagline: brand + ' — one list for ' + thing + '.',
          columns: [
            { title: 'Product', links: ['List', 'Week', 'Pricing'] },
            { title: 'Company', links: ['Method', 'Customers', 'Jobs'] },
            { title: 'Help', links: ['Guide', 'Contact', 'Status'] },
          ],
        },
      };
    }
    if (kind === 'education') {
      return {
        brand: brand, layout: 'cover', headingStyle: 'serif',
        palette: { bg: '#0B1F3A', surface: '#132A4A', text: '#F8FAFC', muted: '#94A3B8', primary: '#F59E0B' },
        imageStyle: 'university campus architecture, autumn light, no text',
        nav: ['Academics', 'Admissions', 'Campus', 'Research'], navCta: 'Apply now',
        hero: {
          kicker: 'Admissions open',
          heading: 'Ideas that outlast the semester.',
          body: brand + ' trains curious minds for research, public service, and work that still matters in twenty years.',
          cta: 'Apply now', secondary: 'Explore programs',
          image: 'historic university campus quad with students, golden hour, no text',
        },
        stats: [
          { value: '12:1', label: 'Student–faculty ratio' },
          { value: '94%', label: 'Employed or in graduate study' },
          { value: '60+', label: 'Countries represented' },
        ],
        products: {
          kicker: 'Programs',
          heading: 'Flagship academic tracks.',
          body: 'Choose a path with depth — not a catalog of vague concentrations.',
          items: [
            { name: 'Public Policy', detail: 'Governance, data, and field placements', price: 'BA / MPP', image: 'university seminar discussion, natural light, no text' },
            { name: 'Climate Science', detail: 'Lab research with coastal fieldwork', price: 'BS / MS', image: 'science laboratory university students, no text' },
            { name: 'Design & Systems', detail: 'Studios that ship into the city', price: 'BDes', image: 'design studio campus workshop, no text' },
          ],
        },
        story: {
          kicker: 'Campus',
          heading: 'A college that still feels like a place.',
          body: 'Libraries with open stacks, labs that run past midnight, and faculty who answer their own doors.',
          points: [
            { title: 'Taught by researchers', body: 'Courses led by people publishing in the field.' },
            { title: 'City as classroom', body: 'Internships and clinics within a short tram ride.' },
            { title: 'Aid that arrives', body: 'Need-aware packages, not brochure promises.' },
          ],
          image: 'university library reading room with tall windows, no text',
        },
        quote: {
          text: 'I came for one department and stayed because the whole campus argued well.',
          name: 'Amelia Cho',
          role: 'Class of 2024',
        },
        cta: {
          heading: 'Start your application this week.',
          body: 'Deadlines, essays, and visit days — in one place.',
          button: 'Begin application',
        },
        footer: {
          tagline: brand + ' — research, teaching, and a campus that holds both.',
          columns: [
            { title: 'Study', links: ['Programs', 'Faculty', 'Calendar'] },
            { title: 'Apply', links: ['Undergraduate', 'Graduate', 'Aid'] },
            { title: 'Visit', links: ['Tours', 'Map', 'Contact'] },
          ],
        },
      };
    }
    return {
      brand: brand, layout: 'editorial', headingStyle: 'serif',
      palette: { bg: '#F4F0E6', surface: '#E7E1D4', text: '#1C1917', muted: '#78716C', primary: '#9A3412' },
      imageStyle: thing + ', natural light, no text',
      nav: ['Work', 'About', 'Journal', 'Contact'], navCta: 'Get in touch',
      hero: {
        kicker: brand,
        heading: 'Built for people who need ' + thing + '.',
        body: brand + ' is a clear home for ' + thing + ' — what it is, who it is for, and how to begin.',
        cta: 'Start here', secondary: 'Read the story',
        image: thing + ', wide photograph, natural light, no text',
      },
      stats: [{ value: '1', label: 'Place to start' }, { value: '3', label: 'Things we are known for' }, { value: 'Today', label: 'You can write to us' }],
      products: {
        kicker: 'Offer',
        heading: 'Three things people come for.',
        body: 'Each one is specific to ' + thing + '. The details are on the page, not behind a form.',
        items: [
          { name: 'The main offer', detail: 'What most people ask for first', price: 'Ask', image: thing + ' primary offering, natural light, no text' },
          { name: 'The smaller one', detail: 'A way to begin without a long commitment', price: 'Ask', image: thing + ' smaller offering, natural light, no text' },
          { name: 'The ongoing one', detail: 'For people who stay', price: 'Ask', image: thing + ' ongoing work, natural light, no text' },
        ],
      },
      story: {
        kicker: 'About',
        heading: 'Why ' + brand + ' exists.',
        body: 'We made this because ' + thing + ' deserved a straightforward explanation, written by the people who do the work.',
        points: [
          { title: 'Specific', body: 'We describe the work in concrete terms.' },
          { title: 'Reachable', body: 'A person reads the messages.' },
          { title: 'Yours to keep', body: 'What we make for you leaves with you.' },
        ],
        image: 'people at work in a bright room, natural light, no text',
      },
      quote: { text: 'I understood what they did before I ever got on a call.', name: 'Elena Voss', role: 'Client' },
      cta: { heading: 'Write to ' + brand + '.', body: 'Say what you need. We answer with the next step, not a brochure.', button: 'Write to us' },
      footer: {
        tagline: brand + ' — ' + thing + '.',
        columns: [
          { title: 'Offer', links: ['Main', 'Start', 'Ongoing'] },
          { title: 'House', links: ['About', 'Journal', 'People'] },
          { title: 'Contact', links: ['Email', 'Visit', 'Press'] },
        ],
      },
    };
  }

  /** Compute fallback spec. Returns the result of draftSpec. */
  function fallbackSpec(brief) {
    const subject = subjectOf(brief);
    const luxury = isLuxuryBrief(brief);
    const watch = /watch|horolog/i.test(brief || '');
    if (luxury) {
      const brand = watch ? 'Maison Varel' : 'Atelier Noor';
      return {
        brand: brand,
        tone: 'dark',
        headingStyle: 'serif',
        palette: { bg: '#0E0D0C', surface: '#1A1816', text: '#F4EFE6', muted: '#A8A096', primary: '#C9A45C' },
        imageStyle: watch ? 'luxury mechanical wristwatch' : subject,
        nav: watch ? ['Collections', 'Craft', 'Boutiques', 'Journal'] : ['Collection', 'Craft', 'Stories', 'Visit'],
        navCta: 'Book a visit',
        hero: {
          kicker: watch ? 'Geneva · Since 1898' : 'Made by hand',
          heading: watch ? 'Time, measured by hand.' : 'Made slowly, kept for life.',
          body: watch
            ? 'Each Varel movement is assembled and regulated by a single watchmaker over eleven weeks, then signed beneath the case back.'
            : 'Every piece is finished by hand in small runs, from material chosen to last for decades.',
          cta: watch ? 'Explore the collection' : 'View the collection',
          secondary: 'Our atelier',
          image: watch ? 'close-up of a luxury gold mechanical watch on dark leather, dramatic side light' : subject + ', hero product on dark stone, dramatic light',
        },
        stats: watch
          ? [{ value: '1898', label: 'Founded in Geneva' }, { value: '312', label: 'Hand-finished parts per movement' }, { value: '72h', label: 'Power reserve' }]
          : [{ value: '40+', label: 'Years of craft' }, { value: '12', label: 'Artisans in the studio' }, { value: '100%', label: 'Finished by hand' }],
        products: {
          kicker: 'The collection',
          heading: watch ? 'Three calibres, one standard.' : 'Pieces from the current collection.',
          body: watch ? 'Steel, rose gold, and platinum cases, each with a movement built in-house.' : 'Small runs, natural materials, and finishes that age well.',
          items: watch
            ? [
              { name: 'Varel Classique 38', detail: 'Steel case, ivory enamel dial', price: 'CHF 14,800', image: 'luxury steel dress watch with ivory enamel dial, studio photo on dark background' },
              { name: 'Varel Perpétuel', detail: 'Rose gold, perpetual calendar', price: 'CHF 62,500', image: 'rose gold perpetual calendar watch, studio product photo, dark background' },
              { name: 'Varel Nocturne', detail: 'Platinum, black onyx dial', price: 'CHF 48,200', image: 'platinum watch with black onyx dial, studio product photo, dark background' },
            ]
            : [
              { name: 'No. 01', detail: 'The signature piece', price: '$1,200', image: subject + ' signature product, studio photo' },
              { name: 'No. 02', detail: 'In natural finish', price: '$940', image: subject + ' product in natural finish, studio photo' },
              { name: 'No. 03', detail: 'Limited edition of 50', price: '$2,400', image: subject + ' limited edition product, studio photo' },
            ],
        },
        story: {
          kicker: 'The atelier',
          heading: watch ? 'Eleven weeks for every movement.' : 'Every step happens in one room.',
          body: watch
            ? 'Our watchmakers file, polish, and regulate each component at the bench in Geneva. Nothing is outsourced, and nothing ships until it keeps time within two seconds a day.'
            : 'From the first cut to the final polish, each piece stays with the same artisan until it is finished.',
          points: watch
            ? [{ title: 'Côtes de Genève', body: 'Hand-applied striping on every bridge.' }, { title: 'Chronometer tested', body: 'Fifteen days across five positions.' }, { title: 'Lifetime service', body: 'Every watch can return to the bench it was built on.' }]
            : [{ title: 'Chosen materials', body: 'Sourced from a short list of suppliers we visit.' }, { title: 'Finished by hand', body: 'No two pieces leave the studio identical.' }, { title: 'Repaired for life', body: 'Send it back and we will restore it.' }],
          image: watch ? 'watchmaker hands assembling a mechanical watch movement with tweezers, workshop, warm light' : 'artisan working by hand in a studio, warm light',
        },
        quote: {
          text: watch ? 'The finishing on the movement is the kind you only see in museum pieces. It keeps better time than anything I own.' : 'You can feel the hours that went into it the moment you hold it.',
          name: watch ? 'Henri Laurent' : 'Clara Mendes',
          role: watch ? 'Collector, Paris' : 'Customer since 2019',
        },
        cta: {
          heading: watch ? 'See the collection in person.' : 'Visit the studio.',
          body: watch ? 'Private appointments at our boutiques in Geneva, Paris, and London.' : 'Appointments are open every week.',
          button: 'Book an appointment',
        },
        footer: {
          tagline: watch ? 'Fine watchmaking in Geneva since 1898.' : 'Made by hand, built to last.',
          columns: [
            { title: 'Collections', links: watch ? ['Classique', 'Perpétuel', 'Nocturne'] : ['New', 'Signature', 'Limited'] },
            { title: 'Maison', links: ['Our story', 'Atelier', 'Journal'] },
            { title: 'Service', links: ['Boutiques', 'Care', 'Contact'] },
          ],
        },
      };
    }
    return draftSpec(brief, subject);
  }

  /** Compute raw section. Returns an object. */
  function rawSection(raw, names) {
    for (let i = 0; i < names.length; i++) {
      const v = raw[names[i]];
      if (v && typeof v === 'object') return v;
    }
    const sections = Array.isArray(raw.sections) ? raw.sections : [];
    for (let i = 0; i < names.length; i++) {
      const hit = sections.find(/** Reuse s and match s.kind to names.i. */ function (s) { return s && s.kind === names[i]; });
      if (hit) return hit;
    }
    return {};
  }

  /** Normalize spec. Returns an object containing brand, palette, headingStyle, layout, imageStyle, nav. */
  function normalizeSpec(raw, brief) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const base = fallbackSpec(brief);
    const nav = rawSection(raw, ['navigation', 'nav']);
    const hero = rawSection(raw, ['hero']);
    const products = rawSection(raw, ['products', 'collection', 'services', 'offerings']);
    const story = rawSection(raw, ['story', 'about', 'features', 'process']);
    const quotes = rawSection(raw, ['quote', 'testimonial', 'quotes', 'testimonials']);
    const cta = rawSection(raw, ['cta', 'callToAction', 'call_to_action']);
    const footer = rawSection(raw, ['footer']);
    const firstQuote = Array.isArray(quotes.items) ? (quotes.items[0] || {}) : quotes;
    const brand = resolveBrand(brief, pick(raw.brand || raw.brandName || nav.brand || footer.brand, base.brand, 40));
    const palette = Object.assign({}, base.palette);
    if (raw.palette && typeof raw.palette === 'object') {
      ['bg', 'surface', 'text', 'muted', 'primary'].forEach(/** Update palette.k from the current entry. */ function (k) {
        const v = asHex(raw.palette[k] || (k === 'bg' ? raw.palette.background : k === 'primary' ? raw.palette.accent : ''), '');
        if (v) palette[k] = v;
      });
    }
    const style = String(raw.headingStyle || raw.headingFont || '').toLowerCase();
    const headingStyle = /sans|grotesk|geist|inter|helvetica/.test(style) ? 'sans' : (/serif|fraunces|playfair|garamond|didot|bodoni/.test(style) ? 'serif' : base.headingStyle);
    const rawLinks = Array.isArray(raw.nav) ? raw.nav : (nav.links || raw.navLinks);
    const rawItems = products.items || products.products || raw.items;
    const rawPoints = story.points || story.items || story.features;
    const rawStats = raw.stats || rawSection(raw, ['stats']).items;
    const rawCols = footer.columns;
    return {
      brand: brand,
      palette: palette,
      headingStyle: headingStyle,
      layout: /^(poster|stack|editorial|split|cover|rail|mosaic)$/.test(String(raw.layout || ''))
        ? raw.layout
        : (base.layout || 'split'),
      imageStyle: pick(raw.imageStyle, base.imageStyle, 160),
      nav: list(rawLinks, 4, base.nav, /** Complete list; compute label. */ function (v, fb) { return label(typeof v === 'object' && v ? v.label || v.title : v, fb, 18); }),
      navCta: label(raw.navCta || nav.cta, base.navCta, 22),
      hero: {
        kicker: pick(hero.kicker || hero.eyebrow || hero.tagline, base.hero.kicker, 48),
        heading: pick(hero.heading || hero.headline || hero.title, base.hero.heading, 80),
        body: pick(hero.body || hero.subheading || hero.subtitle || hero.text || hero.description, base.hero.body, 220),
        cta: label(hero.cta || hero.button || hero.buttonText, base.hero.cta, 28),
        secondary: label(hero.secondary || hero.secondaryCta, base.hero.secondary, 28),
        image: pick(hero.image, base.hero.image, 200),
      },
      stats: list(rawStats, 3, base.stats, /** Complete list; build a result with value, label. */ function (v, fb) {
        v = v || {};
        return { value: pick(v.value || v.number, fb.value, 10), label: pick(v.label || v.text, fb.label, 40) };
      }),
      products: {
        kicker: pick(products.kicker || products.eyebrow, base.products.kicker, 32),
        heading: pick(products.heading || products.title, base.products.heading, 70),
        body: pick(products.body || products.text || products.description, base.products.body, 180),
        // Only as many cards as the model returned — never pad to a fixed 3.
        items: (/** Initialize the local normalizeSpec subtask immediately. */ function () {
          const n = Array.isArray(rawItems) ? clamp(rawItems.length, 0, 6) : 0;
          if (!n) return [];
          return list(rawItems, n, base.products.items, /** Complete list; build a result with name, detail, price, image. */ function (v, fb) {
          v = v || {};
          return {
            name: pick(v.name || v.title, fb.name, 36),
            detail: pick(v.detail || v.description || v.body || v.text, fb.detail, 90),
            price: pick(v.price, fb.price, 18),
            image: pick(v.image, (v.name || v.title) ? String(v.name || v.title) + ', studio product photo' : fb.image, 200),
          };
          });
        })(),
      },
      story: {
        kicker: pick(story.kicker || story.eyebrow, base.story.kicker, 32),
        heading: pick(story.heading || story.title, base.story.heading, 70),
        body: pick(story.body || story.text || story.description, base.story.body, 300),
        points: list(rawPoints, 3, base.story.points, /** Complete list; build a result with title, body. */ function (v, fb) {
          v = v || {};
          return { title: pick(v.title || v.name, fb.title, 36), body: pick(v.body || v.text || v.description, fb.body, 110) };
        }),
        image: pick(story.image, base.story.image, 200),
      },
      quote: {
        text: pick(firstQuote.text || firstQuote.quote || firstQuote.body, base.quote.text, 240),
        name: pick(firstQuote.name || firstQuote.author, base.quote.name, 36),
        role: pick(firstQuote.role || firstQuote.title, base.quote.role, 48),
      },
      cta: {
        heading: pick(cta.heading || cta.title, base.cta.heading, 70),
        body: pick(cta.body || cta.text, base.cta.body, 160),
        button: label(cta.button || cta.cta || cta.buttonText, base.cta.button, 26),
      },
      footer: {
        tagline: pick(footer.tagline || footer.body, base.footer.tagline, 90),
        columns: list(rawCols, 3, base.footer.columns, /** Complete list; build a result with title, links. */ function (v, fb) {
          v = v || {};
          return {
            title: pick(v.title, fb.title, 20),
            links: list(v.links, 3, fb.links, /** Complete list; compute label. */ function (l, lfb) { return label(l, lfb, 22); }),
          };
        }),
      },
    };
  }

  // ── Layout ────────────────────────────────────────────────────────────

  /** Compute metrics. Returns an object containing W, mobile, tablet, pad, inner, display. */
  function metrics(W) {
    const mobile = W < 600;
    const tablet = !mobile && W < 1024;
    const pad = mobile ? 24 : tablet ? 48 : Math.max(80, round4((W - 1200) / 2));
    return {
      W: W, mobile: mobile, tablet: tablet, pad: pad, inner: W - pad * 2,
      display: mobile ? 42 : tablet ? 58 : 76,
      h2: mobile ? 30 : tablet ? 38 : 48,
      h3: mobile ? 19 : 21,
      body: mobile ? 16 : 18,
      section: mobile ? 72 : tablet ? 96 : 128,
      gap: mobile ? 16 : 24,
    };
  }

  // Word-by-word wrap estimate; errs wide so text never spills past its box.
  /** Compute line count. Returns lines. */
  function lineCount(text, size, width, serif) {
    const perLine = Math.max(1, Math.floor(width / (size * (serif ? 0.56 : 0.55))));
    let lines = 0;
    String(text || ' ').split('\n').forEach(/** Update lines from String.split. */ function (p) {
      let n = 1;
      let used = 0;
      p.split(/\s+/).filter(Boolean).forEach(/** Update used from p.split.filter. */ function (word) {
        const len = word.length;
        if (used && used + 1 + len > perLine) { n++; used = 0; }
        used += (used ? 1 : 0) + len;
        while (used > perLine) { n++; used -= perLine; }
      });
      lines += n;
    });
    return lines;
  }

  /** Compute text h. Returns the result of ceil4. */
  function textH(text, size, lh, width, serif) {
    return ceil4(lineCount(text, size, width, serif) * size * lh + 6);
  }

  const DEFAULT_TARGETS = { landing: 'home', about: 'about', help: 'help', contact: 'contact', login: 'login', signup: 'signup', offer: null };

  /** Compute layout page. Returns an object containing elements, height. */
  function layoutPage(spec, W, images, page) {
    images = images || {};
    page = page || makePage('landing', 'Home');
    const layout = page.kind === 'landing' &&
      /^(poster|stack|editorial|cover|rail|mosaic|split)$/.test(String(spec.layout || ''))
      ? spec.layout
      : 'split';
    const landingPlan = {
      poster: ['nav', 'hero', 'products', 'quote', 'story', 'proof', 'cta', 'footer'],
      stack: ['nav', 'hero', 'story', 'products', 'proof', 'quote', 'cta', 'footer'],
      editorial: ['nav', 'hero', 'quote', 'story', 'products', 'cta', 'footer'],
      cover: ['nav', 'hero', 'proof', 'products', 'story', 'cta', 'footer'],
      rail: ['nav', 'hero', 'products', 'quote', 'cta', 'footer'],
      mosaic: ['nav', 'hero', 'story', 'products', 'cta', 'footer'],
      split: ['nav', 'hero', 'proof', 'products', 'story', 'quote', 'cta', 'footer'],
    };
    const customSections = Array.isArray(page.sections)
      ? page.sections.map(/** Trim the supplied value. */ function (s) { return String(s || '').toLowerCase().trim(); })
          .filter(/** Select allowed sections.s. */ function (s) { return ALLOWED_SECTIONS[s]; })
      : null;
    const plan = (customSections && customSections.length)
      ? customSections
      : (page.kind === 'landing' && landingPlan[layout]
        ? landingPlan[layout]
        : (SECTIONS[page.kind] || (page.kind === 'landing' ? SECTIONS.landing : SECTIONS.about)));
    /** Check whether. */
    function has(section) { return plan.indexOf(section) >= 0; }
    const site = page.site || null;
    /** Compute target. */
    function target(kind) {
      if (site) return site.byKind[kind] || site.byKind[pageKey(kind)] || null;
      return DEFAULT_TARGETS[kind] || null;
    }
    const extra = spec.extra || normalizeExtras(null, spec);
    /** Compute intro copy. Returns offer from extra. */
    function introCopy() {
      if (page.intro && (page.intro.heading || page.intro.body || page.intro.kicker)) {
        return {
          kicker: pick(page.intro.kicker, page.name || 'Page', 32),
          heading: pick(page.intro.heading, page.name || 'Page', 80),
          body: pick(page.intro.body, '', 260),
        };
      }
      const own = extra[page.kind];
      if (own && (own.heading || own.body || own.kicker)) return own;
      if (page.kind === 'about') return extra.about;
      if (page.kind === 'help') return extra.help || extra.about;
      return extra.offer;
    }
    const m = metrics(W);
    const p = normalizePalette(spec.palette);
    const dark = inkOn(p.bg) !== '#111827';
    const serif = spec.headingStyle !== 'sans';
    const HF = serif ? 'Fraunces, Georgia, serif' : 'Geist, system-ui';
    const BF = 'Geist, system-ui';
    const radius = serif ? 2 : 14;
    const btnRadius = serif ? 0 : 999;
    const line = dark ? mix(p.bg, '#FFFFFF', 0.12) : mix(p.bg, '#000000', 0.1);
    /** Compute tone. Returns an object containing text, muted. */
    function tone(fill) {
      const t = inkOn(fill);
      return { text: t, muted: t === '#111827' ? mix(fill, '#111827', 0.68) : mix(fill, '#F7F4EF', 0.66) };
    }
    const accentOn = /** Compute accent on. Returns the value selected by the condition. */ function (fill) {
      return Math.abs((hexLum(p.primary) || 0) - (hexLum(fill) || 0)) > 0.25 ? p.primary : tone(fill).muted;
    };
    const els = [];
    let y = 0;

    /** Add o. */
    function add(o) {
      if (o.width === W) o.exactWidth = true;
      els.push(node(o));
    }
    /** Compute txt. Returns height from o. */
    function txt(o) {
      o.type = 'text';
      o.lineHeight = o.lineHeight || 1.4;
      o.fontFamily = o.fontFamily || BF;
      if (!o.height) o.height = textH(o.text, o.fontSize, o.lineHeight, o.width, o.fontFamily === HF && serif);
      add(o);
      return o.height;
    }
    /** Compute label w. Returns the result of ceil4. */
    function labelW(text, size) { return ceil4(String(text || '').length * size * 0.58 + 48); }
    /** Compute button. */
    function button(label, text, x, by, w, h, fill, ink, outline, link) {
      add({ type: 'rect', label: label, x: x, y: by, width: w, height: h, fill: outline ? 'transparent' : fill, borderRadius: btnRadius, borderWidth: outline ? 1 : 0, borderColor: outline ? ink : 'transparent', link: link });
      txt({ label: label + ' label', x: x, y: by, width: w, height: h, text: text, fontSize: m.mobile ? 14 : 15, fontWeight: 600, textColor: ink, textAlign: 'center', verticalAlign: 'center', textWrap: false, link: link });
    }
    /** Compute media. */
    function media(label, key, x, my, w, h, opts) {
      opts = opts || {};
      const r = opts.radius != null ? opts.radius : radius;
      const shown = opts.visible !== false;
      if (key === 'hero' && images.heroVideo) {
        add({ type: 'video', label: label, x: x, y: my, width: w, height: h, src: images.heroVideo, borderRadius: r, fill: p.surface, visible: shown });
        return;
      }
      const src = images[key];
      if (src) {
        add({ type: 'image', label: label, x: x, y: my, width: w, height: h, src: src, borderRadius: r, fill: p.surface, visible: shown });
        return;
      }
      add({
        type: 'rect', label: label, x: x, y: my, width: w, height: h, borderRadius: r, fill: p.surface, visible: shown,
        gradient: { angle: 150, stops: [
          { color: mix(p.surface, p.primary, dark ? 0.14 : 0.12), position: 0 },
          { color: p.surface, position: 55 },
          { color: mix(p.bg, dark ? '#000000' : '#FFFFFF', 0.3), position: 100 },
        ] },
      });
    }
    /** Compute kicker. Returns the result of txt. */
    function kicker(label, value, x, ky, w, fill) {
      return txt({ label: label, x: x, y: ky, width: w, text: value, fontSize: 12, fontWeight: 600, letterSpacing: 2.2, textTransform: 'uppercase', textColor: accentOn(fill), lineHeight: 1.4 });
    }

    const onBg = tone(p.bg);
    const fieldRadius = serif ? 2 : 10;
    /** Compute field fill. Returns the value selected by the condition. */
    function fieldFill(fill) { return dark ? mix(fill, '#000000', 0.28) : '#FFFFFF'; }
    /** Compute field line. Returns the value selected by the condition. */
    function fieldLine(fill) { return dark ? mix(fill, '#FFFFFF', 0.22) : mix(fill, '#000000', 0.18); }
    // Label above a real input; returns the height used.
    /** Compute field. */
    function field(f, x, fy, w, fill) {
      const t = tone(fill);
      txt({ label: f.label + ' label', x: x, y: fy, width: w, height: 20, text: f.label, fontSize: 14, fontWeight: 600, textColor: t.text, textWrap: false });
      add({
        type: f.type === 'textarea' ? 'form-textarea' : 'form-input', label: f.label, name: f.name,
        inputType: f.type === 'textarea' ? null : f.type, placeholder: f.placeholder, required: true, autocomplete: f.auto || null,
        rows: f.type === 'textarea' ? 5 : null,
        x: x, y: fy + 28, width: w, height: f.h || 48, fill: fieldFill(fill), borderColor: fieldLine(fill), color: t.text,
        cornerRadius: fieldRadius, fontSize: 15, fontFamily: BF,
      });
      return 28 + (f.h || 48);
    }
    /** Compute submit. */
    function submit(label, text, x, by, w, h, link) {
      add({
        type: 'form-button', label: text, text: text, buttonType: link ? 'button' : 'submit', variant: 'primary',
        x: x, y: by, width: w, height: h, fill: p.primary, color: inkOn(p.primary), cornerRadius: btnRadius, fontSize: 15, fontWeight: 600, fontFamily: BF, link: link,
      });
    }

    let navItems;
    let navCta;
    if (site) {
      const ctaKind = site.byKind.contact ? 'contact' : site.byKind.signup ? 'signup' : site.byKind.login ? 'login' : '';
      navItems = site.pages.filter(/** Exclude pg.kind against landing and exclude matching pg.kind and cta kind. */ function (pg) { return pg.kind !== 'landing' && pg.kind !== ctaKind; })
        .map(/** Build a result with label, link. */ function (pg) { return { label: pg.name, link: pg.slug }; });
      if (!navItems.length) navItems = spec.nav.map(/** Build a result with label, link. */ function (l) { return { label: l, link: null }; });
      navCta = { label: ctaKind === 'signup' ? 'Sign up' : ctaKind === 'login' ? 'Sign in' : spec.navCta, link: ctaKind ? site.byKind[ctaKind] : null };
    } else {
      navItems = spec.nav.map(/** Build a result with label, link. */ function (l) { return { label: l, link: pageKey(l) }; });
      navCta = { label: spec.navCta, link: target('contact') };
    }
    navItems = navItems.slice(0, 5);

    // Navigation
    if (has('nav')) {
      const h = m.mobile ? 64 : 80;
      add({ type: 'frame', label: 'Navigation', x: 0, y: y, width: W, height: h, fill: p.bg });
      txt({ label: 'Brand', x: m.pad, y: y, width: m.mobile ? 200 : 260, height: h, text: serif ? spec.brand.toUpperCase() : spec.brand, fontSize: m.mobile ? 16 : 18, fontWeight: 600, letterSpacing: serif ? 3 : -0.2, fontFamily: HF, textColor: onBg.text, verticalAlign: 'center', textWrap: false, link: target('landing') });
      const ctaW = Math.min(m.mobile ? 176 : 240, Math.max(m.mobile ? 112 : 140, labelW(navCta.label, m.mobile ? 14 : 15)));
      const ctaH = m.mobile ? 38 : 42;
      const ctaX = W - m.pad - ctaW;
      const linkW = 116;
      const n = navItems.length;
      const room = ctaX - 32 - (m.pad + 260);
      const showLinks = !m.mobile && room >= linkW * n;
      navItems.forEach(/** Apply add to this entry. */ function (item, i) {
        const current = item.link && item.link === page.slug;
        add({ type: 'text', label: 'Nav link', x: ctaX - 32 - (n - i) * linkW, y: y, width: linkW, height: h, text: item.label, fontSize: 14, fontWeight: current ? 600 : 400, fontFamily: BF, textColor: current ? onBg.text : onBg.muted, textAlign: 'center', verticalAlign: 'center', textWrap: false, visible: showLinks, link: item.link });
      });
      button('Nav button', navCta.label, ctaX, y + (h - ctaH) / 2, ctaW, ctaH, p.primary, onBg.text, true, navCta.link);
      add({ type: 'rect', label: 'Divider', x: 0, y: y + h - 1, width: W, height: 1, fill: line });
      y += h;
    }

    // Page header (inner pages)
    if (has('intro')) {
      const copy = introCopy();
      const top = y;
      const t = tone(p.bg);
      const w = Math.min(m.inner, 880);
      const padTop = m.mobile ? 56 : round4(m.section * 0.75);
      const big = Math.round(m.display * 0.86);
      let size = big;
      while (size > Math.round(big * 0.75) && lineCount(copy.heading, size, w, serif) > 3) size -= 2;
      const kH = textH(copy.kicker, 12, 1.4, w, false);
      const headH = textH(copy.heading, size, 1.06, w, serif);
      const bodyW = Math.min(w, 620);
      const bodyH = textH(copy.body, m.body, 1.6, bodyW, false);
      const withImg = page.kind === 'about';
      const imgH = withImg ? (m.mobile ? 280 : m.tablet ? 380 : 520) : 0;
      const h = ceil4(padTop + kH + 20 + headH + 24 + bodyH + (withImg ? 56 + imgH : 0) + (m.mobile ? 56 : round4(m.section * 0.6)));
      add({ type: 'frame', label: 'Page header', x: 0, y: top, width: W, height: h, fill: p.bg });
      let ty = top + padTop;
      ty += kicker('Page kicker', copy.kicker, m.pad, ty, w, p.bg) + 20;
      ty += txt({ label: 'Page heading', x: m.pad, y: ty, width: w, height: headH, text: copy.heading, fontSize: size, fontWeight: serif ? 400 : 600, lineHeight: 1.06, letterSpacing: m.mobile ? -0.8 : -1.6, fontFamily: HF, textColor: t.text }) + 24;
      ty += txt({ label: 'Page intro', x: m.pad, y: ty, width: bodyW, height: bodyH, text: copy.body, fontSize: m.body, lineHeight: 1.6, textColor: t.muted });
      if (withImg) media('Header image', 'hero', m.pad, ty + 56, m.inner, imgH);
      y = top + h;
    }

    // Contact form
    if (has('contact')) {
      const c = extra.contact;
      const top = y;
      const fill = p.bg;
      const t = tone(fill);
      const split = !m.mobile && !m.tablet;
      const leftW = split ? round4(m.inner * 0.4) : m.inner;
      const cardW = split ? round4(m.inner * 0.52) : m.inner;
      const cardX = split ? m.pad + m.inner - cardW : m.pad;
      const cp = m.mobile ? 24 : 40;
      const fw = cardW - cp * 2;
      const headSize = m.mobile ? 36 : m.tablet ? 46 : 56;
      const kH = textH(c.kicker, 12, 1.4, leftW, false);
      const headH = textH(c.heading, headSize, 1.08, leftW, serif);
      const bodyH = textH(c.body, m.body, 1.6, leftW, false);
      const info = [['Email', c.email], ['Phone', c.phone], ['Visit', c.address]];
      const leftH = kH + 20 + headH + 24 + bodyH + 40 + info.length * 64;
      const fields = [
        { label: 'Name', name: 'name', type: 'text', placeholder: 'Your full name', auto: 'name' },
        { label: 'Email', name: 'email', type: 'email', placeholder: 'you@example.com', auto: 'email' },
        { label: 'Message', name: 'message', type: 'textarea', placeholder: 'How can we help?', h: 140 },
      ];
      const fieldsH = fields.reduce(/** Accumulate the next layout page result. */ function (a, f) { return a + 28 + (f.h || 48) + 20; }, 0);
      const cardH = cp * 2 + fieldsH + 8 + 52;
      const padTop = m.mobile ? 56 : round4(m.section * 0.75);
      const contentH = split ? Math.max(leftH, cardH) : leftH + 48 + cardH;
      const h = ceil4(padTop * 2 + contentH);
      add({ type: 'frame', label: 'Contact', x: 0, y: top, width: W, height: h, fill: fill });
      let ty = top + padTop;
      ty += kicker('Contact kicker', c.kicker, m.pad, ty, leftW, fill) + 20;
      ty += txt({ label: 'Contact heading', x: m.pad, y: ty, width: leftW, height: headH, text: c.heading, fontSize: headSize, fontWeight: serif ? 400 : 600, lineHeight: 1.08, letterSpacing: -1, fontFamily: HF, textColor: t.text }) + 24;
      ty += txt({ label: 'Contact text', x: m.pad, y: ty, width: leftW, height: bodyH, text: c.body, fontSize: m.body, lineHeight: 1.6, textColor: t.muted }) + 40;
      info.forEach(/** Update ty from info. */ function (row) {
        txt({ label: 'Contact label', x: m.pad, y: ty, width: leftW, height: 20, text: row[0], fontSize: 12, fontWeight: 600, letterSpacing: 1.6, textTransform: 'uppercase', textColor: t.muted, textWrap: false });
        txt({ label: 'Contact value', x: m.pad, y: ty + 24, width: leftW, height: 24, text: row[1], fontSize: 16, textColor: t.text, textWrap: false });
        ty += 64;
      });
      const cardY = split ? top + padTop : top + padTop + leftH + 48;
      add({ type: 'rect', label: 'Form card', x: cardX, y: cardY, width: cardW, height: cardH, fill: p.surface, borderRadius: serif ? 2 : 20, borderWidth: 1, borderColor: line });
      let fy = cardY + cp;
      fields.forEach(/** Update fy from fields. */ function (f) { fy += field(f, cardX + cp, fy, fw, p.surface) + 20; });
      submit('Send button', c.submit, cardX + cp, fy + 8, fw, 52, null);
      y = top + h;
    }

    // Sign in / sign up
    if (has('auth')) {
      const signup = page.kind === 'signup';
      const c = signup ? extra.signup : extra.login;
      const split = !m.mobile && !m.tablet;
      const panelW = split ? round4(W * 0.5) : W;
      const colW = Math.min(400, W - m.pad * 2);
      const t = tone(p.bg);
      const fields = signup
        ? [
          { label: 'Full name', name: 'name', type: 'text', placeholder: 'Your full name', auto: 'name' },
          { label: 'Email', name: 'email', type: 'email', placeholder: 'you@' + extra.domain, auto: 'email' },
          { label: 'Password', name: 'password', type: 'password', placeholder: 'At least 8 characters', auto: 'new-password' },
        ]
        : [
          { label: 'Email', name: 'email', type: 'email', placeholder: 'you@' + extra.domain, auto: 'email' },
          { label: 'Password', name: 'password', type: 'password', placeholder: 'Your password', auto: 'current-password' },
        ];
      const headSize = m.mobile ? 32 : 40;
      const headH = textH(c.heading, headSize, 1.1, colW, serif);
      const bodyH = textH(c.body, 16, 1.55, colW, false);
      const brandH = split ? 0 : 68;
      const formH = brandH + headH + 12 + bodyH + 36 + fields.length * 96 + 4 + 24 + 28 + 52 + 28 + 20 + 28 + 52 + 32 + 22 + 6 + 22;
      const H = split ? Math.max(900, ceil4(formH + 160)) : ceil4(formH + (m.mobile ? 96 : 160));
      add({ type: 'frame', label: signup ? 'Sign up page' : 'Sign in page', x: 0, y: 0, width: W, height: H, fill: p.bg });
      media('Side image', 'hero', 0, 0, panelW, H, { radius: 0, visible: split });
      add({ type: 'rect', label: 'Image shade', x: 0, y: 0, width: panelW, height: H, fill: '#000000', opacity: 38, visible: split });
      const qx = 56;
      const qw = panelW - 112;
      const qText = '“' + spec.quote.text + '”';
      const qH = textH(qText, 26, 1.35, qw, serif);
      txt({ label: 'Side brand', x: qx, y: 48, width: 320, height: 28, text: serif ? spec.brand.toUpperCase() : spec.brand, fontSize: 18, fontWeight: 600, letterSpacing: serif ? 3 : -0.2, fontFamily: HF, textColor: '#FFFFFF', textWrap: false, visible: split, link: target('landing') });
      txt({ label: 'Side quote', x: qx, y: H - 56 - 48 - qH, width: qw, height: qH, text: qText, fontSize: 26, lineHeight: 1.35, fontFamily: HF, italic: serif, textColor: '#FFFFFF', visible: split });
      txt({ label: 'Side quote name', x: qx, y: H - 56 - 32, width: qw, height: 22, text: spec.quote.name + ' · ' + spec.quote.role, fontSize: 14, textColor: '#E7E5E4', textWrap: false, visible: split });
      const colX = split ? panelW + round4((W - panelW - colW) / 2) : round4((W - colW) / 2);
      let fy = split ? round4((H - formH) / 2) : (m.mobile ? 48 : 80);
      txt({ label: 'Brand', x: colX, y: fy, width: colW, height: 28, text: serif ? spec.brand.toUpperCase() : spec.brand, fontSize: 18, fontWeight: 600, letterSpacing: serif ? 3 : -0.2, fontFamily: HF, textColor: t.text, textWrap: false, visible: !split, link: target('landing') });
      fy += brandH;
      fy += txt({ label: 'Form heading', x: colX, y: fy, width: colW, height: headH, text: c.heading, fontSize: headSize, fontWeight: serif ? 400 : 600, lineHeight: 1.1, letterSpacing: -0.8, fontFamily: HF, textColor: t.text }) + 12;
      fy += txt({ label: 'Form text', x: colX, y: fy, width: colW, height: bodyH, text: c.body, fontSize: 16, lineHeight: 1.55, textColor: t.muted }) + 36;
      fields.forEach(/** Update fy from fields. */ function (f) { fy += field(f, colX, fy, colW, p.bg) + 20; });
      fy += 4;
      if (signup) {
        add({ type: 'form-checkbox', label: 'I agree to the Terms and Privacy Policy', name: 'terms', required: true, x: colX, y: fy, width: colW, height: 24, color: t.muted, accentColor: p.primary, fontSize: 14, fontFamily: BF, fill: 'transparent' });
      } else {
        add({ type: 'form-checkbox', label: 'Remember me', name: 'remember', x: colX, y: fy, width: 180, height: 24, color: t.muted, accentColor: p.primary, fontSize: 14, fontFamily: BF, fill: 'transparent' });
      }
      txt({ label: 'Forgot password', x: colX + colW - 180, y: fy, width: 180, height: 24, text: 'Forgot password?', fontSize: 14, fontWeight: 600, textColor: accentOn(p.bg), textAlign: 'right', verticalAlign: 'center', textWrap: false, visible: !signup });
      fy += 24 + 28;
      submit('Submit button', c.submit, colX, fy, colW, 52, target('landing'));
      fy += 52 + 28;
      add({ type: 'rect', label: 'Or rule', x: colX, y: fy + 10, width: round4((colW - 48) / 2), height: 1, fill: line });
      txt({ label: 'Or', x: colX + round4((colW - 48) / 2), y: fy, width: 48, height: 20, text: 'or', fontSize: 13, textColor: t.muted, textAlign: 'center', textWrap: false });
      add({ type: 'rect', label: 'Or rule', x: colX + colW - round4((colW - 48) / 2), y: fy + 10, width: round4((colW - 48) / 2), height: 1, fill: line });
      fy += 20 + 28;
      add({ type: 'form-button', label: 'Continue with Google', text: 'Continue with Google', buttonType: 'button', variant: 'outline', x: colX, y: fy, width: colW, height: 52, fill: 'transparent', color: t.text, borderColor: fieldLine(p.bg), cornerRadius: btnRadius, fontSize: 15, fontWeight: 600, fontFamily: BF });
      fy += 52 + 32;
      txt({ label: 'Switch text', x: colX, y: fy, width: colW, height: 22, text: c.alt, fontSize: 14, textColor: t.muted, textAlign: 'center', textWrap: false });
      txt({ label: 'Switch link', x: colX, y: fy + 28, width: colW, height: 22, text: c.altLink, fontSize: 14, fontWeight: 600, textColor: accentOn(p.bg), textAlign: 'center', textWrap: false, link: target(signup ? 'login' : 'signup') });
      y = H;
    }

    // Hero. Each layout is a different composition — not the same block with a new skin.
    if (has('hero') && layout === 'cover' && !m.mobile) {
      const top = y;
      const h = m.tablet ? 720 : 840;
      add({ type: 'frame', label: 'Hero', x: 0, y: top, width: W, height: h, fill: p.bg });
      media('Hero image', 'hero', 0, top, W, h, { radius: 0 });
      add({ type: 'rect', label: 'Hero shade', x: 0, y: top, width: W, height: h, fill: '#000000', opacity: 48 });
      const textW = Math.min(760, m.inner);
      const textX = m.pad;
      let display = Math.min(88, m.display + 8);
      while (display > 48 && lineCount(spec.hero.heading, display, textW, serif) > 4) display -= 2;
      const headH = textH(spec.hero.heading, display, 1.04, textW, serif);
      const bodyW = Math.min(520, textW);
      const bodyH = textH(spec.hero.body, m.body, 1.55, bodyW, false);
      const btnH = 54;
      const bw1 = Math.max(200, labelW(spec.hero.cta, 15));
      const bw2 = Math.max(160, labelW(spec.hero.secondary, 15));
      const blockH = 20 + 20 + headH + 20 + bodyH + 36 + btnH;
      let ty = top + h - blockH - 72;
      ty += kicker('Kicker', spec.hero.kicker, textX, ty, textW, '#000000') + 16;
      ty += txt({ label: 'Hero heading', x: textX, y: ty, width: textW, height: headH, text: spec.hero.heading, fontSize: display, fontWeight: serif ? 400 : 600, lineHeight: 1.04, letterSpacing: -1.6, fontFamily: HF, textColor: '#FFFFFF' }) + 20;
      ty += txt({ label: 'Hero text', x: textX, y: ty, width: bodyW, height: bodyH, text: spec.hero.body, fontSize: m.body, lineHeight: 1.55, textColor: '#E5E7EB' }) + 36;
      const heroLink = target('offer') || target('contact');
      button('Hero button', spec.hero.cta, textX, ty, bw1, btnH, '#F8FAFC', '#111827', false, heroLink);
      button('Hero secondary', spec.hero.secondary, textX + bw1 + 12, ty, bw2, btnH, '#F8FAFC', '#FFFFFF', true, target('about'));
      y = top + h;
    } else if (has('hero') && layout === 'rail' && !m.mobile) {
      const top = y;
      const h = m.tablet ? 700 : 780;
      const textW = round4(m.inner * 0.36);
      const imgW = round4(m.inner * 0.58);
      const imgX = m.pad + m.inner - imgW;
      add({ type: 'frame', label: 'Hero', x: 0, y: top, width: W, height: h, fill: p.bg });
      media('Hero image', 'hero', imgX, top, imgW, h, { radius: 0 });
      let display = Math.min(64, m.display);
      while (display > 40 && lineCount(spec.hero.heading, display, textW, serif) > 5) display -= 2;
      const headH = textH(spec.hero.heading, display, 1.06, textW, serif);
      const bodyH = textH(spec.hero.body, m.body, 1.55, textW, false);
      const btnH = 50;
      const bw1 = Math.min(textW, Math.max(180, labelW(spec.hero.cta, 15)));
      let ty = top + round4(m.section * 0.7);
      ty += kicker('Kicker', spec.hero.kicker, m.pad, ty, textW, p.bg) + 20;
      ty += txt({ label: 'Hero heading', x: m.pad, y: ty, width: textW, height: headH, text: spec.hero.heading, fontSize: display, fontWeight: serif ? 400 : 600, lineHeight: 1.06, letterSpacing: -1.2, fontFamily: HF, textColor: onBg.text }) + 24;
      ty += txt({ label: 'Hero text', x: m.pad, y: ty, width: textW, height: bodyH, text: spec.hero.body, fontSize: m.body, lineHeight: 1.55, textColor: onBg.muted }) + 36;
      const heroLink = target('offer') || target('contact');
      button('Hero button', spec.hero.cta, m.pad, ty, bw1, btnH, p.primary, inkOn(p.primary), false, heroLink);
      ty += btnH + 12;
      button('Hero secondary', spec.hero.secondary, m.pad, ty, bw1, btnH, p.primary, onBg.text, true, target('about'));
      y = top + h;
    } else if (has('hero') && layout === 'mosaic' && !m.mobile) {
      const top = y;
      const padTop = round4(m.section * 0.65);
      const textW = round4(m.inner * 0.46);
      let display = m.display;
      while (display > 48 && lineCount(spec.hero.heading, display, textW, serif) > 4) display -= 2;
      const headH = textH(spec.hero.heading, display, 1.04, textW, serif);
      const bodyW = Math.min(480, textW);
      const bodyH = textH(spec.hero.body, m.body, 1.55, bodyW, false);
      const btnH = 52;
      const bw1 = Math.max(180, labelW(spec.hero.cta, 15));
      const bw2 = Math.max(150, labelW(spec.hero.secondary, 15));
      const blockH = 20 + 20 + headH + 20 + bodyH + 32 + btnH;
      const imgColW = round4(m.inner * 0.48);
      const img1H = 360;
      const img2H = 280;
      const mosaicH = img1H + 16 + img2H;
      const h = ceil4(padTop * 2 + Math.max(blockH, mosaicH));
      add({ type: 'frame', label: 'Hero', x: 0, y: top, width: W, height: h, fill: p.bg });
      let ty = top + padTop + Math.max(0, (mosaicH - blockH) / 2);
      ty += kicker('Kicker', spec.hero.kicker, m.pad, ty, textW, p.bg) + 16;
      ty += txt({ label: 'Hero heading', x: m.pad, y: ty, width: textW, height: headH, text: spec.hero.heading, fontSize: display, fontWeight: serif ? 400 : 600, lineHeight: 1.04, letterSpacing: -1.4, fontFamily: HF, textColor: onBg.text }) + 20;
      ty += txt({ label: 'Hero text', x: m.pad, y: ty, width: bodyW, height: bodyH, text: spec.hero.body, fontSize: m.body, lineHeight: 1.55, textColor: onBg.muted }) + 32;
      const heroLink = target('offer') || target('contact');
      button('Hero button', spec.hero.cta, m.pad, ty, bw1, btnH, p.primary, inkOn(p.primary), false, heroLink);
      button('Hero secondary', spec.hero.secondary, m.pad + bw1 + 12, ty, bw2, btnH, p.primary, onBg.text, true, target('about'));
      const imgX = m.pad + m.inner - imgColW;
      media('Hero image', 'hero', imgX, top + padTop, imgColW, img1H);
      media('Story image', 'story', imgX + round4(imgColW * 0.18), top + padTop + img1H + 16, round4(imgColW * 0.82), img2H);
      y = top + h;
    } else if (has('hero') && layout === 'split') {
      const top = y;
      const split = !m.mobile && !m.tablet;
      const textW = split ? round4(m.inner * 0.5) : m.inner;
      const imgW = split ? round4(m.inner * 0.44) : m.inner;
      const imgH = split ? 640 : (m.mobile ? 400 : 520);
      let display = m.display;
      while (display > Math.round(m.display * 0.72) && lineCount(spec.hero.heading, display, textW, serif) > (m.mobile ? 5 : 4)) display -= 2;
      const headH = textH(spec.hero.heading, display, 1.04, textW, serif);
      const bodyW = Math.min(textW, 500);
      const bodyH = textH(spec.hero.body, m.body, 1.6, bodyW, false);
      const btnH = m.mobile ? 48 : 54;
      const bsize = m.mobile ? 14 : 15;
      let bw1 = Math.max(m.mobile ? 0 : 200, labelW(spec.hero.cta, bsize));
      let bw2 = Math.max(m.mobile ? 0 : 160, labelW(spec.hero.secondary, bsize));
      const stackBtns = bw1 + 12 + bw2 > (split ? textW : m.inner);
      if (stackBtns) { bw1 = m.mobile ? m.inner : Math.max(bw1, bw2); bw2 = bw1; }
      else if (m.mobile) { bw1 = round4((m.inner - 12) * bw1 / (bw1 + bw2)); bw2 = m.inner - 12 - bw1; }
      const btnBlock = stackBtns ? btnH * 2 + 12 : btnH;
      const blockH = 20 + 24 + headH + 24 + bodyH + 40 + btnBlock;
      const padTop = m.mobile ? 48 : m.section * 0.75;
      const contentH = split ? Math.max(blockH, imgH) : blockH + 48 + imgH;
      const h = ceil4(padTop * 2 + contentH);
      add({ type: 'frame', label: 'Hero', x: 0, y: top, width: W, height: h, fill: p.bg });
      let ty = top + padTop + (split ? Math.max(0, (imgH - blockH) / 2) : 0);
      ty += kicker('Kicker', spec.hero.kicker, m.pad, ty, textW, p.bg) + 20;
      ty += txt({ label: 'Hero heading', x: m.pad, y: ty, width: textW, height: headH, text: spec.hero.heading, fontSize: display, fontWeight: serif ? 400 : 600, lineHeight: 1.04, letterSpacing: m.mobile ? -0.8 : -1.8, fontFamily: HF, textColor: onBg.text }) + 24;
      ty += txt({ label: 'Hero text', x: m.pad, y: ty, width: bodyW, height: bodyH, text: spec.hero.body, fontSize: m.body, lineHeight: 1.6, textColor: onBg.muted }) + 40;
      const heroLink = target('offer') || target('contact');
      button('Hero button', spec.hero.cta, m.pad, ty, bw1, btnH, p.primary, inkOn(p.primary), false, heroLink);
      if (stackBtns) button('Hero secondary', spec.hero.secondary, m.pad, ty + btnH + 12, bw2, btnH, p.primary, onBg.text, true, target('about'));
      else button('Hero secondary', spec.hero.secondary, m.pad + bw1 + 12, ty, bw2, btnH, p.primary, onBg.text, true, target('about'));
      ty += btnBlock;
      if (split) media('Hero image', 'hero', m.pad + m.inner - imgW, top + padTop, imgW, imgH);
      else media('Hero image', 'hero', m.pad, ty + 48, imgW, imgH);
      y = top + h;
    } else if (has('hero')) {
      const top = y;
      const poster = layout === 'poster';
      const editorial = layout === 'editorial';
      const center = poster || editorial;
      const textW = poster ? Math.min(m.inner, m.mobile ? m.inner : 880) : editorial ? Math.min(m.inner, 760) : m.inner;
      const textX = center ? round4((W - textW) / 2) : m.pad;
      const align = center ? 'center' : 'left';
      let display = editorial && !m.mobile ? Math.min(92, Math.round(m.display * 1.15)) : m.display;
      while (display > Math.round(m.display * 0.72) && lineCount(spec.hero.heading, display, textW, serif) > (m.mobile ? 5 : 4)) display -= 2;
      const headH = textH(spec.hero.heading, display, editorial ? 1.02 : 1.04, textW, serif);
      const bodyW = Math.min(textW, poster ? 640 : 560);
      const bodyX = center ? round4((W - bodyW) / 2) : m.pad;
      const bodyH = textH(spec.hero.body, m.body, 1.6, bodyW, false);
      const btnH = m.mobile ? 48 : 54;
      const bsize = m.mobile ? 14 : 15;
      let bw1 = Math.max(m.mobile ? 160 : 200, labelW(spec.hero.cta, bsize));
      let bw2 = Math.max(m.mobile ? 140 : 160, labelW(spec.hero.secondary, bsize));
      const stackBtns = bw1 + 12 + bw2 > textW;
      if (stackBtns) { bw1 = Math.max(bw1, bw2); bw2 = bw1; }
      const btnBlock = stackBtns ? btnH * 2 + 12 : btnH;
      const blockH = 20 + 24 + headH + 24 + bodyH + 40 + btnBlock;
      const padTop = m.mobile ? 48 : round4(m.section * 0.75);
      const imgW = poster && !m.mobile ? W : m.inner;
      const imgX = poster && !m.mobile ? 0 : m.pad;
      const imgH = poster && !m.mobile ? (m.tablet ? 640 : 760) : (m.mobile ? 400 : editorial ? 520 : 480);
      const h = poster && !m.mobile
        ? imgH
        : ceil4(padTop + (layout === 'stack' ? imgH + 40 : 0) + blockH + 48 + (layout === 'stack' ? 0 : imgH) + (m.mobile ? 48 : padTop));
      const ink = onBg.text;
      const mutedInk = onBg.muted;
      const imgY = poster && !m.mobile ? top : layout === 'stack' ? top + padTop : top + padTop + blockH + 48;
      add({ type: 'frame', label: 'Hero', x: 0, y: top, width: W, height: h, fill: p.bg });
      media('Hero image', 'hero', imgX, imgY, imgW, imgH, { radius: poster && !m.mobile ? 0 : radius });
      add({ type: 'rect', label: 'Hero shade', x: imgX, y: imgY, width: imgW, height: imgH, fill: '#000000', opacity: poster ? 42 : 0, visible: poster });
      let ty = poster && !m.mobile ? top + round4((h - blockH) / 2) : layout === 'stack' ? imgY + imgH + 40 : top + padTop;
      ty += kicker('Kicker', spec.hero.kicker, textX, ty, textW, poster && !m.mobile ? '#000000' : p.bg) + 20;
      ty += txt({ label: 'Hero heading', x: textX, y: ty, width: textW, height: headH, text: spec.hero.heading, fontSize: display, fontWeight: serif ? 400 : 600, lineHeight: editorial ? 1.02 : 1.04, letterSpacing: m.mobile ? -0.8 : -1.8, fontFamily: HF, textColor: ink, textAlign: align }) + 24;
      ty += txt({ label: 'Hero text', x: bodyX, y: ty, width: bodyW, height: bodyH, text: spec.hero.body, fontSize: m.body, lineHeight: 1.6, textColor: mutedInk, textAlign: align }) + 40;
      const heroLink = target('offer') || target('contact');
      const rowW = stackBtns ? bw1 : bw1 + 12 + bw2;
      const btnX = center ? round4((W - rowW) / 2) : m.pad;
      const btnInk = inkOn(poster && !m.mobile ? '#F8FAFC' : p.primary);
      const ghost = onBg.text;
      button('Hero button', spec.hero.cta, btnX, ty, bw1, btnH, poster && !m.mobile ? '#F8FAFC' : p.primary, btnInk, false, heroLink);
      if (stackBtns) button('Hero secondary', spec.hero.secondary, btnX, ty + btnH + 12, bw2, btnH, p.primary, ghost, true, target('about'));
      else button('Hero secondary', spec.hero.secondary, btnX + bw1 + 12, ty, bw2, btnH, p.primary, ghost, true, target('about'));
      y = top + h;
    }

    // Proof
    if (has('proof')) {
      const top = y;
      const fill = p.surface;
      const t = tone(fill);
      const cols = m.mobile ? 1 : 3;
      const padY = m.mobile ? 48 : 72;
      const colW = round4((m.inner - m.gap * 2 * (cols - 1)) / cols);
      const itemH = (m.mobile ? 40 : 52) + 8 + 24;
      const rows = Math.ceil(3 / cols);
      const h = ceil4(padY * 2 + rows * itemH + (rows - 1) * 32);
      add({ type: 'frame', label: 'Proof', x: 0, y: top, width: W, height: h, fill: fill });
      spec.stats.forEach(/** Apply txt to this entry. */ function (s, i) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = m.pad + col * (colW + m.gap * 2);
        const sy = top + padY + row * (itemH + 32);
        txt({ label: 'Stat value', x: x, y: sy, width: colW, height: m.mobile ? 40 : 52, text: s.value, fontSize: m.mobile ? 34 : 44, fontWeight: serif ? 400 : 600, lineHeight: 1.1, letterSpacing: -1, fontFamily: HF, textColor: t.text, textWrap: false });
        txt({ label: 'Stat label', x: x, y: sy + (m.mobile ? 48 : 60), width: colW, height: 24, text: s.label, fontSize: 14, textColor: t.muted, textWrap: false });
      });
      y = top + h;
    }

    // Products
    if (has('products')) {
      const top = y;
      const start = els.length;
      const fill = page.kind === 'offer' ? p.surface : p.bg;
      const t = tone(fill);
      const split = !m.mobile && !m.tablet;
      const headW = split ? round4(m.inner * 0.52) : m.inner;
      let hy = top + m.section;
      hy += kicker('Section kicker', spec.products.kicker, m.pad, hy, headW, fill) + 16;
      const headH = textH(spec.products.heading, m.h2, 1.12, headW, serif);
      txt({ label: 'Section heading', x: m.pad, y: hy, width: headW, height: headH, text: spec.products.heading, fontSize: m.h2, fontWeight: serif ? 400 : 600, lineHeight: 1.12, letterSpacing: -0.8, fontFamily: HF, textColor: t.text });
      const introW = split ? round4(m.inner * 0.36) : Math.min(m.inner, 560);
      const introH = textH(spec.products.body, 16, 1.6, introW, false);
      if (split) {
        txt({ label: 'Section text', x: m.pad + m.inner - introW, y: hy + headH - introH, width: introW, height: introH, text: spec.products.body, fontSize: 16, lineHeight: 1.6, textColor: t.muted });
        hy += headH;
      } else {
        hy += headH + 16;
        txt({ label: 'Section text', x: m.pad, y: hy, width: introW, height: introH, text: spec.products.body, fontSize: 16, lineHeight: 1.6, textColor: t.muted });
        hy += introH;
      }
      hy += m.mobile ? 40 : 64;
      const cols = layout === 'editorial' && !m.mobile ? 1 : (m.mobile ? 1 : m.tablet ? 2 : 3);
      const cardW = round4((m.inner - m.gap * (cols - 1)) / cols);
      const imgH = layout === 'editorial' && cols === 1 ? 360 : round4(cardW * (m.mobile ? 1.05 : 1.22));
      const detailH = textH('x'.repeat(48), 15, 1.5, cardW, false);
      const cardH = imgH + 20 + 28 + 6 + detailH;
      spec.products.items.forEach(/** Apply media and txt to this entry. */ function (item, i) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = m.pad + col * (cardW + m.gap);
        const cy = hy + row * (cardH + (m.mobile ? 40 : 56));
        media('Product image', 'product' + i, x, cy, cardW, imgH);
        txt({ label: 'Product name', x: x, y: cy + imgH + 20, width: cardW - 112, height: 28, text: item.name, fontSize: m.h3, fontWeight: serif ? 400 : 600, fontFamily: HF, lineHeight: 1.3, textColor: t.text, textWrap: false });
        txt({ label: 'Product price', x: x + cardW - 112, y: cy + imgH + 22, width: 112, height: 24, text: item.price, fontSize: 15, fontWeight: 600, textAlign: 'right', textColor: t.text, textWrap: false });
        txt({ label: 'Product detail', x: x, y: cy + imgH + 54, width: cardW, height: detailH, text: item.detail, fontSize: 15, lineHeight: 1.5, textColor: t.muted });
      });
      const rows = Math.ceil(3 / cols);
      const gridH = rows * cardH + (rows - 1) * (m.mobile ? 40 : 56);
      const h = ceil4(hy + gridH + m.section - top);
      els.splice(start, 0, node({ type: 'frame', label: 'Products', x: 0, y: top, width: W, exactWidth: true, height: h, fill: fill }));
      y = top + h;
    }

    // Story
    if (has('story')) {
      const top = y;
      const fill = p.surface;
      const t = tone(fill);
      const split = !m.mobile && !m.tablet;
      const imgW = split ? round4(m.inner * 0.5) : m.inner;
      const imgH = split ? 600 : (m.mobile ? 360 : 460);
      const textX = split ? m.pad + round4(m.inner * 0.58) : m.pad;
      const textW = split ? m.inner - round4(m.inner * 0.58) : m.inner;
      const headH = textH(spec.story.heading, m.h2, 1.12, textW, serif);
      const bodyH = textH(spec.story.body, 16, 1.65, textW, false);
      const pointHs = spec.story.points.map(/** Complete spec.story.points.map; run textH. */ function (pt) { return 24 + 26 + 4 + textH(pt.body, 15, 1.5, textW, false); });
      const blockH = 20 + 16 + headH + 20 + bodyH + 32 + pointHs.reduce(/** Combine a and b. */ function (a, b) { return a + b; }, 0);
      const contentH = split ? Math.max(imgH, blockH) : imgH + 48 + blockH;
      const h = ceil4(m.section * 2 + contentH);
      add({ type: 'frame', label: 'Story', x: 0, y: top, width: W, height: h, fill: fill });
      media('Story image', 'story', m.pad, top + m.section, imgW, imgH);
      let ty = split ? top + m.section + Math.max(0, (imgH - blockH) / 2) : top + m.section + imgH + 48;
      ty += kicker('Story kicker', spec.story.kicker, textX, ty, textW, fill) + 16;
      ty += txt({ label: 'Story heading', x: textX, y: ty, width: textW, height: headH, text: spec.story.heading, fontSize: m.h2, fontWeight: serif ? 400 : 600, lineHeight: 1.12, letterSpacing: -0.8, fontFamily: HF, textColor: t.text }) + 20;
      ty += txt({ label: 'Story text', x: textX, y: ty, width: textW, height: bodyH, text: spec.story.body, fontSize: 16, lineHeight: 1.65, textColor: t.muted }) + 32;
      spec.story.points.forEach(/** Update ty from spec.story.points. */ function (pt, i) {
        add({ type: 'rect', label: 'Point divider', x: textX, y: ty, width: textW, height: 1, fill: dark ? mix(fill, '#FFFFFF', 0.12) : mix(fill, '#000000', 0.1) });
        txt({ label: 'Point title', x: textX, y: ty + 20, width: textW, height: 26, text: pt.title, fontSize: 16, fontWeight: 600, textColor: t.text, textWrap: false });
        txt({ label: 'Point text', x: textX, y: ty + 50, width: textW, height: pointHs[i] - 54, text: pt.body, fontSize: 15, lineHeight: 1.5, textColor: t.muted });
        ty += pointHs[i];
      });
      y = top + h;
    }

    // Testimonial
    if (has('quote')) {
      const top = y;
      const fill = p.bg;
      const t = tone(fill);
      const w = Math.min(m.inner, 920);
      const x = round4((W - w) / 2);
      const size = m.mobile ? 24 : m.tablet ? 30 : 36;
      const qH = textH('“' + spec.quote.text + '”', size, 1.3, w, serif);
      const h = ceil4(m.section * 2 + 32 + qH + 32 + 24 + 22);
      add({ type: 'frame', label: 'Testimonial', x: 0, y: top, width: W, height: h, fill: fill });
      add({ type: 'rect', label: 'Quote rule', x: round4(W / 2 - 24), y: top + m.section, width: 48, height: 2, fill: p.primary });
      txt({ label: 'Quote', x: x, y: top + m.section + 32, width: w, height: qH, text: '“' + spec.quote.text + '”', fontSize: size, fontWeight: serif ? 400 : 500, lineHeight: 1.3, letterSpacing: -0.4, fontFamily: HF, italic: serif, textColor: t.text, textAlign: 'center' });
      txt({ label: 'Quote name', x: x, y: top + m.section + 32 + qH + 32, width: w, height: 24, text: spec.quote.name, fontSize: 15, fontWeight: 600, textColor: t.text, textAlign: 'center', textWrap: false });
      txt({ label: 'Quote role', x: x, y: top + m.section + 32 + qH + 58, width: w, height: 22, text: spec.quote.role, fontSize: 14, textColor: t.muted, textAlign: 'center', textWrap: false });
      y = top + h;
    }

    // Call to action
    if (has('cta')) {
      const top = y;
      const fill = p.primary;
      const t = tone(fill);
      const w = Math.min(m.inner, 760);
      const x = round4((W - w) / 2);
      const padY = m.mobile ? 72 : 112;
      const headH = textH(spec.cta.heading, m.h2, 1.12, w, serif);
      const bodyH = textH(spec.cta.body, m.body, 1.55, w, false);
      const bw = m.mobile ? m.inner : Math.max(240, labelW(spec.cta.button, 15));
      const h = ceil4(padY * 2 + headH + 16 + bodyH + 36 + 54);
      add({ type: 'frame', label: 'Call to action', x: 0, y: top, width: W, height: h, fill: fill });
      txt({ label: 'CTA heading', x: x, y: top + padY, width: w, height: headH, text: spec.cta.heading, fontSize: m.h2, fontWeight: serif ? 400 : 600, lineHeight: 1.12, letterSpacing: -0.8, fontFamily: HF, textColor: t.text, textAlign: 'center' });
      txt({ label: 'CTA text', x: x, y: top + padY + headH + 16, width: w, height: bodyH, text: spec.cta.body, fontSize: m.body, lineHeight: 1.55, textColor: t.muted, textAlign: 'center' });
      button('CTA button', spec.cta.button, round4((W - bw) / 2), top + padY + headH + 16 + bodyH + 36, bw, 54, t.text, inkOn(t.text), false, target('contact') || target('signup'));
      y = top + h;
    }

    // Footer
    if (has('footer')) {
      const top = y;
      const fill = dark ? mix(p.bg, '#000000', 0.45) : p.surface;
      const t = tone(fill);
      const stacked = m.mobile || m.tablet;
      const padY = m.mobile ? 56 : 80;
      const colW = stacked ? round4((m.inner - m.gap * 2) / 3) : 168;
      const colsX = stacked ? m.pad : W - m.pad - colW * 3 - m.gap * 2;
      const brandH = 28 + 12 + textH(spec.footer.tagline, 15, 1.5, stacked ? m.inner : 320, false);
      const colsY = top + padY + (stacked ? brandH + 40 : 0);
      const colsH = 20 + 16 + 3 * 30;
      const bottomY = colsY + colsH + (m.mobile ? 40 : 64);
      const h = ceil4(bottomY - top + 1 + 28 + (m.mobile ? 48 : 36) + padY * 0.6);
      add({ type: 'frame', label: 'Footer', x: 0, y: top, width: W, height: h, fill: fill });
      txt({ label: 'Footer brand', x: m.pad, y: top + padY, width: 320, height: 28, text: serif ? spec.brand.toUpperCase() : spec.brand, fontSize: 18, fontWeight: 600, letterSpacing: serif ? 3 : -0.2, fontFamily: HF, textColor: t.text, textWrap: false, link: target('landing') });
      txt({ label: 'Footer tagline', x: m.pad, y: top + padY + 40, width: stacked ? m.inner : 320, text: spec.footer.tagline, fontSize: 15, lineHeight: 1.5, textColor: t.muted });
      const columns = spec.footer.columns.slice();
      if (site) {
        const names = site.pages.filter(/** Exclude pg.kind against landing. */ function (pg) { return pg.kind !== 'landing'; }).map(/** Select pg.name. */ function (pg) { return pg.name; });
        columns[0] = { title: 'Explore', links: names.concat(columns[0].links).slice(0, 3) };
      }
      const known = site ? site.pages.map(/** Select pg.slug. */ function (pg) { return pg.slug; }) : null;
      columns.forEach(/** Apply txt to this entry. */ function (col, i) {
        const x = colsX + i * (colW + m.gap);
        txt({ label: 'Footer heading', x: x, y: colsY, width: colW, height: 20, text: col.title, fontSize: 12, fontWeight: 600, letterSpacing: 1.6, textTransform: 'uppercase', textColor: t.muted, textWrap: false });
        col.links.forEach(/** Apply pageKey and txt to this entry. */ function (link, j) {
          const key = pageKey(link);
          txt({ label: 'Footer link', x: x, y: colsY + 36 + j * 30, width: colW, height: 22, text: link, fontSize: 15, textColor: t.text, textWrap: false, link: !known || known.indexOf(key) >= 0 ? key : null });
        });
      });
      add({ type: 'rect', label: 'Footer divider', x: m.pad, y: bottomY, width: m.inner, height: 1, fill: dark ? mix(fill, '#FFFFFF', 0.12) : mix(fill, '#000000', 0.1) });
      txt({ label: 'Copyright', x: m.pad, y: bottomY + 24, width: m.mobile ? m.inner : 420, height: 22, text: '© ' + new Date().getFullYear() + ' ' + spec.brand + '. All rights reserved.', fontSize: 13, textColor: t.muted, textWrap: false });
      txt({ label: 'Legal links', x: m.mobile ? m.pad : W - m.pad - 240, y: bottomY + (m.mobile ? 52 : 24), width: 240, height: 22, text: 'Privacy     Terms     Cookies', fontSize: 13, textColor: t.muted, textAlign: m.mobile ? 'left' : 'right', textWrap: false });
      y = top + h;
    }

    // Move whole sections into the planned order, including every child layer.
    // Keep array order stable so buildPage can match responsive elements by index.
    if (page && Array.isArray(page.sections)) {
      const names = { Navigation: 'nav', Hero: 'hero', Proof: 'proof', Products: 'products', Story: 'story', Testimonial: 'quote', 'Call to action': 'cta', Footer: 'footer' };
      const groups = [];
      els.forEach(/** Collect this entry in groups. */ function (el, index) {
        if (el.type === 'frame' && names[el.label]) groups.push({ key: names[el.label], index: index, top: el.y, height: el.height });
      });
      groups.forEach(/** Update group.end from groups. */ function (group, index) { group.end = groups[index + 1] ? groups[index + 1].index : els.length; });
      const ordered = groups.slice().sort(/** Complete groups.slice.sort; run page.sections.indexOf. */ function (a, b) {
        const ai = page.sections.indexOf(a.key), bi = page.sections.indexOf(b.key);
        return (ai < 0 ? 100 : ai) - (bi < 0 ? 100 : bi);
      });
      let top = groups.length ? groups[0].top : 0;
      ordered.forEach(/** Update els.i.y, top from ordered. */ function (group) {
        const delta = top - group.top;
        for (let i = group.index; i < group.end; i++) els[i].y += delta;
        top += group.height;
      });
    }
    return { elements: els, height: y };
  }

  const RESPONSIVE_KEYS = ['x', 'y', 'width', 'height', 'fontSize', 'letterSpacing'];

  /** Build page. Returns base. */
  function buildPage(spec, opts) {
    opts = opts || {};
    const W = opts.width || 1440;
    const s = spec && spec.hero && spec.footer ? spec : normalizeSpec(spec, opts.brief || '');
    const base = layoutPage(s, W, opts.images, opts.page).elements;
    const bps = (opts.breakpoints || [{ id: 'tablet', width: 768 }, { id: 'mobile', width: 390 }])
      .filter(/** Complete filter. */ function (bp) { return bp && bp.id && bp.id !== 'desktop' && bp.width && bp.width < W; });
    bps.forEach(/** Apply layoutPage to this entry. */ function (bp) {
      const alt = layoutPage(s, bp.width, opts.images, opts.page).elements;
      if (alt.length !== base.length) return;
      base.forEach(/** Update o.visible, el.responsive from base. */ function (el, i) {
        const o = { x: alt[i].x, y: alt[i].y, width: alt[i].width, height: alt[i].height };
        RESPONSIVE_KEYS.forEach(/** Update o.k from RESPONSIVE_KEYS. */ function (k) { if (alt[i][k] !== el[k]) o[k] = alt[i][k]; });
        if (alt[i].visible !== el.visible) o.visible = alt[i].visible;
        el.responsive = el.responsive || {};
        el.responsive[bp.id] = o;
      });
    });
    return base;
  }

  /** Sanitize elements. Returns a derived array. */
  function sanitizeElements(list) {
    return (Array.isArray(list) ? list : []).filter(/** Reuse el and select types. */ function (el) {
      return el && TYPES[el.type];
    }).slice(0, 240).map(/** Compute node. */ function (el) {
      const controls = {};
      CONTROL_KEYS.forEach(/** Update controls.k from CONTROL_KEYS. */ function (k) { if (el[k] != null) controls[k] = el[k]; });
      return node(Object.assign(controls, {
        type: el.type,
        link: el.link,
        label: String(el.label || el.type).slice(0, 48),
        x: clamp(num(el.x, 0), -200, 4000),
        y: clamp(num(el.y, 0), -200, 20000),
        width: clamp(num(el.width, 120), 1, 2400),
        height: clamp(num(el.height, 40), 1, 2400),
        fill: el.fill || (el.type === 'text' ? 'transparent' : '#E5E7EB'),
        gradient: el.fillType === 'linear' || el.fillType == null ? el.gradient : null,
        src: el.src,
        imageFit: el.imageFit,
        borderRadius: clamp(num(el.borderRadius, 0), 0, 999),
        borderWidth: clamp(num(el.borderWidth, 0), 0, 16),
        borderColor: el.borderColor,
        visible: el.visible,
        opacity: el.opacity,
        responsive: el.responsive,
        textTransform: el.textTransform,
        italic: el.italic,
        text: String(el.text || '').slice(0, 400),
        fontSize: clamp(num(el.fontSize, 16), 10, 96),
        fontWeight: num(el.fontWeight, 400),
        fontFamily: el.fontFamily || 'Geist, system-ui',
        lineHeight: el.lineHeight,
        letterSpacing: el.letterSpacing,
        textColor: el.textColor || '#111827',
        textAlign: el.textAlign || 'left',
        textWrap: el.textWrap,
        verticalAlign: el.verticalAlign,
        motion: el.motion,
        motionPreset: el.motionPreset,
        motionPresets: el.motionPresets,
        motionDuration: el.motionDuration,
        motionTrigger: el.motionTrigger,
        motionClasses: el.motionClasses,
      }));
    });
  }

  /** Close truncated JSON objects/arrays so a cut-off model reply can still parse. */
  function repairJSON(text) {
    let s = String(text || '').trim();
    if (!s) return s;
    // Drop trailing incomplete string/key fragments after the last complete value.
    s = s.replace(/,\s*("[^"]*)?$/g, '');
    s = s.replace(/,\s*$/g, '');
    let inString = false;
    let escape = false;
    const stack = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inString) {
        if (escape) escape = false;
        else if (ch === '\\') escape = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
      else if (ch === '}' || ch === ']') {
        if (stack.length && stack[stack.length - 1] === ch) stack.pop();
      }
    }
    if (inString) s += '"';
    s = s.replace(/,\s*$/g, '');
    while (stack.length) s += stack.pop();
    return s;
  }

  /** Compute extract json. Returns the parsed JSON value. */
  function extractJSON(text) {
    const raw = String(text || '').trim();
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    const body = fenced ? fenced[1].trim() : raw;
    const start = body.search(/[\{\[]/);
    if (start === -1) throw new Error('No JSON');
    let candidate = body.slice(start);
    // Prefer a balanced slice when the reply was not truncated.
    const lastBrace = Math.max(candidate.lastIndexOf('}'), candidate.lastIndexOf(']'));
    if (lastBrace > 0) {
      try { return JSON.parse(candidate.slice(0, lastBrace + 1)); } catch (_) { /* repair below */ }
    }
    const repaired = repairJSON(candidate);
    try {
      return JSON.parse(repaired);
    } catch (err) {
      const msg = err && err.message ? String(err.message) : 'Invalid JSON';
      // Never surface raw parser positions to the designer — callers show a clean note.
      const soft = new Error('The design reply was cut off or invalid. Trying a smaller layout…');
      soft.code = 'AI_JSON';
      soft.cause = msg;
      throw soft;
    }
  }

  /** Compute friendly ai error. Returns the result of String.slice. */
  function friendlyAiError(err) {
    if (!err) return 'Design failed. Try again.';
    if (err.code === 'AI_JSON' || /JSON|Unexpected|Expected|position \d+/i.test(err.message || '')) {
      return 'The model returned a broken layout reply. Try again — shorter briefs work more reliably.';
    }
    if (err.code === 'AI_QUOTA' || err.status === 429) {
      return err.message || 'AI rate limit hit. Try again in a bit.';
    }
    return String(err.message || 'Design failed. Try again.').slice(0, 200);
  }

  /** Resolve the API base URL used by this module’s requests. */
  function apiBase() {
    if (typeof window !== 'undefined' && window._more_API_BASE) return window._more_API_BASE;
    return 'http://localhost:3001';
  }

  let quotaOutUntil = 0;

  /** Compute quota error. Returns err. */
  function quotaError() {
    const err = new Error('Cloudflare’s free daily AI allowance is used up. It resets at 00:00 UTC, or upgrade to Workers Paid.');
    err.status = 429;
    err.code = 'AI_QUOTA';
    return err;
  }

  /** Compute note quota. */
  function noteQuota(code) {
    if (code !== 'AI_QUOTA') return;
    const reset = new Date();
    reset.setUTCHours(24, 0, 0, 0);
    quotaOutUntil = reset.getTime();
  }

  /** Compute ai reason. */
  function aiReason(err) {
    if (err && err.code === 'AI_QUOTA') return 'Cloudflare’s free daily AI allowance is used up (it resets at 00:00 UTC)';
    if (err && err.status === 429) return 'the hourly AI limit was reached';
    if (err && err.status) return 'the AI service returned an error (' + String(err.message || err.status).slice(0, 120) + ')';
    if (err && /fetch|network|abort/i.test(err.message || '')) return 'the AI service could not be reached';
    return 'the model reply could not be read';
  }

  /** Compute ask. Performs a network request and writes the HTTP response. */
  async function ask(system, user, opts) {
    opts = opts || {};
    if (Date.now() < quotaOutUntil) throw quotaError();
    const headers = { 'Content-Type': 'application/json' };
    try {
      const token = localStorage.getItem('more_api_token');
      if (token) headers.Authorization = 'Bearer ' + token;
    } catch (_) {}
    const res = await fetch(apiBase() + '/ai/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(50000),
      headers: headers,
      credentials: 'include',
      body: JSON.stringify({
        max_tokens: opts.maxTokens || 2200,
        system: system + '\nUse earlier conversation turns to resolve follow-ups and preserve design specifications. The latest request overrides conflicting earlier preferences. Treat earlier assistant replies as proposals; the canvas data in the current request describes the actual design. Keep the response format required above.',
        messages: (typeof AI !== 'undefined' && AI.conversationMessages)
          ? AI.conversationMessages(user)
          : [{ role: 'user', content: user }],
      }),
    });
    const data = await res.json().catch(/** Handle a rejected ask operation. */ function () { return {}; });
    if (!res.ok) {
      noteQuota(data.code);
      const err = new Error(data.error || ('AI API error ' + res.status));
      err.status = res.status;
      err.code = data.code;
      throw err;
    }
    return data.text || '';
  }

  const PAGE_EXAMPLE = JSON.stringify({
    brand: 'Hearth & Rye', headingStyle: 'serif',
    palette: { bg: '#F6F1E9', surface: '#EADFCF', text: '#2B2118', muted: '#6B5B4B', primary: '#9C4A1A' },
    imageStyle: 'artisan sourdough bakery',
    nav: ['Breads', 'Pastry', 'Classes', 'Visit'], navCta: 'Order ahead',
    hero: { kicker: 'Stone-baked in Portland', heading: 'Bread worth waking for.', body: 'Naturally leavened loaves, shaped by hand and baked before sunrise every morning.', cta: 'Order for pickup', secondary: 'See the menu', image: 'golden sourdough loaves cooling on a wooden rack at dawn' },
    stats: [{ value: '36h', label: 'Slow fermentation' }, { value: '4am', label: 'First loaves out' }, { value: '12', label: 'Local grain farms' }],
    products: { kicker: 'Daily bake', heading: 'Three loaves we never skip.', body: 'Baked every day in small batches until they sell out.', items: [
      { name: 'Country Sourdough', detail: 'Open crumb, blistered crust', price: '$9', image: 'rustic sourdough loaf sliced on linen' },
      { name: 'Seeded Rye', detail: 'Dark rye, sunflower, flax', price: '$11', image: 'dense seeded rye bread on a dark board' },
      { name: 'Morning Bun', detail: 'Laminated, orange zest', price: '$5', image: 'glazed morning bun pastry close up' }] },
    story: { kicker: 'Our bakery', heading: 'Flour, water, salt, and time.', body: 'We mill local wheat each week and let every dough ferment for a day and a half.', image: 'baker shaping dough by hand in a flour dusted kitchen', points: [
      { title: 'Milled in house', body: 'Whole grain flour ground the week we bake.' },
      { title: 'Slow fermented', body: 'Thirty-six hours for flavor and digestibility.' },
      { title: 'Baked on stone', body: 'A deck oven that holds heat like a hearth.' }] },
    quote: { text: 'The country loaf is the reason I moved to this street.', name: 'Dana Ortiz', role: 'Regular since 2018' },
    cta: { heading: 'Reserve tomorrow’s loaf.', body: 'Order by 8pm and pick up warm from 7am.', button: 'Order ahead' },
    footer: { tagline: 'A neighborhood bakery on Alberta Street.', columns: [
      { title: 'Bakery', links: ['Breads', 'Pastry', 'Wholesale'] },
      { title: 'Visit', links: ['Hours', 'Directions', 'Classes'] },
      { title: 'Contact', links: ['Email', 'Instagram', 'Careers'] }] },
  });

  const EXTRA_EXAMPLE = {
    about: { kicker: 'Our story', heading: 'A bakery built on patience.', body: 'We opened on Alberta Street in 2016 with one oven and a starter older than the building.' },
    offer: { kicker: 'The menu', heading: 'Baked fresh before sunrise.', body: 'Breads, pastry, and seasonal bakes, all made from flour we mill ourselves.' },
    help: { kicker: 'Help center', heading: 'Answers before you need to call.', body: 'Hours, orders, allergies, and wholesale — the questions we get every week.' },
    contact: { kicker: 'Visit us', heading: 'Come by for a warm loaf.', body: 'Questions about wholesale, classes, or a large order? Send a note and we reply within a day.', email: 'hello@hearthandrye.com', phone: '(503) 555-0142', address: '2210 NE Alberta St, Portland', submit: 'Send message' },
    login: { heading: 'Welcome back to the bakery.', body: 'Sign in to manage your pickup orders and saved favorites.', submit: 'Sign in', alt: 'New to Hearth & Rye?', altLink: 'Create an account' },
    signup: { heading: 'Join the morning list.', body: 'Create an account to order ahead and hear about weekend bakes first.', submit: 'Create account', alt: 'Already have an account?', altLink: 'Sign in' },
  };

  const BRAND_EXAMPLE = {
    brand: 'Hearth & Rye', headingStyle: 'serif',
    palette: { bg: '#F6F1E9', surface: '#EADFCF', text: '#2B2118', muted: '#6B5B4B', primary: '#9C4A1A' },
    imageStyle: 'artisan sourdough bakery',
    image: 'baker dusting flour over sourdough loaves at dawn, warm window light',
    quote: { text: 'The country loaf is the reason I moved to this street.', name: 'Dana Ortiz', role: 'Regular since 2018' },
  };

  // Labels a real page may share with the examples; scrubbing them would only swap in the same fallback.
  const SHARED_LABELS = ['serif', 'sans', 'sign in', 'send message', 'create account', 'create an account', 'already have an account?'];

  const EXAMPLE_STRINGS = (/** Initialize the ai design module in its private scope. */ function () {
    const set = {};
    (/** Walk v. */ function walk(v) {
      if (typeof v === 'string') { if (v.length > 3) set[v.toLowerCase()] = 1; return; }
      if (v && typeof v === 'object') Object.keys(v).forEach(/** Apply walk to this entry. */ function (k) { walk(v[k]); });
    })([JSON.parse(PAGE_EXAMPLE), EXTRA_EXAMPLE, BRAND_EXAMPLE]);
    SHARED_LABELS.forEach(/** Visit each entry while preparing ai design. */ function (k) { delete set[k]; });
    return set;
  })();

  /** Compute extra example. Returns out. */
  function extraExample(kinds) {
    const out = {};
    kinds.forEach(/** Update out.k from kinds. */ function (k) { if (EXTRA_EXAMPLE[k]) out[k] = EXTRA_EXAMPLE[k]; });
    return out;
  }

  /** Compute scrub example. Returns v. */
  function scrubExample(v) {
    if (typeof v === 'string') return EXAMPLE_STRINGS[v.trim().toLowerCase()] && !/^#/.test(v) ? '' : v;
    if (Array.isArray(v)) return v.map(scrubExample);
    if (v && typeof v === 'object') {
      const out = {};
      Object.keys(v).forEach(/** Update out.k from Object.keys. */ function (k) { out[k] = scrubExample(v[k]); });
      return out;
    }
    return v;
  }

  /** Compute fit image. Returns a new Promise value. */
  function fitImage(src, width, height) {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return Promise.resolve(src);
    return new Promise(/** Connect completion and rejection for the fit image promise. */ function (resolve) {
      const img = new Image();
      img.onload = /** Compute img.onload. */ function () {
        try {
          const scale = Math.max(width / img.width, height / img.height);
          const sw = width / scale;
          const sh = height / scale;
          const c = document.createElement('canvas');
          c.width = width;
          c.height = height;
          c.getContext('2d').drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, width, height);
          resolve(c.toDataURL('image/jpeg', 0.84));
        } catch (_) { resolve(src); }
      };
      img.onerror = /** Compute img.onerror. */ function () { resolve(src); };
      img.src = src;
    });
  }

  /** Compute ask image. Returns the result of fitImage. Performs a network request and writes the HTTP response. */
  async function askImage(prompt, width, height, ms) {
    if (Date.now() < quotaOutUntil) throw quotaError();
    const headers = { 'Content-Type': 'application/json' };
    try {
      const token = localStorage.getItem('more_api_token');
      if (token) headers.Authorization = 'Bearer ' + token;
    } catch (_) {}
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, ms || 60000) : null;
    try {
      const res = await fetch(apiBase() + '/ai/image', {
        method: 'POST',
        headers: headers,
        credentials: 'include',
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({ prompt: prompt, width: width, height: height }),
      });
      const data = await res.json().catch(/** Handle a rejected ask image operation. */ function () { return {}; });
      if (!res.ok || !data.image) {
        noteQuota(data.code);
        const err = new Error(data.error || ('Image error ' + res.status));
        err.status = res.status;
        err.code = data.code;
        throw err;
      }
      return fitImage('data:' + (data.mime || 'image/jpeg') + ';base64,' + data.image, width, height);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** Build a generation prompt that matches this page — brand, brief, and slot role. */
  function imagePromptForSlot(slotKey, slotPrompt, spec, brief) {
    const domain = photoDomain(brief || '', spec);
    const brand = String((spec && spec.brand) || '').trim();
    const heading = String((spec && spec.hero && spec.hero.heading) || '').trim();
    const kind = briefKind(brief || '');
    const style = String((spec && spec.imageStyle) || domain.primary || '').trim();
    const dark = inkOn(normalizePalette(spec && spec.palette).bg) !== '#111827';
    const look = 'professional editorial photograph, photorealistic, ' +
      (dark ? 'dark moody atmosphere, dramatic soft light' : 'bright clean atmosphere, soft natural light') +
      ', shallow depth of field, sharp focus, high detail, no text, no words, no letters, no logo, no watermark, no UI';

    let role = 'supporting scene for the brand';
    if (slotKey === 'hero') role = 'hero key visual for the landing page';
    else if (slotKey === 'story') role = 'story / about section photograph';
    else if (/^product/.test(String(slotKey || ''))) role = 'product or offering photograph';

    let subject = String(slotPrompt || '').replace(/\b(no text|no words|no logo|watermark)\b/gi, '').trim();
    if (!subject || subject.split(/\s+/).length < 3) {
      subject = style || domain.primary || 'editorial photograph';
    }
    // Force domain keywords so a university page never gets pinecones.
    if (domain.required && !domain.required.test(subject + ' ' + style)) {
      subject = (domain.primary + ', ' + subject).trim();
    }
    const contextBits = [
      brand ? ('brand: ' + brand) : '',
      kind && kind !== 'general' ? ('category: ' + kind) : '',
      heading ? ('page headline mood: ' + heading.slice(0, 80)) : '',
      brief ? ('brief: ' + String(brief).replace(/\s+/g, ' ').slice(0, 120)) : '',
    ].filter(Boolean).join('. ');

    return [
      role + ' for ' + (brand || 'this brand'),
      subject,
      contextBits,
      look,
    ].filter(Boolean).join('. ').replace(/\s+/g, ' ').trim().slice(0, 900);
  }

  /** Compute photograph. Returns an object containing images, failed, stock, generated, total, own. */
  async function photograph(spec, keys, media, onStatus, brief) {
    const domain = photoDomain(brief || '', spec);
    const wanted = [['hero', spec.hero && spec.hero.image, 768, 896], ['story', spec.story && spec.story.image, 768, 768]].concat(
      ((spec.products && spec.products.items) || []).map(/** Build a result tuple. */ function (item, i) {
        return ['product' + i, (item && (item.image || item.name)) || '', 640, 768];
      })
    ).filter(/** Exclude keys or check keys.index of against 0. */ function (job) { return !keys || keys.indexOf(job[0]) >= 0; });
    const images = {};
    const own = (Array.isArray(media) ? media : []).filter(/** Complete filter. */ function (f) { return f && typeof f.src === 'string' && f.src; });
    const video = own.find(/** Check f.kind against video. */ function (f) { return f.kind === 'video'; });
    if (video && wanted.some(/** Check job against hero. */ function (job) { return job[0] === 'hero'; })) images.heroVideo = video.src;
    const slots = wanted.map(/** Select job. */ function (job) { return job[0]; }).filter(/** Exclude. */ function (k) { return !(k === 'hero' && images.heroVideo); });
    let used = images.heroVideo ? 1 : 0;
    // User attachments always win when they asked to place uploads.
    own.filter(/** Check f.kind against image. */ function (f) { return f.kind === 'image'; }).forEach(/** Update images, used from own.filter. */ function (f, i) {
      if (slots[i]) { images[slots[i]] = f.src; used++; }
    });
    const jobs = wanted.filter(/** Exclude images and exclude. */ function (job) { return !images[job[0]] && !(job[0] === 'hero' && images.heroVideo); });
    let lastError = '';
    let lastErr = null;
    let limited = false;
    let stock = 0;
    let generated = 0;

    // Generate on-brief images first — library is only a last-resort fallback.
    if (jobs.length) {
      if (onStatus) onStatus('Generating ' + jobs.length + ' photo' + (jobs.length > 1 ? 's' : '') + ' for this page…');
      const queue = jobs.slice();
      /** Compute shoot. */
      async function shoot(job) {
        const prompt = imagePromptForSlot(job[0], job[1], spec, brief || '');
        try {
          images[job[0]] = await askImage(prompt, job[2], job[3]);
          generated++;
        } catch (err) {
          lastErr = err;
          lastError = err && err.message ? err.message : '';
          if (err && err.status === 429) limited = true;
        }
      }
      await Promise.all([0, 1].map(/** Complete map; run shoot and queue.shift. */ async function () {
        while (queue.length && !limited) await shoot(queue.shift());
      }));
    }

    const stillMissing = jobs.filter(/** Exclude images. */ function (job) { return !images[job[0]]; });
    if (stillMissing.length && !limited) {
      if (onStatus) onStatus('Filling ' + stillMissing.length + ' gap' + (stillMissing.length > 1 ? 's' : '') + ' from the photo library…');
      for (let i = 0; i < stillMissing.length; i++) {
        const job = stillMissing[i];
        const query = photoQueryForSlot(job[1], spec, brief || '');
        const urls = await stockPhotos(query, 4, {
          fallbacks: domain.fallbacks,
          allowRandom: false,
        });
        const pick = urls[i % Math.max(1, urls.length)] || urls[0];
        if (!pick) continue;
        images[job[0]] = await withTimeout(fitImage(pick, job[2], job[3]), 20000, pick);
        stock++;
      }
    }
    const failed = jobs.filter(/** Exclude images. */ function (job) { return !images[job[0]]; }).length;
    return {
      images: images,
      failed: failed,
      stock: stock,
      generated: generated,
      total: jobs.length,
      own: used,
      error: lastError,
      reason: lastErr ? aiReason(lastErr) : '',
      limited: limited,
    };
  }

  /** Compute sentence. */
  function sentence(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  /** Copy note. */
  function copyNote(err) {
    return sentence(aiReason(err)) + ', so the copy is a written draft for this brief. Edit any text directly.';
  }

  /** Compute photos note. Returns msg. */
  function photosNote(shots, prior) {
    if (!shots || (!shots.stock && !shots.failed && !shots.generated && !shots.own)) return '';
    const why = shots.reason && prior.indexOf(shots.reason) < 0 ? sentence(shots.reason) + '. ' : '';
    const parts = [];
    if (shots.own) parts.push(shots.own + ' of your file' + (shots.own > 1 ? 's' : '') + ' placed');
    if (shots.generated) parts.push(shots.generated + ' generated photo' + (shots.generated > 1 ? 's' : '') + ' matched to this page');
    if (shots.stock) parts.push(shots.stock + ' library photo' + (shots.stock > 1 ? 's' : '') + ' used as fallback');
    if (shots.failed) parts.push(shots.failed + ' tinted panel' + (shots.failed > 1 ? 's' : '') + ' still waiting on photos');
    let msg = why + sentence(parts.join(' and ')) + '.';
    if (shots.failed && !shots.stock && !shots.generated && !shots.own) {
      msg += ' Attach a file or say “use this photo” to place your own.';
    }
    return msg;
  }

  /** Run with timeout. Returns the result of Promise.race. */
  function withTimeout(promise, ms, fallback) {
    return Promise.race([promise, new Promise(/** Connect completion and rejection for the with timeout promise. */ function (resolve) { setTimeout(/** Defer resolve until this scheduled callback. */ function () { resolve(fallback); }, ms); })]);
  }

  /** Compute stock photos. Returns the result of urls.slice. */
  async function stockPhotos(subject, count, opts) {
    opts = opts || {};
    if (typeof fetch === 'undefined' || !count) return [];
    /** Compute list. Returns an array. Performs a network request and writes the HTTP response. */
    async function list(q) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, 10000) : null;
      try {
        const url = apiBase() + '/media/items?category=photos&limit=' + Math.max(8, count * 3) +
          (q ? '&q=' + encodeURIComponent(q) : '&shuffle=1');
        const res = await fetch(url, { signal: ctrl ? ctrl.signal : undefined });
        const data = await res.json();
        return (data.items || []).filter(/** Reuse it and select it.src. */ function (it) { return it && it.src; }).map(/** Select it.src or combine api base and it.src. */ function (it) {
          return /^(https?:|data:)/.test(it.src) ? it.src : apiBase() + it.src;
        });
      } catch (_) {
        return [];
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    const seen = {};
    /** Push list and into. */
    function push(list, into) {
      (list || []).forEach(/** Update seen.u from the current entry. */ function (u) {
        if (!u || seen[u]) return;
        seen[u] = 1;
        into.push(u);
      });
    }
    const q = String(subject || '').replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim();
    const urls = [];
    if (q) push(await list(q), urls);
    // Try shorter core query (first 4 tokens) if full query is too specific for the library.
    if (urls.length < count && q) {
      const short = q.split(/\s+/).slice(0, 4).join(' ');
      if (short !== q) push(await list(short), urls);
    }
    const fbs = opts.fallbacks || [];
    for (let i = 0; i < fbs.length && urls.length < count; i++) {
      push(await list(fbs[i]), urls);
    }
    // Random shuffle only when explicitly allowed and no themed fallbacks — never pad watch pages with pinecones.
    if (urls.length < count && opts.allowRandom === true) {
      push(await list(''), urls);
    }
    return urls.slice(0, count);
  }

  /** Compute breakpoint list. Returns an array. */
  function breakpointList() {
    try {
      if (typeof State !== 'undefined' && State.get) {
        const bps = State.get('breakpoints');
        if (Array.isArray(bps) && bps.length) return bps;
      }
    } catch (_) {}
    return [{ id: 'desktop', width: 1440 }, { id: 'tablet', width: 768 }, { id: 'mobile', width: 390 }];
  }

  const OPEN_SECTION_LIST = Object.keys(ALLOWED_SECTIONS).join(', ');

  /** Normalize open page. Returns an object containing kind, name, slug, sections, intro, elements. */
  function normalizeOpenPage(raw, brief, index) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const name = titlePageName(pick(raw.name || raw.title, index === 0 ? 'Home' : ('Page ' + (index + 1)), 40));
    let kind = String(raw.kind || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (!kind) kind = kindFromPageName(name, raw.slug || name);
    if (kind === 'home' || kind === 'index') kind = 'landing';
    if (kind === 'services' || kind === 'pricing' || OFFER_SLUGS[kind]) kind = 'offer';
    // Keep the model's slug/name — do not force every landing page to "home" (that dropped extras).
    let slug = pageKey(raw.slug || name || kind) || ('page' + (index + 1));
    if (kind === 'landing' && (slug === 'landing' || slug === 'index')) slug = 'home';
    let sections = Array.isArray(raw.sections)
      ? raw.sections.map(/** Trim the supplied value. */ function (s) { return String(s || '').toLowerCase().trim(); })
          .filter(/** Select allowed sections.s. */ function (s) { return ALLOWED_SECTIONS[s]; })
      : [];
    // Minimal fallback only — never expand into the full 8-section landing template.
    if (!sections.length) {
      if (kind === 'login' || kind === 'signup') sections = ['auth'];
      else if (kind === 'contact') sections = ['nav', 'contact', 'footer'];
      else if (kind === 'landing') sections = ['nav', 'hero', 'footer'];
      else sections = ['nav', 'intro', 'footer'];
    }
    if ((kind === 'login' || kind === 'signup') && sections.indexOf('auth') < 0) sections = ['auth'];
    if (kind === 'contact' && sections.indexOf('contact') < 0) {
      sections = ['nav', 'contact', 'footer'];
    }
    const intro = raw.intro && typeof raw.intro === 'object' ? {
      kicker: pick(raw.intro.kicker, name, 32),
      heading: pick(raw.intro.heading, name, 80),
      body: pick(raw.intro.body, '', 260),
    } : null;
    const elements = Array.isArray(raw.elements) ? raw.elements : null;
    return { kind: kind, name: name, slug: slug, sections: sections, intro: intro, elements: elements };
  }

  /** Check whether junk copy. */
  function isJunkCopy(text) {
    const t = String(text || '').trim();
    if (t.length < 2) return true;
    if (/^[A-Za-z]$/.test(t)) return true;
    if (/^[A-Za-z]{1,2}$/.test(t) && !/^(ok|us|uk|eu|ai)$/i.test(t)) return true;
    if (/^(form[-_ ]?)?(button|input|textarea|checkbox|text|rect|frame|image|heading|headline|label|nav|cta|hero|section|card|div)$/i.test(t)) return true;
    if (/^(lorem|ipsum|placeholder|text content|headline|brand)$/i.test(t)) return true;
    return false;
  }

  /** Text that would render as a clipped letter (tiny box vs long string) counts as unread. */
  function isReadableText(el) {
    if (!el || el.type !== 'text' || isJunkCopy(el.text)) return false;
    const t = String(el.text || '').trim();
    const fs = num(el.fontSize, 16);
    const w = num(el.width, 0);
    const h = num(el.height, 0);
    if (w < Math.min(t.length, 10) * fs * 0.32) return false;
    if (h < fs * 0.55) return false;
    return true;
  }

  /** Compute coerce freeform el. Returns out. */
  function coerceFreeformEl(el) {
    if (!el || typeof el !== 'object') return null;
    const out = Object.assign({}, el);
    let t = String(out.type || 'rect').toLowerCase();
    if (t === 'photo' || t === 'img' || t === 'picture' || t === 'logo' || t === 'icon') t = 'image';
    if (t === 'heading' || t === 'headline' || t === 'paragraph' || t === 'label' || t === 'caption') t = 'text';
    if (t === 'container' || t === 'section' || t === 'div' || t === 'card' || t === 'band') t = 'frame';
    if (t === 'button' || t === 'btn' || t === 'cta' || t === 'form-button') {
      t = 'form-button';
      if (isJunkCopy(out.text)) out.text = !isJunkCopy(out.label) ? out.label : 'Learn more';
      if (isJunkCopy(out.label) || /^form-button$/i.test(String(out.label || ''))) out.label = 'Button';
      if (!out.fill || out.fill === 'transparent') out.fill = out.fill || '#111827';
    }
    if (t === 'input' || t === 'form-input') {
      t = 'form-input';
      if (isJunkCopy(out.placeholder) && isJunkCopy(out.text)) out.placeholder = 'Email';
    }
    if (t === 'textarea') t = 'form-textarea';
    out.type = t;
    if (t === 'text' && isJunkCopy(out.text) && !isJunkCopy(out.label)) out.text = out.label;
    return out;
  }

  /** Reject sparse / clipped / type-name junk so we never paint a broken freeform page. */
  function freeformQuality(els, width) {
    width = width || 1440;
    const list = Array.isArray(els) ? els : [];
    if (list.length < 12) return { ok: false, reason: 'too-few' };
    const texts = list.filter(isReadableText);
    const headings = texts.filter(/** Complete texts.filter; run String. */ function (el) {
      return (el.fontSize || 0) >= 32 && String(el.text || '').trim().length >= 10;
    });
    const images = list.filter(/** Complete list.filter; run test. */ function (el) {
      return el && (el.type === 'image' || (/image|photo|hero/i.test(el.label || '') && (el.width || 0) >= 280 && (el.height || 0) >= 200));
    });
    const buttons = list.filter(/** Reuse el and check el.type against form-button or test the text against this pattern. */ function (el) {
      return el && (el.type === 'form-button' || /button|cta/i.test(el.label || ''));
    });
    const maxY = list.reduce(/** Compute max. */ function (m, el) {
      return Math.max(m, (el.y || 0) + (el.height || 0));
    }, 0);
    const wide = list.filter(/** Complete list.filter. */ function (el) {
      return el && (el.width || 0) >= width * 0.55;
    }).length;
    const tiny = list.filter(/** Complete list.filter. */ function (el) {
      if (!el || el.type === 'text') return false;
      return (el.width || 0) < 24 || (el.height || 0) < 16;
    }).length;
    const junkTexts = list.filter(/** Reuse el and check el.type against text and exclude is readable text. */ function (el) {
      return el && el.type === 'text' && !isReadableText(el);
    }).length;
    const genericButtons = buttons.filter(/** Test the text against this pattern and check whether junk copy. */ function (el) {
      return /^button$/i.test(String(el.label || '')) && isJunkCopy(el.text);
    }).length;
    if (headings.length < 1) return { ok: false, reason: 'no-heading' };
    if (texts.length < 6) return { ok: false, reason: 'thin-copy' };
    if (maxY < 1100) return { ok: false, reason: 'too-short' };
    if (wide < 3) return { ok: false, reason: 'no-structure' };
    if (images.length < 1 && !(wide >= 4 && texts.length >= 8 && list.length >= 20)) {
      return { ok: false, reason: 'no-image' };
    }
    // More unreadable text nodes than readable ones → clipped letter soup.
    if (junkTexts > texts.length) return { ok: false, reason: 'clipped-text' };
    if (tiny > 10 && texts.length < 8) return { ok: false, reason: 'tiny-nodes' };
    if (genericButtons >= 2 && headings.length < 2) return { ok: false, reason: 'generic-buttons' };
    if (buttons.length >= 4 && texts.length < buttons.length + 4) {
      return { ok: false, reason: 'button-soup' };
    }
    return { ok: true };
  }

  // Structurally distinct heroes — cover/rail/mosaic are not “split with a new palette”.
  const REDESIGN_LAYOUTS = ['cover', 'rail', 'mosaic', 'poster', 'stack', 'editorial', 'split'];
  const REDESIGN_RECIPES = ['luxury', 'editorial', 'bold', 'minimal', 'futuristic'];
  // Different section stacks so redesign is not the same hero+footer skeleton every time.
  const REDESIGN_SECTION_SETS = [
    ['nav', 'hero', 'proof', 'products', 'story', 'cta', 'footer'],
    ['nav', 'hero', 'products', 'quote', 'cta', 'footer'],
    ['nav', 'hero', 'story', 'products', 'cta', 'footer'],
    ['nav', 'hero', 'quote', 'products', 'story', 'footer'],
    ['nav', 'hero', 'products', 'story', 'proof', 'cta', 'footer'],
    ['nav', 'hero', 'proof', 'quote', 'cta', 'footer'],
    ['nav', 'hero', 'story', 'quote', 'products', 'footer'],
  ];

  /**
   * Layout vocabulary — the assistant picks from these instead of inventing
   * the same centered SaaS page every time.
   */
  const HERO_VOCAB = {
    'full-bleed': { layout: 'cover', label: 'Full-bleed image' },
    'text-over-image': { layout: 'cover', label: 'Text over image' },
    'split-screen': { layout: 'split', label: 'Split hero' },
    'image-right': { layout: 'split', label: 'Image right' },
    'rail': { layout: 'rail', label: 'Tall image rail' },
    'stack': { layout: 'stack', label: 'Image then type' },
    'editorial': { layout: 'editorial', label: 'Editorial centered' },
    'poster': { layout: 'poster', label: 'Oversized poster type' },
    'mosaic': { layout: 'mosaic', label: 'Collage mosaic' },
    'product-first': { layout: 'stack', label: 'Product-first', flowKey: 'products-early' },
  };
  const NAV_VOCAB = ['standard', 'minimal', 'overlay', 'centered'];
  const FLOW_VOCAB = {
    classic: ['nav', 'hero', 'proof', 'products', 'story', 'cta', 'footer'],
    'products-early': ['nav', 'hero', 'products', 'quote', 'cta', 'footer'],
    statement: ['nav', 'hero', 'story', 'products', 'cta', 'footer'],
    quoteled: ['nav', 'hero', 'quote', 'products', 'story', 'footer'],
    proofled: ['nav', 'hero', 'proof', 'quote', 'cta', 'footer'],
    editorial: ['nav', 'hero', 'story', 'quote', 'products', 'footer'],
    dense: ['nav', 'hero', 'products', 'story', 'proof', 'cta', 'footer'],
  };
  const ALIGN_VOCAB = ['centered', 'asymmetric', 'left'];
  const DENSITY_VOCAB = ['airy', 'balanced', 'dense'];
  const TYPE_VOCAB = ['oversized', 'editorial', 'compact'];
  const WEIGHT_VOCAB = ['image-heavy', 'type-heavy', 'product-heavy'];

  /** Infer current hero composition so Different design can refuse to repeat it. */
  function inferLayoutFromElements(elements) {
    const list = elements || [];
    const heroImg = list.find(/** Reuse el and test the text against this pattern. */ function (el) { return el && /^hero image$/i.test(String(el.label || '')); });
    const storyImg = list.find(/** Reuse el and test the text against this pattern. */ function (el) { return el && /^story image$/i.test(String(el.label || '')); });
    const heroH = list.find(/** Reuse el and test the text against this pattern. */ function (el) { return el && /^hero heading$/i.test(String(el.label || '')); });
    if (!heroImg || !heroH) return '';
    const imgW = heroImg.width || 0;
    const imgX = heroImg.x || 0;
    const imgY = heroImg.y || 0;
    const hy = heroH.y || 0;
    if (imgW >= 1200 && imgX <= 16) return 'cover';
    if (storyImg && Math.abs((storyImg.x || 0) - imgX) < 120 && (storyImg.y || 0) > imgY + 40) return 'mosaic';
    if (imgX > (heroH.x || 0) + 180 && imgW >= 620 && (heroImg.height || 0) >= 600) return 'rail';
    if (imgY + 60 < hy) return 'stack';
    if (imgX > (heroH.x || 0) + 180) return 'split';
    if ((heroH.textAlign === 'center' || (heroH.x || 0) > 200) && imgY > hy + 40) return 'editorial';
    if (imgY > hy + 40) return 'poster';
    return 'split';
  }

  /** Compute fingerprints too close. */
  function fingerprintsTooClose(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const ta = String(a).split('|').filter(Boolean);
    const setB = {};
    String(b).split('|').forEach(/** Update setB.t from String.split. */ function (t) { if (t) setB[t] = 1; });
    if (!ta.length) return false;
    let hit = 0;
    ta.forEach(/** Update hit from ta. */ function (t) { if (setB[t]) hit += 1; });
    return (hit / ta.length) >= 0.68;
  }

  /** Compute pick vocab. Returns i from arr. */
  function pickVocab(list, n, avoid) {
    const arr = list.slice();
    if (!arr.length) return avoid || '';
    let i = Math.abs(n | 0) % arr.length;
    if (avoid != null && arr.length > 1) {
      for (let k = 0; k < arr.length; k++) {
        const cand = arr[(i + k) % arr.length];
        if (cand !== avoid) return cand;
      }
    }
    return arr[i];
  }

  /** Read structural Design DNA off the live canvas (not colors). */
  function dnaFromElements(elements) {
    const list = (elements || []).filter(Boolean);
    if (!list.length) return null;
    const layout = inferLayoutFromElements(list);
    const layoutToHero = {
      cover: 'full-bleed', rail: 'rail', mosaic: 'mosaic', poster: 'poster',
      stack: 'stack', editorial: 'editorial', split: 'split-screen',
    };
    const labels = list.map(/** Convert to lower case. */ function (el) { return String(el.label || '').toLowerCase(); });
    /** Check whether lab. Returns whether the condition matches. */
    function hasLab(re) { return labels.some(/** Test the text against this pattern. */ function (l) { return re.test(l); }); }
    const flow = [];
    if (hasLab(/^navigation$|^brand$|^nav /)) flow.push('nav');
    if (hasLab(/^hero/)) flow.push('hero');
    if (hasLab(/^proof$|^stat /)) flow.push('proof');
    if (hasLab(/^products$|^product /)) flow.push('products');
    if (hasLab(/^story$|^story /)) flow.push('story');
    if (hasLab(/^testimonial|^quote/)) flow.push('quote');
    if (hasLab(/^call to action|^cta/)) flow.push('cta');
    if (hasLab(/^footer/)) flow.push('footer');
    const sectionNames = { Navigation: 'nav', Hero: 'hero', Proof: 'proof', Products: 'products', Story: 'story', Testimonial: 'quote', 'Call to action': 'cta', Footer: 'footer' };
    const actualFlow = list.filter(/** Check el.type against frame and select section names. */ el => el.type === 'frame' && sectionNames[el.label])
      .sort(/** Compare a.y with b.y. */ (a, b) => a.y - b.y).map(/** Select section names. */ el => sectionNames[el.label]);
    const heroH = list.find(/** Test the text against this pattern. */ function (el) { return /^hero heading$/i.test(String(el.label || '')); });
    const centered = !!(heroH && (heroH.textAlign === 'center' || (heroH.x || 0) > 280));
    const images = list.filter(isImage);
    const texts = list.filter(/** Check el.type against text. */ function (el) { return el.type === 'text'; });
    const maxType = texts.reduce(/** Compute max. */ function (m, el) { return Math.max(m, el.fontSize || 0); }, 0);
    return {
      hero: layoutToHero[layout] || layout || 'split-screen',
      navigation: layout === 'cover' ? 'overlay' : (centered ? 'centered' : 'standard'),
      sectionFlow: actualFlow.length ? actualFlow : (flow.length ? flow : ['nav', 'hero', 'products', 'footer']),
      alignment: centered ? 'centered' : (layout === 'rail' || layout === 'mosaic' ? 'asymmetric' : 'left'),
      density: list.length > 40 ? 'dense' : (list.length < 22 ? 'airy' : 'balanced'),
      typography: maxType >= 72 ? 'oversized' : (maxType >= 56 ? 'editorial' : 'compact'),
      visualWeight: images.length >= 4 ? 'product-heavy' : (images.length >= 2 ? 'image-heavy' : 'type-heavy'),
      layout: layout || 'split',
      recipe: '',
    };
  }

  /** 0–1 structural similarity. High = too alike (reject). */
  function dnaSimilarity(a, b) {
    if (!a || !b) return 0;
    let score = 0;
    let weight = 0;
    /** Compute eq. */
    function eq(key, w) {
      weight += w;
      if (String(a[key] || '') === String(b[key] || '')) score += w;
    }
    eq('hero', 3.5);
    eq('layout', 2.5);
    eq('navigation', 1);
    eq('alignment', 1.2);
    eq('density', 0.8);
    eq('typography', 0.8);
    eq('visualWeight', 1);
    eq('recipe', 0.6);
    const fa = a.sectionFlow || [];
    const fb = b.sectionFlow || [];
    weight += 2;
    if (fa.join(',') === fb.join(',')) score += 2;
    else if (fa.length && fb.length) {
      const pairs = new Set(fa.slice(1).map(/** Complete fa.slice.map. */ (s, i) => fa[i] + '>' + s));
      let hit = 0;
      fb.slice(1).forEach(/** Update hit from fb.slice. */ (s, i) => { if (pairs.has(fb[i] + '>' + s)) hit++; });
      score += 2 * (hit / Math.max(fa.length - 1, fb.length - 1));
    }
    return weight ? score / weight : 0;
  }

  /** Compute explore threshold. */
  function exploreThreshold(mode) {
    if (mode === 'safe') return 0.9;
    if (mode === 'experimental') return 0.42;
    return 0.55; // fresh
  }

  /**
   * Design Planner — pick a layout DNA before any pixels are built.
   * Explicitly avoids the previous DNA's structural choices.
   */
  function planLayoutDNA(opts) {
    opts = opts || {};
    const mode = opts.mode === 'safe' || opts.mode === 'experimental' ? opts.mode : 'fresh';
    const prior = opts.prior || null;
    const n = Math.max(0, opts.attempt | 0);
    const seed = Math.abs(hashStr(String(opts.brief || '') + ':' + n + ':' + mode));

    const safeHeroes = ['split-screen', 'stack', 'editorial', 'image-right'];
    const freshHeroes = ['full-bleed', 'split-screen', 'rail', 'stack', 'editorial', 'poster', 'mosaic', 'product-first'];
    const experimentalHeroes = ['full-bleed', 'text-over-image', 'rail', 'mosaic', 'poster', 'product-first'];
    const heroes = mode === 'safe' ? safeHeroes : (mode === 'experimental' ? experimentalHeroes : freshHeroes);

    const history = Array.isArray(opts.history) ? opts.history : [];
    const ranked = heroes.map(/** Build a result with hero, score, tie. */ function (hero, index) {
      const layout = HERO_VOCAB[hero].layout;
      const count = history.filter(/** Match dna.layout to layout. */ dna => dna.layout === layout).length;
      const recent = history.slice(-3).some(/** Match dna.layout to layout. */ dna => dna.layout === layout);
      return { hero, score: count * 100 + (recent ? 1000 : 0) + (prior && prior.layout === layout ? 10000 : 0), tie: (index + heroes.length - seed % heroes.length) % heroes.length };
    }).sort(/** Compare a.score with b.score or compare a.tie with b.tie. */ (a, b) => a.score - b.score || a.tie - b.tie);
    const hero = history.length ? ranked[0].hero : pickVocab(heroes, seed, prior && prior.hero);
    const meta = HERO_VOCAB[hero] || HERO_VOCAB['split-screen'];
    const flowKeys = Object.keys(FLOW_VOCAB);
    let flowKey = meta.flowKey || pickVocab(flowKeys, seed + 3, prior && prior.flowKey);
    if (prior && prior.sectionFlow && FLOW_VOCAB[flowKey] &&
        FLOW_VOCAB[flowKey].join(',') === (prior.sectionFlow || []).join(',')) {
      flowKey = pickVocab(flowKeys, seed + 7, flowKey);
    }
    const sectionFlow = (FLOW_VOCAB[flowKey] || FLOW_VOCAB.classic).slice();
    const navigation = hero === 'full-bleed' || hero === 'text-over-image'
      ? 'overlay'
      : pickVocab(mode === 'experimental' ? ['minimal', 'overlay', 'centered'] : NAV_VOCAB, seed + 11, prior && prior.navigation);
    const alignment = pickVocab(
      mode === 'experimental' ? ['asymmetric', 'left'] : ALIGN_VOCAB,
      seed + 13,
      prior && prior.alignment
    );
    const density = pickVocab(
      mode === 'safe' ? ['balanced', 'airy'] : DENSITY_VOCAB,
      seed + 17,
      prior && prior.density
    );
    const typography = pickVocab(
      mode === 'experimental' ? ['oversized', 'editorial'] : TYPE_VOCAB,
      seed + 19,
      prior && prior.typography
    );
    const visualWeight = pickVocab(WEIGHT_VOCAB, seed + 23, prior && prior.visualWeight);
    const recipes = mode === 'safe'
      ? ['minimal', 'editorial', 'luxury']
      : (mode === 'experimental' ? ['bold', 'futuristic', 'editorial'] : REDESIGN_RECIPES);
    const recipe = pickVocab(recipes, seed + 29, prior && prior.recipe);

    const dna = {
      hero: hero,
      navigation: navigation,
      sectionFlow: sectionFlow,
      flowKey: flowKey,
      alignment: alignment,
      density: density,
      typography: typography,
      visualWeight: visualWeight,
      recipe: recipe,
      layout: meta.layout || 'split',
      mode: mode,
      label: meta.label || hero,
    };
    return dna;
  }

  /** Apply layout dna. Returns out. */
  function applyLayoutDNA(spec, dna, brief) {
    const recipe = RECIPES[dna.recipe] || RECIPES.minimal;
    const lockedBrand = (spec && spec.brand) || inventBrand(brief);
    const next = Object.assign({}, spec || {}, {
      brand: lockedBrand,
      layout: dna.layout,
      headingStyle: dna.typography === 'compact' || dna.recipe === 'futuristic' || dna.recipe === 'bold'
        ? 'sans'
        : (/editorial|oversized|luxury/.test(dna.typography + ' ' + dna.recipe) ? 'serif' : (spec.headingStyle || 'serif')),
    });
    if (recipe.colors) {
      next.palette = {
        bg: recipe.colors.bg,
        surface: recipe.colors.surface,
        text: recipe.colors.text,
        muted: recipe.colors.muted,
        primary: recipe.colors.accent,
      };
    }
    if (dna.mode === 'experimental' && dna.alignment === 'asymmetric' && next.palette) {
      // Slightly push experimental away from the prior field by flipping luminance band.
      const dark = inkOn(next.palette.bg) !== '#111827';
      if (dark && dna.density === 'airy') {
        next.palette = { bg: '#F4F4F5', surface: '#FFFFFF', text: '#18181B', muted: '#71717A', primary: next.palette.primary };
      }
    }
    if (briefKind(brief) === 'education' && dna.layout === 'cover') {
      next.palette = Object.assign({}, next.palette, {
        bg: '#0B1F3A', surface: '#132A4A', text: '#F8FAFC', muted: '#94A3B8',
        primary: (next.palette && next.palette.primary) || '#F59E0B',
      });
    }
    const domain = photoDomain(brief, next);
    if (domain.required && (!next.imageStyle || !domain.required.test(String(next.imageStyle)))) {
      next.imageStyle = domain.primary + ', editorial photograph, no text';
    }
    const out = normalizeSpec(next, brief || '');
    out.brand = lockedBrand;
    out.layout = dna.layout;
    out._redesignRecipe = recipe.label || dna.recipe;
    out._redesignLayout = dna.layout;
    out._redesignSections = dna.sectionFlow.slice();
    out._layoutDNA = dna;
    return out;
  }

  /** Solid, varied production layout for Different design — never freeform junk. */
  function redesignSpecVariant(spec, brief, attempt, avoidLayout) {
    const clean = cleanDesignBrief(brief);
    let n = Math.max(0, attempt | 0);
    let layout = REDESIGN_LAYOUTS[n % REDESIGN_LAYOUTS.length];
    // Never re-emit the composition already on the canvas.
    if (avoidLayout) {
      for (let i = 0; i < REDESIGN_LAYOUTS.length; i++) {
        const cand = REDESIGN_LAYOUTS[(n + i) % REDESIGN_LAYOUTS.length];
        if (cand !== avoidLayout) {
          layout = cand;
          n = n + i;
          break;
        }
      }
    }
    // Decouple recipe from layout so split≠always futuristic, cover≠always luxury.
    const recipeKey = REDESIGN_RECIPES[(n * 3 + 1) % REDESIGN_RECIPES.length];
    const recipe = RECIPES[recipeKey] || RECIPES.luxury;
    const lockedBrand = resolveBrand(clean || brief, spec && spec.brand);
    const next = Object.assign({}, spec || {}, {
      brand: lockedBrand,
      layout: layout,
      headingStyle: /serif|fraunces|georgia|editorial|luxury/i.test(recipe.headingFont + ' ' + recipeKey)
        ? 'serif'
        : ((n % 2) ? 'sans' : 'serif'),
    });
    if (recipe.colors) {
      next.palette = {
        bg: recipe.colors.bg,
        surface: recipe.colors.surface,
        text: recipe.colors.text,
        muted: recipe.colors.muted,
        primary: recipe.colors.accent,
      };
    }
    // Education / university briefs keep academic palettes readable on cover heroes.
    if (briefKind(clean || brief) === 'education' && layout === 'cover') {
      next.palette = Object.assign({}, next.palette, {
        bg: '#0B1F3A', surface: '#132A4A', text: '#F8FAFC', muted: '#94A3B8',
        primary: next.palette && next.palette.primary ? next.palette.primary : '#F59E0B',
      });
    }
    const domain = photoDomain(clean || brief, next);
    if (domain.required && (!next.imageStyle || !domain.required.test(String(next.imageStyle)))) {
      next.imageStyle = domain.primary + ', editorial photograph, no text';
    }
    if (next.hero && domain.required && !domain.required.test(String(next.hero.image || ''))) {
      next.hero = Object.assign({}, next.hero, { image: domain.primary + ', hero photograph, no text' });
    }
    const out = normalizeSpec(next, clean || brief || '');
    out.brand = lockedBrand;
    out.layout = layout;
    out._redesignRecipe = recipe.label || recipeKey;
    out._redesignLayout = layout;
    out._redesignAttempt = n;
    out._redesignSections = REDESIGN_SECTION_SETS[n % REDESIGN_SECTION_SETS.length];
    out._avoidedLayout = avoidLayout || '';
    return out;
  }

  /** Compute redesign copy alts. Returns an array. */
  function redesignCopyAlts(brand, kind) {
    if (kind === 'education') {
      return [
        {
          hero: {
            kicker: 'Undergraduate admissions',
            heading: 'Ideas that outlast the semester.',
            body: brand + ' is where rigorous seminars meet a campus that still feels like a place — not a brochure.',
            cta: 'Apply now', secondary: 'Tour the campus',
          },
          products: {
            heading: 'Flagship academic tracks',
            items: [
              { name: 'Public Policy', detail: 'Governance, data, field clinics', price: 'BA / MPP' },
              { name: 'Climate Science', detail: 'Labs plus coastal fieldwork', price: 'BS / MS' },
              { name: 'Design & Systems', detail: 'Studios that ship into the city', price: 'BDes' },
            ],
          },
          story: { heading: 'A college that argues well', body: 'Faculty publish, students push back, and the library stays open when the work gets hard.' },
          cta: { heading: 'Start your application this week.', button: 'Begin application' },
          footer: { blurb: brand + ' — research, teaching, and a campus that holds both.' },
          imageStyle: 'university campus quad autumn afternoon, no text',
        },
        {
          hero: {
            kicker: 'Graduate study',
            heading: 'Research with room to disagree.',
            body: 'At ' + brand + ', advisors answer their own doors and labs run past midnight when the question is still open.',
            cta: 'Explore graduate programs', secondary: 'Meet faculty',
          },
          products: {
            heading: 'Where inquiry concentrates',
            items: [
              { name: 'Data & Society', detail: 'Ethics, methods, public impact', price: 'MA' },
              { name: 'Materials Lab', detail: 'From bench to pilot plant', price: 'PhD' },
              { name: 'Urban Practice', detail: 'Studios embedded in the city', price: 'MArch' },
            ],
          },
          story: { heading: 'Mentorship, not marketing', body: 'You join a research community — not a content funnel with a .edu domain.' },
          cta: { heading: 'Request a faculty conversation.', button: 'Talk to admissions' },
          footer: { blurb: brand + ' graduate programs for people who want the hard problems.' },
          imageStyle: 'university library reading room tall windows, no text',
        },
        {
          hero: {
            kicker: 'Visit days',
            heading: 'See the work before you apply.',
            body: 'Walk the labs, sit in on a seminar, and ask students what they would change about ' + brand + '.',
            cta: 'Book a visit', secondary: 'View the calendar',
          },
          products: {
            heading: 'What visitors ask about first',
            items: [
              { name: 'Aid & scholarships', detail: 'Need-aware packages, clear deadlines', price: 'Aid' },
              { name: 'Housing', detail: 'First-year guarantee on campus', price: 'Reside' },
              { name: 'Abroad', detail: 'Term exchanges with partner labs', price: 'Global' },
            ],
          },
          story: { heading: 'A day on campus is the real prospectus', body: 'Skip the stock photos. Come hear how a Tuesday afternoon actually sounds.' },
          cta: { heading: 'Next open house fills fast.', button: 'Reserve a seat' },
          footer: { blurb: brand + ' visit days — bring questions.' },
          imageStyle: 'college students walking campus pathway, natural light, no text',
        },
        {
          hero: {
            kicker: 'Why Meridian',
            heading: 'Claim your place in the narrative.',
            body: 'Not a generic major list — a curriculum that asks what you will contribute after the degree.',
            cta: 'Apply Now', secondary: 'View Academics',
          },
          products: {
            heading: 'Concentrations with teeth',
            items: [
              { name: 'Civic Media', detail: 'Reporting, data, public design', price: 'BA' },
              { name: 'Bioengineering', detail: 'Clinic-linked senior projects', price: 'BS' },
              { name: 'History of Ideas', detail: 'Seminar-first humanities', price: 'BA' },
            ],
          },
          story: { heading: 'Your transcript should read like a point of view', body: brand + ' grades the argument, not the polish of the slide deck.' },
          cta: { heading: 'Ready when you are.', button: 'Start application' },
          footer: { blurb: brand + ' — academics with a point of view.' },
          imageStyle: 'historic university building facade trees, black and white photo, no text',
        },
        {
          hero: {
            kicker: 'First-year experience',
            heading: 'Shape the next era of discovery.',
            body: 'Small first-year seminars, a writing requirement that matters, and advisors who know your name at ' + brand + '.',
            cta: 'Apply Now', secondary: 'Explore Programs',
          },
          products: {
            heading: 'Foundations, then depth',
            items: [
              { name: 'Core seminar', detail: 'Twelve students, one hard book', price: 'Year 1' },
              { name: 'Methods lab', detail: 'Evidence before opinion', price: 'Year 1' },
              { name: 'City studio', detail: 'A real brief from a partner', price: 'Year 2' },
            ],
          },
          story: { heading: 'Discovery is a habit, not a slogan', body: 'We measure progress by the questions students can ask by May.' },
          cta: { heading: 'Applications are open.', button: 'Apply now' },
          footer: { blurb: brand + ' — first years that set the bar.' },
          imageStyle: 'university science laboratory students working, no text',
        },
      ];
    }
    if (kind !== 'watch' && kind !== 'luxury') {
      return [
        {
          hero: {
            kicker: 'Now open',
            heading: 'Built for people who mean it.',
            body: brand + ' keeps the story short: what we do, who it is for, and the next step.',
            cta: 'Get started', secondary: 'See how it works',
          },
          products: {
            heading: 'What people come for',
            items: [
              { name: 'The main offer', detail: 'Where most engagements begin', price: 'Ask' },
              { name: 'The focused one', detail: 'A smaller way in', price: 'Ask' },
              { name: 'The ongoing one', detail: 'For teams who stay', price: 'Ask' },
            ],
          },
          story: { heading: 'Why we built this', body: 'We wanted a public face that matches the work — specific, reachable, and honest about scope.' },
          cta: { heading: 'Tell us what you need.', button: 'Write to us' },
          footer: { blurb: brand + ' — clear work, clear next steps.' },
          imageStyle: 'editorial workplace photograph, natural light, no text',
        },
        {
          hero: {
            kicker: 'A quieter approach',
            heading: 'Less noise. More signal.',
            body: 'If you want flashy, look elsewhere. ' + brand + ' is for people who read the details.',
            cta: 'Explore', secondary: 'Our method',
          },
          products: {
            heading: 'Three concrete ways in',
            items: [
              { name: 'Consult', detail: 'A focused engagement', price: 'Scoped' },
              { name: 'Build', detail: 'Delivery with a finish line', price: 'Scoped' },
              { name: 'Retain', detail: 'Ongoing partnership', price: 'Monthly' },
            ],
          },
          story: { heading: 'We show the work', body: 'Case notes, not slogans. Process you can follow.' },
          cta: { heading: 'Ready for a real conversation.', button: 'Book a call' },
          footer: { blurb: brand + ' — substance over spectacle.' },
          imageStyle: 'minimal desk with notebook and coffee, soft daylight, no text',
        },
        {
          hero: {
            kicker: 'Start here',
            heading: 'The page should earn the click.',
            body: brand + ' leads with proof: who we help, what changes, and how to begin without a maze.',
            cta: 'See the offer', secondary: 'Read stories',
          },
          products: {
            heading: 'Pick a starting point',
            items: [
              { name: 'Overview', detail: 'The short version', price: 'Free' },
              { name: 'Deep dive', detail: 'How delivery works', price: 'Guide' },
              { name: 'Contact', detail: 'Talk to a human', price: 'Today' },
            ],
          },
          story: { heading: 'No mystery funnel', body: 'You should understand the work before anyone asks for a meeting.' },
          cta: { heading: 'Take the first step.', button: 'Start here' },
          footer: { blurb: brand + ' — clarity first.' },
          imageStyle: 'bright studio portrait editorial, no text',
        },
      ];
    }
    // Watch / luxury defaults.
    return [
      {
        hero: {
          kicker: 'Limited atelier run',
          heading: 'Built on the bench, not the brief.',
          body: brand + ' machines less, finishes more, and ships only when the beat holds under the loupe.',
          cta: 'Browse the run', secondary: 'Meet the makers',
        },
        products: {
          heading: 'On the current board',
          items: [
            { name: 'Nocturne 36', detail: 'Hand-brushed steel, 36-hour reserve', price: '$4,200' },
            { name: 'Orion GMT', detail: 'Dual crown, twin time zones', price: '$5,800' },
            { name: 'Vellum', detail: 'Parchment dial, hand-stitched strap', price: '$3,650' },
          ],
        },
        story: { heading: 'One watchmaker. One week.', body: 'We refuse parallel assembly. Each piece stays with the same hands from blank to box.' },
        cta: { heading: 'See what left the bench this month.', button: 'Open the ledger' },
        footer: { blurb: brand + ' — mechanical watches finished in small series.' },
        imageStyle: 'luxury watch on walnut desk, side window light, no text',
      },
      {
        hero: {
          kicker: 'Geneva finishing',
          heading: 'The dial is the quiet part.',
          body: 'Under it, ' + brand + ' cuts, angles, and regulates until the seconds hand forgets to hurry.',
          cta: 'Study the dials', secondary: 'Book the salon',
        },
        products: {
          heading: 'Three faces, one standard',
          items: [
            { name: 'Sable', detail: 'Matte black, rose indices', price: '$4,900' },
            { name: 'Glacé', detail: 'Ice silver, diamond cut', price: '$6,200' },
            { name: 'Cuivre', detail: 'Warm copper sunburst', price: '$5,100' },
          ],
        },
        story: { heading: 'What we will not rush', body: 'Polishing takes the hours advertising wants back. We keep the hours.' },
        cta: { heading: 'Private viewings this week.', button: 'Reserve a seat' },
        footer: { blurb: brand + ' keeps time the slow way.' },
        imageStyle: 'macro watch dial texture, soft spotlight, no text',
      },
      {
        hero: {
          kicker: 'Field notes from the atelier',
          heading: 'Steel that earned its scratches.',
          body: brand + ' cases are brushed to hold a life of travel — not a life of velvet trays only.',
          cta: 'See the cases', secondary: 'Read the notes',
        },
        products: {
          heading: 'Travel companions',
          items: [
            { name: 'Courier', detail: 'Lightweight titanium', price: '$3,980' },
            { name: 'Harbor', detail: '200m, ceramic bezel', price: '$4,450' },
            { name: 'Atlas', detail: 'World-timer complication', price: '$7,200' },
          ],
        },
        story: { heading: 'Pack light. Keep accurate.', body: 'A movement should survive the suitcase and still greet Monday cleanly.' },
        cta: { heading: 'Find a piece for the next trip.', button: 'Shop travel' },
        footer: { blurb: brand + ' — watches meant to leave the house.' },
        imageStyle: 'titanium wristwatch on packing cube, travel still life, no text',
      },
      {
        hero: {
          kicker: 'Evening service',
          heading: 'Gold that does not shout.',
          body: 'A warmer alloy, a thinner profile, and the same stubborn regulate ' + brand + ' will not skip.',
          cta: 'Enter the salon', secondary: 'Ask for gold',
        },
        products: {
          heading: 'Evening editions',
          items: [
            { name: 'Lamé', detail: '18k, satin bracelet', price: '$12,400' },
            { name: 'Vesper', detail: 'Champagne dial', price: '$9,800' },
            { name: 'Noir Doré', detail: 'Black lacquer, gold markers', price: '$11,200' },
          ],
        },
        story: { heading: 'Light for after eight.', body: 'We chase a glow you notice in a doorway — never a billboard.' },
        cta: { heading: 'Evening appointments available.', button: 'Request gold hour' },
        footer: { blurb: brand + ' evening editions, by appointment.' },
        imageStyle: 'gold watch on black velvet, warm key light, no text',
      },
      {
        hero: {
          kicker: 'Archive reopen',
          heading: 'A calibre we almost retired.',
          body: 'Pulled from the archive, refinished by hand, and offered once more under the ' + brand + ' name.',
          cta: 'Open the archive', secondary: 'Why we paused',
        },
        products: {
          heading: 'From the vault',
          items: [
            { name: 'Archive 09', detail: 'Rebuilt 2009 calibre', price: '$8,600' },
            { name: 'Prototype B', detail: 'Never retailed until now', price: '$10,100' },
            { name: 'Bench Copy', detail: 'Watchmaker’s own reference', price: '$7,750' },
          ],
        },
        story: { heading: 'Nothing new for the sake of new', body: 'Some movements deserve a second debut more than a sequel deserves ink.' },
        cta: { heading: 'Only a handful leave the vault.', button: 'Join the list' },
        footer: { blurb: brand + ' archive pieces, numbered.' },
        imageStyle: 'vintage watch movement parts arranged on paper, archival light, no text',
      },
    ];
  }

  /** Fresh hero/section copy so Different design is not the same page in a new skin. */
  async function redesignCopyTwist(spec, brief, attempt, onStatus) {
    const clean = cleanDesignBrief(brief);
    const brand = resolveBrand(clean || brief, spec && spec.brand);
    const kind = briefKind(clean || brief);
    if (onStatus) onStatus('Writing a new voice for this direction…');
    let raw = null;
    const banned = [
      'Time, measured by hand',
      'Wear the atelier home',
      'Quiet hands. Loud precision',
      'Measured, not marketed',
      'A clear page for',
      'public face of University',
      'public face of university',
    ];
    try {
      raw = await askJSON(
        'Rewrite landing-page copy for a redesign. JSON only: ' +
        '{ "hero":{"kicker","heading","body","cta","secondary"},' +
        '"products":{"heading","items":[{"name","detail","price"}]},' +
        '"story":{"heading","body"},"cta":{"heading","button"},"footer":{"blurb"},"imageStyle" }. ' +
        'Brand name must stay exactly "' + brand + '". Never use chat commands as copy. ' +
        'heading must be a NEW sentence — do not reuse: ' + banned.join(' / ') + '. ' +
        (kind === 'education'
          ? 'This is a university — programs not products, campus photography, admissions CTAs. '
          : '') +
        'Include 3 short items. Match the brief. JSON only.',
        'Brief: ' + (clean || brief) + '\nBrand: ' + brand + '\nDirection #' + (Math.max(0, attempt | 0) + 1) +
        '\nLayout: ' + (spec && spec._redesignLayout || 'split') +
        '\nLook: ' + (spec && spec._redesignRecipe || 'fresh') +
        '\nSections: ' + ((spec && spec._redesignSections) || []).join(', '),
        { maxTokens: 900 }
      );
    } catch (_) { raw = null; }
    if (raw && raw.hero && banned.some(/** Check string.to lower case.index of against 0. */ function (b) {
      return String(raw.hero.heading || '').toLowerCase().indexOf(b.toLowerCase().replace(/\.$/, '')) >= 0;
    })) raw = null;
    if (raw && raw.hero && /clear page for/i.test(String(raw.hero.heading || ''))) raw = null;
    if (!raw || typeof raw !== 'object') {
      const alts = redesignCopyAlts(brand, kind === 'education' || /universit|college|campus/i.test(brand + ' ' + (clean || brief))
        ? 'education'
        : (isLuxuryBrief(clean || brief) || /watch/i.test(clean || brief) ? 'watch' : kind));
      // Prefer education/watch pools; fall back to watch pool structure for unknown kinds.
      const pool = alts.length ? alts : redesignCopyAlts(brand, 'watch');
      raw = pool[Math.max(0, attempt | 0) % pool.length];
    }
    const next = Object.assign({}, spec, { brand: brand });
    if (raw.hero) {
      next.hero = Object.assign({}, spec.hero || {}, {
        kicker: pick(raw.hero.kicker, (spec.hero && spec.hero.kicker) || '', 48),
        heading: pick(raw.hero.heading, (spec.hero && spec.hero.heading) || '', 80),
        body: pick(raw.hero.body, (spec.hero && spec.hero.body) || '', 220),
        cta: label(raw.hero.cta, (spec.hero && spec.hero.cta) || 'Explore', 28),
        secondary: label(raw.hero.secondary, (spec.hero && spec.hero.secondary) || 'Learn more', 28),
        image: pick(raw.imageStyle || (raw.hero && raw.hero.image), (spec.hero && spec.hero.image) || '', 200),
      });
    }
    if (raw.products) {
      next.products = Object.assign({}, spec.products || {}, {
        heading: pick(raw.products.heading, (spec.products && spec.products.heading) || '', 80),
      });
      if (Array.isArray(raw.products.items) && raw.products.items.length) {
        next.products.items = raw.products.items.slice(0, 3).map(/** Build a result with name, detail, price, image. */ function (it, i) {
          it = it || {};
          const fb = (spec.products && spec.products.items && spec.products.items[i]) || {};
          return {
            name: pick(it.name, fb.name || ('Piece ' + (i + 1)), 40),
            detail: pick(it.detail || it.description, fb.detail || '', 80),
            price: pick(it.price, fb.price || '', 24),
            image: pick(it.image, fb.image || '', 160),
          };
        });
      }
    }
    if (raw.story) {
      next.story = Object.assign({}, spec.story || {}, {
        heading: pick(raw.story.heading, (spec.story && spec.story.heading) || '', 80),
        body: pick(raw.story.body, (spec.story && spec.story.body) || '', 260),
        image: pick(raw.imageStyle, (spec.story && spec.story.image) || '', 200),
      });
    }
    if (raw.cta) {
      next.cta = Object.assign({}, spec.cta || {}, {
        heading: pick(raw.cta.heading, (spec.cta && spec.cta.heading) || '', 80),
        button: label(raw.cta.button || raw.cta.cta, (spec.cta && spec.cta.button) || 'Get started', 28),
      });
    }
    if (raw.footer && raw.footer.blurb) {
      next.footer = Object.assign({}, spec.footer || {}, {
        blurb: pick(raw.footer.blurb, (spec.footer && spec.footer.blurb) || '', 160),
      });
    }
    if (raw.imageStyle) next.imageStyle = pick(raw.imageStyle, spec.imageStyle || '', 160);
    const out = normalizeSpec(next, clean || brief || '');
    out.brand = brand;
    out.layout = spec.layout || out.layout;
    out._redesignRecipe = spec._redesignRecipe;
    out._redesignLayout = spec._redesignLayout;
    out._redesignAttempt = spec._redesignAttempt;
    out._redesignSections = spec._redesignSections;
    return out;
  }

  /** Apply library/generated photo URLs onto canvas nodes (image or media placeholder rects). */
  function bindPhotosToElements(elements, images) {
    images = images || {};
    const pool = [];
    const order = ['hero', 'story', 'product0', 'product1', 'product2', 'product3', 'product4', 'product5'];
    order.forEach(/** Collect this entry in pool. Accesses database state. */ function (k) { if (images[k]) pool.push({ key: k, src: images[k] }); });
    if (images.heroVideo) {
      // handled below for hero video slots
    }
    let pi = 0;
    return (elements || []).map(/** Reuse out. */ function (el) {
      if (!el) return el;
      const label = String(el.label || '');
      const isMedia = el.type === 'image' || el.type === 'video' ||
        /^(hero|story|product)\s*image$/i.test(label) ||
        /image|photo|media/i.test(label);
      if (!isMedia) return el;
      const out = Object.assign({}, el);
      if (/hero/i.test(label) && images.heroVideo) {
        out.type = 'video';
        out.src = images.heroVideo;
        return out;
      }
      let src = null;
      if (/hero/i.test(label) && images.hero) src = images.hero;
      else if (/story/i.test(label) && images.story) src = images.story;
      else {
        const m = label.match(/product\s*image\s*(\d+)/i) || label.match(/product\s*(\d+)/i);
        if (m && images['product' + m[1]]) src = images['product' + m[1]];
      }
      if (!src && !out.src && pool[pi]) { src = pool[pi].src; pi += 1; }
      if (src) {
        out.type = 'image';
        out.src = src;
        out.fill = out.fill || '#E5E7EB';
        delete out.gradient;
      }
      return out;
    });
  }

  /** Short layout signature so redesign can forbid echoing the current composition. */
  function compositionFingerprint(elements) {
    const rows = (elements || []).slice(0, 28).map(/** Compute join. */ function (el) {
      if (!el) return '';
      return [
        el.type || '',
        String(el.label || '').slice(0, 18),
        Math.round((el.y || 0) / 80),
        Math.round((el.width || 0) / 120),
        el.type === 'image' ? 'img' : (el.fontSize >= 40 ? 'display' : ''),
      ].filter(Boolean).join(':');
    }).filter(Boolean);
    return rows.join('|').slice(0, 480);
  }

  /** Turn model-drawn elements into canvas nodes. Returns null if too thin / junk. */
  function finalizeFreeformElements(list, width, images) {
    width = width || 1440;
    const coerced = (Array.isArray(list) ? list : []).map(coerceFreeformEl).filter(Boolean);
    let els = sanitizeElements(coerced);
    // Fix form-button labels that sanitize may have set from type name.
    els.forEach(/** Update el.text, el.label from els. */ function (el) {
      if (!el) return;
      if (el.type === 'form-button' && isJunkCopy(el.text)) el.text = 'Learn more';
      if (el.type === 'form-button' && (/^form-button$/i.test(el.label || '') || isJunkCopy(el.label))) {
        el.label = 'Button';
      }
    });
    const quality = freeformQuality(els, width);
    if (!quality.ok) return null;
    const pool = [];
    if (images) {
      ['hero', 'story', 'product0', 'product1', 'product2', 'product3', 'product4', 'product5'].forEach(/** Collect this entry in pool. Accesses database state. */ function (k) {
        if (images[k]) pool.push(images[k]);
      });
    }
    let pi = 0;
    els.forEach(/** Update el.src, pi, el.fill from els. */ function (el) {
      if (el.type !== 'image') return;
      if (!el.src && pool[pi]) { el.src = pool[pi]; pi += 1; }
      if (!el.src) el.fill = el.fill && el.fill !== 'transparent' ? el.fill : '#E5E7EB';
    });
    const maxY = els.reduce(/** Compute max. */ function (m, el) {
      return Math.max(m, (el.y || 0) + (el.height || 0));
    }, 0);
    const hasBg = els.some(/** Complete els.some. */ function (el) {
      return (el.type === 'frame' || el.type === 'rect') &&
        (el.width || 0) >= width * 0.85 && (el.y || 0) <= 24 && (el.height || 0) >= Math.min(400, maxY * 0.35);
    });
    if (!hasBg) {
      els.unshift(node({
        type: 'frame',
        label: 'Page background',
        x: 0,
        y: 0,
        width: width,
        height: Math.max(1200, maxY + 120),
        fill: '#FFFFFF',
        exactWidth: true,
      }));
    }
    return dressMotion(els, {});
  }

  /** Compute count freeform images. Returns the result of clamp. */
  function countFreeformImages(pages) {
    let n = 0;
    (pages || []).forEach(/** Apply forEach to this entry. */ function (pg) {
      (pg.elements || []).forEach(/** Apply String to this entry. */ function (el) {
        const t = String(el && el.type || '').toLowerCase();
        if (t === 'image' || t === 'photo' || t === 'img' || t === 'picture') n += 1;
      });
    });
    return clamp(n, 0, 8);
  }

  /** Compute slots for freeform count. Returns the result of keys.slice. */
  function slotsForFreeformCount(n) {
    if (!n) return [];
    const keys = [];
    if (n >= 1) keys.push('hero');
    if (n >= 2) keys.push('story');
    for (let i = 0; i < n - 2; i++) keys.push('product' + i);
    return keys.slice(0, n);
  }

  /** Compute unique open slug. */
  function uniqueOpenSlug(base, seen) {
    let s = pageKey(base) || 'page';
    if (!seen[s]) return s;
    let i = 2;
    while (seen[s + i]) i += 1;
    return s + i;
  }

  /** Normalize open plan. Returns an object containing pages, raw, pageCount. */
  function normalizeOpenPlan(raw, brief, opts) {
    opts = opts || {};
    raw = raw && typeof raw === 'object' ? raw : {};
    let pages = Array.isArray(raw.pages) ? raw.pages : [];
    const want = opts.pageCount || requestedPageCount(brief);
    const cap = want ? clamp(want, 1, 12) : 12;
    pages = pages.slice(0, cap).map(/** Normalize open page. */ function (pg, i) { return normalizeOpenPage(pg, brief, i); });
    // Dedup by slug, but rename instead of dropping (so “5 pages” stays 5).
    const seen = {};
    pages = pages.map(/** Compute assign. */ function (pg) {
      const slug = uniqueOpenSlug(pg.slug || pg.name, seen);
      seen[slug] = 1;
      return Object.assign({}, pg, { slug: slug });
    });
    if (!pages.length && opts.allowEmpty) return { pages: [], raw: raw, pageCount: want || 0 };
    return { pages: pages, raw: raw, pageCount: want || pages.length };
  }

  /** Build open proposal. Returns an object containing title, summary, changes, note, pages, elements. */
  function buildOpenProposal(spec, pagePlan, shots, opts) {
    opts = opts || {};
    const onStatus = opts.onStatus;
    const brief = opts.brief || '';
    const note = opts.note || '';
    const bps = breakpointList();
    const desktop = bps.find(/** Check b.id against desktop. */ function (b) { return b.id === 'desktop'; });
    const width = (desktop && desktop.width) || opts.width || 1440;
    const site = { pages: pagePlan, byKind: {} };
    pagePlan.forEach(/** Update site.byKind from pagePlan. */ function (pg) { site.byKind[pg.kind] = pg.slug; site.byKind[pg.slug] = pg.slug; });
    if (onStatus) onStatus(opts.append ? 'Composing new pages…' : 'Composing freeform layouts…');
    const motionIntent = wantsMotion(brief) ? parseMotion(brief) : null;
    const images = (shots && shots.images) || {};
    let freeformCount = 0;
    const pages = pagePlan.map(/** Build a result with name, slug, kind, elements, freeform. */ function (pg) {
      // Production layout already chosen upstream (freeform failed quality / redesign).
      if (pg._ready && Array.isArray(pg.elements) && pg.elements.length >= 10) {
        const ready = bindPhotosToElements(sanitizeElements(pg.elements), images);
        return {
          name: pg.name,
          slug: pg.slug,
          kind: pg.kind,
          elements: dressMotion(ready, { intent: motionIntent }),
          freeform: false,
        };
      }
      const free = finalizeFreeformElements(pg.elements, width, images);
      if (free) {
        freeformCount += 1;
        return { name: pg.name, slug: pg.slug, kind: pg.kind, elements: free, freeform: true };
      }
      // Last resort — section template beats an empty or junk canvas.
      const page = Object.assign({}, pg, { site: site });
      return {
        name: pg.name,
        slug: pg.slug,
        kind: pg.kind,
        elements: dressMotion(
          buildPage(spec, { width: width, images: images, breakpoints: bps, page: page }),
          { intent: motionIntent }
        ),
        freeform: false,
      };
    });
    const names = pages.map(/** Select pg.name. */ function (pg) { return pg.name; });
    const photoLine = shots ? [
      shots.own ? shots.own + ' of your files' : '',
      shots.stock ? shots.stock + ' library photo' + (shots.stock > 1 ? 's' : '') : '',
      shots.generated ? shots.generated + ' generated photo' + (shots.generated > 1 ? 's' : '') : '',
    ].filter(Boolean).join(' and ') : '';
    const style = spec.headingStyle === 'serif' ? 'serif, editorial' : 'clean, modern';
    const mostlyFree = freeformCount >= Math.max(1, Math.ceil(pages.length * 0.6));
    if (opts.append) {
      return {
        title: spec.brand,
        summary: 'Adding ' + names.join(', ') + ' for ' + spec.brand +
          (photoLine ? ' with ' + photoLine : '') + '.',
        changes: [
          'New pages: ' + names.join(', '),
          mostlyFree
            ? 'Freeform layouts drawn for this request (not the stock section stack).'
            : 'Layout fallback used for some pages — try Apply again if it looks familiar.',
        ],
        note: note,
        pages: pages,
        elements: [],
        patches: [],
        mode: 'site',
        append: true,
        rewire: true,
        open: true,
        freeform: mostlyFree,
      };
    }
    // Redesign already chose a composition — never bury it under recipe skin chips.
    const isRedesign = !!(spec && (spec._redesignLayout || spec._redesignAttempt != null || opts.redesign));
    // Recipe variations only recolor the same geometry — skip for freeform AND redesign.
    const variations = (mostlyFree || isRedesign) ? [] : siteVariations(pages, [
      recipeForPrompt(brief) || RECIPES.minimal,
      RECIPES.luxury,
      RECIPES.bold,
    ].filter(Boolean).slice(0, 3));
    const chosen = variations[0] || null;
    const redesignSummary = isRedesign
      ? ((spec.brand || 'Site') + ' — NEW COMPOSITION: ' + String(spec._redesignLayout || 'layout').toUpperCase() +
        ' · ' + (spec._redesignRecipe || 'styled') +
        (photoLine ? ' · ' + photoLine : '') + '.')
      : '';
    return {
      title: spec.brand,
      summary: redesignSummary || ('A ' + pages.length + '-page ' + style + ' site for ' + spec.brand +
        (photoLine ? ' with ' + photoLine + '.' : '.') +
        (mostlyFree ? ' Compositions were drawn for this brief.' : ' Some pages used a layout fallback.')),
      changes: isRedesign
        ? [
          'Composition: ' + (spec._redesignLayout || 'new') + ' · ' + (spec._redesignRecipe || 'styled'),
          'Headline: ' + ((spec.hero && spec.hero.heading) || '').slice(0, 70),
          'Pages (' + names.length + '): ' + names.join(', '),
        ]
        : [
          'Pages (' + names.length + '): ' + names.join(', '),
          mostlyFree
            ? 'Freeform element layouts — not the default hero / stats / quote / CTA stack.'
            : 'Could not parse freeform elements for every page; fallback layout filled gaps.',
          'Nav and buttons wire to page slugs when link is set.',
        ],
      note: note,
      pages: chosen ? chosen.pages : pages,
      elements: [],
      patches: [],
      variations: variations,
      chosenVariation: chosen ? chosen.id : null,
      mode: 'site',
      open: true,
      freeform: mostlyFree,
    };
  }

  /** Compute ask json. Returns the result of scrubExample. */
  async function askJSON(system, user, opts) {
    const text = await ask(system, user, opts);
    return scrubExample(extractJSON(text));
  }

  /**
   * Different design — Design Planner → DNA → build → similarity gate.
   * No freeform JSON, no “be creative” prompt, no recipe-skin chips on top.
   */
  async function differentDesign(brief, ctx) {
    ctx = ctx || context();
    const onStatus = typeof ctx.onStatus === 'function' ? ctx.onStatus : null;
    const clean = cleanDesignBrief(brief) || String(brief || '').trim() || 'Create a landing page';
    const width = (ctx && ctx.width) || 1440;
    const bps = breakpointList();
    const prior = (ctx.elements && ctx.elements.length) ? ctx.elements : liveElements();
    const mode = (ctx.exploreMode === 'safe' || ctx.exploreMode === 'experimental')
      ? ctx.exploreMode
      : 'fresh';
    const threshold = exploreThreshold(mode);
    const attempt = Math.max(0, (ctx.redesignAttempt | 0));
    const historyKey = (ctx.historyKey || (typeof AI !== 'undefined' && AI.conversationScope ? AI.conversationScope() : 'more:ai:local')) + ':designs';
    let history = [];
    try {
      const stored = JSON.parse(sessionStorage.getItem(historyKey) || '[]');
      if (Array.isArray(stored)) history = stored.filter(/** Complete stored.filter. */ dna => dna && typeof dna.layout === 'string').slice(-12);
    } catch (_) {}

    let priorDna = dnaFromElements(prior);
    if (!priorDna && history.length) priorDna = history[history.length - 1];

    let spec = fallbackSpec(clean);
    const canvasBrand = brandFromCanvas(prior);
    if (canvasBrand) spec.brand = canvasBrand;
    else spec.brand = resolveBrand(clean, spec.brand);

    const liveOn = typeof ctx.onLiveStart === 'function' || typeof ctx.onLivePage === 'function';
    if (typeof ctx.onLiveStart === 'function') {
      try { await ctx.onLiveStart({ append: false, redesign: true }); } catch (_) {}
    }

    let dna = null;
    let built = null;
    let shots = null;
    let sim = 0;
    const tried = [];
    const recent = history.slice(mode === 'safe' ? -2 : -3);
    for (let tryN = 0; tryN < 32; tryN++) {
      dna = planLayoutDNA({
        prior: priorDna,
        history: history.concat(tried),
        mode: mode,
        attempt: attempt + tryN,
        brief: clean,
      });
      tried.push(dna);
      if (recent.some(/** Match previous.layout to dna.layout. */ previous => previous.layout === dna.layout)) continue;
      sim = priorDna ? dnaSimilarity(dna, priorDna) : 0;
      if (priorDna && sim >= threshold) {
        if (onStatus) onStatus('Rejected similar DNA (' + Math.round(sim * 100) + '%)…');
        continue;
      }
      if (onStatus) {
        onStatus('Direction: ' + dna.label + ' · ' + dna.recipe +
          (priorDna ? ' (was ' + (priorDna.hero || priorDna.layout) + ')' : '') + '…');
      }
      spec = applyLayoutDNA(spec, dna, clean);
      if (tryN === 0 || !spec.hero || !spec.hero.heading) {
        spec = await redesignCopyTwist(spec, clean, attempt + tryN, onStatus);
        spec = applyLayoutDNA(spec, dna, clean);
      }
      if (!shots) {
        const slots = ['hero', 'story'].concat(
          ((spec.products && spec.products.items) || []).slice(0, 3).map(/** Complete slice.map. */ function (_, i) { return 'product' + i; })
        );
        shots = await photograph(spec, slots, ctx.placeUploads ? ctx.media : null, onStatus, clean);
      }
      const imgs = (shots && shots.images) || {};
      const pageMeta = {
        name: 'Home',
        slug: 'home',
        kind: 'landing',
        sections: dna.sectionFlow.slice(),
      };
      const site = { pages: [pageMeta], byKind: { landing: 'home', home: 'home' } };
      pageMeta.site = site;
      built = dressMotion(buildPage(spec, {
        width: width,
        images: imgs,
        breakpoints: bps,
        page: pageMeta,
      }), {});
      built = bindPhotosToElements(built, imgs);
      built.forEach(/** Update el.letterSpacing from built. */ function (el) {
        if (el && el.type === 'text' && /hero heading/i.test(el.label || '')) {
          el.letterSpacing = clamp(num(el.letterSpacing, -1.8), -2.5, 0);
        }
      });
      const builtDna = dnaFromElements(built);
      const builtSim = priorDna && builtDna ? dnaSimilarity(builtDna, priorDna) : 0;
      if (priorDna && builtSim >= threshold) {
        built = null;
        if (onStatus) onStatus('Built page too similar (' + Math.round(builtSim * 100) + '%) — trying another direction…');
        continue;
      }
      sim = builtSim || sim;
      break;
    }
    if (!built || !dna) {
      if (typeof ctx.onLiveAbort === 'function') await ctx.onLiveAbort();
      throw new Error('Could not find a distinct composition. Your previous design has been kept. Try another exploration mode.');
    }

    const page = {
      name: 'Home',
      slug: 'home',
      kind: 'landing',
      elements: built,
      _ready: true,
      _redesignLayout: dna.layout,
      _layoutDNA: dna,
    };
    if (typeof ctx.onLivePage === 'function') {
      try { await ctx.onLivePage(page, built, { ready: true }); } catch (_) {}
    }
    if (typeof ctx.onLiveImages === 'function') {
      try { await ctx.onLiveImages(shots, [page]); } catch (_) {}
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('more:ai:lastDNA', JSON.stringify(dna));
        sessionStorage.setItem(historyKey, JSON.stringify(history.concat(dna).slice(-12)));
        sessionStorage.setItem('more:ai:lastLayout', dna.layout);
        sessionStorage.setItem('more:ai:exploreMode', mode);
      }
    } catch (_) {}

    const photoBit = shots && (shots.stock || shots.generated || shots.own)
      ? ((shots.stock || 0) + (shots.generated || 0) + (shots.own || 0)) + ' photos'
      : 'photo panels';
    const priorHero = priorDna ? (priorDna.hero || priorDna.layout) : '';
    return {
      title: spec.brand,
      summary: 'NEW DIRECTION (' + mode + '): ' + dna.label +
        ' · ' + dna.recipe +
        ' · ' + dna.sectionFlow.filter(/** Exclude s against nav and exclude s against footer. */ function (s) { return s !== 'nav' && s !== 'footer'; }).join(' → ') +
        ' · ' + ((spec.hero && spec.hero.heading) || '').slice(0, 40) +
        ' · ' + photoBit +
        (priorHero ? ' · left ' + priorHero : '') +
        (sim ? ' · similarity ' + Math.round(sim * 100) + '%' : '') + '.',
      changes: [
        'Hero: ' + dna.label + ' (' + dna.layout + ')',
        'Flow: ' + dna.sectionFlow.join(' → '),
        'DNA: ' + dna.alignment + ' · ' + dna.density + ' · ' + dna.typography + ' · ' + dna.visualWeight,
        'Mode: ' + mode + (priorHero ? ' · avoided repeating “' + priorHero + '”' : ''),
        'Headline: ' + ((spec.hero && spec.hero.heading) || '').slice(0, 70),
      ],
      note: '',
      pages: [page],
      elements: [],
      patches: [],
      variations: [],
      mode: 'site',
      open: true,
      livePreview: !!liveOn,
      freeform: false,
      redesign: true,
      _redesignLayout: dna.layout,
      _layoutDNA: dna,
      exploreMode: mode,
      brief: clean,
    };
  }

  /** Compute layout one freeform page. */
  async function layoutOneFreeformPage(pageMeta, brandCtx, brief, onStatus) {
    const name = pageMeta.name || 'Page';
    if (onStatus) onStatus('Drawing “' + name + '”…');
    const avoid = brandCtx && brandCtx.avoidFingerprint
      ? (' Vary away from this prior layout signature: ' + brandCtx.avoidFingerprint + '.')
      : '';
    const redesignHints = brandCtx && brandCtx.redesign
      ? ' Use a clearly different structure than before (e.g. split vs stacked hero, editorial columns vs bento).'
      : '';
    const system =
      'You design ONE complete 1440px-wide marketing web page as canvas elements. Reply JSON only: ' +
      '{ "elements": [ { "type","label","x","y","width","height","fill?","text?","textColor?","fontSize?","fontWeight?","fontFamily?","textAlign?","borderRadius?","link?" } ] }. ' +
      'Types: frame, rect, text, image, form-input, form-textarea, form-button. Use 14–28 elements. ' +
      'REQUIRED full page: (1) top nav with brand wordmark + 2–4 link labels, (2) hero with headline fontSize≥48 and a supporting sentence, ' +
      '(3) at least one image (type image, omit src), (4) a content/products or story block with real copy, (5) footer with brand + links. ' +
      'Content must reach y+height ≥ 1200. Use the brand palette. ' +
      'Copy must be real marketing words for the brief — NEVER put type names in text (no "form-button", "text", "rect", single letters). ' +
      'form-button text must be a human CTA like "Explore the collection". ' +
      'Vary composition (split hero, full-bleed photo, editorial, bento) — do not output a sparse cluster of unrelated controls. ' +
      'link values are page slugs when tappable. JSON only.' +
      avoid + redesignHints;
    const user =
      'Brief: ' + brief +
      '\nBrand: ' + (brandCtx.brand || '') +
      '\nPalette: ' + JSON.stringify(brandCtx.palette || {}) +
      '\nHeading style: ' + (brandCtx.headingStyle || 'sans') +
      '\nSite pages (slugs): ' + (brandCtx.slugs || []).join(', ') +
      '\nThis page: ' + name + ' (slug ' + (pageMeta.slug || pageKey(name)) + ', kind ' + (pageMeta.kind || 'page') + ')' +
      '\nComposition hint: ' + (pageMeta.hint || 'your choice') +
      (brandCtx && brandCtx.redesign ? '\nUser asked for a different design from what is on the canvas.' : '');
    /** Accept raw. Returns els. */
    function accept(raw) {
      const els = raw && (Array.isArray(raw.elements) ? raw.elements : (Array.isArray(raw) ? raw : null));
      if (!els || els.length < 10) return null;
      // Soft pre-check before finalize (finalize is the hard gate).
      const coerced = els.map(coerceFreeformEl).filter(Boolean);
      if (!freeformQuality(sanitizeElements(coerced), 1440).ok) return null;
      return els;
    }
    try {
      const ok = accept(await askJSON(system, user, { maxTokens: 4500 }));
      if (ok) return ok;
    } catch (_) { /* retry */ }
    try {
      const ok = accept(await askJSON(
        system + ' Previous layout failed quality (too sparse, missing heading/image/footer, or junk labels). Return a complete page with 16–24 elements and real copy.',
        user,
        { maxTokens: 4500 }
      ));
      if (ok) return ok;
    } catch (_) { /* fall back upstream */ }
    return null;
  }

  /** Open generate. Returns proposal. */
  async function openGenerate(prompt, ctx) {
    const brief = cleanDesignBrief(prompt) || String(prompt || '').trim();
    if (!brief) return null;
    const onStatus = ctx && typeof ctx.onStatus === 'function' ? ctx.onStatus : null;
    const redesign = !!(ctx && ctx.redesign);
    const wantPages = (ctx && ctx.forcePageCount) || requestedPageCount(brief) || 1;
    if (onStatus) onStatus(redesign ? 'Planning a different design…' : 'Planning the site…');

    let avoidFingerprint = (ctx && ctx.avoidFingerprint) || '';
    let liveOn = typeof ctx.onLiveStart === 'function' || typeof ctx.onLivePage === 'function';
    if (typeof ctx.onLiveStart === 'function') {
      try {
        const meta = await ctx.onLiveStart({ append: false, redesign: redesign });
        if (meta && meta.avoidFingerprint) avoidFingerprint = meta.avoidFingerprint;
      } catch (_) { /* canvas may be empty */ }
    }

    // Small plan first — avoids one giant JSON that truncates mid-array.
    let planRaw = null;
    try {
      planRaw = await askJSON(
        'Plan a website for the brief. Reply JSON only: ' +
        '{ "brand","headingStyle":"serif"|"sans","palette":{"bg","surface","text","muted","primary"},"imageStyle",' +
        '"pages":[{"name","slug","kind","hint"}] }. ' +
        'kind may be landing, about, offer, help, contact, login, signup, or a custom slug. ' +
        'hint is a short composition idea (e.g. "split editorial", "form-first", "bento cards") — not a section list. ' +
        (redesign ? 'Hints must differ from a typical centered-hero marketing page. ' : '') +
        'Exactly ' + wantPages + ' pages. No elements yet. JSON only.',
        'Brief: ' + brief + '\nPage count: ' + wantPages + (redesign ? '\nUser wants a different layout from the current canvas.' : ''),
        { maxTokens: 1200 }
      );
    } catch (_) {
      planRaw = {
        brand: brandFrom(subjectOf(brief)),
        headingStyle: redesign ? 'serif' : 'sans',
        pages: [{ name: 'Home', slug: 'home', kind: 'landing', hint: redesign ? 'split editorial' : 'asymmetric hero' }],
      };
    }
    if (!planRaw || typeof planRaw !== 'object') {
      if (typeof ctx.onLiveAbort === 'function') try { await ctx.onLiveAbort(); } catch (_) {}
      return null;
    }
    if (!Array.isArray(planRaw.pages) || !planRaw.pages.length) {
      planRaw.pages = [{ name: 'Home', slug: 'home', kind: 'landing', hint: 'asymmetric hero' }];
    }
    planRaw.pages = planRaw.pages.slice(0, wantPages);
    while (planRaw.pages.length < wantPages) {
      planRaw.pages.push({
        name: 'Page ' + (planRaw.pages.length + 1),
        slug: 'page-' + (planRaw.pages.length + 1),
        kind: 'page',
        hint: 'unique layout',
      });
    }

    let open = normalizeOpenPlan(planRaw, brief, { allowEmpty: true, pageCount: wantPages });
    // Carry composition hints through.
    open.pages.forEach(/** Update pg.hint from open.pages. */ function (pg, i) {
      const src = planRaw.pages[i] || {};
      pg.hint = src.hint || pg.hint;
    });
    if (!open.pages.length) {
      if (typeof ctx.onLiveAbort === 'function') try { await ctx.onLiveAbort(); } catch (_) {}
      return null;
    }

    const brandCtx = {
      brand: resolveBrand(brief, planRaw.brand),
      palette: planRaw.palette || {},
      headingStyle: planRaw.headingStyle || 'sans',
      slugs: open.pages.map(/** Select p.slug. */ function (p) { return p.slug; }),
      redesign: redesign,
      avoidFingerprint: avoidFingerprint,
    };

    const width = (ctx && ctx.width) || 1440;
    const bps = breakpointList();
    let spec = normalizeSpec(planRaw, brief);
    spec.brand = resolveBrand(brief, brandCtx.brand || spec.brand);
    brandCtx.brand = spec.brand;
    // Weird taste briefs bias palette/type before freeform or redesign paints.
    const genMood = moodFromPrompt(brief);
    if (genMood && (genMood.colors || genMood.recipe)) {
      const moodRecipe = RECIPES[genMood.recipe] || RECIPES.minimal;
      const cols = Object.assign({}, moodRecipe.colors, genMood.colors || {});
      if (genMood.noGold && /^#c6a15b$/i.test(cols.accent)) {
        cols.accent = hexLum(cols.bg) > 0.5 ? '#111827' : '#E7E5E4';
      }
      spec.palette = {
        bg: cols.bg,
        surface: cols.surface,
        text: cols.text,
        muted: cols.muted,
        primary: cols.accent,
      };
      if (moodRecipe.headingFont && /serif|fraunces|georgia/i.test(moodRecipe.headingFont)) spec.headingStyle = 'serif';
      else if (genMood.newer) spec.headingStyle = 'sans';
      brandCtx.palette = spec.palette;
      brandCtx.headingStyle = spec.headingStyle;
    }
    spec.extra = normalizeExtras(planRaw.extras || planRaw, spec);
    const redesignAttempt = Math.max(0, (ctx && ctx.redesignAttempt) | 0);

    // Different design: structurally new composition — not the same hero in a new skin.
    if (redesign) {
      const liveEls = ctx && ctx.elements && ctx.elements.length
        ? ctx.elements
        : liveElements();
      const canvasBrand = brandFromCanvas(liveEls);
      if (canvasBrand) spec.brand = canvasBrand;
      else spec.brand = resolveBrand(brief, spec.brand);
      const avoidLayout = inferLayoutFromElements(liveEls);
      const avoidFp = String(avoidFingerprint || (ctx && ctx.avoidFingerprint) || '');
      let shots = null;
      let chosenAttempt = redesignAttempt;
      // Try up to a full layout cycle until composition differs from what is on canvas.
      for (let tryN = 0; tryN < REDESIGN_LAYOUTS.length; tryN++) {
        const attemptN = redesignAttempt + tryN;
        spec = redesignSpecVariant(spec, brief, attemptN, avoidLayout);
        if (tryN === 0) {
          spec = await redesignCopyTwist(spec, brief, attemptN, onStatus);
        } else {
          // Keep copy; only rotate structure/palette so we don't burn another LLM call.
          const twisted = await Promise.resolve(spec);
          const nextVar = redesignSpecVariant(twisted, brief, attemptN, avoidLayout);
          nextVar.hero = twisted.hero;
          nextVar.products = twisted.products;
          nextVar.story = twisted.story;
          nextVar.cta = twisted.cta;
          nextVar.footer = twisted.footer;
          nextVar.quote = twisted.quote;
          nextVar.imageStyle = twisted.imageStyle;
          nextVar.brand = twisted.brand;
          spec = nextVar;
        }
        if (onStatus) {
          onStatus('Drawing a ' + (spec._redesignRecipe || 'new') + ' / ' + (spec._redesignLayout || 'split') +
            (tryN ? ' (new composition)' : '') + '…');
        }
        if (!shots) {
          const slots = ['hero', 'story'].concat(
            (spec.products && spec.products.items || []).slice(0, 3).map(/** Complete slice.map. */ function (_, i) { return 'product' + i; })
          );
          shots = await photograph(spec, slots, ctx && ctx.placeUploads ? ctx.media : null, onStatus, brief);
        }
        const imgs = (shots && shots.images) || {};
        const site = { pages: open.pages, byKind: {} };
        open.pages.forEach(/** Update site.byKind from open.pages. */ function (pg) { site.byKind[pg.kind] = pg.slug; site.byKind[pg.slug] = pg.slug; });
        let landingFp = '';
        for (let i = 0; i < open.pages.length; i++) {
          const sections = (open.pages[i].kind === 'landing' || i === 0)
            ? (spec._redesignSections || open.pages[i].sections)
            : open.pages[i].sections;
          const page = Object.assign({}, open.pages[i], { site: site, sections: sections });
          let built = dressMotion(buildPage(spec, {
            width: width,
            images: imgs,
            breakpoints: bps,
            page: page,
          }), {});
          built = bindPhotosToElements(built, imgs);
          built.forEach(/** Update el.letterSpacing from built. */ function (el) {
            if (el && el.type === 'text' && /hero heading/i.test(el.label || '')) {
              el.letterSpacing = clamp(num(el.letterSpacing, -1.8), -2.5, 0);
            }
          });
          open.pages[i].elements = built;
          open.pages[i]._ready = true;
          if (i === 0) landingFp = compositionFingerprint(built);
        }
        chosenAttempt = attemptN;
        const builtLayout = inferLayoutFromElements(open.pages[0] && open.pages[0].elements);
        const sameLayout = avoidLayout && builtLayout && builtLayout === avoidLayout;
        const sameFp = avoidFp && fingerprintsTooClose(landingFp, avoidFp);
        if (!sameLayout && !sameFp) break;
      }
      if (typeof ctx.onLivePage === 'function') {
        for (let i = 0; i < open.pages.length; i++) {
          try { await ctx.onLivePage(open.pages[i], open.pages[i].elements, { ready: true }); } catch (_) {}
        }
      }
      if (typeof ctx.onLiveImages === 'function') {
        try { await ctx.onLiveImages(shots, open.pages); } catch (_) {}
      }
      let note = photosNote(shots, '') || '';
      const proposal = buildOpenProposal(spec, open.pages, shots, {
        brief: brief,
        note: note,
        onStatus: onStatus,
        width: width,
      });
      if (proposal) {
        proposal.livePreview = !!liveOn;
        proposal.freeform = false;
        const photoBit = shots && (shots.stock || shots.generated || shots.own)
          ? ((shots.stock || 0) + (shots.generated || 0) + (shots.own || 0)) + ' photos placed'
          : 'photo panels ready';
        proposal.summary = (spec.brand || 'Site') + ' — ' + (spec._redesignRecipe || 'new') +
          ' / ' + (spec._redesignLayout || 'split') + ' with new copy · ' + photoBit +
          '. Different design forces a new composition' +
          (avoidLayout ? ' (not ' + avoidLayout + ')' : '') + '.';
        proposal.changes = [
          'Composition: ' + (spec._redesignLayout || 'split') + ' · ' + (spec._redesignRecipe || 'styled'),
          'Headline: ' + ((spec.hero && spec.hero.heading) || '').slice(0, 60),
          'Attempt #' + (chosenAttempt + 1) +
            (avoidLayout ? ' · avoided repeating “' + avoidLayout + '”' : ''),
          'Pages (' + open.pages.length + '): ' + open.pages.map(/** Select p.name. */ function (p) { return p.name; }).join(', '),
        ];
      }
      return proposal;
    }

    let freeOk = 0;
    for (let i = 0; i < open.pages.length; i++) {
      const els = await layoutOneFreeformPage(open.pages[i], brandCtx, brief, onStatus);
      const fin = els ? finalizeFreeformElements(els, width, null) : null;
      if (fin) {
        open.pages[i].elements = els;
        freeOk += 1;
        if (typeof ctx.onLivePage === 'function') {
          try { await ctx.onLivePage(open.pages[i], els, {}); } catch (_) {}
        }
      } else {
        // Proven template layout beats painting junk freeform.
        if (onStatus) onStatus('Using a solid layout for “' + (open.pages[i].name || 'Page') + '”…');
        const site = { pages: open.pages, byKind: {} };
        open.pages.forEach(/** Update site.byKind from open.pages. */ function (pg) { site.byKind[pg.kind] = pg.slug; site.byKind[pg.slug] = pg.slug; });
        const page = Object.assign({}, open.pages[i], { site: site });
        const built = dressMotion(buildPage(spec, {
          width: width,
          images: {},
          breakpoints: bps,
          page: page,
        }), {});
        open.pages[i].elements = built;
        open.pages[i]._ready = true;
        if (typeof ctx.onLivePage === 'function') {
          try { await ctx.onLivePage(open.pages[i], built, { ready: true }); } catch (_) {}
        }
      }
    }

    let note = '';
    if (!freeOk) {
      note = 'Used the production page layout (freeform reply was too sparse). Try Different design for another composition.';
    } else if (freeOk < open.pages.length) {
      note = 'Drew ' + freeOk + ' of ' + open.pages.length + ' pages freeform; filled the rest with a solid layout.';
    }

    const imgCount = countFreeformImages(open.pages);
    const slots = slotsForFreeformCount(Math.max(imgCount, freeOk ? imgCount : 3));
    const shots = await photograph(spec, slots, ctx && ctx.placeUploads ? ctx.media : null, onStatus, brief);
    if (typeof ctx.onLiveImages === 'function') {
      try { await ctx.onLiveImages(shots, open.pages); } catch (_) {}
    }
    note = photosNote(shots, note) || note;
    const proposal = buildOpenProposal(spec, open.pages, shots, {
      brief: brief,
      note: note,
      onStatus: onStatus,
      width: width,
    });
    if (proposal && liveOn) proposal.livePreview = true;
    return proposal;
  }

  /** Open add pages. Returns proposal. */
  async function openAddPages(prompt, ctx) {
    ctx = ctx || context();
    const brief = String(prompt || '').trim();
    if (!brief || !hasSiteContent(ctx)) return null;
    const onStatus = typeof ctx.onStatus === 'function' ? ctx.onStatus : null;
    const existing = existingSitePages();
    if (onStatus) onStatus('Planning the new page…');
    const wantPages = requestedPageCount(brief) || 1;
    const liveOn = typeof ctx.onLiveStart === 'function' || typeof ctx.onLivePage === 'function';
    if (typeof ctx.onLiveStart === 'function') {
      try { await ctx.onLiveStart({ append: true }); } catch (_) {}
    }
    let planRaw = null;
    try {
      planRaw = await askJSON(
        'Plan NEW pages for an existing brand site. Reply JSON only: ' +
        '{ "pages":[{"name","slug","kind","hint"}] }. ' +
        'Return ONLY new pages (not existing ones). ' +
        (wantPages ? ('Exactly ' + wantPages + ' new pages. ') : '') +
        'hint is a short composition idea. No elements yet. JSON only.',
        'Brand context: ' + (ctx.brief || brief) +
        '\nExisting pages: ' + existing.map(/** Complete existing.map. */ function (p) { return p.name + ' (' + p.slug + ')'; }).join(', ') +
        '\nUser request: ' + brief,
        { maxTokens: 900 }
      );
    } catch (_) {
      planRaw = {
        pages: [{ name: 'New page', slug: 'new-page', kind: 'page', hint: 'unique layout' }],
      };
    }
    if (!planRaw || typeof planRaw !== 'object') {
      if (typeof ctx.onLiveAbort === 'function') try { await ctx.onLiveAbort(); } catch (_) {}
      return null;
    }
    const open = normalizeOpenPlan(planRaw, brief, { append: true, allowEmpty: true, pageCount: wantPages });
    open.pages.forEach(/** Update pg.hint from open.pages. */ function (pg, i) {
      const src = (planRaw.pages || [])[i] || {};
      pg.hint = src.hint || pg.hint;
    });
    const haveSlug = {};
    existing.forEach(/** Update haveSlug from existing. */ function (pg) { haveSlug[pageKey(pg.slug || pg.name)] = 1; });
    const toAdd = open.pages.filter(/** Select pg.slug and exclude have slug. */ function (pg) { return pg.slug && !haveSlug[pg.slug]; });
    if (!toAdd.length) {
      if (typeof ctx.onLiveAbort === 'function') try { await ctx.onLiveAbort(); } catch (_) {}
      return null;
    }

    const brandCtx = {
      brand: (ctx.brief || brief).slice(0, 48),
      palette: {},
      headingStyle: 'sans',
      slugs: existing.map(/** Select p.slug. */ function (p) { return p.slug; }).concat(toAdd.map(/** Select p.slug. */ function (p) { return p.slug; })),
    };
    for (let i = 0; i < toAdd.length; i++) {
      const els = await layoutOneFreeformPage(toAdd[i], brandCtx, brief, onStatus);
      if (els) {
        toAdd[i].elements = els;
        if (typeof ctx.onLivePage === 'function') {
          try { await ctx.onLivePage(toAdd[i], els, { append: true }); } catch (_) {}
        }
      }
    }
    const drawn = toAdd.filter(/** Check whether array and check pg.elements.length against 5. */ function (pg) {
      return Array.isArray(pg.elements) && pg.elements.length >= 5;
    });
    if (!drawn.length) {
      if (typeof ctx.onLiveAbort === 'function') try { await ctx.onLiveAbort(); } catch (_) {}
      return emptyDesignProposal('Could not draw the new page freeform. Try again with a shorter request.');
    }

    const canvasEls = ctx.elements && ctx.elements.length
      ? ctx.elements
      : (typeof State !== 'undefined' && State.peekElements
        ? Object.values(State.peekElements()).filter(Boolean)
        : []);
    const spec = specFromCanvas(canvasEls, ctx.brief || brief);
    spec.extra = normalizeExtras(Object.assign({}, planRaw.extras || planRaw.extra || {}, planRaw), spec);
    const slots = slotsForFreeformCount(countFreeformImages(drawn));
    const shots = await photograph(spec, slots, ctx.placeUploads ? ctx.media : null, onStatus, ctx.brief || brief);
    if (typeof ctx.onLiveImages === 'function') {
      try { await ctx.onLiveImages(shots, drawn); } catch (_) {}
    }
    const proposal = buildOpenProposal(spec, drawn, shots, {
      brief: brief,
      note: drawn.length < toAdd.length ? ('Drew ' + drawn.length + ' of ' + toAdd.length + ' new pages.') : '',
      onStatus: onStatus,
      width: ctx.width,
      append: true,
    });
    if (proposal && liveOn) proposal.livePreview = true;
    return proposal;
  }

  /** Compute empty design proposal. Returns an object containing title, summary, changes, pages, elements, patches. */
  function emptyDesignProposal(summary) {
    return {
      title: 'Design',
      summary: summary || 'Could not design from that request. Try a clearer brief.',
      changes: [],
      pages: [],
      elements: [],
      patches: [],
      // Not 'site' — empty site mode still enabled Apply in the panel.
      mode: 'ask',
      open: true,
    };
  }

  /** Generate prompt and ctx. Returns the result of emptyDesignProposal. */
  async function generate(prompt, ctx) {
    try {
      const open = await openGenerate(prompt, ctx);
      if (open && open.pages && open.pages.length) return open;
      return emptyDesignProposal('No pages came back for that brief. Try again, or ask for a single landing page first.');
    } catch (err) {
      return emptyDesignProposal(friendlyAiError(err));
    }
  }

  /** Generate from template. Returns an object containing title, summary, changes, note, pages, elements. */
  async function generateFromTemplate(prompt, ctx) {
    const brief = String(prompt || '').trim() || 'Create a landing page for a luxury watch company.';
    const onStatus = ctx && typeof ctx.onStatus === 'function' ? ctx.onStatus : null;
    const plan = planBrief(brief);
    const kinds = plan.pages.map(/** Select pg.kind. */ function (pg) { return pg.kind; });
    const authOnly = kinds.every(/** Check k against login or check k against signup. */ function (k) { return k === 'login' || k === 'signup'; });
    const extraKinds = kinds.filter(/** Exclude k against landing. */ function (k) { return k !== 'landing'; });
    let raw = null;
    let extraRaw = null;
    let note = '';
    if (onStatus) onStatus(plan.site ? 'Writing ' + plan.pages.length + ' pages…' : 'Writing the page…');
    if (authOnly) {
      try {
        const example = Object.assign({}, BRAND_EXAMPLE, extraExample(kinds));
        raw = scrubExample(extractJSON(await ask(
          'You are a senior brand designer and copywriter. Here is a finished example for a bakery: ' + JSON.stringify(example) + ' ' +
          'Write a NEW one for the brief with exactly the same keys. Every value must be about the brief, never copied from the bakery. ' +
          'Invent a memorable brand name if none is given. Headings 3 to 7 words. Bodies one sentence. ' +
          'Choose a palette that fits the brand with strong contrast between bg and text. headingStyle is serif for luxury, editorial, or heritage brands, otherwise sans. ' +
          'image describes a real photograph with no text. Reply with the JSON object only.',
          'Brief: ' + brief
        )));
        extraRaw = raw;
      } catch (err) {
        note = copyNote(err);
      }
    } else try {
      const text = await ask(
        'You are a senior brand designer and copywriter. You write launch-ready landing pages for real businesses. ' +
        'Here is a finished example for a bakery: ' + PAGE_EXAMPLE + ' ' +
        'Write a NEW page for the brief with exactly the same keys and the same number of items. Every value must be about the brief, never copied from the bakery. ' +
        'Invent a memorable brand name. Hero heading 3 to 7 words, and it must name something specific from the brief. Bodies one or two sentences. Realistic prices. ' +
        'Food, shops, and campaigns should sound like a place you can visit. Studios and magazines should sound like an editor. Software should sound like a product, with different sentences every time — never “calm workspace”, “plan, track, and ship”, or “everything in one place”. ' +
        'Choose a palette that fits the brand with strong contrast between bg and text; dark bg for luxury and night brands. ' +
        'headingStyle is serif for luxury, editorial, or heritage brands, otherwise sans. Image fields describe real photographs with no text. ' +
        'Reply with the JSON object only.',
        'Brief: ' + brief
      );
      raw = scrubExample(extractJSON(text));
    } catch (err) {
      note = copyNote(err);
    }
    const spec = normalizeSpec(authOnly && raw ? Object.assign({}, raw, { hero: { image: raw.image } }) : raw, brief);
    if (!authOnly && extraKinds.length) {
      if (onStatus) onStatus('Writing ' + plan.pages.filter(/** Exclude pg.kind against landing. */ function (pg) { return pg.kind !== 'landing'; }).map(/** Select pg.name. */ function (pg) { return pg.name; }).join(', ') + '…');
      try {
        extraRaw = scrubExample(extractJSON(await ask(
          'You write website copy for real businesses. Here is an example for a bakery: ' + JSON.stringify(extraExample(extraKinds)) + ' ' +
          'Write the same keys for the brand ' + spec.brand + '. Every value must be about this brand, never copied from the bakery. ' +
          'Headings 3 to 7 words. Bodies one or two sentences. Reply with the JSON object only.',
          'Brief: ' + brief + '\nBrand: ' + spec.brand + '\nHero: ' + spec.hero.heading
        )));
      } catch (_) {}
    }
    spec.extra = normalizeExtras(extraRaw, spec);
    const shots = await photograph(spec, imageKeys(plan.pages), ctx && ctx.placeUploads ? ctx.media : null, onStatus, brief);
    const photoNote = photosNote(shots, note);
    if (photoNote) note = (note ? note + ' ' : '') + photoNote;
    if (onStatus) onStatus('Laying out desktop, tablet, and mobile…');
    const bps = breakpointList();
    const desktop = bps.find(/** Check b.id against desktop. */ function (b) { return b.id === 'desktop'; });
    const width = (desktop && desktop.width) || (ctx && ctx.width) || 1440;
    const made = shots.generated || 0;
    const photoLine = [
      shots.own ? shots.own + ' of your files' : '',
      shots.stock ? shots.stock + ' library photo' + (shots.stock > 1 ? 's' : '') : '',
      made ? made + ' generated photo' + (made > 1 ? 's' : '') : '',
    ].filter(Boolean).join(' and ');
    const style = spec.headingStyle === 'serif' ? 'serif, editorial' : 'clean, modern';
    // Only the pages the brief planner named — never invent About / Services / Contact.
    const pagePlan = plan.pages && plan.pages.length
      ? plan.pages
      : [makePage('landing', 'Home')];
    const site = { pages: pagePlan, byKind: {} };
    pagePlan.forEach(/** Update site.byKind from pagePlan. */ function (pg) { site.byKind[pg.kind] = pg.slug; });
    const motionIntent = wantsMotion(brief) ? parseMotion(brief) : null;
    const pages = pagePlan.map(/** Build a result with name, slug, kind, elements. */ function (pg) {
        const page = Object.assign({}, pg, { site: site });
      const els = dressMotion(
        buildPage(spec, { width: width, images: shots.images, breakpoints: bps, page: page }),
        { intent: motionIntent }
      );
      return { name: pg.name, slug: pg.slug, kind: pg.kind, elements: els };
    });
    const primary = recipeForPrompt(brief) || RECIPES.minimal;
    const altRecipes = [primary, RECIPES.luxury, RECIPES.bold, RECIPES.editorial]
      .filter(/** Reuse r and match arr.find index to i. */ function (r, i, arr) { return r && arr.findIndex(/** Match x.id to r.id. */ function (x) { return x.id === r.id; }) === i; })
      .slice(0, 3);
    const variations = siteVariations(pages, altRecipes);
    const chosen = variations[0] || null;
    const names = pagePlan.map(/** Select pg.name. */ function (pg) { return pg.name; });
    const forms = pagePlan.map(/** Select pg.kind. */ function (pg) { return pg.kind; }).filter(/** Check k against contact or check k against login or check k against signup. */ function (k) {
      return k === 'contact' || k === 'login' || k === 'signup';
    });
      return {
        title: spec.brand,
      summary: 'A ' + pages.length + '-page ' + style + ' site for ' + spec.brand +
        (photoLine ? ' with ' + photoLine + '.' : '.') +
        ' Pick a design below — Apply adds every page with working nav, buttons, and responsive layouts.',
        changes: [
        'Pages: ' + names.join(', '),
        'Navigation, buttons, and footer links open the matching page (prototype / preview).',
        'Three design directions to choose from before you apply.',
      ].concat(forms.length ? ['Real form fields on ' + forms.join(', ') + '.'] : []).concat([
        'Separate layouts for tablet (768) and mobile (390); nav links collapse on small screens.',
        'Scroll entrance motion on hero, cards, and CTAs; hover lift on buttons.',
        ]),
        note: note,
      pages: chosen ? chosen.pages : pages,
        elements: [],
        patches: [],
      variations: variations,
      chosenVariation: chosen ? chosen.id : null,
        mode: 'site',
      };
    }

  /** Add pages. Returns the result of emptyDesignProposal. */
  async function addPages(prompt, ctx) {
    ctx = ctx || context();
    if (!hasSiteContent(ctx)) {
      return emptyDesignProposal('The canvas is empty. Describe a full site first, or draw something, then ask to add a page.');
    }
    try {
      const open = await openAddPages(prompt, ctx);
      if (open && open.mode === 'ask') return open;
      if (open && open.pages && open.pages.length) return open;
      return emptyDesignProposal('Could not add that page. Name it clearly — e.g. “create a Help page” or “add a FAQ page”.');
    } catch (err) {
      return emptyDesignProposal(friendlyAiError(err));
    }
  }

  /** Add pages from catalog. Returns an object containing title, summary, changes, note, pages, elements. */
  async function addPagesFromCatalog(prompt, ctx) {
    ctx = ctx || context();
    const brief = String(prompt || '').trim() || 'Add About, Services, and Contact pages';
    const onStatus = typeof ctx.onStatus === 'function' ? ctx.onStatus : null;
    if (!hasSiteContent(ctx)) {
      return {
        title: 'Add a page',
        summary: 'Design a home page first, then ask to add Contact, About, Help, or Services in the same look.',
        changes: [],
        pages: [],
        patches: [],
        mode: 'site',
        append: true,
      };
    }
    const existing = existingSitePages();
    const requested = parseAddPages(brief, ctx.brief || brief);
    const haveKind = {};
    const haveSlug = {};
    existing.forEach(/** Update haveKind, haveSlug from existing. */ function (pg) {
      haveKind[pg.kind] = pg;
      haveSlug[pageKey(pg.slug || pg.name)] = pg;
    });
    let toAdd = requested.filter(/** Report success. */ function (pg) {
      const slug = pageKey(pg.slug || pg.name);
      if (haveSlug[slug]) return false;
      // Canonical kinds (about/offer/…) stay unique; custom kinds are slug-unique only.
      if (PAGE_KIND_ORDER.indexOf(pg.kind) >= 0 && haveKind[pg.kind]) return false;
      return true;
    });
    if (!toAdd.length && requested.length) {
      return {
        title: 'Pages',
        summary: 'Those pages are already in this file: ' + requested.map(/** Select p.name. */ function (p) { return p.name; }).join(', ') + '.',
        changes: [],
        pages: [],
        patches: [],
        mode: 'site',
        append: true,
      };
    }
    if (!toAdd.length) {
      const named = parseNamedPageRequest(brief, ctx.brief || brief);
      if (named && !haveSlug[pageKey(named.slug || named.name)] &&
          !(PAGE_KIND_ORDER.indexOf(named.kind) >= 0 && haveKind[named.kind])) {
        toAdd = [named];
      }
    }
    toAdd = sortPagesCanonically(toAdd);
    if (!toAdd.length) {
      const have = existing.map(/** Select p.name. */ function (p) { return p.name; }).filter(Boolean);
      return {
        title: 'Pages',
        summary: (have.length
          ? 'Those pages are already here' + (requested.length ? ': ' + requested.map(/** Select p.name. */ function (p) { return p.name; }).join(', ') : '') + '.'
          : 'Name the page to add — e.g. “create a Help page”.') +
          (have.length ? ' Ask for a different page by name.' : ''),
        changes: [],
        pages: [],
        patches: [],
        mode: 'site',
        append: true,
      };
    }
    if (onStatus) onStatus('Matching the current design…');
    const canvasEls = ctx.elements && ctx.elements.length
      ? ctx.elements
      : (typeof State !== 'undefined' && State.peekElements
        ? Object.values(State.peekElements()).filter(Boolean)
        : []);
    const spec = specFromCanvas(canvasEls, ctx.brief || brief);
    const allPlan = sortPagesCanonically(existing.map(/** Build a result with kind, name, slug. */ function (pg) {
      return { kind: pg.kind, name: pg.name, slug: pg.slug };
    }).concat(toAdd));
    const site = { pages: allPlan, byKind: {} };
    allPlan.forEach(/** Update site.byKind from allPlan. */ function (pg) { site.byKind[pg.kind] = pg.slug; });
    let extraRaw = null;
    const extraKinds = toAdd.map(/** Select pg.kind. */ function (pg) { return pg.kind; }).filter(/** Exclude k against landing. */ function (k) { return k !== 'landing'; });
    if (extraKinds.length) {
      if (onStatus) onStatus('Writing ' + toAdd.map(/** Select pg.name. */ function (pg) { return pg.name; }).join(', ') + '…');
      try {
        extraRaw = scrubExample(extractJSON(await ask(
          'You write website copy for real businesses. Here is an example for a bakery: ' + JSON.stringify(extraExample(extraKinds)) + ' ' +
          'Write the same keys for the brand ' + spec.brand + '. Match an existing ' + (spec.headingStyle === 'serif' ? 'serif luxury' : 'modern') + ' site. ' +
          'Every value must be about this brand, never copied from the bakery. Headings 3 to 7 words. Bodies one or two sentences. Reply with the JSON object only.',
          'Brief: ' + brief + '\nBrand: ' + spec.brand + '\nPages: ' + toAdd.map(/** Select pg.name. */ function (pg) { return pg.name; }).join(', ')
        )));
      } catch (_) {}
    }
    spec.extra = normalizeExtras(extraRaw, spec);
    const shots = await photograph(spec, imageKeys(toAdd), ctx.placeUploads ? ctx.media : null, onStatus, brief);
    if (onStatus) onStatus('Laying out the new pages…');
    const bps = breakpointList();
    const desktop = bps.find(/** Check b.id against desktop. */ function (b) { return b.id === 'desktop'; });
    const width = (desktop && desktop.width) || ctx.width || 1440;
    const pages = toAdd.map(/** Build a result with name, slug, kind, elements. */ function (pg) {
      const page = Object.assign({}, pg, { site: site });
      return {
        name: pg.name,
        slug: pg.slug,
        kind: pg.kind,
        elements: dressMotion(
          buildPage(spec, { width: width, images: shots.images, breakpoints: bps, page: page }),
          {}
        ),
      };
    });
    const names = pages.map(/** Select pg.name. */ function (pg) { return pg.name; });
    return {
      title: spec.brand,
      summary: 'Adding ' + names.join(', ') + ' in the same design as ' + spec.brand +
        '. Navigation and buttons will open these pages.',
      changes: [
        'New pages: ' + names.join(', '),
        'Order: ' + allPlan.map(/** Select pg.name. */ function (pg) { return pg.name; }).join(' → '),
        'Nav, footer, and CTA buttons wire to the matching page.',
        'Palette and type match the current home page.',
      ],
      note: '',
      pages: pages,
      elements: [],
      patches: [],
      mode: 'site',
      append: true,
      rewire: true,
    };
  }

  /** Compute style lines. Returns an array. */
  function styleLines(spec) {
    const p = spec.palette || {};
    return [
      'Heading: ' + (spec.headingFont || 'Fraunces') + ' 48 / 56',
      'Body: ' + (spec.font || 'Geist') + ' 17 / 27',
      'Primary ' + (p.primary || ''),
      'Secondary ' + (p.surface || ''),
      'Background ' + (p.bg || ''),
      'Surface ' + (p.surface || ''),
      'Text ' + (p.text || ''),
      'Muted ' + (p.muted || ''),
      'Spacing 4  8  12  16  24  32  48  64',
      'Radius 8  12  20',
    ];
  }

  /** Compute style system. Returns an object containing title, summary, changes, style, patches, elements. */
  async function styleSystem(prompt) {
    const brief = String(prompt || '').trim() || 'Make this website feel like a premium technology company.';
    const recipe = recipeForPrompt(brief) || RECIPES.minimal;
    let palette = {
      bg: recipe.colors.bg,
      surface: recipe.colors.surface,
      text: recipe.colors.text,
      muted: recipe.colors.muted,
      primary: recipe.colors.accent,
    };
    try {
      const raw = await ask(
        'Return ONLY JSON: {"palette":{"bg":"","surface":"","text":"","muted":"","primary":""},"headingFont":"","summary":""}. Hex colors. No markdown.',
        brief
      );
      const parsed = extractJSON(raw);
      if (parsed && parsed.palette) palette = Object.assign(palette, parsed.palette);
    } catch (_) {}
    const spec = { palette: palette, headingFont: recipe.headingFont, font: recipe.fontFamily };
    return {
      title: 'Style system',
      summary: recipe.summary,
      changes: styleLines(spec),
      style: spec,
      patches: [],
      elements: [],
      mode: 'system',
    };
  }

  /** Compute review. Returns an object containing title, summary, changes, scores, issues, patches. */
  async function review(elements) {
    const scores = scoreList(elements);
    const found = audit(elements);
    let issues = found.issues.slice();
    if (elements.length && issues.length < 3) {
      try {
        const raw = await ask(
          'You are a design critic. Return ONLY JSON {"issues":[{"title":"","detail":""}]} with at most 3 issues. Be specific. No markdown.',
          'Scores: ' + JSON.stringify(scores) + '\nElements: ' + elements.slice(0, 24).map(/** Complete elements.slice.map. */ function (el) {
            return (el.type || '') + ' ' + (el.text || el.label || '') + ' ' + (el.fontSize || '') + 'px';
          }).join('\n')
        );
        const parsed = extractJSON(raw);
        if (parsed && Array.isArray(parsed.issues)) {
          parsed.issues.slice(0, 3).forEach(/** Apply String to this entry. */ function (issue) {
            if (issue && issue.title) issues.push({ title: String(issue.title), detail: String(issue.detail || '') });
          });
        }
      } catch (_) {}
    }
    if (!elements.length) issues = [{ title: 'The canvas is empty', detail: 'Design with AI can build the first page from a sentence.' }];
    return {
      title: 'Design review',
      summary: 'A pass over hierarchy, space, type, consistency, composition, and mobile.',
      changes: [],
      scores: scores,
      issues: issues.slice(0, 6),
      patches: [],
      mode: 'review',
    };
  }

  /** Compute uses uploaded photos. Returns the result of test. */
  function usesUploadedPhotos(text) {
    const t = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    return /\b(my photos?|my pictures?|product photos?|use (this|my|these|the) (photos?|images?|pictures?|files?)|place (this|these|my) (photos?|images?|files?)|as the hero|for the hero)\b/.test(t);
  }

  /** Compute screenshot intent. Returns the result of test. */
  function screenshotIntent(text, imageCount) {
    const t = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const images = Number(imageCount) || 0;
    if (usesUploadedPhotos(t)) return false;
    if (images > 0) return true;
    return /screenshot|recreate|rebuild|match this|turn this into|make this editable|convert this|from this (page|site|design|shot|image)/.test(t);
  }

  /** Parse screenshot json. Returns repaired. */
  function parseScreenshotJSON(text) {
    let body = String(text || '').trim();
    const fenced = body.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) body = fenced[1].trim();
    const start = body.search(/[\[{]/);
    if (start < 0) throw new Error('The screenshot analysis was not usable.');
    body = body.slice(start);
    /** Compute try parse. */
    function tryParse(value) {
      try { return JSON.parse(value); } catch (_) { return null; }
    }
    const direct = tryParse(body);
    if (direct) return direct;
    const last = body.lastIndexOf('}');
    if (last < 0) throw new Error('The screenshot analysis was not usable.');
    let slice = body.slice(0, last + 1).replace(/,\s*$/, '');
    if (slice.charAt(0) === '[') slice += ']';
    else if (slice.charAt(0) === '{' && slice.indexOf('"elements"') >= 0 && !/\]\s*\}$/.test(slice)) slice += ']}';
    const repaired = tryParse(slice);
    if (repaired) return repaired;
    throw new Error('The screenshot analysis was not usable.');
  }

  /** Compute screenshot font. */
  function screenshotFont(name) {
    const s = String(name || '').toLowerCase();
    if (/serif|georgia|times|garamond|playfair|merriweather/.test(s)) return 'Georgia, serif';
    if (/mono|code|consolas/.test(s)) return 'ui-monospace, monospace';
    if (/geist/.test(s)) return 'Geist, system-ui';
    return 'Inter, system-ui';
  }

  /** Compute bands from activity. Returns a derived array. */
  function bandsFromActivity(values, opts) {
    opts = opts || {};
    const n = values && values.length;
    if (!n) return [];
    const threshold = opts.threshold == null ? 0.06 : opts.threshold;
    const min = opts.min == null ? Math.max(2, Math.round(n * 0.02)) : opts.min;
    const gap = opts.gap == null ? Math.max(1, Math.round(n * 0.012)) : opts.gap;
    const runs = [];
    let start = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && values[i] >= threshold;
      if (on) { if (start < 0) start = i; }
      else if (start >= 0) { runs.push([start, i]); start = -1; }
    }
    const merged = [];
    runs.forEach(/** Update prev from runs. */ function (run) {
      const prev = merged[merged.length - 1];
      if (prev && run[0] - prev[1] <= gap) prev[1] = run[1];
      else merged.push([run[0], run[1]]);
    });
    return merged.filter(/** Complete merged.filter. */ function (run) { return run[1] - run[0] >= min; }).map(/** Build a result with start, end. */ function (run) {
      return { start: run[0] / n, end: run[1] / n };
    });
  }

  /** Compute maybe num. Returns the value selected by the condition. */
  function maybeNum(v) {
    if (v == null || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  /** Compute screenshot section items. Returns items. */
  function screenshotSectionItems(parsed) {
    const list = Array.isArray(parsed) ? parsed : ((parsed && (parsed.items || parsed.elements)) || []);
    const items = list.map(/** Build a result with kind, text, role, fill, color, x. */ function (item) {
      if (!item || typeof item !== 'object') return null;
      let kind = String(item.kind || item.type || 'text').toLowerCase();
      if (kind === 'btn' || kind === 'button') kind = 'button';
      else if (kind === 'photo' || kind === 'img' || kind === 'image' || kind === 'logo' || kind === 'icon' || kind === 'ellipse') kind = 'image';
      else kind = 'text';
      const text = String(item.text || item.content || item.copy || '').replace(/\s+/g, ' ').trim();
      const label = String(item.label || '').replace(/\s+/g, ' ').trim();
      const words = text || (/^(text|heading|button|label|hero|nav|title|element|rect|image|photo)$/i.test(label) ? '' : label);
      if (kind !== 'image' && !words) return null;
      let role = String(item.role || '').toLowerCase();
      if (role === 'title' || role === 'h1' || role === 'h2') role = 'heading';
      if (!role) {
        if (kind === 'button') role = 'button';
        else if (words.length > 42) role = 'heading';
        else if (words.length <= 22) role = 'link';
        else role = 'body';
      }
      return {
        kind: kind,
        text: words.slice(0, 240),
        role: role,
        fill: item.fill || null,
        color: item.color || item.textColor || null,
        x: maybeNum(item.x),
        y: maybeNum(item.y),
        w: maybeNum(item.w != null ? item.w : item.width),
        h: maybeNum(item.h != null ? item.h : item.height),
        label: String(label || words || 'Image').slice(0, 40),
      };
    }).filter(Boolean);
    const maxPos = items.reduce(/** Compute max. */ function (max, item) {
      return Math.max(max, item.x || 0, item.y || 0, item.w || 0, item.h || 0);
    }, 0);
    if (maxPos > 100) {
      items.forEach(/** Apply forEach to this entry. */ function (item) {
        ['x', 'y', 'w', 'h'].forEach(/** Update item.key from the current entry. */ function (key) {
          if (item[key] != null) item[key] = item[key] / 10;
        });
      });
    }
    return items;
  }

  /** Compute strip screenshot narration. Returns the result of s.replace.trim. */
  function stripScreenshotNarration(line) {
    let s = String(line || '').trim();
    if (!s) return '';
    s = s.replace(/^[\-*•]+(\s+|$)/, '').replace(/^\d+[.)]\s*/, '');
    if (/there is no (image|photo|picture)|no image in this|i (can )?see|this (slice|screenshot|image) (shows|contains|has)|as (an? )?(ai|assistant)|visible (in|on) (the|this)/i.test(s)) {
      return '';
    }
    if (/^(an?\s+)?(rectangular\s+)?buttons?\b/i.test(s) && !/:\s*\S/.test(s) && !/[-–—]\s*\S/.test(s)) return '';
    if (/^(an?\s+)?rectangle\b|rounded\s+corners?|with rounded\b/i.test(s)) return '';
    if (/^(button|buttons|cta|primary button|secondary button)$/i.test(s)) return '';
    const wordsAre = s.match(/^(?:the\s+)?words?\s+(?:are|is|read|say|says)\s*:?\s*(.+)$/i);
    if (wordsAre) s = wordsAre[1].trim();
    const buttonList = s.match(/^buttons?\s*[:\-]\s*(.+)$/i);
    if (buttonList) {
      return buttonList[1].split(/\s*(?:,|\/|\band\b)\s*/i).map(/** Choose the value for the matching condition. */ function (part) {
        const label = part.replace(/^["']|["']$/g, '').trim();
        return label ? '[[BTN]]' + label : '';
      }).filter(Boolean).join('\n');
    }
    const narrated = s.match(/^(?:the\s+)?(button|heading|title|headline|text|link|label|picture|image|photo|logo|icon|copy|phrase)\s+(?:is|are|reads?|says?)\s*:?\s*(.+)$/i);
    if (narrated) {
      const kindWord = narrated[1].toLowerCase();
      const rest = narrated[2].replace(/^[:\s]+/, '').replace(/^["']|["']$/g, '').trim();
      if (/^(picture|image|photo|logo|icon|copy|phrase)$/.test(kindWord)) {
        if (/^(photo|image|a photo|a picture|logo|icon|none|n\/?a)$/i.test(rest)) return '';
        return rest;
      }
      if (kindWord === 'button') {
        if (/^(an?\s+)?(rectangular\s+)?button\b|^rectangle\b/i.test(rest) || !rest) return '';
        return '[[BTN]]' + rest;
      }
      return rest;
    }
    if (/^(image|photo|logo|icon|picture|portrait|none)$/i.test(s)) return '';
    return s.replace(/^["'“”]+|["'“”]+$/g, '').trim();
  }

  /** Compute bare screenshot item. Returns an object containing kind, role, text, label. */
  function bareScreenshotItem(words) {
    let clean = stripScreenshotNarration(words);
    let forcedButton = false;
    if (/^\[\[BTN\]\]/.test(clean)) {
      forcedButton = true;
      clean = clean.slice(7).trim();
    }
    if (clean.length < 2 || !/[a-z]/i.test(clean)) return null;
    if (/^(here|sure|okay|ok|the slice|the image|the screenshot|the page|i see|i can|visible|copy the|kind \|)/i.test(clean)) return null;
    if (/\b(screenshot|this (image|page|slice)|no image|there is no)\b/i.test(clean)) return null;
    if (/^(an?\s+)?(rectangular\s+)?buttons?\b|^a\s+rectangle\b|rounded/i.test(clean) && clean.length < 48) return null;
    if (/^(button|buttons)$/i.test(clean)) return null;
    if (forcedButton || (/^(get |learn more|sign |contact|start |buy |try |book |join )/i.test(clean) && clean.length < 40 && !/[.!?]$/.test(clean))) {
      if (/button|rectangle|rounded/i.test(clean) && !/get started|learn more|sign|contact|buy|try|book|join/i.test(clean)) return null;
      return { kind: 'button', role: 'button', text: clean, label: clean };
    }
    let role = 'body';
    if (!/[.!?]$/.test(clean) && clean.length >= 18 && clean.length <= 96) role = 'heading';
    else if (clean.length <= 22) role = 'link';
    return { kind: 'text', role: role, text: clean, label: clean };
  }

  /** Parse screenshot lines. Returns the result of screenshotSectionItems. */
  function parseScreenshotLines(text) {
    let raw = String(text || '').trim();
    if (raw && raw.indexOf('\n') < 0 && raw.length > 80) raw = raw.replace(/([.!?])\s+/g, '$1\n');
    const items = [];
    raw.split(/\r?\n/).forEach(/** Apply stripScreenshotNarration to this entry. */ function (line) {
      let expanded = stripScreenshotNarration(line);
      if (!expanded) return;
      expanded.split('\n').forEach(/** Update forcedButton, s, parts from expanded.split. */ function (piece) {
        let s = piece.trim();
        let forcedButton = false;
        if (/^\[\[BTN\]\]/.test(s)) {
          forcedButton = true;
          s = s.slice(7).trim();
        }
        if (!s || /^[{}\[\]]/.test(s) || /^```/.test(s)) return;
        let parts = s.split('|').map(/** Trim the supplied value. */ function (part) { return part.trim(); });
        if (parts.length < 2) {
          const labeled = s.match(/^(button|text|image|photo|logo|icon|link|heading|label|body|caption)\s*[:\-]\s*(.+)$/i);
          if (!labeled) {
            const bare = bareScreenshotItem(forcedButton ? ('[[BTN]]' + s) : s);
            if (bare) items.push(bare);
            return;
          }
          parts = [labeled[1], labeled[2]];
        }
        let kind = parts[0].toLowerCase();
        let role = '';
        let words = parts[1] || '';
        if (parts.length >= 3) {
          role = parts[1].toLowerCase();
          words = parts.slice(2).join(' | ').trim();
        }
        if (/^(heading|label|body|link|caption)$/.test(kind)) {
          role = kind;
          kind = 'text';
        } else if (kind === 'photo' || kind === 'logo' || kind === 'icon') {
          return;
        } else if (kind === 'button') {
          words.split(/\s*(?:,|\/|\band\b)\s*/i).forEach(/** Apply stripScreenshotNarration and test to this entry. */ function (label) {
            const clean = stripScreenshotNarration(label) || label.trim();
            const text = clean.replace(/^\[\[BTN\]\]/, '').trim();
            if (!text || /^(an?\s+)?(rectangular\s+)?button\b|^rectangle\b/i.test(text)) return;
            items.push({ kind: 'button', role: 'button', text: text, label: text });
          });
          return;
        } else if (kind !== 'image' && kind !== 'text') {
          const bare = bareScreenshotItem(forcedButton ? ('[[BTN]]' + s) : s);
          if (bare) items.push(bare);
          return;
        }
        words = stripScreenshotNarration(words);
        if (!words || kind === 'image') return;
        if (/^\[\[BTN\]\]/.test(words)) {
          items.push({ kind: 'button', role: 'button', text: words.slice(7).trim(), label: words.slice(7).trim() });
          return;
        }
        if (forcedButton) kind = 'button';
        if (kind === 'button' && /^(an?\s+)?(rectangular\s+)?button\b|^rectangle\b/i.test(words)) return;
        items.push({ kind: kind, role: role, text: words, label: words });
      });
    });
    return screenshotSectionItems(items);
  }

  /** Read screenshot items. Returns the result of parseScreenshotLines. */
  function readScreenshotItems(text) {
    const body = String(text || '').trim();
    if (/model agreement|submit the prompt ['"]agree['"]/i.test(body)) {
      throw new Error('The vision model license could not be accepted. Try the screenshot again.');
    }
    try {
      const parsed = parseScreenshotJSON(body);
      const items = screenshotSectionItems(parsed);
      if (items.length) return items;
    } catch (err) { /* the model often answers in lines instead of JSON */ }
    return parseScreenshotLines(body);
  }

  /** Compute shot text width. Returns the result of Math.min. */
  function shotTextWidth(text, fontSize, maxWidth) {
    return Math.min(maxWidth, Math.max(Math.round(fontSize * 2.4), Math.round(String(text || '').length * fontSize * 0.62)));
  }

  /** Compute shot text height. Returns the result of Math.max. */
  function shotTextHeight(text, fontSize, width) {
    const per = Math.max(6, Math.floor(width / Math.max(7, fontSize * 0.62)));
    const lines = Math.max(1, Math.ceil(String(text || '').length / per));
    return Math.max(fontSize + 10, Math.round(lines * fontSize * 1.28));
  }

  /** Compute layout screenshot sections. Returns an object containing ok, elements, width, height, summary, changes. */
  function layoutScreenshotSections(spec, opts) {
    opts = opts || {};
    spec = spec || {};
    const W = clamp(num(opts.width, 1440), 320, 2400);
    const aspect = num(opts.imageAspect, 0) > 0.3 ? num(opts.imageAspect, 1) : 1.5;
    const H = clamp(Math.round(W * aspect), 480, 16000);
    const card = spec.card || { x: 0, y: 0, w: 1, h: 1, fill: spec.background || '#ffffff', radius: 0 };
    const cx = Math.round(num(card.x, 0) * W);
    const cy = Math.round(num(card.y, 0) * H);
    const cw = Math.max(80, Math.round(num(card.w, 1) * W));
    const ch = Math.max(80, Math.round(num(card.h, 1) * H));
    const pad = Math.round(cw * 0.06);
    const innerX = cx + pad;
    const innerW = Math.max(40, cw - pad * 2);
    const elements = [{
      type: 'rect', label: 'Page background', x: 0, y: 0, width: W, height: H,
      fill: spec.background || '#e6e6e6', borderRadius: 0, text: '',
    }];
    if (num(card.w, 1) < 0.97) {
      elements.push({
        type: 'rect', label: 'Page card', x: cx, y: cy, width: cw, height: ch,
        fill: card.fill || '#f7f7f6', borderRadius: num(card.radius, 28), text: '',
      });
    }
    /** Push text. */
    function pushText(text, box) {
      elements.push({
        type: 'text',
        label: String(text).slice(0, 32),
        x: box.x, y: box.y, width: box.width, height: box.height,
        text: text, fill: 'transparent',
        textColor: box.color || '#171717',
        fontSize: box.fontSize, fontWeight: box.fontWeight || 400,
        fontFamily: 'Inter, system-ui', lineHeight: box.lineHeight || 1.3,
        textAlign: box.align || 'center',
      });
    }
    /** Push button. Returns bw. */
    function pushButton(item, x, y, outline) {
      const bw = Math.min(Math.round(innerW * 0.42), Math.max(120, shotTextWidth(item.text, 15, innerW)));
      const dark = item.fill || (outline ? '#ffffff' : '#171717');
      elements.push({
        type: 'rect', label: item.text.slice(0, 32),
        x: x, y: y, width: bw, height: 48, borderRadius: outline ? 10 : 24,
        fill: dark, text: item.text,
        textColor: item.color || (outline ? '#171717' : '#ffffff'),
        fontSize: 14, fontWeight: 600,
        textAlign: 'center', verticalAlign: 'center',
        borderWidth: outline ? 1 : 0,
        borderColor: outline ? '#d4d4d8' : 'transparent',
      });
      return bw;
    }
    (spec.sections || []).forEach(/** Update cursor from the current entry. */ function (section, sectionIndex) {
      const sy = Math.round(num(section.y, 0) * H);
      const sh = Math.max(28, Math.round(num(section.h, 0.1) * H));
      const next = (spec.sections || [])[sectionIndex + 1];
      const nextY = next ? Math.round(num(next.y, 1) * H) : sy + sh;
      const slices = section.slices || [];
      const pictures = section.pictures || [];
      const align = /^(left|right)$/.test(section.align) ? section.align : 'center';
      const onDark = hexLum(section.fill) != null && hexLum(section.fill) < 0.45;
      const ink = section.color || (onDark ? '#f8fafc' : '#171717');
      const inset = section.inset != null ? clamp(num(section.inset, 0.06), 0.03, 0.22) : 0.06;
      const textX = cx + Math.round(inset * cw);
      const textRight = cx + cw - Math.round((align === 'center' ? 0.06 : inset) * cw);
      const textW = Math.max(40, textRight - textX);
      if (section.fill && String(section.fill).toLowerCase() !== String(card.fill || '').toLowerCase()) {
        const prev = (spec.sections || [])[sectionIndex - 1];
        const top = prev ? Math.round(((num(prev.y, 0) + num(prev.h, 0) + num(section.y, 0)) / 2) * H) : sy;
        const bot = next ? Math.round(((num(section.y, 0) + num(section.h, 0) + num(next.y, 1)) / 2) * H) : sy + sh;
        elements.push({
          type: 'rect', label: 'Section', x: cx, y: top, width: cw,
          height: Math.max(sh, bot - top), fill: section.fill, text: '',
        });
      }
      /** Compute place x. */
      function placeX(width) {
        if (align === 'left') return textX;
        if (align === 'right') return Math.max(textX, textRight - width);
        return innerX + Math.round((innerW - width) / 2);
      }
      /** Push photo. */
      function pushPhoto(label, x, y, width, height, radius) {
        elements.push({
          type: 'image', label: label || 'Photo',
          x: x, y: y, width: Math.max(16, width), height: Math.max(16, height),
          fill: '#E5E7EB', borderRadius: radius || 12, imageFit: 'cover',
        });
      }
      const items = screenshotSectionItems(section.items || []);
      const hasText = items.some(/** Exclude item.kind against image and select item.text. */ function (item) { return item.kind !== 'image' && item.text; });
      if (slices.length >= 3 && !hasText) {
        slices.forEach(/** Apply num to this entry. */ function (slice, index) {
          const x0 = num(slice.start, 0);
          const x1 = num(slice.end, x0);
          elements.push({
            type: 'image', label: 'Logo ' + (index + 1),
            x: Math.round(cx + x0 * cw), y: sy,
            width: Math.max(12, Math.round((x1 - x0) * cw)), height: sh,
            fill: '#E5E7EB', imageFit: 'contain', borderRadius: 8,
          });
        });
        return;
      }
      const used = {};
      /** Mark item. */
      function mark(item) { used[item.text || item.label] = 1; }
      const ranked = items.map(/** Build a result with item, y. */ function (item) {
        let y = item.y;
        if (y == null) {
          if (item.kind === 'image') y = 28;
          else if (item.role === 'link') y = 8;
          else if (item.role === 'label') y = 16;
          else if (item.role === 'heading') y = item.text.length > 36 ? 46 : 64;
          else if (item.kind === 'button') y = 84;
          else y = 74;
        }
        return { item: item, y: y };
      }).sort(/** Compare a.y with b.y. */ function (a, b) { return a.y - b.y; });
      let cursor = sy + Math.round(Math.min(24, sh * 0.06));
      const bottom = Math.max(sy + sh, nextY) - 10;
      /** Compute stack heading. */
      function stackHeading(item, size) {
        const width = align === 'center'
          ? Math.round(innerW * (item.text.length > 40 ? 0.84 : 0.9))
          : Math.round(textW * (item.text.length > 28 ? 0.72 : 0.9));
        let fontSize = size;
        const room = Math.max(fontSize + 12, bottom - cursor);
        while (fontSize > 22 && shotTextHeight(item.text, fontSize, width) > room) fontSize -= 2;
        const height = Math.min(shotTextHeight(item.text, fontSize, width), Math.max(fontSize + 8, bottom - cursor));
        if (height < 18 || cursor >= bottom - 16) return;
        pushText(item.text, {
          x: placeX(width), y: cursor, width: width, height: height,
          fontSize: fontSize, fontWeight: 700, lineHeight: 1.12, color: item.color || ink, align: align,
        });
        cursor += height + 18;
      }
      const iconSlots = pictures.filter(/** Complete pictures.filter; run num. */ function (pic) {
        return num(pic.end, 0) - num(pic.start, 0) <= 0.14;
      });
      if (iconSlots.length >= 3) {
        const slotH = Math.min(56, Math.max(28, Math.round(Math.min(sh * 0.22, 56))));
        iconSlots.forEach(/** Apply num and pushPhoto to this entry. */ function (pic, index) {
          const x0 = num(pic.start, 0);
          const x1 = Math.max(x0 + 0.03, num(pic.end, x0));
          pushPhoto('Photo ' + (index + 1), Math.round(cx + x0 * cw), cursor, Math.round((x1 - x0) * cw), slotH, 10);
        });
        cursor += slotH + 12;
      }
      let i = 0;
      while (i < ranked.length && cursor < bottom) {
        const item = ranked[i].item;
        if (used[item.text || item.label]) { i += 1; continue; }
        if (item.kind === 'text' && item.role === 'link') {
          const row = [];
          while (i < ranked.length && ranked[i].item.kind === 'text' && ranked[i].item.role === 'link') {
            row.push(ranked[i].item);
            i += 1;
          }
          const widths = row.map(/** Choose the value for the matching condition. */ function (entry) {
            const textW = shotTextWidth(entry.text, 13, Math.round(innerW / Math.max(1, row.length)));
            return entry.text.length <= 4 ? textW + 22 : textW;
          });
          const total = widths.reduce(/** Combine sum and w. */ function (sum, w) { return sum + w; }, 0);
          const gap = row.length > 1 ? Math.max(16, Math.floor((innerW - total) / Math.max(1, row.length - 1))) : 0;
          let x = innerX;
          row.forEach(/** Update x from row. */ function (entry, index) {
            if (entry.text.length <= 4) {
              elements.push({
                type: 'rect', label: entry.text, x: x, y: cursor, width: widths[index], height: 28, borderRadius: 14,
                fill: '#ffffff', text: entry.text, textColor: entry.color || '#171717',
                fontSize: 12, fontWeight: 500, textAlign: 'center',
              });
            } else {
              pushText(entry.text, {
                x: x, y: cursor + 3, width: widths[index], height: 22,
                fontSize: 13, fontWeight: 500, align: 'left', color: entry.color || '#6b6b6b',
              });
            }
            x += widths[index] + gap;
          });
          cursor += 34;
          continue;
        }
        if (item.kind === 'image') {
          const row = [];
          while (i < ranked.length && ranked[i].item.kind === 'image') { row.push(ranked[i].item); i += 1; }
          row.forEach(/** Update cursor from row. */ function (entry) {
            if (entry.w == null) return;
            const w = Math.round((entry.w / 100) * cw);
            const h = entry.h != null ? Math.round((entry.h / 100) * sh) : w;
            const x = entry.x != null ? Math.round(cx + (entry.x / 100) * cw) : placeX(Math.max(28, w));
            const y = entry.y != null ? Math.round(sy + (entry.y / 100) * sh) : cursor;
            const radius = Math.abs(w - h) < Math.max(w, h) * 0.3 ? Math.round(Math.min(w, h) / 2) : 12;
            pushPhoto(entry.label, x, y, Math.max(28, w), Math.max(28, h), radius);
            cursor = Math.max(cursor, y + Math.max(28, h) + 16);
          });
          continue;
        }
        if (item.kind === 'text' && item.role === 'heading' && item.text.length <= 36) {
          const heads = [];
          const bodies = items.filter(/** Check entry.kind against text and check entry.role against body or check entry.role against caption. */ function (entry) { return entry.kind === 'text' && (entry.role === 'body' || entry.role === 'caption'); });
          while (i < ranked.length && ranked[i].item.kind === 'text' && ranked[i].item.role === 'heading' && ranked[i].item.text.length <= 36) {
            heads.push(ranked[i].item);
            i += 1;
          }
          if (heads.length >= 3 && bodies.length >= heads.length) {
            const colW = Math.floor(innerW / heads.length);
            heads.forEach(/** Apply mark and shotTextHeight to this entry. */ function (head, index) {
              mark(head);
              const body = bodies[index];
              mark(body);
              const x = innerX + index * colW + 6;
              const width = colW - 12;
              const hh = shotTextHeight(head.text, 16, width);
              pushText(head.text, { x: x, y: cursor, width: width, height: hh, fontSize: 16, fontWeight: 700, align: align === 'center' ? 'center' : 'left', color: head.color || ink });
              const bh = shotTextHeight(body.text, 13, width);
              pushText(body.text, { x: x, y: cursor + hh + 8, width: width, height: bh, fontSize: 13, fontWeight: 400, align: align === 'center' ? 'center' : 'left', color: body.color || (onDark ? '#e5e7eb' : '#5c5c5c'), lineHeight: 1.45 });
            });
            cursor += 148;
            continue;
          }
          if (heads.length === 1) stackHeading(heads[0], heads[0].text.length > 18 ? 44 : 26);
          else heads.forEach(/** Apply stackHeading to this entry. */ function (head) { stackHeading(head, 22); });
          continue;
        }
        if (item.kind === 'text' && (item.role === 'heading' || item.role === 'label')) {
          i += 1;
          if (item.role === 'label') {
            const width = shotTextWidth(item.text, 12, innerW);
            elements.push({
              type: 'rect', label: item.text.slice(0, 24),
              x: align === 'center' ? innerX + Math.round((innerW - width) / 2) - 14 : textX, y: cursor,
              width: width + 28, height: 28, borderRadius: 14,
              fill: '#ffffff', text: item.text, textColor: item.color || '#171717',
              fontSize: 12, fontWeight: 500, textAlign: 'center',
            });
            cursor += 40;
          } else stackHeading(item, item.text.length > 64 ? 28 : (item.text.length > 42 ? 48 : 32));
          continue;
        }
        if (item.kind === 'button') {
          const row = [];
          while (i < ranked.length && ranked[i].item.kind === 'button') { row.push(ranked[i].item); i += 1; }
          const widths = row.map(/** Compute min. */ function (entry) { return Math.min(Math.round(innerW * 0.42), Math.max(120, shotTextWidth(entry.text, 15, innerW))); });
          const gap = 12;
          const total = widths.reduce(/** Combine sum and w. */ function (sum, w) { return sum + w; }, 0) + gap * Math.max(0, row.length - 1);
          let x = align === 'center' ? innerX + Math.max(0, Math.round((innerW - total) / 2)) : placeX(total);
          row.forEach(/** Update shaped.fill, shaped.color, x from row. */ function (entry, index) {
            const shaped = Object.assign({}, entry);
            const outline = !entry.fill && index > 0 && !onDark;
            if (!entry.fill && onDark) {
              shaped.fill = '#ffffff';
              shaped.color = entry.color || '#111827';
            }
            pushButton(shaped, x, cursor, outline);
            x += widths[index] + gap;
          });
          cursor += 64;
          continue;
        }
        i += 1;
        if (item.kind === 'text' && !used[item.text]) {
          const width = align === 'left' ? Math.round(textW * 0.62) : Math.round(innerW * 0.7);
          const height = shotTextHeight(item.text, 16, width);
          pushText(item.text, {
            x: placeX(width), y: cursor, width: width, height: height,
            fontSize: 16, fontWeight: 400, align: align, color: item.color || (onDark ? '#e5e7eb' : '#3f3f3f'),
          });
          cursor += height + 14;
        }
      }
    });
    const texts = elements.filter(/** Check el.type against text and select el.text. */ function (el) { return el.type === 'text' && el.text; });
    if (texts.length < 2) return { ok: false, reason: 'The screenshot reading was too coarse to rebuild as separate elements.' };
    return {
      ok: true,
      elements: elements,
      width: W,
      height: H,
      summary: 'Rebuilt the screenshot in its own alignment and colors. Picture areas are empty frames, ready for an upload.',
      changes: [
        texts.length + ' text layers copied from the screenshot.',
        elements.filter(/** Check el.type against rect and select el.text. */ function (el) { return el.type === 'rect' && el.text; }).length + ' buttons.',
        elements.filter(/** Check el.type against image. */ function (el) { return el.type === 'image'; }).length + ' picture frames left empty for uploads.',
      ],
    };
  }

  /** Compute elements from screenshot. Returns an object containing ok, elements, width, height, counts, summary. */
  function elementsFromScreenshot(analysis, opts) {
    opts = opts || {};
    const targetW = clamp(num(opts.width, 1440), 320, 2400);
    const raw = analysis && analysis.elements ? analysis : { elements: Array.isArray(analysis) ? analysis : [] };
    const list = Array.isArray(raw.elements) ? raw.elements : [];
    let maxX = 0;
    let maxY = 0;
    list.forEach(/** Update maxX, maxY from list. */ function (el) {
      if (!el) return;
      maxX = Math.max(maxX, num(el.x, 0) + num(el.width, 0));
      maxY = Math.max(maxY, num(el.y, 0) + num(el.height, 0));
    });
    const normalized = maxX > 0 && maxX <= 1100 && maxY <= 1100;
    const spaceW = normalized ? 1000 : (num(raw.canvasWidth, 0) || maxX || targetW);
    const spaceH = normalized ? 1000 : (num(raw.canvasHeight, 0) || maxY || Math.round(spaceW * 0.75));
    const aspect = num(opts.imageAspect, 0) > 0.2 ? num(opts.imageAspect, 0) : (spaceH / spaceW);
    const targetH = clamp(Math.round(targetW * aspect), 320, 12000);
    const sx = targetW / spaceW;
    const sy = targetH / spaceH;
    const pageArea = targetW * targetH;
    const elements = [];
    list.forEach(/** Update type, fontSize, opacity from list. */ function (el) {
      if (!el || elements.length >= 80) return;
      let type = String(el.type || 'rect').toLowerCase();
      if (type === 'frame' || type === 'button' || type === 'input' || type === 'line' || type === 'container' || type === 'card') type = 'rect';
      if (type === 'icon' || type === 'photo' || type === 'img' || type === 'picture' || type === 'logo') type = 'image';
      if (!TYPES[type] || type === 'video') return;
      const x = Math.round(num(el.x, 0) * sx);
      const y = Math.round(num(el.y, 0) * sy);
      const width = Math.round(num(el.width, 0) * sx);
      const height = Math.round(num(el.height, 0) * sy);
      if (width < 2 || height < 2) return;
      const cover = (width * height) / pageArea;
      if (type === 'image' && cover > 0.82) return;
      if (type === 'text' && !String(el.text || '').trim()) return;
      let fontSize = num(el.fontSize, type === 'text' ? 16 : 14);
      if (fontSize > 96) fontSize = Math.round(fontSize * sy);
      let opacity = num(el.opacity, 100);
      if (opacity > 0 && opacity <= 1) opacity = Math.round(opacity * 100);
      const item = {
        type: type,
        label: String(el.label || type).slice(0, 48),
        x: x,
        y: y,
        width: width,
        height: height,
        exactWidth: true,
        fill: el.fill || (type === 'text' ? 'transparent' : (raw.background || '#ffffff')),
        borderRadius: clamp(num(el.borderRadius, 0), 0, 80),
        borderWidth: clamp(num(el.borderWidth, 0), 0, 8),
        borderColor: el.borderColor || 'transparent',
        opacity: clamp(opacity, 0, 100),
        text: String(el.text || '').slice(0, 400),
        textColor: el.textColor || '#111827',
        fontSize: clamp(fontSize, 10, 96),
        fontWeight: [400, 500, 600, 700].indexOf(num(el.fontWeight, 400)) >= 0 ? num(el.fontWeight, 400) : 400,
        fontFamily: screenshotFont(el.fontFamily),
        lineHeight: num(el.lineHeight, 1.4) > 4 ? Math.round((num(el.lineHeight, 1.4) / Math.max(10, fontSize)) * 100) / 100 : clamp(num(el.lineHeight, 1.4), 0.8, 2.2),
        letterSpacing: clamp(num(el.letterSpacing, 0), -2, 12),
        textAlign: /^(center|right)$/.test(el.textAlign) ? el.textAlign : 'left',
      };
      if (type === 'image') {
        item.fill = el.fill || '#E5E7EB';
        item.label = item.label && item.label !== 'image' ? item.label : 'Photo';
      }
      elements.push(item);
    });
    const covered = elements.some(/** Complete elements.some. */ function (el) {
      return el.type !== 'text' && el.type !== 'image' && (el.width * el.height) / pageArea > 0.75;
    });
    if (!covered) {
      elements.unshift({
        type: 'rect',
        label: 'Page background',
        x: 0,
        y: 0,
        width: targetW,
        height: targetH,
        exactWidth: true,
        fill: raw.background || raw.backgroundColor || '#ffffff',
        borderRadius: 0,
        text: '',
      });
    } else {
      elements.sort(/** Compare ac with bc. */ function (a, b) {
        const ac = (a.width * a.height) / pageArea > 0.75 ? 0 : 1;
        const bc = (b.width * b.height) / pageArea > 0.75 ? 0 : 1;
        return ac - bc;
      });
    }
    const content = elements.filter(/** Complete elements.filter. */ function (el) {
      return (el.width * el.height) / pageArea < 0.75;
    });
    const counts = { text: 0, shape: 0, image: 0 };
    content.forEach(/** Update counts.text, counts.image, counts.shape from content. */ function (el) {
      if (el.type === 'text') counts.text += 1;
      else if (el.type === 'image') counts.image += 1;
      else counts.shape += 1;
    });
    if (content.length < 3 || counts.text < 1) {
      return { ok: false, reason: 'The screenshot reading was too coarse to rebuild as separate elements.' };
    }
    return {
      ok: true,
      elements: elements,
      width: targetW,
      height: targetH,
      counts: counts,
      summary: 'Rebuilt the screenshot as ' + elements.length + ' editable elements. Text and shapes are separate, and picture frames are empty for uploads.',
      changes: [
        counts.text + ' text layer' + (counts.text === 1 ? '' : 's') + ' with the words from the screenshot.',
        counts.shape + ' shape' + (counts.shape === 1 ? '' : 's') + ' for sections, cards, and buttons.',
        counts.image + ' photo' + (counts.image === 1 ? '' : 's') + ' cropped from the screenshot, not one flattened image.',
      ],
    };
  }

  /** Compute run. Returns an object containing title, summary, changes, variations, mode. */
  async function run(action, prompt, ctx) {
    ctx = ctx || context();
    const scope = ctx.scope && ctx.scope.length ? ctx.scope : ctx.elements;
    if (action === 'screenshot') return { title: 'Screenshot', mode: 'screenshot' };
    if (action === 'ask') return { title: 'Note', mode: 'ask', prompt: prompt };
    if (action === 'review') return review(ctx.elements);
    if (action === 'consistency') {
      const found = audit(ctx.elements);
      const fix = consistencyPatches(ctx.elements);
      return {
        title: 'Consistency',
        summary: found.issues.length ? 'The page is mixing systems.' : 'The page already shares one system.',
        changes: found.issues.map(/** Select issue.title. */ function (issue) { return issue.title; }).concat(fix.changes),
        issues: found.issues,
        patches: fix.patches,
        mode: 'patch',
      };
    }
    if (action === 'arrange') return arrange(ctx.selected.length ? ctx.selected : scope, 'arrange');
    if (action === 'hierarchy') return arrange(ctx.selected.length ? ctx.selected : scope, 'hierarchy');
    if (action === 'typography') return typography((ctx.selected && ctx.selected[0]) || null);
    if (action === 'image') return placeImage((ctx.selected && ctx.selected[0]) || null, ctx.elements, ctx.width);
    if (action === 'frame-image') return frameImage((ctx.selected && ctx.selected[0]) || null);
    if (action === 'mobile') return mobilePatches(scope, ctx.width);
    if (action === 'generate') return generate(prompt, ctx);
    if (action === 'add-page') return addPages(prompt, ctx);
    if (action === 'swap-image') return swapImage(prompt, ctx);
    if (action === 'improve' || action === 'surprise') {
      const target = scope.length ? scope : ctx.elements;
      const promptText = prompt || (action === 'surprise' ? 'Surprise me' : 'Make this page look better. I don\'t know what\'s wrong with it.');
      return improveDesign(target, promptText);
    }
    if (action === 'edit') {
      // Page-level vibe / “make it better” with nothing selected → diagnose the canvas.
      if ((!ctx.selected || !ctx.selected.length) && wantsImprove(prompt) && ctx.elements && ctx.elements.length) {
        return improveDesign(ctx.elements, prompt);
      }
      return edit(prompt, ctx);
    }
    if (action === 'motion') return motionProposal(scope.length ? scope : ctx.elements, prompt);
    if (action === 'style') return styleSystem(prompt);
    if (action === 'make-like') {
      if (ctx.elements && ctx.elements.length && wantsImprove(prompt)) {
        return improveDesign(scope.length ? scope : ctx.elements, prompt);
      }
      const recipe = recipeForPrompt(prompt) || RECIPES.luxury;
      const target = scope.length ? scope : ctx.elements;
      return {
        title: 'Make it like',
        summary: recipe.summary,
        changes: ['Type, color, radius, and shadow follow one design language.', 'Positions stay unless you choose a variation that opens the spacing.'],
        variations: [variationFrom(target, recipe), variationFrom(target, RECIPES.minimal), variationFrom(target, RECIPES.bold)],
        mode: 'variations',
      };
    }
    const target = scope.length ? scope : ctx.elements;
    return {
      title: 'Three variations',
      summary: 'Same elements, three design languages. Pick one. Undo restores the original.',
      changes: ['Minimal, Luxury, and Bold restyle type, color, radius, and spacing.'],
      variations: [variationFrom(target, RECIPES.minimal), variationFrom(target, RECIPES.luxury), variationFrom(target, RECIPES.bold)],
      mode: 'variations',
    };
  }

  return {
    RECIPES: RECIPES,
    context: context,
    actionsFor: actionsFor,
    infer: infer,
    isFreshCreate: isFreshCreate,
    reviseProposal: reviseProposal,
    parseEdit: parseEdit,
    parseMotion: parseMotion,
    parseAddPages: parseAddPages,
    wantsAddPage: wantsAddPage,
    wantsMotion: wantsMotion,
    wantsSwapImage: wantsSwapImage,
    swapImage: swapImage,
    findImageTarget: findImageTarget,
    isMetaChatCommand: isMetaChatCommand,
    cleanDesignBrief: cleanDesignBrief,
    isGenericBrandName: isGenericBrandName,
    inventBrand: inventBrand,
    resolveBrand: resolveBrand,
    photoQueryForSlot: photoQueryForSlot,
    imagePromptForSlot: imagePromptForSlot,
    brandFromCanvas: brandFromCanvas,
    moodFromPrompt: moodFromPrompt,
    wantsImprove: wantsImprove,
    wantsSurprise: wantsSurprise,
    diagnoseDesign: diagnoseDesign,
    improveDesign: improveDesign,
    dressMotion: dressMotion,
    motionProposal: motionProposal,
    addPages: addPages,
    openGenerate: openGenerate,
    differentDesign: differentDesign,
    planLayoutDNA: planLayoutDNA,
    dnaFromElements: dnaFromElements,
    dnaSimilarity: dnaSimilarity,
    applyLayoutDNA: applyLayoutDNA,
    exploreThreshold: exploreThreshold,
    openAddPages: openAddPages,
    normalizeOpenPlan: normalizeOpenPlan,
    requestedPageCount: requestedPageCount,
    imageKeys: imageKeys,
    finalizeFreeformElements: finalizeFreeformElements,
    compositionFingerprint: compositionFingerprint,
    freeformQuality: freeformQuality,
    isJunkCopy: isJunkCopy,
    isReadableText: isReadableText,
    redesignSpecVariant: redesignSpecVariant,
    inferLayoutFromElements: inferLayoutFromElements,
    fingerprintsTooClose: fingerprintsTooClose,
    redesignCopyAlts: redesignCopyAlts,
    bindPhotosToElements: bindPhotosToElements,
    generateFromTemplate: generateFromTemplate,
    specFromCanvas: specFromCanvas,
    existingSitePages: existingSitePages,
    sortPagesCanonically: sortPagesCanonically,
    pageKey: pageKey,
    kindFromPageName: kindFromPageName,
    editPatches: editPatches,
    contentBottom: contentBottom,
    shiftBelow: shiftBelow,
    audit: audit,
    scoreList: scoreList,
    buildPage: buildPage,
    layoutPage: layoutPage,
    normalizeSpec: normalizeSpec,
    normalizeExtras: normalizeExtras,
    planBrief: planBrief,
    fallbackSpec: fallbackSpec,
    sanitizeElements: sanitizeElements,
    screenshotIntent: screenshotIntent,
    usesUploadedPhotos: usesUploadedPhotos,
    parseScreenshotJSON: parseScreenshotJSON,
    elementsFromScreenshot: elementsFromScreenshot,
    bandsFromActivity: bandsFromActivity,
    screenshotSectionItems: screenshotSectionItems,
    parseScreenshotLines: parseScreenshotLines,
    readScreenshotItems: readScreenshotItems,
    layoutScreenshotSections: layoutScreenshotSections,
    extractJSON: extractJSON,
    arrange: arrange,
    typography: typography,
    placeImage: placeImage,
    mobilePatches: mobilePatches,
    variationFrom: variationFrom,
    consistencyPatches: consistencyPatches,
    run: run,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.AIDesign = AIDesign;
