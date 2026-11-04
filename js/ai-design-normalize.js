/**
 * ai-design-normalize.js — OCR + vision → clean design items.
 * Vision may name structure. OCR owns visible words. The canvas never gets semantic labels.
 */
const DesignNormalize = (/** Initialize the ai design normalize module in its private scope. */ function () {
  'use strict';

  const JUNK = /^(cta|button|buttons|heading|headline|title|logo|navigation|nav(\s+item)?|image|photo|picture|icon|placeholder|hero|section|footer|header|primary|secondary|label|text|link|card|feature|menu|item)(\s+(button|cta|heading|title|logo|item|link|nav|section))?$/i;
  const SHAPE = /^(an?\s+)?(rectangular\s+)?buttons?\b|^a\s+rectangle\b|rounded(\s+corners?)?$|with rounded\b/i;

  /** Compute num. Returns the value selected by the condition. */
  function num(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : (fallback == null ? null : fallback);
  }

  /** Clean visible text. Returns s. */
  function cleanVisibleText(raw) {
    let s = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    s = s.replace(/^["'“”]+|["'“”]+$/g, '').trim();
    if (/^\[unreadable\]$/i.test(s)) return '[UNREADABLE]';
    if (JUNK.test(s) || SHAPE.test(s)) return '';
    if (/^(the\s+)?words?\s+(are|is)\b|there is no image|screenshot|i (can )?see\b/i.test(s)) return '';
    const listed = s.match(/^buttons?\s*[:\-]\s*(.+)$/i);
    if (listed) return '';
    const narrated = s.match(/^(?:the\s+)?(button|heading|title|text|link|label)\s+(?:is|are|reads?|says?)\s*:?\s*(.+)$/i);
    if (narrated) {
      const rest = narrated[2].replace(/^["']|["']$/g, '').trim();
      if (JUNK.test(rest) || SHAPE.test(rest)) return '';
      return rest;
    }
    return s;
  }

  /** Check whether button label. */
  function isButtonLabel(text) {
    const s = String(text || '').trim();
    if (!s || s.length > 42 || /[.!?]$/.test(s)) return false;
    return /^(get |learn more|sign |contact|start |buy |try |book |join |download|subscribe|explore|view |see |shop|buy now)/i.test(s)
      || /^(home|about|pricing|features|products|contact)$/i.test(s) === false && s.split(/\s+/).length <= 4 && /^[A-Z]/.test(s) && !/[.]$/.test(s) && /free|more|started|now|demo|trial/i.test(s);
  }

  /** Compute role for. Returns an object containing kind, role. */
  function roleFor(text, hint) {
    const s = String(text || '');
    if (hint === 'button' || isButtonLabel(s)) return { kind: 'button', role: 'button' };
    if (hint === 'link' || (s.length <= 22 && !/[.!?]$/.test(s) && s.split(/\s+/).length <= 3)) return { kind: 'text', role: 'link' };
    if (hint === 'label' || (/^[A-Z][A-Z\s]{2,24}$/.test(s) && s.length <= 24)) return { kind: 'text', role: 'label' };
    if (hint === 'heading' || (!/[.!?]$/.test(s) && s.length >= 18 && s.length <= 96)) return { kind: 'text', role: 'heading' };
    return { kind: 'text', role: 'body' };
  }

  /** Parse ocr payload. Returns out. */
  function parseOcrPayload(raw) {
    let data = raw;
    if (typeof raw === 'string') {
      try {
        if (typeof AIDesign !== 'undefined' && AIDesign.parseScreenshotJSON) data = AIDesign.parseScreenshotJSON(raw);
        else {
          const m = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
          data = JSON.parse(m ? m[1].trim() : raw.trim());
        }
      } catch (_) {
        return parseOcrLines(raw);
      }
    }
    const list = Array.isArray(data) ? data : ((data && (data.texts || data.items || data.elements)) || []);
    const out = [];
    list.forEach(/** Update x, y, w from list. */ function (row) {
      if (!row) return;
      if (typeof row === 'string') {
        const text = cleanVisibleText(row);
        if (text) out.push({ text: text, x: null, y: null, w: null, h: null, confidence: 0.7 });
        return;
      }
      const text = cleanVisibleText(row.text || row.content || row.label || '');
      if (!text) return;
      let x = num(row.x);
      let y = num(row.y);
      let w = num(row.w != null ? row.w : row.width);
      let h = num(row.h != null ? row.h : row.height);
      const max = Math.max(x || 0, y || 0, w || 0, h || 0);
      if (max > 100) {
        if (x != null) x /= 10;
        if (y != null) y /= 10;
        if (w != null) w /= 10;
        if (h != null) h /= 10;
      }
      out.push({
        text: text,
        x: x,
        y: y,
        w: w,
        h: h,
        confidence: clamp01(num(row.confidence, 0.8)),
      });
    });
    return out;
  }

  /** Parse ocr lines. Returns out. */
  function parseOcrLines(text) {
    const out = [];
    String(text || '').split(/\r?\n/).forEach(/** Apply cleanVisibleText to this entry. */ function (line) {
      const clean = cleanVisibleText(line.replace(/^[\-*•\d.)\s]+/, ''));
      if (clean) out.push({ text: clean, x: null, y: null, w: null, h: null, confidence: 0.65 });
    });
    return out;
  }

  /** Compute clamp01. Returns the result of Math.max. */
  function clamp01(n) {
    if (n == null || !Number.isFinite(n)) return 0.7;
    if (n > 1) return Math.max(0, Math.min(1, n / 100));
    return Math.max(0, Math.min(1, n));
  }

  /** Compute score match. */
  function scoreMatch(a, b) {
    const left = String(a || '').toLowerCase();
    const right = String(b || '').toLowerCase();
    if (!left || !right) return 0;
    if (left === right) return 1;
    if (left.indexOf(right) >= 0 || right.indexOf(left) >= 0) return 0.85;
    const aw = left.split(/\s+/);
    const bw = right.split(/\s+/);
    let hit = 0;
    aw.forEach(/** Update hit from aw. */ function (w) { if (bw.indexOf(w) >= 0) hit += 1; });
    return hit / Math.max(aw.length, bw.length);
  }

  /** Compute nearest ocr. Returns the value selected by the condition. */
  function nearestOcr(ocr, item, used) {
    let best = null;
    let bestScore = 0;
    (ocr || []).forEach(/** Update score, bestScore, best from the current entry. */ function (row, index) {
      if (used[index]) return;
      if (row.confidence < 0.35) return;
      let score = scoreMatch(item && item.text, row.text);
      if (item && item.y != null && row.y != null) {
        const dy = Math.abs(item.y - row.y);
        score += Math.max(0, 0.25 - dy / 200);
      }
      if (score > bestScore) {
        bestScore = score;
        best = { row: row, index: index, score: score };
      }
    });
    return bestScore >= 0.45 ? best : null;
  }

  /** Compute expand button line. Returns a derived array. */
  function expandButtonLine(text) {
    const m = String(text || '').match(/^buttons?\s*[:\-]\s*(.+)$/i);
    if (!m) return null;
    return m[1].split(/\s*(?:,|\/|\band\b)\s*/i).map(/** Clean visible text. */ function (part) {
      return cleanVisibleText(part);
    }).filter(Boolean);
  }

  /** Vision items + OCR rows → design items with exact visible text. */
  function normalizeItems(visionItems, ocrRows) {
    const ocr = Array.isArray(ocrRows) ? ocrRows.slice() : [];
    const used = {};
    const out = [];

    /** Push text. */
    function pushText(text, hint, meta) {
      const clean = cleanVisibleText(text);
      if (!clean) return;
      if (clean === '[UNREADABLE]') {
        out.push({ kind: hint === 'button' ? 'button' : 'text', role: hint === 'button' ? 'button' : 'heading', text: clean, label: clean, confidence: 0.2 });
        return;
      }
      const buttons = expandButtonLine(text);
      if (buttons) {
        buttons.forEach(/** Collect this entry in out. */ function (label) {
          out.push({ kind: 'button', role: 'button', text: label, label: label, confidence: 0.9 });
        });
        return;
      }
      const role = roleFor(clean, hint);
      out.push(Object.assign({
        kind: role.kind,
        role: role.role,
        text: clean,
        label: clean,
        confidence: meta && meta.confidence != null ? meta.confidence : 0.8,
      }, meta || {}));
    }

    (Array.isArray(visionItems) ? visionItems : []).forEach(/** Update used from the current entry. */ function (item) {
      if (!item || item.kind === 'image') return;
      const expanded = expandButtonLine(item.text);
      if (expanded) {
        expanded.forEach(/** Apply pushText to this entry. */ function (label) { pushText(label, 'button'); });
        return;
      }
      const junk = !cleanVisibleText(item.text) || JUNK.test(String(item.text || '').trim()) || SHAPE.test(String(item.text || '').trim());
      if (junk) {
        const hit = nearestOcr(ocr, item, used);
        if (hit) {
          used[hit.index] = 1;
          pushText(hit.row.text, item.kind === 'button' ? 'button' : (item.role || ''), {
            x: hit.row.x, y: hit.row.y, w: hit.row.w, h: hit.row.h, confidence: hit.row.confidence,
          });
        }
        return;
      }
      const hit = nearestOcr(ocr, item, used);
      if (hit && hit.score >= 0.7) {
        used[hit.index] = 1;
        pushText(hit.row.text, item.kind === 'button' ? 'button' : item.role, {
          x: hit.row.x, y: hit.row.y, w: hit.row.w, h: hit.row.h, confidence: hit.row.confidence,
        });
      } else {
        pushText(item.text, item.kind === 'button' ? 'button' : item.role, {
          x: item.x, y: item.y, w: item.w, h: item.h, confidence: 0.75,
        });
      }
    });

    ocr.forEach(/** Apply pushText to this entry. */ function (row, index) {
      if (used[index]) return;
      if (!row || !row.text) return;
      pushText(row.text, null, { x: row.x, y: row.y, w: row.w, h: row.h, confidence: row.confidence });
    });

    return out.filter(/** Reuse item and select item.text and exclude junk.test and exclude shape.test. */ function (item) {
      return item && item.text && !JUNK.test(item.text) && !SHAPE.test(item.text);
    });
  }

  /** Place OCR rows into measured section bands by Y. */
  function assignOcrToSections(sections, ocrRows) {
    const bands = Array.isArray(sections) ? sections : [];
    const rows = Array.isArray(ocrRows) ? ocrRows : [];
    bands.forEach(/** Update section.items from bands. */ function (section) { section.items = []; });
    rows.forEach(/** Collect this entry in best.items. */ function (row) {
      if (!row || !row.text) return;
      let best = bands[0] || null;
      let bestDist = 1e9;
      const y = row.y == null ? null : (row.y <= 1 ? row.y : row.y / 100);
      if (y == null) {
        if (best) best.items.push(row);
        return;
      }
      bands.forEach(/** Update bestDist, best from bands. */ function (section) {
        const y0 = num(section.y, 0);
        const y1 = y0 + num(section.h, 0.1);
        if (y >= y0 - 0.02 && y <= y1 + 0.02) {
          const mid = (y0 + y1) / 2;
          const dist = Math.abs(mid - y);
          if (dist < bestDist) { bestDist = dist; best = section; }
        } else {
          const mid = y0 + num(section.h, 0.1) / 2;
          const dist = Math.abs(mid - y) + 0.5;
          if (dist < bestDist) { bestDist = dist; best = section; }
        }
      });
      if (best) best.items.push(row);
    });
    bands.forEach(/** Update section.items, section.slices from bands. */ function (section) {
      section.items = normalizeItems([], section.items || []);
      section.slices = [];
    });
    return bands;
  }

  return {
    cleanVisibleText: cleanVisibleText,
    parseOcrPayload: parseOcrPayload,
    normalizeItems: normalizeItems,
    assignOcrToSections: assignOcrToSections,
    isSemanticJunk: /** Check whether semantic junk. */ function (text) { return !cleanVisibleText(text); },
  };
})();

if (typeof globalThis !== 'undefined') globalThis.DesignNormalize = DesignNormalize;
if (typeof AIDesign !== 'undefined') {
  AIDesign.cleanVisibleText = DesignNormalize.cleanVisibleText;
  AIDesign.parseOcrPayload = DesignNormalize.parseOcrPayload;
  AIDesign.normalizeScreenshotItems = DesignNormalize.normalizeItems;
  AIDesign.assignOcrToSections = DesignNormalize.assignOcrToSections;
}
