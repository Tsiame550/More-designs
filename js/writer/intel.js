/**
 * writer/intel.js — Phase 4 document intelligence (preview, then apply).
 */
const WriterIntel = (/** Initialize the intel module in its private scope. */ () => {
  'use strict';

  /** Compute m. Returns the value selected by the condition. */
  function M() { return typeof WriterModel !== 'undefined' ? WriterModel : null; }

  /** Check whether text. */
  function isText(b) {
    return b && (b.type === 'paragraph' || b.type === 'heading' || b.type === 'listItem');
  }

  /** Compute plain text. Returns the result of lines.join. */
  function plainText(doc) {
    const lines = [];
    (doc.content || []).forEach(/** Apply trim and isText to this entry. */ function (b) {
      if (b.type === 'heading') lines.push((b.text || '').trim());
      else if (isText(b)) lines.push(b.text || '');
      else if (b.type === 'table') {
        (b.rows || []).forEach(/** Collect this entry in lines. */ function (row) {
          lines.push(row.map(/** Select c.text or build the formatted text. */ function (c) { return c.text || ''; }).join(' | '));
        });
      }
    });
    return lines.join('\n');
  }

  /** Compute catalog. Returns a derived array. */
  function catalog(doc) {
    return (doc.content || []).filter(isText).map(/** Build a result with id, type, level, text. */ function (b) {
      return { id: b.id, type: b.type, level: b.level || null, text: b.text || '' };
    });
  }

  /** Compute headings. Returns a derived array. */
  function headings(doc) {
    return (doc.content || []).filter(/** Check b.type against heading and trim the supplied value and exclude string.trim.to lower case against contents. */ function (b) {
      return b.type === 'heading' && String(b.text || '').trim() && String(b.text).trim().toLowerCase() !== 'contents';
    }).map(/** Build a result with id, level, text. */ function (b) {
      return { id: b.id, level: b.level || 1, text: String(b.text).trim() };
    });
  }

  /** Compute strip leading toc. Returns the result of content.slice. */
  function stripLeadingToc(content) {
    content = content || [];
    if (!content.length) return content;
    if (content[0].type !== 'heading' || String(content[0].text || '').trim().toLowerCase() !== 'contents') {
      return content;
    }
    let i = 1;
    while (i < content.length && content[i].type === 'listItem') i += 1;
    return content.slice(i);
  }

  /** Compute toc plan. Returns an object containing kind, title, summary, before, after, blocks. */
  function tocPlan(doc) {
    const m = M();
    const T = typeof WriterToc !== 'undefined' ? WriterToc : null;
    const items = T ? T.headings(doc) : headings(doc);
    const block = T ? T.tocBlock({ title: 'Contents' }) : m.tocBlock({ title: 'Contents' });
    if (T) T.refresh(block, doc);
    else block.entries = items.map(/** Build a result with headingId, level, text, anchor. */ function (it) {
      return { headingId: it.id, level: it.level, text: it.text, anchor: it.id };
    });
    return {
      kind: 'insertToc',
      title: 'Table of contents',
      summary: items.length ? (items.length + ' heading' + (items.length === 1 ? '' : 's')) : 'No headings',
      before: items.map(/** Select h.text. */ function (h) { return h.text; }).join('\n') || '(none)',
      after: (T && T.plain) ? T.plain(block) : ('Contents\n' + items.map(/** Select h.text. */ function (h) { return h.text; }).join('\n')),
      blocks: [block],
    };
  }

  /** Compute tidy text. Returns the transformed text. */
  function tidyText(s) {
    return String(s || '')
      .replace(/[ \t]+/g, ' ')
      .replace(/ +\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/ +([,.;:!?])/g, '$1')
      .replace(/^[ \t]+|[ \t]+$/g, '');
  }

  /** Compute consistency plan. Returns an object containing kind, title, summary, before, after, fixes. */
  function consistencyPlan(doc) {
    const fixes = [];
    (doc.content || []).forEach(/** Apply isText and tidyText to this entry. */ function (b) {
      if (!isText(b)) return;
      const next = tidyText(b.text);
      if (next !== (b.text || '')) {
        fixes.push({ id: b.id, from: b.text || '', to: next, reason: 'Spacing and punctuation' });
      }
    });
    return {
      kind: 'replaceTexts',
      title: 'Clean spacing',
      summary: fixes.length ? (fixes.length + ' change' + (fixes.length === 1 ? '' : 's')) : 'Already clean',
      before: fixes.map(/** Select f.from. */ function (f) { return f.from; }).join('\n') || '(no changes)',
      after: fixes.map(/** Select f.to. */ function (f) { return f.to; }).join('\n') || '(no changes)',
      fixes: fixes,
    };
  }

  /** Apply plan. Returns next. */
  function applyPlan(doc, plan, selectedIds) {
    const m = M();
    const next = m.clone(doc);
    m.ensureDoc(next);
    if (plan.kind === 'insertStart') {
      next.content = (plan.blocks || []).concat(stripLeadingToc(next.content));
      return next;
    }
    if (plan.kind === 'insertToc') {
      const rest = stripLeadingToc(next.content).filter(/** Exclude b or exclude b.type against toc. */ function (b) { return !b || b.type !== 'toc'; });
      const blocks = (plan.blocks || []).map(/** Reuse b. */ function (b) {
        if (b && b.type === 'toc' && typeof WriterToc !== 'undefined' && WriterToc.refresh) {
          return WriterToc.refresh(b, { content: rest });
        }
        return b;
      });
      next.content = blocks.concat(rest);
      return next;
    }
    if (plan.kind === 'replaceTexts') {
      const allow = selectedIds ? {} : null;
      if (selectedIds) selectedIds.forEach(/** Update allow.id from selectedIds. */ function (id) { allow[id] = true; });
      const map = {};
      (plan.fixes || []).forEach(/** Update map from the current entry. */ function (f) {
        if (allow && !allow[f.id]) return;
        map[f.id] = f.to;
      });
      next.content.forEach(/** Update b.text, b.marks from next.content. */ function (b) {
        if (map[b.id] == null) return;
        b.text = map[b.id];
        b.marks = [];
      });
      return next;
    }
    if (plan.kind === 'replaceRange') {
      const b = next.content.find(/** Match x.id to plan.block id. */ function (x) { return x.id === plan.blockId; });
      if (b && isText(b)) {
        const from = plan.from == null ? 0 : plan.from;
        const to = plan.to == null ? (b.text || '').length : plan.to;
        b.text = (b.text || '').slice(0, from) + (plan.text || '') + (b.text || '').slice(to);
        b.marks = [];
      }
      return next;
    }
    if (plan.kind === 'insertSummary') {
      const blocks = [m.headingBlock(1, plan.heading || 'Summary')];
      (plan.paragraphs || []).forEach(/** Update para.text, para.color from the current entry. */ function (p) {
        const para = m.emptyParagraph();
        para.text = p;
        para.color = '#111827';
        blocks.push(para);
      });
      blocks[0].color = '#111827';
      next.content = blocks.concat(next.content);
      return next;
    }
    if (plan.kind === 'insertBlocks') {
      const made = materializeBlocks(m, plan.blocks);
      if (!made.length) return next;
      const onlyEmpty = next.content.length === 1 && isText(next.content[0]) && !String(next.content[0].text || '').trim();
      if (onlyEmpty) {
        next.content = made;
        return next;
      }
      let after = plan.afterId;
      if (!after || !next.content.some(/** Match b.id to after. */ function (b) { return b.id === after; })) {
        after = next.content[next.content.length - 1].id;
      }
      made.forEach(/** Update after from made. */ function (b) {
        m.insertAfter(next, after, b);
        after = b.id;
      });
      return next;
    }
    return next;
  }

  /** Compute materialize blocks. Returns a derived array. */
  function materializeBlocks(m, specs) {
    return (specs || []).map(/** Reuse block. */ function (spec) {
      if (!spec) return null;
      if (spec.type === 'figure' && (spec.src || spec.url) && m.figureBlock) {
        return m.figureBlock(spec.src || spec.url, {
          alt: spec.alt || spec.caption || '',
          caption: spec.caption || spec.alt || '',
          width: spec.width || 480,
          height: spec.height || 320,
        });
      }
      const text = String(spec.text || '').trim();
      if (!text) return null;
      let block;
      if (spec.type === 'heading') block = m.headingBlock(Math.min(3, Math.max(1, Number(spec.level) || 1)), text);
      else if (spec.type === 'listItem') block = m.listItemBlock(!!spec.ordered, text);
      else {
        block = m.emptyParagraph();
        block.text = text;
      }
      block.color = '#111827';
      return block;
    }).filter(Boolean);
  }

  /** Check whether write request. Returns the result of test. */
  function isWriteRequest(prompt) {
    const s = String(prompt || '').trim();
    if (!s) return false;
    if (/^(what|why|how|when|who|where|which)\b/i.test(s) && !/\b(write|draft|compose)\b/i.test(s)) return false;
    if (/\b(write|draft|compose|rewrite)\b/i.test(s)) return true;
    if (/\b(composition|essay|article|letter|story|poem|report|speech|blog post|chapter)\b/i.test(s)) return true;
    return /^(please\s+)?(make|create|generate)\b.+\b(me|a|an)\b/i.test(s);
  }

  /** Compute continues writing. Returns the result of test. */
  function continuesWriting(prompt, doc, history) {
    if (isWriteRequest(prompt)) return true;
    const prior = (history || []).length > 1;
    const hasText = plainText(doc || {}).trim().length > 0;
    if (!prior && !hasText) return false;
    const s = String(prompt || '').trim();
    if (/^(what|why|how|when|who|where|which)\b/i.test(s)) return false;
    return /^(add|also|now|then|and|make|change|rewrite|expand|shorten|continue|fix|include|remove|update|revise|try)\b/i.test(s);
  }

  /** Check whether revision. Returns the result of test. */
  function isRevision(prompt) {
    return /^(make|change|rewrite|shorten|expand|fix|improve|update|revise|try)\b/i.test(String(prompt || '').trim());
  }

  const FONT_NAMES = [
    'tahoma', 'calibri', 'arial', 'georgia', 'verdana', 'cambria', 'garamond',
    'times new roman', 'trebuchet ms', 'comic sans ms', 'courier new', 'segoe ui',
    'aptos', 'constantia', 'candara', 'corbel', 'consolas', 'impact',
    'palatino linotype', 'century gothic',
  ];

  /** Compute known font. */
  function knownFont(raw, names) {
    const want = String(raw || '').replace(/^(?:the|a|an|my|our)\s+/i, '').replace(/[.,!?]+$/, '').trim().toLowerCase();
    if (!want || /^(to|size|it|this|that|text|page|document|bigger|smaller|larger|increase|decrease)$/i.test(want)) return null;
    const list = Array.isArray(names) && names.length ? names : FONT_NAMES;
    return list.find(/** Match string.to lower case to want. */ function (name) { return String(name).toLowerCase() === want; }) || null;
  }

  // A font name is applied only when it is a real family. "font size to 20" changes the size and leaves the family alone.
  /** Format request. Returns an object containing family, size. */
  function formatRequest(prompt, names) {
    const s = String(prompt || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    let size = null;
    const sizeMatch = s.match(/\bfont(?:\s*size)?\s*(?:to|of|:)?\s*(\d{1,2}(?:\.\d+)?)(?:\s*(?:pt|point|points))?\b/i)
      || s.match(/\b(\d{1,2}(?:\.\d+)?)\s*(?:pt|point|points)\b/i)
      || s.match(/\bfont\s*size\s*(?:to|of|:)?\s*(\d{1,2}(?:\.\d+)?)/i);
    if (sizeMatch) {
      size = Math.round(Number(sizeMatch[1]));
      if (size < 6 || size > 96) size = null;
    }
    let family = null;
    const named = s.match(/\b([A-Za-z][A-Za-z0-9.'’-]{1,32}(?:\s+[A-Za-z][A-Za-z0-9.'’-]{1,32}){0,3})\s+font\b/i);
    if (named) family = knownFont(named[1].replace(/^(?:please\s+)?(?:use|set|switch(?:\s+to)?|change(?:\s+to)?|make(?:\s+it)?|apply|in)\s+/i, ''), names);
    if (!family) {
      const directed = s.match(/\bfont(?:\s+family)?\s+(?:to|as|:)\s+([A-Za-z][A-Za-z0-9.'’-]{1,32}(?:\s+[A-Za-z][A-Za-z0-9.'’-]{1,32}){0,3})/i);
      if (directed) family = knownFont(directed[1], names);
    }
    if (!family && !size) {
      const bare = s.replace(/^(?:please\s+)?(?:use|set|switch(?:\s+to)?|change(?:\s+to)?|make(?:\s+it)?|apply|in)\s+/i, '')
        .replace(/[.?]+$/, '').trim();
      family = knownFont(bare, names);
    }
    if (!family && !size) return null;
    return { family: family, size: size };
  }

  /** Compute page request. */
  function pageRequest(prompt) {
    const s = String(prompt || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/^(?:please\s+)?(?:delete|remove|drop)\s+(?:the\s+)?last\s+page\b/i.test(s)) {
      return { action: 'delete', which: 'last' };
    }
    const numbered = s.match(/^(?:please\s+)?(?:delete|remove|drop)\s+page\s+(\d+)\b/i);
    if (numbered) return { action: 'delete', index: Math.max(0, Number(numbered[1]) - 1) };
    if (/^(?:please\s+)?(?:add|insert)\s+(?:a\s+)?(?:new\s+|blank\s+)?page\b/i.test(s)) return { action: 'add' };
    return null;
  }

  /** Align request. Returns an object containing align, scope. */
  function alignRequest(prompt) {
    const s = String(prompt || '').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
    if (!s || s.length > 140) return null;
    if (/\b(don't|do not|dont)\b/i.test(s)) return null;
    if (/\b(write|draft|compose|story|essay|letter about)\b/i.test(s) && !/\bjustif/i.test(s)) return null;
    if (/\b(first|last|selected|selection)\s+(paragraph|line|sentence)\b/i.test(s)) return null;
    let scope = 'all';
    if (/\b(titles?|headings?)\b/i.test(s) && !/\b(text|page|document|everything|all)\b/i.test(s)) scope = 'heading';
    let align = null;
    if (/\b(justify|justified|full[-\s]?justify)\b/i.test(s)) align = 'justify';
    else if (/\b(center|centre|centered|centred)\b/i.test(s)) align = 'center';
    else if (/\bright[-\s]?align|\balign(?:ed)?\s+right\b/i.test(s) || /^right$/i.test(s)) align = 'right';
    else if (/\bleft[-\s]?align|\balign(?:ed)?\s+left\b/i.test(s) || /^left$/i.test(s)) align = 'left';
    if (!align) return null;
    if (scope === 'all') {
      const words = s.split(/\s+/).length;
      const command = /^(?:please\s+)?(?:justify|justified|left|right|center|centre)$/i.test(s)
        || /^(?:please\s+)?(?:make|set|align|change)(?:\s+(?:it|this|them|the\s+(?:text|page|document|essay|paragraphs?)))?\s+(?:justify|justified|left(?:[-\s]?aligned)?|right(?:[-\s]?aligned)?|center(?:ed)?|centre(?:d)?)\b/i.test(s)
        || /\b(?:justify|justified)\s+(?:the\s+)?(?:text|page|document|essay|paragraphs?)\b/i.test(s)
        || words <= 6;
      if (!command) return null;
    }
    return { align: align, scope: scope };
  }

  /** Mark request. Returns an object containing op, mark, on. */
  function markRequest(prompt) {
    const s = String(prompt || '').replace(/\s+/g, ' ').trim();
    if (!s || s.length > 80 || /\b(write|draft|story|essay)\b/i.test(s)) return null;
    let mark = null;
    if (/\bunderline\b/i.test(s)) mark = 'underline';
    else if (/\bitalics?\b/i.test(s)) mark = 'italic';
    else if (/\bbold\b/i.test(s)) mark = 'bold';
    if (!mark) return null;
    return { op: 'mark', mark: mark, on: !/\b(remove|clear|undo|not)\b/i.test(s) };
  }

  /** Compute image request. Returns an object containing op, query, alt. */
  function imageRequest(prompt) {
    const s = String(prompt || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    const urlHit = s.match(/\b(https?:\/\/\S+\.(?:png|jpe?g|gif|webp|svg)(?:\?\S*)?)/i)
      || s.match(/\b(data:image\/[a-zA-Z+]+;base64,[A-Za-z0-9+/=]+)/);
    if (urlHit && /\b(image|photo|picture|figure|illustration|insert|add|paste|put)\b/i.test(s)) {
      return { op: 'image', src: urlHit[1], alt: '' };
    }
    const ask = s.match(/^(?:please\s+)?(?:insert|add|paste|put|place|include)\s+(?:an?\s+)?(?:image|photo|picture|figure|illustration)\s+(?:of|showing|with|for|:)?\s*(.+)$/i)
      || s.match(/^(?:please\s+)?(?:find|get|use)\s+(?:an?\s+)?(?:image|photo|picture)\s+(?:of|for|:)?\s*(.+)$/i)
      || s.match(/^(?:please\s+)?(?:image|photo|picture)\s+(?:of|:)\s*(.+)$/i);
    if (!ask) return null;
    const subject = String(ask[1] || '').replace(/[.,!?]+$/, '').trim();
    if (!subject || subject.length < 2) return null;
    return { op: 'image', query: subject, alt: subject };
  }

  /** Compute command request. */
  function commandRequest(prompt, names) {
    const page = pageRequest(prompt);
    if (page) return { op: 'page', action: page.action, which: page.which, index: page.index };
    const image = imageRequest(prompt);
    if (image) return image;
    const align = alignRequest(prompt);
    if (align) return { op: 'align', align: align.align, scope: align.scope || 'all' };
    const format = formatRequest(prompt, names);
    if (format && (format.family || format.size)) return { op: 'format', family: format.family, size: format.size };
    const mark = markRequest(prompt);
    if (mark) return mark;
    const clear = String(prompt || '').match(/^(?:please\s+)?(?:delete|remove|clear|erase)\s+(?:all\s+)?(?:the\s+)?text\s+on\s+page\s+(\d+)\b/i);
    if (clear) return { op: 'clear', index: Math.max(0, Number(clear[1]) - 1) };
    return null;
  }

  /** Apply align. Returns next. */
  function applyAlign(doc, align, scope, blockIds) {
    const next = JSON.parse(JSON.stringify(doc || {}));
    const value = align === 'center' || align === 'right' || align === 'justify' ? align : 'left';
    const allow = Array.isArray(blockIds) && blockIds.length
      ? blockIds.reduce(/** Reuse m. */ function (m, id) { m[id] = true; return m; }, {})
      : null;
    (next.content || []).forEach(/** Update block.align from the current entry. */ function (block) {
      if (!block || typeof block.text !== 'string') return;
      if (allow && !allow[block.id]) return;
      if (scope === 'heading' && block.type !== 'heading') return;
      if (scope === 'body' && block.type === 'heading') return;
      block.align = value;
    });
    return next;
  }

  /** Resolve image. Performs a network request and writes the HTTP response. */
  async function resolveImage(cmd) {
    cmd = cmd || {};
    if (cmd.src && /^(https?:|data:)/i.test(cmd.src)) {
      return { src: cmd.src, alt: cmd.alt || '' };
    }
    const q = String(cmd.query || cmd.alt || '').replace(/[^\w\s-]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 5).join(' ');
    if (!q) return null;
    try {
      const url = apiBase() + '/media/items?category=photos&limit=8&q=' + encodeURIComponent(q);
      const res = await fetch(url, { credentials: 'include' });
      const data = await res.json().catch(/** Handle a rejected resolve image operation. */ function () { return {}; });
      const item = (data.items || []).find(/** Reuse it and select it.src. */ function (it) { return it && it.src; });
      if (!item) return null;
      const src = /^(https?:|data:)/.test(item.src) ? item.src : (apiBase() + item.src);
      return { src: src, alt: cmd.alt || item.title || q };
    } catch (_) {
      return null;
    }
  }

  /** Normalize action. Returns an object containing op, text. */
  function normalizeAction(raw, prompt, names) {
    const local = commandRequest(prompt, names);
    if (local) return local;
    raw = raw && typeof raw === 'object' ? raw : {};
    const op = String(raw.op || '').toLowerCase();
    if (op === 'align' && /^(left|center|right|justify)$/.test(String(raw.align || ''))) {
      return { op: 'align', align: raw.align, scope: raw.scope === 'heading' || raw.scope === 'body' ? raw.scope : 'all' };
    }
    if (op === 'format') {
      const family = knownFont(raw.family, names);
      const size = raw.size == null ? null : Math.round(Number(raw.size));
      const okSize = size && size >= 6 && size <= 96 ? size : null;
      if (family || okSize) return { op: 'format', family: family, size: okSize };
    }
    if (op === 'page') {
      const page = String(raw.page || '');
      if (page === 'delete-last') return { op: 'page', action: 'delete', which: 'last' };
      if (page === 'add') return { op: 'page', action: 'add' };
      if (page === 'clear') return { op: 'clear', index: Math.max(0, Number(raw.pageIndex || 1) - 1) };
    }
    if (op === 'mark' && /^(bold|italic|underline)$/.test(String(raw.mark || ''))) {
      return { op: 'mark', mark: raw.mark, on: raw.on !== false };
    }
    if (op === 'write') return { op: 'write' };
    if (op === 'image') {
      const src = String(raw.src || raw.url || '').trim();
      const query = String(raw.query || raw.alt || raw.text || '').trim();
      if (src || query) return { op: 'image', src: src || null, query: query || null, alt: query || '' };
    }
    const text = String(raw.text || '').trim();
    if (/\b(now justified|i(?:'ve| have) (?:set|justified|deleted|changed)|the text is now)\b/i.test(text)) {
      return { op: 'answer', text: 'That request did not change the page. Try justify, a font name, a point size, or a page command.' };
    }
    return { op: 'answer', text: text };
  }

  /** Compute plan follow up. Returns the result of normalizeAction. */
  async function planFollowUp(prompt, history, info) {
    info = info || {};
    const local = commandRequest(prompt, info.names);
    if (local) return local;
    const raw = await ask(
      'You control a word processor. Return ONLY JSON, no prose. ' +
      '{"op":"align"|"format"|"page"|"mark"|"image"|"write"|"answer","align":null,"family":null,"size":null,"page":null,"pageIndex":null,"mark":null,"on":true,"query":null,"src":null,"text":null}. ' +
      'align is left, center, right, or justify. format sets a real font family and or a point size; family is null when the user only asked for a size. ' +
      'page is delete-last, add, or clear, and pageIndex is 1-based for clear. mark is bold, italic, or underline. ' +
      'image inserts a photo: put a short search query in query (or an https image URL in src). ' +
      'write means they want new or revised sentences. answer is only for a question, with the reply in text. Never claim the document changed.',
      'Pages in the document: ' + (info.pages || 1) + '\nRequest: ' + String(prompt || ''),
      400,
      history
    );
    let parsed = null;
    try { parsed = extractJSON(raw); } catch (_) { parsed = { op: 'answer', text: raw }; }
    return normalizeAction(parsed, prompt, info.names);
  }

  /** Apply format. Returns next. */
  function applyFormat(doc, format, blockIds) {
    format = format || {};
    const next = JSON.parse(JSON.stringify(doc || {}));
    const allow = Array.isArray(blockIds) && blockIds.length
      ? blockIds.reduce(/** Reuse m. */ function (m, id) { m[id] = true; return m; }, {})
      : null;
    // Only restyle document defaults when editing the whole page.
    if (!allow) {
      (next.styles || []).forEach(/** Update st.fontFamily, st.fontSize from the current entry. */ function (st) {
        if (!st) return;
        if (format.family) st.fontFamily = format.family;
        if (format.size) st.fontSize = format.size;
      });
    }
    (next.content || []).forEach(/** Update block.fontFamily, block.fontSize from the current entry. */ function (block) {
      if (!block || typeof block.text !== 'string') return;
      if (allow && !allow[block.id]) return;
      if (format.family) block.fontFamily = format.family;
      if (format.size) block.fontSize = format.size;
    });
    return next;
  }

  /** Compute blocks from draft. Returns a derived array. */
  function blocksFromDraft(raw) {
    let text = String(raw || '').replace(/\r\n/g, '\n').trim();
    text = text.replace(/^```[a-z]*\n?/i, '').replace(/\n```$/, '').trim();
    if (!text) return [];
    if (text.charAt(0) === '{' || text.charAt(0) === '[') {
      try {
        const parsed = extractJSON(text);
        const arr = Array.isArray(parsed) ? parsed : (parsed.blocks || parsed.paragraphs || []);
        if (Array.isArray(arr) && arr.length) {
          if (typeof arr[0] === 'string') {
            return arr.filter(Boolean).map(/** Build a result with type, text. */ function (p) { return { type: 'paragraph', text: String(p).trim() }; })
              .filter(/** Select b.text. */ function (b) { return b.text; });
          }
          const mapped = arr.map(/** Build a result with type, level, ordered, text. */ function (item) {
            if (!item) return null;
            if ((item.type === 'figure' || item.type === 'image') && (item.src || item.url)) {
              return {
                type: 'figure',
                src: item.src || item.url,
                alt: item.alt || item.caption || '',
                caption: item.caption || item.alt || '',
              };
            }
            if (!String(item.text || '').trim()) return null;
            return {
              type: item.type === 'heading' || item.type === 'listItem' ? item.type : 'paragraph',
              level: item.level || 1,
              ordered: !!item.ordered,
              text: String(item.text).trim(),
            };
          }).filter(Boolean);
          if (mapped.length) return mapped;
        }
      } catch (_) {}
    }
    const blocks = [];
    text.split(/\n{2,}/).forEach(/** Visit each entry while preparing blocks from draft. */ function (chunk) {
      const lines = chunk.split('\n').map(/** Replace the supplied value. */ function (line) { return line.replace(/\s+$/, ''); }).filter(/** Trim the supplied value. */ function (line) {
        return line.trim();
      });
      if (!lines.length) return;
      lines.forEach(/** Apply exec and test to this entry. */ function (line) {
        const t = line.trim();
        const mdImg = /^!\[([^\]]*)\]\((https?:[^)\s]+|data:image\/[^)\s]+)\)/.exec(t);
        if (mdImg) {
          blocks.push({ type: 'figure', src: mdImg[2], alt: mdImg[1] || '', caption: mdImg[1] || '' });
          return;
        }
        const heading = /^(#{1,3})\s+(.+)$/.exec(t);
        if (heading) {
          blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
          return;
        }
        if (/^[-*•]\s+/.test(t)) {
          blocks.push({ type: 'listItem', ordered: false, text: t.replace(/^[-*•]\s+/, '').trim() });
          return;
        }
        if (/^\d+[.)]\s+/.test(t)) {
          blocks.push({ type: 'listItem', ordered: true, text: t.replace(/^\d+[.)]\s+/, '').trim() });
          return;
        }
        blocks.push({ type: 'paragraph', text: t });
      });
    });
    return blocks.filter(/** Select b.text or select b.src. */ function (b) { return b.text || b.src; });
  }

  /** Compute compose plan. Returns an object containing kind, title, summary, blocks. */
  async function composePlan(doc, prompt, history) {
    const context = plainText(doc).trim().slice(0, 4000);
    const earlier = (history || []).slice(0, -1).map(/** Complete slice.map; run String. */ function (m) {
      return (m.role === 'assistant' ? 'Assistant' : 'User') + ': ' + String(m.content || '').slice(0, 1500);
    }).join('\n').slice(0, 4000);
    const raw = await ask(
      'You write directly into a document. Return only the writing the user asked for. No preamble, no quotes, and no code fences. Separate paragraphs with a blank line. Start headings with # , ## , or ### . Start bullets with "- ". Start numbered items with "1. ". ' +
      'If they asked for an image or photo, include a markdown image line: ![short alt](https://placehold.co/800x500/png?text=Subject) using a clear subject in the text query — the app will replace it with a real library photo. ' +
      'Use the same language as the request. Write complete sentences a reader can see on the page. A follow-up changes the document you already wrote. Do not ignore the earlier request.',
      (earlier ? ('Conversation:\n' + earlier + '\n\n') : '') +
        (context ? ('Document so far:\n' + context + '\n\n') : '') +
        'Latest request:\n' + String(prompt || ''),
      2500
    );
    const blocks = blocksFromDraft(raw);
    if (!blocks.length) throw new Error('The model returned nothing to write.');
    return {
      kind: 'insertBlocks',
      title: 'Write',
      summary: 'Typing ' + blocks.length + ' block' + (blocks.length === 1 ? '' : 's') + ' onto the page.',
      blocks: blocks,
    };
  }

  /** Resolve the API base URL used by this module’s requests. Returns the value selected by the condition. */
  function apiBase() {
    if (typeof location === 'undefined') return 'http://localhost:3001';
    return location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      ? 'http://localhost:3001'
      : ((typeof document !== 'undefined' && document.querySelector('meta[name="more-api"]') || {}).content || 'http://localhost:3001');
  }

  /** Compute auth headers. Returns headers. */
  function authHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('more_api_token');
      if (token) headers.Authorization = 'Bearer ' + token;
    }
    return headers;
  }

  /** Compute extract json. Returns the parsed JSON value. */
  function extractJSON(text) {
    const m = String(text || '').match(/```(?:json)?\s*([\s\S]*?)```/);
    return JSON.parse(m ? m[1].trim() : String(text).trim());
  }

  /** Compute ask. Returns text. Performs a network request and writes the HTTP response. */
  async function ask(system, user, maxTokens, history) {
    if (typeof window !== 'undefined' && typeof window.moreBookAiConsent === 'function' && !await window.moreBookAiConsent()) throw new Error('AI assistance is off for this project. No manuscript was sent.');
    let messages = Array.isArray(history) && history.length
      ? history.slice(-8).map(/** Build a result with role, content. */ function (m) {
        return { role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 4000) };
      }).filter(/** Select m.content. */ function (m) { return m.content; })
      : [];
    const latest = String(user || '').trim();
    if (latest) {
      if (messages.length && messages[messages.length - 1].role === 'user') messages.pop();
      messages.push({ role: 'user', content: latest.slice(0, 8000) });
    }
    if (!messages.length) messages.push({ role: 'user', content: latest });
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, 50000) : null;
    try {
      const res = await fetch(apiBase() + '/ai/messages', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          max_tokens: maxTokens || 2048,
          system: system,
          messages: messages,
        }),
        signal: ctrl ? ctrl.signal : undefined,
      });
      const data = await res.json().catch(/** Handle a rejected ask operation. */ function () { return {}; });
      if (!res.ok) throw new Error(data.error || ('AI error ' + res.status));
      const text = String(data.text || '').trim();
      if (!text) throw new Error('The assistant returned an empty reply.');
      return text;
    } catch (err) {
      if (err && err.name === 'AbortError') throw new Error('The assistant took too long. Try again.');
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** Compute status. Returns the result of res.json.catch. Performs a network request and writes the HTTP response. */
  async function status() {
    const res = await fetch(apiBase() + '/ai/status', {
      headers: authHeaders(),
      credentials: 'include',
    });
    return res.json().catch(/** Handle a rejected status operation. */ function () { return { configured: false }; });
  }

  /** Compute rewrite plan. Returns an object containing kind, title, summary, before, after, blockId. */
  async function rewritePlan(doc, opts) {
    opts = opts || {};
    const source = String(opts.text || '').trim();
    if (!source) throw new Error('Select text, or click a paragraph, then Rewrite.');
    const mode = opts.mode || 'rewrite';
    const custom = String(opts.prompt || opts.instruction || '').trim();
    const instruction = custom
      ? ('Follow this edit request on the selected text only. Return only the replacement text.\nRequest: ' + custom)
      : mode === 'shorten'
        ? 'Shorten this writing. Keep every fact. Return only the rewritten text.'
        : mode === 'expand'
          ? 'Expand this writing slightly for clarity. Do not invent facts. Return only the rewritten text.'
          : 'Rewrite for clarity and flow. Keep names, numbers, and claims. Return only the rewritten text.';
    const out = await ask(
      'You are a careful document editor. Never invent facts, citations, dates, or numbers. Never add a title or quotes around the answer. Edit only the provided excerpt.',
      instruction + '\n\n---\n' + source,
      2048
    );
    return {
      kind: 'replaceRange',
      title: mode === 'shorten' ? 'Shorten' : mode === 'expand' ? 'Expand' : 'Rewrite',
      summary: 'Preview only. Apply writes it into the paragraph.',
      before: source,
      after: out,
      blockId: opts.blockId,
      from: opts.from,
      to: opts.to,
      text: out,
    };
  }

  /** Compute summarize plan. Returns an object containing kind, title, summary, before, after, heading. */
  async function summarizePlan(doc) {
    const source = plainText(doc).slice(0, 12000);
    if (!source.trim()) throw new Error('The document is empty.');
    const raw = await ask(
      'You summarize professional documents. Preserve facts. Do not invent sources. Return JSON only: {"heading":"Summary","paragraphs":["..."]}. Two or three short paragraphs.',
      source,
      1024
    );
    let parsed;
    try { parsed = extractJSON(raw); } catch (_) {
      parsed = { heading: 'Summary', paragraphs: [raw] };
    }
    const paras = Array.isArray(parsed.paragraphs) ? parsed.paragraphs.filter(Boolean) : [raw];
    return {
      kind: 'insertSummary',
      title: 'Summary',
      summary: 'Inserts a summary at the top. The rest of the document stays.',
      before: source.slice(0, 1200),
      after: paras.join('\n\n'),
      heading: parsed.heading || 'Summary',
      paragraphs: paras,
    };
  }

  /** Compute improve plan. Returns an object containing kind, title, summary, before, after, fixes. */
  async function improvePlan(doc) {
    const items = catalog(doc);
    if (!items.length) throw new Error('No text to improve.');
    const raw = await ask(
      'You clean professional documents. Keep facts, names, and numbers. Return JSON only: {"fixes":[{"id":"...","text":"...","reason":"..."}]}. Only include blocks you change. Do not omit meaning.',
      JSON.stringify(items).slice(0, 14000),
      4096
    );
    let parsed;
    try { parsed = extractJSON(raw); } catch (_) {
      throw new Error('The model did not return a usable edit list.');
    }
    const byId = {};
    items.forEach(/** Update byId from items. */ function (it) { byId[it.id] = it.text; });
    const fixes = (parsed.fixes || []).filter(/** Complete filter; run String. */ function (f) {
      return f && f.id && byId[f.id] != null && String(f.text || '') !== byId[f.id];
    }).map(/** Build a result with id, from, to, reason. */ function (f) {
      return { id: f.id, from: byId[f.id], to: String(f.text), reason: f.reason || 'Clarity' };
    });
    return {
      kind: 'replaceTexts',
      title: 'Improve writing',
      summary: fixes.length ? (fixes.length + ' suggested edit' + (fixes.length === 1 ? '' : 's')) : 'No edits suggested',
      before: fixes.map(/** Select f.from. */ function (f) { return f.from; }).join('\n\n') || '(no changes)',
      after: fixes.map(/** Select f.to. */ function (f) { return f.to; }).join('\n\n') || '(no changes)',
      fixes: fixes,
    };
  }

  return {
    plainText, catalog, headings, tocPlan, consistencyPlan, applyPlan,
    rewritePlan, summarizePlan, improvePlan, status, tidyText,
    isWriteRequest, continuesWriting, isRevision, blocksFromDraft, composePlan,
    ask, formatRequest, applyFormat, pageRequest,
    alignRequest, commandRequest, applyAlign, normalizeAction, planFollowUp,
    imageRequest, resolveImage, materializeBlocks,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterIntel = WriterIntel;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterIntel;
