/* megstudio-thread.js — Text overflow threading between linked body frames */
(function (global) {
  'use strict';

  let measureEl = null;

  function getMeasureEl() {
    if (!measureEl) {
      measureEl = document.createElement('div');
      measureEl.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;white-space:pre-wrap;word-break:break-word;overflow:hidden';
      document.body.appendChild(measureEl);
    }
    return measureEl;
  }

  function blockTypography(b, doc) {
    const rb = global.MegstudioData ? MegstudioData.resolveBlockProps(b, doc || { textStyles: [] }) : b;
    return {
      fontSize: (rb.fontSize || 14) + 'px',
      fontFamily: rb.fontFamily || 'Geist, system-ui, sans-serif',
      fontWeight: rb.fontWeight || 400,
      fontStyle: rb.fontStyle || 'normal',
      lineHeight: rb.lineHeight || 1.55,
      letterSpacing: (rb.letterSpacing || 0) + 'px',
      width: b.width + 'px',
      padding: '4px',
    };
  }

  function textFits(text, b, doc) {
    const el = getMeasureEl();
    const ty = blockTypography(b, doc);
    el.style.width = ty.width;
    el.style.fontSize = ty.fontSize;
    el.style.fontFamily = ty.fontFamily;
    el.style.fontWeight = ty.fontWeight;
    el.style.fontStyle = ty.fontStyle;
    el.style.lineHeight = ty.lineHeight;
    el.style.letterSpacing = ty.letterSpacing;
    el.style.padding = ty.padding;
    el.textContent = text;
    return el.scrollHeight <= b.height;
  }

  function splitOverflow(text, b, doc) {
    if (!text || textFits(text, b, doc)) return { keep: text, overflow: '' };
    const words = text.split(/(\s+)/);
    let lo = 0;
    let hi = words.length;
    let best = 0;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const chunk = words.slice(0, mid).join('').trimEnd();
      if (chunk && textFits(chunk, b, doc)) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return {
      keep: words.slice(0, best).join('').trimEnd(),
      overflow: words.slice(best).join('').trimStart(),
    };
  }

  function nextInChain(doc, current, startPageIndex) {
    if (current.threadNext) {
      return global.MegstudioData.findBlockById(doc, current.threadNext);
    }
    return global.MegstudioData.findOrCreateNextFrame(doc, startPageIndex, current);
  }

  function flowFromBlock(doc, blockId) {
    if (!doc || !blockId || !global.MegstudioData) return false;
    const start = MegstudioData.findBlockById(doc, blockId);
    if (!start || !start.block || start.block.type !== 'body') return false;
    let current = start.block;
    let pageIndex = start.pageIndex;
    let text = current.text || '';
    let changed = false;

    while (current) {
      if (!text) {
        if (current.text) { current.text = ''; changed = true; }
        const nextRef = nextInChain(doc, current, pageIndex);
        if (!nextRef) break;
        current = nextRef.block;
        pageIndex = nextRef.pageIndex;
        text = current.text || '';
        continue;
      }
      const split = splitOverflow(text, current, doc);
      if (split.keep !== current.text) {
        current.text = split.keep;
        changed = true;
      }
      text = split.overflow;
      if (!text) break;
      const nextRef = nextInChain(doc, current, pageIndex);
      if (!nextRef) break;
      current = nextRef.block;
      pageIndex = nextRef.pageIndex;
      if (current.text !== text) {
        current.text = text;
        changed = true;
      }
      text = current.text || '';
    }
    return changed;
  }

  global.MegstudioThread = {
    flowFromBlock: flowFromBlock,
    textFits: textFits,
    getChain: function (doc, blockId) {
      return global.MegstudioData ? MegstudioData.getThreadChain(doc, blockId) : [];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
