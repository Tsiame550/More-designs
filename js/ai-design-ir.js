/**
 * ai-design-ir.js — Screenshot → Design IR → More canvas.
 * The screenshot is a reference. The Design IR is the source of truth.
 * Vision only names words. Layout and components are built here.
 */
const DesignIR = (/** Initialize the ai design ir module in its private scope. */ function () {
  'use strict';

  /** Compute num. Returns the value selected by the condition. */
  function num(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  /** Clamp n and min and max. Returns the result of Math.max. */
  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  /** Compute as hex. Returns fallback. */
  function asHex(value, fallback) {
    const s = String(value || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s;
    if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    return fallback;
  }

  /** Compute hex lum. */
  function hexLum(hex) {
    const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  /** Compute round4. */
  function round4(n) {
    return Math.round(num(n, 0) / 4) * 4;
  }

  /** Compute text w. Returns the result of Math.min. */
  function textW(text, fontSize, max) {
    return Math.min(max, Math.max(Math.round(fontSize * 2.4), Math.round(String(text || '').length * fontSize * 0.55)));
  }

  /** Compute text h. Returns the result of Math.max. */
  function textH(text, fontSize, width) {
    const per = Math.max(6, Math.floor(width / Math.max(7, fontSize * 0.55)));
    const lines = Math.max(1, Math.ceil(String(text || '').length / per));
    return Math.max(fontSize + 8, Math.round(lines * fontSize * 1.25));
  }

  /** Clean copy. Returns s. */
  function cleanCopy(text) {
    let s = String(text || '').trim();
    if (!s) return '';
    if (/^(an?\s+)?(rectangular\s+)?buttons?\b|^a\s+rectangle\b|rounded\s+corners?|buttons?\s*:/i.test(s) && !/get started|learn more/i.test(s)) {
      const listed = s.match(/^buttons?\s*[:\-]\s*(.+)$/i);
      if (listed) return listed[1].split(/\s*(?:,|\/|\band\b)\s*/i)[0].trim();
      return '';
    }
    if (/there is no (image|photo)|no image in this|the words are|i (can )?see|screenshot/i.test(s)) {
      const m = s.match(/^(?:the\s+)?words?\s+(?:are|is)\s*:?\s*(.+)$/i);
      if (m) s = m[1].trim();
      else return '';
    }
    s = s.replace(/\s*there is no image.*$/i, '').trim();
    if (/^(button|buttons|a rectangular button|a rectangle with rounded)$/i.test(s)) return '';
    return s;
  }

  /** Compute items of. Returns a derived array. */
  function itemsOf(section) {
    return (Array.isArray(section && section.items) ? section.items : []).map(/** Compute assign. */ function (it) {
      if (!it) return null;
      const text = cleanCopy(it.text);
      if (it.kind === 'image') return null;
      if (!text && it.kind !== 'button') return null;
      return Object.assign({}, it, { text: text || it.text });
    }).filter(Boolean);
  }

  /** Compute classify section. */
  function classifySection(section, index, total) {
    const items = itemsOf(section);
    const texts = items.filter(/** Exclude it.kind against image and select it.text. */ function (it) { return it.kind !== 'image' && it.text; });
    const buttons = items.filter(/** Check it.kind against button or check it.role against button. */ function (it) { return it.kind === 'button' || (it.role === 'button'); });
    const links = texts.filter(/** Check it.role against link. */ function (it) { return it.role === 'link'; });
    const heads = texts.filter(/** Check it.role against heading. */ function (it) { return it.role === 'heading'; });
    const bodies = texts.filter(/** Check it.role against body or check it.role against caption. */ function (it) { return it.role === 'body' || it.role === 'caption'; });
    const labels = texts.filter(/** Check it.role against label. */ function (it) { return it.role === 'label'; });
    const shortHeads = heads.filter(/** Check string.length against 28. */ function (it) { return String(it.text).length <= 28; });
    const longHeads = heads.filter(/** Check string.length against 28. */ function (it) { return String(it.text).length > 28; });
    const fill = asHex(section.fill, null);
    const dark = fill && hexLum(fill) != null && hexLum(fill) < 0.4;
    const pictures = Array.isArray(section.pictures) ? section.pictures : [];
    const iconRow = pictures.filter(/** Complete pictures.filter; run num. */ function (p) { return num(p.end, 0) - num(p.start, 0) <= 0.14; }).length >= 3;

    const labelText = labels.concat(heads).map(/** Select it.text. */ function (it) { return it.text; }).join(' ');
    if (/about us/i.test(labelText)) return 'about';
    if (index === 0 && (links.length >= 2 || (links.length && buttons.length) || /brand|home|features|pricing/i.test(labelText))) return 'header';
    if (dark && (longHeads.length || buttons.length)) return 'cta';
    if (iconRow || (shortHeads.length >= 3 && pictures.length >= 3)) return 'features';
    if (shortHeads.length >= 3 && longHeads.length === 0 && index <= 3) return 'features';
    if (shortHeads.length >= 2 && index > 2) return 'about';
    if (index >= total - 1 && (links.length || /©|rights|reserved/i.test(texts.map(/** Select t.text. */ function (t) { return t.text; }).join(' ')))) return 'footer';
    if (longHeads.length && (bodies.length || buttons.length)) return index <= 2 ? 'hero' : 'about';
    if (longHeads.length) return 'hero';
    if (bodies.length && heads.length) return 'about';
    return 'section';
  }

  /** Build design ir. Returns an object containing page, tokens, card, sections. */
  function buildDesignIR(measured, opts) {
    opts = opts || {};
    measured = measured || {};
    const width = clamp(num(opts.width, 1440), 320, 2400);
    const aspect = num(opts.imageAspect, 0) > 0.3 ? num(opts.imageAspect, 1) : 1.4;
    const height = clamp(Math.round(width * aspect), 480, 16000);
    const bg = asHex(measured.background, '#ffffff') || '#ffffff';
    const card = measured.card || { x: 0, y: 0, w: 1, h: 1, fill: bg, radius: 0 };
    const sections = (measured.sections || []).map(/** Build a result with id, type, bounds, fill, align, inset. */ function (section, index, list) {
      const kind = classifySection(section, index, list.length);
      const items = itemsOf(section);
      const children = [];
      const links = items.filter(/** Check it.kind against text and check it.role against link. */ function (it) { return it.kind === 'text' && it.role === 'link'; });
      const heads = items.filter(/** Check it.kind against text and check it.role against heading. */ function (it) { return it.kind === 'text' && it.role === 'heading'; });
      const bodies = items.filter(/** Check it.kind against text and check it.role against body or check it.role against caption. */ function (it) { return it.kind === 'text' && (it.role === 'body' || it.role === 'caption'); });
      const labels = items.filter(/** Check it.kind against text and check it.role against label. */ function (it) { return it.kind === 'text' && it.role === 'label'; });
      const buttons = items.filter(/** Check it.kind against button. */ function (it) { return it.kind === 'button'; });
      const pictures = Array.isArray(section.pictures) ? section.pictures : [];

      if (kind === 'header') {
        const brand = links[0] || heads[0];
        if (brand) children.push({ type: 'logo', text: brand.text, color: brand.color });
        const nav = links.slice(brand ? 1 : 0).filter(/** Exclude test. */ function (it) { return !/copy|cv|@|\.com/i.test(it.text); });
        if (nav.length) children.push({ type: 'navigation', items: nav.map(/** Select it.text. */ function (it) { return it.text; }) });
        buttons.forEach(/** Collect this entry in children. */ function (btn) {
          children.push({ type: 'button', text: btn.text, fill: btn.fill || '#111827', color: btn.color || '#ffffff', variant: 'primary' });
        });
      } else if (kind === 'features') {
        const shorts = heads.filter(/** Check string.length against 36. */ function (it) { return String(it.text).length <= 36; });
        const cols = Math.max(shorts.length, pictures.filter(/** Complete pictures.filter; run num. */ function (p) { return num(p.end, 0) - num(p.start, 0) <= 0.14; }).length, 1);
        const count = clamp(cols, 2, 4);
        const cards = [];
        for (let i = 0; i < count; i++) {
          cards.push({
            type: 'featureCard',
            image: true,
            title: (shorts[i] && shorts[i].text) || '',
            body: (bodies[i] && bodies[i].text) || '',
          });
        }
        children.push({ type: 'grid', columns: count, cards: cards });
      } else if (kind === 'cta') {
        heads.forEach(/** Collect this entry in children. */ function (h) { children.push({ type: 'heading', text: h.text, color: h.color || '#ffffff' }); });
        bodies.forEach(/** Collect this entry in children. */ function (b) { children.push({ type: 'body', text: b.text, color: b.color || '#e5e7eb' }); });
        buttons.forEach(/** Collect this entry in children. */ function (btn, i) {
          children.push({
            type: 'button',
            text: btn.text,
            fill: btn.fill || (i === 0 ? '#ffffff' : 'transparent'),
            color: btn.color || '#111827',
            variant: i === 0 ? 'primary' : 'secondary',
          });
        });
      } else {
        labels.forEach(/** Collect this entry in children. */ function (l) { children.push({ type: 'label', text: l.text, color: l.color }); });
        heads.forEach(/** Collect this entry in children. */ function (h) { children.push({ type: 'heading', text: h.text, color: h.color }); });
        bodies.forEach(/** Collect this entry in children. */ function (b) { children.push({ type: 'body', text: b.text, color: b.color }); });
        buttons.forEach(/** Collect this entry in children. */ function (btn, i) {
          children.push({
            type: 'button',
            text: btn.text,
            fill: btn.fill || (i === 0 ? '#111827' : '#ffffff'),
            color: btn.color || (i === 0 ? '#ffffff' : '#111827'),
            variant: i === 0 ? 'primary' : 'secondary',
            bordered: i > 0 && !btn.fill,
          });
        });
        if (kind === 'about') {
          const checks = heads.filter(/** Check string.length against 36. */ function (h) { return String(h.text).length <= 36; }).slice(0, 3);
          if (checks.length >= 2) {
            children.push({
              type: 'checklist',
              items: checks.map(/** Build a result with title, body. */ function (h, i) {
                return { title: h.text, body: (bodies[i + 1] && bodies[i + 1].text) || (bodies[i] && bodies[i].text) || '' };
              }),
            });
          }
        }
      }

      return {
        id: kind + '-' + (index + 1),
        type: kind,
        bounds: { y: num(section.y, 0), h: Math.max(0.04, num(section.h, 0.1)) },
        fill: fillOrNull(section.fill, card.fill),
        align: /^(left|right|center)$/.test(section.align) ? section.align : (kind === 'cta' ? 'center' : (kind === 'hero' || kind === 'about' ? 'left' : 'center')),
        inset: clamp(num(section.inset, 0.08), 0.04, 0.2),
        color: asHex(section.color, null),
        children: children,
      };
    }).filter(/** Check section.children.length against 0 or check section.type against features. */ function (section) { return section.children.length > 0 || section.type === 'features'; });

    return {
      page: { width: width, height: height, background: bg },
        tokens: {
        colors: {
          bg: bg,
          surface: asHex(card.fill, '#ffffff') || '#ffffff',
          text: '#1A2433',
          muted: '#6B7280',
          accent: '#1A2433',
          band: '#F9FAFB',
        },
        typography: { fontFamily: 'Inter, system-ui' },
        radius: { button: 10, card: 12, section: num(card.radius, 0) },
      },
      card: {
        x: num(card.x, 0),
        y: num(card.y, 0),
        w: num(card.w, 1),
        h: num(card.h, 1),
        fill: asHex(card.fill, '#ffffff') || '#ffffff',
        radius: num(card.radius, 0),
      },
      sections: sections,
    };
  }

  /** Compute fill or null. Returns a. */
  function fillOrNull(fill, pageFill) {
    const a = asHex(fill, null);
    const b = asHex(pageFill, null);
    if (!a) return null;
    if (b && a.toLowerCase() === b.toLowerCase()) return null;
    return a;
  }

  /** Compute canvas from design ir. Returns an object containing ok, elements, width, height, ir, summary. */
  function canvasFromDesignIR(ir, opts) {
    opts = opts || {};
    ir = ir || {};
    const page = ir.page || {};
    const tokens = ir.tokens || { colors: {}, typography: {}, radius: {} };
    const W = clamp(num(page.width, opts.width || 1440), 320, 2400);
    const H = clamp(num(page.height, Math.round(W * 1.4)), 480, 16000);
    const colors = Object.assign({
      bg: '#ffffff',
      surface: '#ffffff',
      text: '#1A2433',
      muted: '#6B7280',
      accent: '#1A2433',
      band: '#F9FAFB',
    }, tokens.colors || {});
    const font = (tokens.typography && tokens.typography.fontFamily) || 'Inter, system-ui';
    const radius = Object.assign({ button: 10, card: 12, section: 0 }, tokens.radius || {});
    const card = ir.card || { x: 0, y: 0, w: 1, h: 1, fill: colors.surface || '#ffffff', radius: 0 };
    const cx = round4(num(card.x, 0) * W);
    const cy = round4(num(card.y, 0) * H);
    const cw = Math.max(80, round4(num(card.w, 1) * W));
    const ch = Math.max(80, round4(num(card.h, 1) * H));
    const elements = [];

    /** Add el. Returns el. */
    function add(el) {
      elements.push(el);
      return el;
    }

    add({
      type: 'rect', label: 'Page background', x: 0, y: 0, width: W, height: H,
      fill: colors.bg || page.background || '#ffffff', borderRadius: 0, text: '',
    });
    if (num(card.w, 1) < 0.98 || num(card.radius, 0) > 8) {
      add({
        type: 'rect', label: 'Page card', x: cx, y: cy, width: cw, height: ch,
        fill: card.fill || colors.surface || '#ffffff', borderRadius: num(card.radius, 0), text: '',
      });
    }

    (ir.sections || []).forEach(/** Update cursor from the current entry. */ function (section, index) {
      const sy = round4(num(section.bounds && section.bounds.y, 0) * H);
      const sh = Math.max(40, round4(num(section.bounds && section.bounds.h, 0.12) * H));
      const next = (ir.sections || [])[index + 1];
      const nextY = next ? round4(num(next.bounds.y, 1) * H) : sy + sh;
      const bottom = Math.max(sy + sh, nextY) - 12;
      const pad = round4(Math.max(64, cw * 0.08));
      const x0 = cx + pad;
      const innerW = Math.max(40, cw - pad * 2);
      const align = section.align || 'left';
      const ink = asHex(section.color, null) || colors.text || '#1A2433';
      const muted = colors.muted || '#6B7280';
      let cursor = sy + (section.type === 'header' ? 24 : Math.min(48, Math.round(sh * 0.18)));

      if (section.fill) {
        const top = index === 0 ? sy : Math.round((sy + (sy - 8)) / 2);
        add({
          type: 'rect', label: section.type + ' background',
          x: section.type === 'cta' ? cx + pad : cx,
          y: section.type === 'cta' ? sy : Math.max(cy, sy - 8),
          width: section.type === 'cta' ? innerW : cw,
          height: section.type === 'cta' ? Math.min(bottom - sy + 24, Math.max(sh, 160)) : Math.max(sh, bottom - sy + 8),
          fill: section.fill,
          borderRadius: section.type === 'cta' ? (radius.card || 12) : 0,
          text: '',
        });
      }

      /** Compute place x. Returns x0. */
      function placeX(width) {
        if (align === 'center') return x0 + Math.round((innerW - width) / 2);
        if (align === 'right') return Math.max(x0, x0 + innerW - width);
        return x0;
      }

      /** Push text. */
      function pushText(label, text, box) {
        add({
          type: 'text', label: label, x: box.x, y: box.y, width: box.width, height: box.height,
          text: text, fill: 'transparent', textColor: box.color || ink,
          fontSize: box.fontSize, fontWeight: box.fontWeight || 400,
          fontFamily: font, lineHeight: box.lineHeight || 1.3, textAlign: box.align || align,
        });
      }

      /** Push button. Returns bw. */
      function pushButton(node, x, y) {
        const primary = node.variant !== 'secondary';
        const bw = Math.min(Math.round(innerW * 0.38), Math.max(120, textW(node.text, 14, innerW)));
        add({
          type: 'rect', label: node.text.slice(0, 32),
          x: x, y: y, width: bw, height: 48,
          borderRadius: radius.button || 10,
          fill: node.fill || (primary ? (colors.accent || '#111827') : '#ffffff'),
          text: node.text,
          textColor: node.color || (primary ? '#ffffff' : '#111827'),
          fontSize: 14, fontWeight: 600, textAlign: 'center', verticalAlign: 'center',
          borderWidth: node.bordered || node.variant === 'secondary' ? 1 : 0,
          borderColor: '#d4d4d8',
        });
        return bw;
      }

      if (section.type === 'header') {
        const logo = section.children.find(/** Check c.type against logo. */ function (c) { return c.type === 'logo'; });
        const nav = section.children.find(/** Check c.type against navigation. */ function (c) { return c.type === 'navigation'; });
        const btns = section.children.filter(/** Check c.type against button. */ function (c) { return c.type === 'button'; });
        let right = x0 + innerW;
        btns.slice().reverse().forEach(/** Update right from btns.slice.reverse. */ function (btn) {
          const bw = Math.max(100, textW(btn.text, 13, 180) + 28);
          right -= bw;
          pushButton(btn, right, cursor);
          right -= 12;
        });
        if (logo) {
          pushText('Logo', logo.text, {
            x: x0, y: cursor + 10, width: Math.min(220, textW(logo.text, 18, 220)), height: 28,
            fontSize: 18, fontWeight: 700, color: logo.color || ink, align: 'left',
          });
        }
        if (nav && nav.items && nav.items.length) {
          const linkW = Math.min(90, Math.floor((right - x0 - 240) / nav.items.length));
          nav.items.forEach(/** Apply pushText to this entry. */ function (label, i) {
            pushText('Nav link', label, {
              x: x0 + 240 + i * Math.max(72, linkW), y: cursor + 12, width: Math.max(64, linkW - 8), height: 24,
              fontSize: 14, fontWeight: 500, color: muted, align: 'left',
            });
          });
        }
        cursor += 64;
        return;
      }

      if (section.type === 'features') {
        const grid = section.children.find(/** Check c.type against grid. */ function (c) { return c.type === 'grid'; });
        const cards = (grid && grid.cards) || [];
        const cols = clamp((grid && grid.columns) || cards.length || 4, 2, 4);
        const gap = 28;
        const colW = Math.floor((innerW - gap * (cols - 1)) / cols);
        cards.slice(0, cols).forEach(/** Apply add and pushText to this entry. */ function (cardNode, i) {
          const x = x0 + i * (colW + gap);
          add({
            type: 'image', label: 'Feature photo',
            x: x, y: cursor, width: 48, height: 48,
            fill: '#E5E7EB', borderRadius: 10, imageFit: 'cover',
          });
          if (cardNode.title) {
            pushText('Feature title', cardNode.title, {
              x: x, y: cursor + 64, width: colW, height: 28,
              fontSize: 16, fontWeight: 700, color: ink, align: 'left',
            });
          }
          if (cardNode.body) {
            const bh = textH(cardNode.body, 13, colW);
            pushText('Feature body', cardNode.body, {
              x: x, y: cursor + 96, width: colW, height: Math.min(bh, 90),
              fontSize: 13, fontWeight: 400, color: muted, align: 'left', lineHeight: 1.45,
            });
          }
        });
        return;
      }

      section.children.forEach(/** Update cursor from section.children. */ function (child) {
        if (cursor >= bottom - 20) return;
        if (child.type === 'label') {
          pushText('Label', child.text, {
            x: placeX(textW(child.text, 12, innerW)), y: cursor, width: textW(child.text, 12, innerW), height: 20,
            fontSize: 12, fontWeight: 600, color: muted, align: align,
          });
          cursor += 28;
          return;
        }
        if (child.type === 'heading') {
          const size = section.type === 'hero' ? 56 : (section.type === 'cta' ? 40 : 36);
          const width = align === 'center' ? Math.round(innerW * 0.7) : Math.round(innerW * 0.58);
          const fontSize = size;
          const height = textH(child.text, fontSize, width);
          pushText(section.type + ' heading', child.text, {
            x: placeX(width), y: cursor, width: width, height: height,
            fontSize: fontSize, fontWeight: 700, color: child.color || (section.type === 'cta' ? '#ffffff' : ink),
            align: align, lineHeight: 1.08,
          });
          cursor += height + 20;
          return;
        }
        if (child.type === 'body') {
          if (/no image|screenshot|the words are/i.test(child.text || '')) return;
          const width = align === 'center' ? Math.round(innerW * 0.5) : Math.round(innerW * 0.46);
          const height = textH(child.text, 18, width);
          pushText(section.type + ' body', child.text, {
            x: placeX(width), y: cursor, width: width, height: height,
            fontSize: 18, fontWeight: 400, color: child.color || (section.type === 'cta' ? '#E5E7EB' : muted),
            align: align, lineHeight: 1.55,
          });
          cursor += height + 24;
          return;
        }
        if (child.type === 'button') {
          const row = [];
          // collected below in a second pass — keep simple: place immediately, siblings follow
        }
        if (child.type === 'checklist') {
          const listX = x0 + Math.round(innerW * 0.52);
          (child.items || []).forEach(/** Apply add and pushText to this entry. */ function (item, i) {
            const y = cursor + i * 72;
            add({
              type: 'ellipse', label: 'Check', x: listX, y: y + 4, width: 24, height: 24,
              fill: colors.accent || '#111827', text: '',
            });
            pushText('Check title', item.title, {
              x: listX + 36, y: y, width: Math.round(innerW * 0.4), height: 24,
              fontSize: 15, fontWeight: 700, color: ink, align: 'left',
            });
            if (item.body) {
              pushText('Check body', item.body, {
                x: listX + 36, y: y + 28, width: Math.round(innerW * 0.4), height: 36,
                fontSize: 13, fontWeight: 400, color: muted, align: 'left',
              });
            }
          });
        }
      });

      const buttonRow = section.children.filter(/** Check c.type against button. */ function (c) { return c.type === 'button'; });
      if (buttonRow.length) {
        const widths = buttonRow.map(/** Compute min. */ function (btn) { return Math.min(Math.round(innerW * 0.38), Math.max(120, textW(btn.text, 14, innerW))); });
        const gap = 12;
        const total = widths.reduce(/** Combine s and w. */ function (s, w) { return s + w; }, 0) + gap * Math.max(0, buttonRow.length - 1);
        let x = placeX(total);
        buttonRow.forEach(/** Update x from buttonRow. */ function (btn, i) {
          pushButton(btn, x, Math.min(cursor, bottom - 52));
          x += widths[i] + gap;
        });
      }
    });

    const texts = elements.filter(/** Check el.type against text and select el.text. */ function (el) { return el.type === 'text' && el.text; });
    const buttons = elements.filter(/** Check el.type against rect and select el.text. */ function (el) { return el.type === 'rect' && el.text; });
    if (texts.length + buttons.length < 2) {
      return { ok: false, reason: 'The design model did not contain enough content to rebuild.' };
    }
    return {
      ok: true,
      elements: elements,
      width: W,
      height: H,
      ir: ir,
      summary: 'Rebuilt from a design model. Sections, type, and buttons are editable. Picture frames stay empty for uploads.',
      changes: [
        (ir.sections || []).length + ' sections in the design model.',
        texts.length + ' text layers.',
        buttons.length + ' buttons.',
        elements.filter(/** Check el.type against image. */ function (el) { return el.type === 'image'; }).length + ' picture frames left empty for uploads.',
      ],
    };
  }

  return {
    classifySection: classifySection,
    buildDesignIR: buildDesignIR,
    canvasFromDesignIR: canvasFromDesignIR,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.DesignIR = DesignIR;
if (typeof AIDesign !== 'undefined') {
  AIDesign.buildDesignIR = DesignIR.buildDesignIR;
  AIDesign.canvasFromDesignIR = DesignIR.canvasFromDesignIR;
  AIDesign.classifySection = DesignIR.classifySection;
}
