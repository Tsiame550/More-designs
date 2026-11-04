/**
 * writer/stamp.js — SVG stamp from a design object.
 */
const WriterStamp = (/** Initialize the stamp module in its private scope. */ () => {
  'use strict';

  /** Compute defaults. Returns an object containing shape, ink, fill, innerFill, textInk, outer. */
  function defaults(d) {
    d = d || {};
    return {
      shape: d.shape || 'ring',
      ink: d.ink || '#8B1E1E',
      fill: d.fill || 'none',
      innerFill: d.innerFill || 'none',
      textInk: d.textInk || d.ink || '#8B1E1E',
      outer: d.outer || 'more',
      center: d.center || 'APPROVED',
      center2: d.center2 || '',
      sub: d.sub || '',
      bottom: d.bottom || '',
      dateText: d.dateText || '',
      serial: d.serial || '',
      weight: d.weight == null ? 4 : Number(d.weight),
      rotate: d.rotate == null ? -8 : Number(d.rotate),
      size: d.size || 180,
      rings: d.rings == null ? 2 : Number(d.rings),
      scallops: d.scallops == null ? 18 : Number(d.scallops),
      ringGap: d.ringGap == null ? 12 : Number(d.ringGap),
      corner: d.corner == null ? 16 : Number(d.corner),
      ovalRatio: d.ovalRatio == null ? 0.72 : Number(d.ovalRatio),
      bannerNotch: d.bannerNotch == null ? 10 : Number(d.bannerNotch),
      fontFamily: d.fontFamily || 'Calibri, sans-serif',
      fontWeight: d.fontWeight == null ? 800 : Number(d.fontWeight),
      italic: !!d.italic,
      uppercase: d.uppercase !== false,
      letterSpacing: d.letterSpacing == null ? 1 : Number(d.letterSpacing),
      centerSize: d.centerSize == null ? 16 : Number(d.centerSize),
      outerSize: d.outerSize == null ? 10 : Number(d.outerSize),
      subSize: d.subSize == null ? 9 : Number(d.subSize),
      opacity: d.opacity == null ? 1 : Number(d.opacity),
      dash: d.dash || 'solid',
      emblem: d.emblem || 'none',
      shadow: d.shadow || 'none',
      showOuter: d.showOuter !== false,
      showCenter: d.showCenter !== false,
      showSub: d.showSub !== false,
      showCaption: !!d.showCaption,
      invert: !!d.invert,
      arcSweep: d.arcSweep == null ? 240 : Number(d.arcSweep),
      align: d.align || 'left',
    };
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Compute case text. Returns the value selected by the condition. */
  function caseText(s, d) {
    s = String(s || '');
    return d.uppercase ? s.toUpperCase() : s;
  }

  /** Compute dash attr. */
  function dashAttr(dash) {
    if (dash === 'dashed') return ' stroke-dasharray="10 6"';
    if (dash === 'dotted') return ' stroke-dasharray="2 5"';
    if (dash === 'long') return ' stroke-dasharray="18 8"';
    return '';
  }

  /** Compute font style. */
  function fontStyle(d, size, weight) {
    const fam = String(d.fontFamily || 'Calibri, sans-serif').replace(/'/g, '');
    return 'font-family="' + esc(fam) + '" font-size="' + size +
      '" font-weight="' + (weight || d.fontWeight) + '"' +
      (d.italic ? ' font-style="italic"' : '') +
      ' letter-spacing="' + d.letterSpacing + '"';
  }

  /** Compute arc letters. Returns out. */
  function arcLetters(text, cx, cy, r, fill, fontSize, sweep, d) {
    const chars = caseText(text, d).split('');
    if (!chars.length) return '';
    const start = -sweep / 2 - 90;
    const step = chars.length === 1 ? 0 : sweep / (chars.length - 1);
    let out = '';
    chars.forEach(/** Update out from chars. */ function (ch, i) {
      const a = start + step * i;
      out += '<text x="' + cx + '" y="' + cy + '" fill="' + fill + '" ' + fontStyle(d, fontSize, 700) +
        ' text-anchor="middle" transform="rotate(' + a + ' ' + cx + ' ' + cy + ') translate(0 ' + (-r) + ')">' +
        esc(ch) + '</text>';
    });
    return out;
  }

  /** Compute poly. */
  function poly(cx, cy, r, n, rot) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = rot + (Math.PI * 2 * i) / n;
      pts.push((cx + Math.cos(a) * r).toFixed(2) + ',' + (cy + Math.sin(a) * r).toFixed(2));
    }
    return 'M' + pts.join(' L') + ' Z';
  }

  /** Compute star path. */
  function starPath(cx, cy, r, n) {
    const pts = [];
    const inner = r * 0.52;
    for (let i = 0; i < n * 2; i++) {
      const rad = i % 2 === 0 ? r : inner;
      const a = -Math.PI / 2 + (Math.PI * i) / n;
      pts.push((cx + Math.cos(a) * rad).toFixed(2) + ',' + (cy + Math.sin(a) * rad).toFixed(2));
    }
    return 'M' + pts.join(' L') + ' Z';
  }

  /** Compute scallop path. */
  function scallopPath(cx, cy, r, n) {
    const pts = [];
    const inner = r - 7;
    for (let i = 0; i < n; i++) {
      const a0 = (Math.PI * 2 * i) / n - Math.PI / 2;
      const a1 = (Math.PI * 2 * (i + 0.5)) / n - Math.PI / 2;
      pts.push((i ? 'L' : 'M') + (cx + Math.cos(a0) * r) + ',' + (cy + Math.sin(a0) * r));
      pts.push('L' + (cx + Math.cos(a1) * inner) + ',' + (cy + Math.sin(a1) * inner));
    }
    return pts.join(' ') + ' Z';
  }

  /** Compute shield path. */
  function shieldPath(cx, cy) {
    return 'M' + cx + ' 18 L182 42 L176 118 Q' + cx + ' 186 24 118 L18 42 Z';
  }

  /** Compute wax path. */
  function waxPath() {
    return 'M100 22 C148 22 178 52 178 92 C178 128 150 148 128 158 L118 186 L100 168 L82 186 L72 158 C50 148 22 128 22 92 C22 52 52 22 100 22 Z';
  }

  /** Compute ribbon path. */
  function ribbonPath(notch) {
    const n = Math.max(4, Number(notch) || 10);
    return 'M18 78 L182 78 L' + (182 - n) + ' 100 L182 122 L18 122 L' + (18 + n) + ' 100 Z';
  }

  /** Compute triangle path. */
  function trianglePath() {
    return 'M100 22 L186 176 L14 176 Z';
  }

  /** Compute emblem svg. */
  function emblemSvg(kind, cx, cy, ink, size) {
    const s = size || 14;
    if (kind === 'star') {
      return '<path d="' + starPath(cx, cy, s, 5) + '" fill="' + ink + '"/>';
    }
    if (kind === 'check') {
      return '<path d="M' + (cx - 10) + ' ' + cy + ' L' + (cx - 2) + ' ' + (cy + 8) + ' L' + (cx + 12) + ' ' + (cy - 8) +
        '" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    if (kind === 'x') {
      return '<path d="M' + (cx - 8) + ' ' + (cy - 8) + ' L' + (cx + 8) + ' ' + (cy + 8) + ' M' + (cx + 8) + ' ' + (cy - 8) +
        ' L' + (cx - 8) + ' ' + (cy + 8) + '" fill="none" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>';
    }
    if (kind === 'dot') {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (s * 0.35) + '" fill="' + ink + '"/>';
    }
    if (kind === 'laurel') {
      return '<path d="M' + (cx - 28) + ' ' + (cy + 6) + ' C' + (cx - 24) + ' ' + (cy - 18) + ' ' + (cx - 8) + ' ' + (cy - 22) +
        ' ' + cx + ' ' + (cy - 8) + ' C' + (cx + 8) + ' ' + (cy - 22) + ' ' + (cx + 24) + ' ' + (cy - 18) + ' ' + (cx + 28) + ' ' + (cy + 6) +
        '" fill="none" stroke="' + ink + '" stroke-width="1.6"/>';
    }
    if (kind === 'crest') {
      return '<path d="M' + cx + ' ' + (cy - 10) + ' L' + (cx + 10) + ' ' + (cy - 4) + ' L' + (cx + 8) + ' ' + (cy + 10) +
        ' L' + cx + ' ' + (cy + 14) + ' L' + (cx - 8) + ' ' + (cy + 10) + ' L' + (cx - 10) + ' ' + (cy - 4) + ' Z" fill="none" stroke="' + ink + '" stroke-width="1.5"/>';
    }
    return '';
  }

  /** Compute shadow filter. */
  function shadowFilter(kind) {
    if (kind === 'soft') {
      return '<filter id="stsh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".28"/></filter>';
    }
    if (kind === 'hard') {
      return '<filter id="stsh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="2" dy="3" stdDeviation="0" flood-opacity=".45"/></filter>';
    }
    return '';
  }

  /** Convert to svg. Returns svg. */
  function toSvg(design) {
    const d = defaults(design);
    const s = 200;
    const cx = 100;
    const cy = 100;
    const ink = d.ink;
    const textInk = d.textInk || ink;
    const fill = d.fill === 'none' || !d.fill ? 'none' : d.fill;
    const innerFill = d.innerFill === 'none' || !d.innerFill ? 'none' : d.innerFill;
    const w = Math.max(1, d.weight);
    const gap = Math.max(6, d.ringGap);
    const dash = dashAttr(d.dash);
    const stroke = ' fill="' + fill + '" stroke="' + ink + '" stroke-width="' + w + '"' + dash;
    const innerStroke = ' fill="' + innerFill + '" stroke="' + ink + '" stroke-width="' + Math.max(1, w - 1) + '"' + dash;
    let body = '';
    const rings = Math.max(1, Math.min(4, d.rings));
    const shape = d.shape;

    if (shape === 'square' || shape === 'rounded') {
      const rad = shape === 'rounded' ? d.corner : 0;
      body += '<rect x="18" y="18" width="164" height="164" rx="' + rad + '"' + stroke + '/>';
      if (rings > 1) body += '<rect x="' + (18 + gap) + '" y="' + (18 + gap) + '" width="' + (164 - gap * 2) + '" height="' + (164 - gap * 2) + '" rx="' + Math.max(0, rad - 4) + '"' + innerStroke + '/>';
      if (rings > 2) body += '<rect x="' + (18 + gap * 1.7) + '" y="' + (18 + gap * 1.7) + '" width="' + (164 - gap * 3.4) + '" height="' + (164 - gap * 3.4) + '" rx="' + Math.max(0, rad - 8) + '" fill="none" stroke="' + ink + '" stroke-width="1"' + dash + '/>';
    } else if (shape === 'oval') {
      const rx = 86;
      const ry = Math.max(36, rx * d.ovalRatio);
      body += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"' + stroke + '/>';
      if (rings > 1) body += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (rx - gap) + '" ry="' + (ry - gap * 0.7) + '"' + innerStroke + '/>';
    } else if (shape === 'banner' || shape === 'ribbon') {
      body += '<path d="' + ribbonPath(d.bannerNotch) + '"' + stroke + '/>';
    } else if (shape === 'seal') {
      body += '<path d="' + scallopPath(cx, cy, 90, d.scallops) + '"' + stroke + '/>';
      body += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (78 - gap * 0.4) + '"' + innerStroke + '/>';
    } else if (shape === 'hexagon') {
      body += '<path d="' + poly(cx, cy, 90, 6, Math.PI / 6) + '"' + stroke + '/>';
      if (rings > 1) body += '<path d="' + poly(cx, cy, 90 - gap, 6, Math.PI / 6) + '"' + innerStroke + '/>';
    } else if (shape === 'octagon') {
      body += '<path d="' + poly(cx, cy, 88, 8, Math.PI / 8) + '"' + stroke + '/>';
      if (rings > 1) body += '<path d="' + poly(cx, cy, 88 - gap, 8, Math.PI / 8) + '"' + innerStroke + '/>';
    } else if (shape === 'diamond') {
      body += '<path d="' + poly(cx, cy, 92, 4, 0) + '"' + stroke + '/>';
      if (rings > 1) body += '<path d="' + poly(cx, cy, 92 - gap, 4, 0) + '"' + innerStroke + '/>';
    } else if (shape === 'star') {
      body += '<path d="' + starPath(cx, cy, 92, 5) + '"' + stroke + '/>';
    } else if (shape === 'shield') {
      body += '<path d="' + shieldPath(cx, cy) + '"' + stroke + '/>';
    } else if (shape === 'wax') {
      body += '<path d="' + waxPath() + '"' + stroke + '/>';
    } else if (shape === 'triangle') {
      body += '<path d="' + trianglePath() + '"' + stroke + '/>';
    } else if (shape === 'pill') {
      body += '<rect x="18" y="58" width="164" height="84" rx="42"' + stroke + '/>';
    } else {
      body += '<circle cx="' + cx + '" cy="' + cy + '" r="88"' + stroke + '/>';
      if (rings > 1) body += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (88 - gap) + '"' + innerStroke + '/>';
      if (rings > 2) body += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (88 - gap * 1.7) + '" fill="none" stroke="' + ink + '" stroke-width="1"' + dash + '/>';
    }

    const curved = shape === 'ring' || shape === 'seal' || shape === 'wax' || shape === 'hexagon' || shape === 'octagon';
    if (d.showOuter && d.outer && curved) {
      body += arcLetters(d.outer, cx, cy, shape === 'seal' ? 74 : 82 - (rings > 1 ? 2 : 0), textInk, d.outerSize, d.arcSweep, d);
    }
    if (d.showOuter && d.bottom && curved) {
      body += arcLetters(d.bottom, cx, cy, shape === 'seal' ? 52 : 58, textInk, Math.max(7, d.outerSize - 1), Math.min(200, d.arcSweep - 20), d);
    }

    const lines = [];
    if (d.showCenter && d.center) lines.push(caseText(d.center, d).slice(0, 22));
    if (d.showCenter && d.center2) lines.push(caseText(d.center2, d).slice(0, 22));
    const lineStart = 104 - (lines.length - 1) * 10;
    if (!curved && d.showOuter && d.outer && shape !== 'banner' && shape !== 'ribbon' && shape !== 'pill') {
      body += '<text x="' + cx + '" y="' + (lineStart - 22) + '" text-anchor="middle" fill="' + textInk + '" ' + fontStyle(d, d.outerSize, 600) + '>' + esc(caseText(d.outer, d).slice(0, 28)) + '</text>';
    }
    lines.forEach(/** Update body from lines. */ function (line, i) {
      body += '<text x="' + cx + '" y="' + (lineStart + i * 18) + '" text-anchor="middle" fill="' + textInk + '" ' + fontStyle(d, d.centerSize) + '>' + esc(line) + '</text>';
    });
    if (d.showSub && d.sub) {
      body += '<text x="' + cx + '" y="132" text-anchor="middle" fill="' + textInk + '" ' + fontStyle(d, d.subSize, 600) + '>' + esc(caseText(d.sub, d).slice(0, 28)) + '</text>';
    }
    if (d.dateText) {
      body += '<text x="' + cx + '" y="148" text-anchor="middle" fill="' + textInk + '" ' + fontStyle(d, Math.max(7, d.subSize - 1), 500) + '>' + esc(d.dateText.slice(0, 24)) + '</text>';
    }
    if (d.serial) {
      body += '<text x="' + cx + '" y="162" text-anchor="middle" fill="' + textInk + '" ' + fontStyle(d, 7, 500) + '>' + esc(d.serial.slice(0, 22)) + '</text>';
    }

    const emblemY = lines.length ? lineStart - 22 : 88;
    if (d.emblem && d.emblem !== 'none') {
      body += emblemSvg(d.emblem, cx, emblemY, textInk, 12);
    }

    if (d.invert && fill !== 'none') {
      /* already using fill; invert is applied by swapping ink/fill in the studio */
    }

    const filter = d.shadow !== 'none' ? ' filter="url(#stsh)"' : '';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" width="' + d.size + '" height="' + d.size + '" opacity="' + d.opacity + '">' +
      shadowFilter(d.shadow) +
      '<g transform="rotate(' + d.rotate + ' ' + cx + ' ' + cy + ')"' + filter + '>' + body + '</g></svg>';
    return svg;
  }

  return { defaults, toSvg };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterStamp = WriterStamp;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterStamp;
