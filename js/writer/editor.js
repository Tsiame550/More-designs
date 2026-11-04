/**
 * writer/editor.js — Paginated paper UI bound to WriterModel JSON.
 */
const WriterEditor = (/** Initialize the editor module in its private scope. */ () => {
  'use strict';

  const M = /** Compute m. Returns writer model. */ () => WriterModel;
  const L = /** Compute l. Returns writer layout. */ () => WriterLayout;
  const H = /** Compute h. Returns writer history. */ () => WriterHistory;

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Compute channel lum. */
  function channelLum(input) {
    let s = String(input || '').trim().toLowerCase();
    if (s === 'white') s = '#ffffff';
    if (s === 'black') s = '#000000';
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
    if (!hex) return null;
    let h = hex[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  /** Keep ink visible when a color mark matches the page. */
  function readableInk(color, background) {
    const bg = channelLum(background == null || background === '' ? '#ffffff' : background);
    const ink = color ? channelLum(color) : null;
    if (bg != null && bg > 0.82 && ink != null && ink > 0.82) return '#111827';
    if (bg != null && bg < 0.18 && ink != null && ink < 0.18) return '#F9FAFB';
    if (String(color || '').trim().toLowerCase() === 'transparent') return '#111827';
    return color || '';
  }

  /** Render inline. */
  function renderInline(text, marks) {
    text = text || '';
    marks = marks || [];
    /** Insert ghosts at. Returns out. */
    function insertGhostsAt(pos) {
      let out = '';
      marks.forEach(/** Update out from marks. */ function (m) {
        if (m.type === 'tcInsert' && m.from === pos && m.ghost) {
          out += '<ins class="w-tc-ins" data-sug="' + escapeHtml(m.suggestionId || '') + '">' +
            escapeHtml(m.ghost) + '</ins>';
        }
      });
      return out;
    }
    if (!text.length) {
      return insertGhostsAt(0) || '<br>';
    }
    const pts = { 0: 1 };
    pts[text.length] = 1;
    marks.forEach(/** Update pts from marks. */ function (m) {
      if (m.from >= 0 && m.from <= text.length) pts[m.from] = 1;
      if (m.to >= 0 && m.to <= text.length) pts[m.to] = 1;
    });
    const uniq = Object.keys(pts).map(Number).sort(/** Compare a with b. */ function (a, b) { return a - b; });
    let html = '';
    for (let i = 0; i < uniq.length - 1; i++) {
      const a = uniq[i];
      const b = uniq[i + 1];
      html += insertGhostsAt(a);
      if (b <= a) continue;
      let inner = escapeHtml(text.slice(a, b)).replace(/\n/g, '<br>');
      const active = marks.filter(/** Complete marks.filter. */ function (m) { return m.from <= a && m.to >= b; });
      active.forEach(/** Update inner from active. */ function (m) {
        if (m.type === 'bold') inner = '<strong>' + inner + '</strong>';
        else if (m.type === 'italic') inner = '<em>' + inner + '</em>';
        else if (m.type === 'underline') inner = '<u>' + inner + '</u>';
        else if (m.type === 'strike') inner = '<s class="w-strike">' + inner + '</s>';
        else if (m.type === 'sub') inner = '<sub>' + inner + '</sub>';
        else if (m.type === 'sup') inner = '<sup>' + inner + '</sup>';
        else if (m.type === 'highlight') inner = '<mark class="w-hl">' + inner + '</mark>';
        else if (m.type === 'code') inner = '<code class="w-code">' + inner + '</code>';
        else if (m.type === 'color') inner = '<span class="w-color" style="color:' + escapeHtml(m.color || '#000000') + '">' + inner + '</span>';
        else if (m.type === 'link') inner = '<a href="' + escapeHtml(m.href || '#') + '">' + inner + '</a>';
        else if (m.type === 'citation') {
          inner = '<span class="w-cite" data-source="' + escapeHtml(m.sourceId || '') + '">' + inner + '</span>';
        }
        else if (m.type === 'footnote') {
          inner = '<sup class="w-fn" data-note="' + escapeHtml(m.noteId || '') + '"><a href="#fn-' +
            escapeHtml(m.noteId || '') + '">' + inner + '</a></sup>';
        }
        else if (m.type === 'xref') {
          inner = '<a class="w-xref" data-target="' + escapeHtml(m.targetId || '') + '" data-kind="' +
            escapeHtml(m.kind || '') + '" href="#">' + inner + '</a>';
        }
        else if (m.type === 'findHit') {
          inner = '<mark class="w-find-hit">' + inner + '</mark>';
        }
        else if (m.type === 'proofHit') {
          inner = '<mark class="w-proof-hit" title="' + escapeHtml(m.message || 'Proof') + '">' + inner + '</mark>';
        }
        else if (m.type === 'cmtRange') {
          inner = '<mark class="w-cmt-range" data-cmt="' + escapeHtml(m.commentId || '') + '">' + inner + '</mark>';
        }
        else if (m.type === 'tcDelete') {
          inner = '<del class="w-tc-del" data-sug="' + escapeHtml(m.suggestionId || '') + '">' + inner + '</del>';
        }
      });
      html += inner;
    }
    html += insertGhostsAt(text.length);
    return html || '<br>';
  }

  /** Parse editable. Returns an object containing text, marks. */
  function parseEditable(el) {
    let text = '';
    const marks = [];
    /** Walk node and flags. */
    function walk(node, flags) {
      if (!node) return;
      if (node.nodeType === 3) {
        const start = text.length;
        text += node.nodeValue.replace(/\u00a0/g, ' ');
        const end = text.length;
        if (end > start) {
          if (flags.bold) marks.push({ type: 'bold', from: start, to: end });
          if (flags.italic) marks.push({ type: 'italic', from: start, to: end });
          if (flags.underline) marks.push({ type: 'underline', from: start, to: end });
          if (flags.strike) marks.push({ type: 'strike', from: start, to: end });
          if (flags.sub) marks.push({ type: 'sub', from: start, to: end });
          if (flags.sup) marks.push({ type: 'sup', from: start, to: end });
          if (flags.highlight) marks.push({ type: 'highlight', from: start, to: end });
          if (flags.code) marks.push({ type: 'code', from: start, to: end });
          if (flags.color) marks.push({ type: 'color', from: start, to: end, color: flags.color });
          if (flags.href) marks.push({ type: 'link', from: start, to: end, href: flags.href });
          if (flags.sourceId) marks.push({ type: 'citation', from: start, to: end, sourceId: flags.sourceId });
          if (flags.noteId) marks.push({ type: 'footnote', from: start, to: end, noteId: flags.noteId });
          if (flags.targetId) marks.push({ type: 'xref', from: start, to: end, targetId: flags.targetId, kind: flags.kind || '' });
        }
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.tagName === 'BR') {
        text += '\n';
        return;
      }
      const tag = node.tagName.toLowerCase();
      const citeId = node.classList && node.classList.contains('w-cite')
        ? (node.getAttribute('data-source') || '')
        : '';
      const fnEl = (node.classList && node.classList.contains('w-fn'))
        ? node
        : (node.querySelector && node.querySelector('.w-fn'));
      const xrefEl = (node.classList && node.classList.contains('w-xref'))
        ? node
        : null;
      const next = {
        bold: flags.bold || tag === 'strong' || tag === 'b',
        italic: flags.italic || tag === 'em' || tag === 'i',
        underline: flags.underline || tag === 'u',
        strike: flags.strike || tag === 's' || (node.classList && node.classList.contains('w-strike')),
        sub: flags.sub || tag === 'sub',
        sup: flags.sup || tag === 'sup',
        highlight: flags.highlight || (node.classList && node.classList.contains('w-hl')),
        code: flags.code || tag === 'code',
        color: flags.color || (node.classList && node.classList.contains('w-color') ? (node.style && node.style.color) : '') || '',
        href: flags.href || (tag === 'a' && !xrefEl ? (node.getAttribute('href') || '') : ''),
        sourceId: flags.sourceId || citeId,
        noteId: flags.noteId || (fnEl ? (fnEl.getAttribute('data-note') || '') : ''),
        targetId: flags.targetId || (xrefEl ? (xrefEl.getAttribute('data-target') || '') : ''),
        kind: flags.kind || (xrefEl ? (xrefEl.getAttribute('data-kind') || '') : ''),
      };
      Array.prototype.forEach.call(node.childNodes, /** Complete Array.prototype.forEach.call; run walk. */ function (c) { walk(c, next); });
    }
    walk(el, {});
    text = text.replace(/\n$/, '');
    return { text: text, marks: M().normalizeMarks(marks) };
  }

  /** Compute style class. */
  function styleClass(block) {
    if (block.type === 'heading') return 'w-h w-h' + (block.level || 1);
    if (block.type === 'listItem') return 'w-li' + (block.ordered ? ' w-ol' : ' w-ul');
    return 'w-p';
  }

  /** Create host and opts. Returns an object containing setDoc, switchDocument, clearDocumentHistories, getFocusId, getDoc, replaceDocument. */
  function create(host, opts) {
    opts = opts || {};
    const state = {
      doc: null,
      hist: H().create(),
      focusId: null,
      host: host,
      onChange: opts.onChange || /** Use an empty fallback when this callback has no work. */ function () {},
      onEdit: opts.onEdit || /** Use an empty fallback when this callback has no work. */ function () {},
      onRender: opts.onRender || /** Use an empty fallback when this callback has no work. */ function () {},
      onSlash: opts.onSlash || /** Use an empty fallback when this callback has no work. */ function () {},
      onTrash: opts.onTrash || /** Use an empty fallback when this callback has no work. */ function () {},
      getComments: opts.getComments || /** Build a result tuple. */ function () { return []; },
      zoom: 0.75,
      findHit: null,
      proofHits: [],
      docSelected: false,
      typeToken: 0,
    };

    /** Compute by id. Returns the result of find. */
    function byId(id) {
      return (state.doc.content || []).find(/** Match b.id to id. */ function (b) { return b.id === id; });
    }

    /** Commit coalesce key. */
    function commit(coalesceKey) {
      state.onChange(state.doc, { coalesceKey: coalesceKey });
    }

    /** Push hist. */
    function pushHist(key) {
      H().push(state.hist, state.doc, key);
    }

    /** Render pages. */
    function renderPages(opts) {
      opts = opts || {};
      if (!state.doc) return;
      if (typeof WriterLayout !== 'undefined' && WriterLayout.applyPrintGeometry) {
        try { WriterLayout.applyPrintGeometry(state.doc); } catch (_) {}
      }
      // Pagination compares block IDs, so edits that keep those IDs still need repainting.
      const signatures = {}, changed = new Set(opts.changedIds || []);
      (state.doc.content || []).forEach(/** Update signatures from the current entry. */ function (block) {
        signatures[block.id] = JSON.stringify(block);
        if (!state.renderedSignatures || state.renderedSignatures[block.id] !== signatures[block.id]) {
          changed.add(block.id);
          if (state.measuredHeights) delete state.measuredHeights[block.id];
        }
      });
      state.renderedSignatures = signatures;
      const changedIds = Array.from(changed);
      const layout = L().paginate(state.doc, { heights: state.measuredHeights || null });
      const setup = state.doc.pageSetup;
      const m = setup.margins || { top: 96, right: 96, bottom: 96, left: 96 };
      const map = {};
      (state.doc.content || []).forEach(/** Update map from the current entry. */ function (b) { map[b.id] = b; });

      const stage = host.querySelector('[data-writer-pages]');
      if (!stage) return;
      const savedScroll = stage.scrollTop || 0;
      const focused = document.activeElement;
      const keepId = focused && focused.getAttribute && focused.getAttribute('data-block');
      const keepOff = keepId && typeof window.getSelection === 'function'
        ? (/** Initialize the local renderPages subtask immediately. */ function () {
          try {
            const sel = window.getSelection();
            if (!sel || !sel.rangeCount) return 0;
            const r = sel.getRangeAt(0);
            if (!focused.contains(r.startContainer)) return 0;
            const pre = r.cloneRange();
            pre.selectNodeContents(focused);
            pre.setEnd(r.startContainer, r.startOffset);
            return pre.toString().length;
          } catch (_) { return 0; }
        })()
        : 0;

      const pageW = setup.width || 816;
      const pageH = setup.height || 1056;
      const cw = stage.clientWidth || 0;
      const ch = stage.clientHeight || 0;
      const availW = Math.max(160, cw > 80 ? cw - 80 : 640);
      const availH = Math.max(220, ch > 132 ? ch - 132 : pageH);
      const fit = Math.min(1, availW / pageW, availH / pageH);
      const scale = fit * (state.zoom || 1);
      const scaleChanged = Math.abs((state.pageScale || 0) - (scale || 1)) > 0.001;
      state.pageScale = scale || 1;

      const firstOnly = !state._allPainted && layout.pages.length > 1 && !opts.allPages && !opts.full;
      const geoChanged = !state.lastLayout ||
        state.lastLayout.pageWidth !== layout.pageWidth ||
        state.lastLayout.pageHeight !== layout.pageHeight ||
        scaleChanged || opts.full;
      let dirty = [];
      if (firstOnly || geoChanged || !stage.querySelector('[data-page="0"]')) {
        dirty = firstOnly ? [0] : layout.pages.map(/** Reuse i. */ function (_, i) { return i; });
      } else {
        dirty = L().dirtyPages ? L().dirtyPages(state.lastLayout, layout) : layout.pages.map(/** Reuse i. */ function (_, i) { return i; });
        if (L().pagesForBlocks) {
          L().pagesForBlocks(layout, changedIds).forEach(/** Apply dirty.indexOf to this entry. */ function (i) {
            if (dirty.indexOf(i) < 0) dirty.push(i);
          });
        }
      }
      state.lastLayout = layout;

      /** Build page wrap. Returns wrap. */
      function buildPageWrap(page, pi, pending) {
        const wrap = document.createElement('div');
        wrap.className = 'w-page-fit' + (pending ? ' is-pending' : '');
        wrap.style.width = Math.round(pageW * scale) + 'px';
        wrap.style.height = Math.round(pageH * scale) + 'px';
        wrap.style.margin = '0';
        wrap.style.overflow = 'hidden';
        wrap.style.flex = '0 0 auto';
        wrap.setAttribute('data-page', String(pi));
        if (pending) {
          wrap.setAttribute('data-pending', '1');
          return wrap;
        }
        const art = document.createElement('article');
        art.className = 'w-page';
        art.style.width = pageW + 'px';
        art.style.height = pageH + 'px';
        art.style.minHeight = pageH + 'px';
        art.style.background = setup.background || '#fff';
        art.style.padding = m.top + 'px ' + m.right + 'px ' + m.bottom + 'px ' + m.left + 'px';
        if (scale !== 1) {
          art.style.transform = 'scale(' + scale + ')';
          art.style.transformOrigin = 'top left';
        }

        const chrome = (typeof WriterSections !== 'undefined' && WriterSections.chromeForPage)
          ? WriterSections.chromeForPage(state.doc, layout.pages, pi)
          : {
              headerOn: false,
              footerOn: false,
              pageNumbers: false,
              header: '',
              headerRight: '',
              footer: '',
              sectionIndex: 0,
              useFirst: false,
              pageLabel: String(pi + 1),
            };

        if (chrome.headerOn) {
          const hd = document.createElement('div');
          hd.className = 'w-chrome w-header' + (chrome.useFirst ? ' is-first' : '');
          hd.style.left = m.left + 'px';
          hd.style.right = m.right + 'px';
          const left = document.createElement('div');
          left.setAttribute('contenteditable', 'true');
          left.setAttribute('data-chrome', 'header');
          left.setAttribute('data-sec-idx', String(chrome.sectionIndex));
          left.setAttribute('data-chrome-first', chrome.useFirst ? '1' : '0');
          left.setAttribute('aria-label', chrome.useFirst ? 'First page header' : 'Header');
          left.innerHTML = escapeHtml(chrome.header) || ('<span class="w-ph">' + (chrome.useFirst ? 'First page header' : 'Header') + '</span>');
          const right = document.createElement('div');
          right.setAttribute('contenteditable', 'true');
          right.setAttribute('data-chrome', 'headerRight');
          right.setAttribute('data-sec-idx', String(chrome.sectionIndex));
          right.setAttribute('data-chrome-first', chrome.useFirst ? '1' : '0');
          right.setAttribute('aria-label', chrome.useFirst ? 'First page header date' : 'Header date');
          right.innerHTML = escapeHtml(chrome.headerRight) || '';
          hd.appendChild(left);
          hd.appendChild(right);
          art.appendChild(hd);
        }

        const body = document.createElement('div');
        body.className = 'w-body';
        let region = null;
        let activeCols = (typeof WriterSections !== 'undefined')
          ? WriterSections.baseColumns(state.doc)
          : Math.max(1, Number(setup.columns) || 1);
        if (page.blockIds && page.blockIds.length && typeof WriterSections !== 'undefined' && WriterSections.columnsAt) {
          const firstId = page.blockIds[0];
          const idx = (state.doc.content || []).findIndex(/** Reuse b and match b.id to first id. */ function (b) { return b && b.id === firstId; });
          if (idx >= 0) activeCols = WriterSections.columnsAt(state.doc, idx);
        }

        /** Ensure region. Returns region. */
        function ensureRegion(cols) {
          if (region && region._cols === cols) return region;
          region = document.createElement('div');
          region.className = 'w-region';
          region._cols = cols;
          if (typeof WriterSections !== 'undefined' && WriterSections.applyRegionStyle) {
            WriterSections.applyRegionStyle(region, cols);
          } else if (cols > 1) {
            region.style.columnCount = String(cols);
            region.style.columnGap = '28px';
          }
          body.appendChild(region);
          return region;
        }

        (page.blockIds || []).forEach(/** Update activeCols, region from the current entry. */ function (id) {
          const block = map[id];
          if (!block) return;
          if (block.type === 'sectionBreak') {
            if (block.columns != null) {
              activeCols = Math.max(1, Math.min(3, Number(block.columns) || 1));
            }
            const marker = decorateFrame(renderBlock(block), block);
            ensureRegion(activeCols).appendChild(marker);
            region = null;
            ensureRegion(activeCols);
            return;
          }
          ensureRegion(activeCols).appendChild(decorateFrame(renderBlock(block), block));
        });
        if (!page.blockIds || !page.blockIds.length) {
          const hint = document.createElement('p');
          hint.className = 'w-empty-page';
          hint.textContent = 'Empty page';
          ensureRegion(activeCols).appendChild(hint);
        }
        art.appendChild(body);

        if (chrome.footerOn) {
          const ft = document.createElement('div');
          ft.className = 'w-chrome w-footer' + (chrome.useFirst ? ' is-first' : '');
          ft.style.left = m.left + 'px';
          ft.style.right = m.right + 'px';
          const ftText = document.createElement('div');
          ftText.setAttribute('contenteditable', 'true');
          ftText.setAttribute('data-chrome', 'footer');
          ftText.setAttribute('data-sec-idx', String(chrome.sectionIndex));
          ftText.setAttribute('data-chrome-first', chrome.useFirst ? '1' : '0');
          ftText.setAttribute('aria-label', chrome.useFirst ? 'First page footer' : 'Footer');
          ftText.innerHTML = escapeHtml(chrome.footer) || ('<span class="w-ph">' + (chrome.useFirst ? 'First page footer' : 'Footer') + '</span>');
          ft.appendChild(ftText);
          if (chrome.pageNumbers) {
            const num = document.createElement('div');
            num.className = 'w-pagenum';
            num.textContent = chrome.pageLabel;
            ft.appendChild(num);
          }
          art.appendChild(ft);
        }
        wrap.appendChild(art);
        return wrap;
      }

      /** Add button. Returns add. */
      function addButton() {
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'w-page-add';
        add.setAttribute('data-add-page', '1');
        add.textContent = '+ new page';
        add.addEventListener('click', /** Handle click for add; run e.preventDefault and addPage. */ function (e) {
          e.preventDefault();
          addPage();
        });
        return add;
      }

      const existing = {};
      Array.prototype.forEach.call(stage.querySelectorAll('[data-page]'), /** Complete Array.prototype.forEach.call; run n.getAttribute. */ function (n) {
        existing[n.getAttribute('data-page')] = n;
      });
      const addEl = stage.querySelector('[data-add-page]');
      if (geoChanged && !firstOnly) {
        stage.innerHTML = '';
        layout.pages.forEach(/** Apply stage.appendChild and buildPageWrap to this entry. */ function (page, pi) {
          stage.appendChild(buildPageWrap(page, pi, false));
        });
        stage.appendChild(addButton());
        state._allPainted = true;
      } else {
        const targetCount = layout.pages.length;
        for (let pi = 0; pi < targetCount; pi++) {
          const shouldPaint = dirty.indexOf(pi) >= 0 || (existing[String(pi)] && existing[String(pi)].getAttribute('data-pending') && !firstOnly);
          const pending = firstOnly && pi > 0 && dirty.indexOf(pi) < 0;
          if (shouldPaint || pending || !existing[String(pi)]) {
            const wrap = buildPageWrap(layout.pages[pi], pi, pending && !shouldPaint);
            if (existing[String(pi)]) existing[String(pi)].replaceWith(wrap);
            else if (addEl) stage.insertBefore(wrap, addEl);
            else stage.appendChild(wrap);
            existing[String(pi)] = wrap;
          } else if (existing[String(pi)]) {
            existing[String(pi)].style.width = Math.round(pageW * scale) + 'px';
            existing[String(pi)].style.height = Math.round(pageH * scale) + 'px';
          }
        }
        Object.keys(existing).forEach(/** Apply Number and existing.k.remove to this entry. */ function (k) {
          if (Number(k) >= targetCount && existing[k] && existing[k].parentNode) existing[k].remove();
        });
        if (!stage.querySelector('[data-add-page]')) stage.appendChild(addButton());
      }

      if (keepId) {
        const el = stage.querySelector('[data-block="' + keepId + '"]');
        if (el) restoreCaret(el, keepOff);
      }
      stage.scrollTop = savedScroll;
      paintDocSel();

      if (firstOnly) {
        state._allPainted = false;
        try { state.onRender(state.doc); } catch (_) {}
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(/** Defer renderPages until this scheduled callback. */ function () {
            state._allPainted = true;
            renderPages({ allPages: true });
          });
        } else {
          state._allPainted = true;
          renderPages({ allPages: true });
        }
        return;
      }
      state._allPainted = true;

      const nextHeights = Object.assign({}, state.measuredHeights || {});
      const measureRoot = dirty.length && dirty.length < layout.pages.length
        ? dirty.map(/** Compute query selector. */ function (i) { return stage.querySelector('[data-page="' + i + '"]'); }).filter(Boolean)
        : [stage];
      measureRoot.forEach(/** Apply root.querySelectorAll to this entry. */ function (root) {
        Array.prototype.forEach.call(root.querySelectorAll('[data-block]'), /** Complete Array.prototype.forEach.call; run n.getAttribute and n.closest. */ function (n) {
          const id = n.getAttribute('data-block');
          if (!id) return;
          const region = n.closest && n.closest('.w-region');
          const cols = region ? (parseInt(region.style.columnCount, 10) || 1) : 1;
          if (cols > 1) {
            delete nextHeights[id];
            return;
          }
          const h = n.offsetHeight;
          if (h > 0) nextHeights[id] = h;
        });
      });
      const prevSig = L().pagesSignature ? L().pagesSignature(layout) : '';
      const probed = L().paginate(state.doc, { heights: nextHeights });
      const nextSig = L().pagesSignature ? L().pagesSignature(probed) : '';
      state.measuredHeights = nextHeights;
      if (!state._reflowLock && prevSig && nextSig && prevSig !== nextSig) {
        state._reflowLock = true;
        try { renderPages({ full: true, allPages: true }); } finally { state._reflowLock = false; }
        stage.scrollTop = savedScroll;
        return;
      }

      try { state.onRender(state.doc); } catch (_) {}
      stage.scrollTop = savedScroll;
    }

    /** Paint doc sel. */
    function paintDocSel() {
      host.classList.toggle('is-doc-sel', !!state.docSelected);
      Array.prototype.forEach.call(host.querySelectorAll('[data-block]'), /** Complete Array.prototype.forEach.call; run n.classList.toggle. */ function (n) {
        n.classList.toggle('is-all', !!state.docSelected);
      });
    }

    /** Clear doc sel. */
    function clearDocSel() {
      if (!state.docSelected) return;
      state.docSelected = false;
      paintDocSel();
    }

    /** Compute doc plain text. Returns the result of map.filter.join. */
    function docPlainText() {
      return (state.doc.content || []).map(/** Build the formatted text. */ function (b) {
        if (M().isTextBlock(b)) return b.text || '';
        return '';
      }).filter(Boolean).join('\n\n');
    }

    /** Select all. Returns an object containing ok. */
    function selectAll() {
      state.docSelected = true;
      paintDocSel();
      const range = selectionRange();
      const id = range ? range.id : state.focusId;
      const el = (id && host.querySelector('[data-block="' + id + '"][contenteditable="true"]'))
        || host.querySelector('[data-block][contenteditable="true"]');
      if (el) {
        try {
          el.focus();
          const r = document.createRange();
          r.selectNodeContents(el);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          state.focusId = el.getAttribute('data-block');
        } catch (_) {}
      }
      return { ok: true };
    }

    /** Delete selection. Returns an object containing ok. */
    function deleteSelection() {
      if (state.docSelected) {
        pushHist('clear');
        state.doc.content = [M().emptyParagraph()];
        state.docSelected = false;
        state.focusId = state.doc.content[0].id;
        renderPages();
        commit();
        return { ok: true, cleared: true };
      }
      const obj = host.querySelector('.w-obj.is-on,.w-chart.is-on');
      if (obj) {
        pushHist('delobj');
        M().removeBlock(state.doc, obj.getAttribute('data-block'));
        renderPages();
        commit();
        return { ok: true };
      }
      const range = selectionRange();
      if (range && !range.collapsed) {
        const block = byId(range.id);
        if (block && M().isTextBlock(block)) {
          pushHist('del');
          M().deleteText(block, range.from, range.to);
          renderPages();
          commit();
          const el = host.querySelector('[data-block="' + block.id + '"]');
          if (el) restoreCaret(el, range.from);
          return { ok: true };
        }
      }
      const id = (range && range.id) || state.focusId;
      if (id && byId(id)) {
        pushHist('delblk');
        M().removeBlock(state.doc, id);
        renderPages();
        commit();
        return { ok: true };
      }
      return { ok: false };
    }

    /** Restore caret. */
    function restoreCaret(el, offset) {
      if (el.focus) {
        try { el.focus({ preventScroll: true }); }
        catch (_) { el.focus(); }
      }
      const sel = window.getSelection();
      if (!sel) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      let n;
      let left = offset;
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      while ((n = walker.nextNode())) {
        if (n.nodeValue.length >= left) {
          range.setStart(n, left);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
          return;
        }
        left -= n.nodeValue.length;
      }
      sel.removeAllRanges();
      sel.addRange(range);
    }

    /** Render object. Returns wrap. */
    function renderObject(block) {
      const wrap = document.createElement('div');
      wrap.className = 'w-obj w-obj-' + block.type;
      wrap.setAttribute('data-block', block.id);
      wrap.setAttribute('data-object', block.type);
      wrap.setAttribute('contenteditable', 'false');
      wrap.setAttribute('tabindex', '0');
      if (block.type === 'qr') {
        const px = block.size || 128;
        if (typeof WriterQR !== 'undefined' && WriterQR.toSvg) {
          wrap.innerHTML = WriterQR.toSvg(block.value || 'https://', px).svg;
        }
        const cap = document.createElement('div');
        cap.className = 'w-obj-cap';
        cap.textContent = block.value || 'QR code';
        wrap.appendChild(cap);
      } else if (block.type === 'barcode') {
        if (typeof WriterBarcode !== 'undefined' && WriterBarcode.toSvg) {
          const out = WriterBarcode.toSvg(block.value || '0', {
            height: block.height || 64,
            barWidth: block.barWidth || 2,
            showText: block.showText !== false,
          });
          wrap.innerHTML = out.svg;
        }
        const cap = document.createElement('div');
        cap.className = 'w-obj-cap';
        cap.textContent = block.value || 'Barcode';
        wrap.appendChild(cap);
      } else if (block.type === 'stamp') {
        const px = (block.design && block.design.size) || block.size || 180;
        if (block.src) {
          const img = document.createElement('img');
          img.src = block.src;
          img.alt = block.label || 'Stamp';
          img.style.width = px + 'px';
          img.style.height = px + 'px';
          img.style.objectFit = 'contain';
          wrap.appendChild(img);
        } else if (typeof WriterStamp !== 'undefined' && WriterStamp.toSvg) {
          wrap.innerHTML = WriterStamp.toSvg(block.design || { center: block.label, ink: block.color, size: px });
        } else {
          wrap.appendChild(stampMark(block.label || 'Approved', block.color || '#8B1E1E', px));
        }
        const cap = document.createElement('div');
        cap.className = 'w-obj-cap';
        if (block.design && block.design.showCaption) {
          cap.textContent = (block.design && block.design.center) || block.label || 'Stamp';
          wrap.appendChild(cap);
        }
        if (block.design && block.design.align === 'center') wrap.style.alignItems = 'center';
        if (block.design && block.design.align === 'right') wrap.style.alignItems = 'flex-end';
        if (block.design && block.design.align === 'center') wrap.style.width = '100%';
        if (block.design && block.design.align === 'right') wrap.style.width = '100%';
      } else {
        if (block.src) {
          const img = document.createElement('img');
          img.src = block.src;
          img.alt = block.name || 'Signature';
          img.className = 'w-sign-img';
          wrap.appendChild(img);
        } else {
          const signed = document.createElement('div');
          signed.className = 'w-sign-typed';
          signed.textContent = block.name || 'Signature';
          wrap.appendChild(signed);
        }
        const cap = document.createElement('div');
        cap.className = 'w-obj-cap';
        cap.textContent = block.name || 'Signature';
        wrap.appendChild(cap);
      }
      return wrap;
    }

    /** Check whether framed type. */
    function isFramedType(type) {
      return type === 'stamp' || type === 'figure' || type === 'table' || type === 'chart' ||
        type === 'qr' || type === 'barcode' || type === 'signature';
    }

    /** Compute decorate frame. Returns node. */
    function decorateFrame(node, block) {
      if (!node || !block || !isFramedType(block.type)) return node;
      if (!node.getAttribute('data-object')) node.setAttribute('data-object', block.type);
      node.style.touchAction = 'none';
      const dx = Number(block.dx) || 0;
      const dy = Number(block.dy) || 0;
      if (dx || dy) {
        node.style.position = 'relative';
        node.style.left = dx + 'px';
        node.style.top = dy + 'px';
        node.style.zIndex = '6';
      }
      if (!node.querySelector('[data-grab]')) {
        const g = document.createElement('button');
        g.type = 'button';
        g.className = 'w-grab';
        g.setAttribute('data-grab', '1');
        g.setAttribute('title', 'Drag to move');
        g.setAttribute('aria-label', 'Drag to move');
        g.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M13 2a1.5 1.5 0 0 0-1.5 1.5V11h-1V5.5A1.5 1.5 0 1 0 9 5.5V11H8V7.5A1.5 1.5 0 1 0 6.5 9v7.3A4.2 4.2 0 0 0 10.7 21H14a5 5 0 0 0 5-5v-6.5A1.5 1.5 0 0 0 17.5 8V11h-1V3.5A1.5 1.5 0 0 0 15 2 1.5 1.5 0 0 0 13.5 3.5V11h-1V3.5A1.5 1.5 0 0 0 13 2z"/></svg>';
        node.appendChild(g);
      }
      if (!node.querySelector('[data-resize]')) {
        const h = document.createElement('span');
        h.className = 'w-resize';
        h.setAttribute('data-resize', '1');
        node.appendChild(h);
      }
      return node;
    }

    /** Compute stamp mark. Returns svg. */
    function stampMark(label, color, px) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 120 120');
      svg.setAttribute('width', String(px));
      svg.setAttribute('height', String(px));
      svg.innerHTML = '<circle cx="60" cy="60" r="54" fill="none" stroke="' + color + '" stroke-width="5"/>' +
        '<circle cx="60" cy="60" r="44" fill="none" stroke="' + color + '" stroke-width="2"/>' +
        '<text x="60" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="' + color + '">' +
        escapeHtml(String(label || 'Approved').slice(0, 14).toUpperCase()) + '</text>';
      return svg;
    }

    /** Render block. Returns p. */
    function renderBlock(block) {
      if (block.type === 'toc') {
        if (typeof WriterToc !== 'undefined' && WriterToc.refresh) WriterToc.refresh(block, state.doc);
        const wrap = document.createElement('nav');
        wrap.className = 'w-toc';
        wrap.setAttribute('data-block', block.id);
        wrap.setAttribute('contenteditable', 'false');
        wrap.setAttribute('aria-label', 'Table of contents');
        const head = document.createElement('div');
        head.className = 'w-toc-head';
        const h = document.createElement('h2');
        h.className = 'w-h w-h2';
        h.textContent = block.title || 'Contents';
        head.appendChild(h);
        const refreshBtn = document.createElement('button');
        refreshBtn.type = 'button';
        refreshBtn.className = 'w-toc-refresh';
        refreshBtn.textContent = 'Refresh';
        refreshBtn.addEventListener('click', /** Handle click for refreshBtn; run e.preventDefault and e.stopPropagation. */ function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof WriterToc !== 'undefined') WriterToc.refresh(block, state.doc);
          renderPages();
          commit();
        });
        head.appendChild(refreshBtn);
        wrap.appendChild(head);
        const list = document.createElement('ol');
        list.className = 'w-toc-list';
        const entries = block.entries || [];
        if (!entries.length) {
          const empty = document.createElement('p');
          empty.className = 'w-p w-toc-empty';
          empty.textContent = 'No headings yet. Add Heading 1–3, then Refresh.';
          wrap.appendChild(empty);
        } else {
          entries.forEach(/** Update li.className, li.style.marginLeft, a.href from entries. */ function (e) {
            const li = document.createElement('li');
            li.className = 'w-toc-item w-toc-l' + (e.level || 1);
            li.style.marginLeft = (Math.max(0, (e.level || 1) - 1) * 14) + 'px';
            const a = document.createElement('a');
            a.href = '#';
            a.textContent = e.text || '';
            a.addEventListener('click', /** Handle click for a; run ev.preventDefault and stage.querySelector. */ function (ev) {
              ev.preventDefault();
              const target = stage.querySelector('[data-block="' + e.headingId + '"]');
              if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            li.appendChild(a);
            list.appendChild(li);
          });
          wrap.appendChild(list);
        }
        return wrap;
      }
      if (block.type === 'citationGroup') {
        const wrap = document.createElement('div');
        wrap.className = 'w-bib';
        wrap.setAttribute('data-block', block.id);
        const h = document.createElement('h2');
        h.className = 'w-h w-h2';
        h.textContent = (typeof WriterResearch !== 'undefined' && WriterResearch.bibliographyHeading)
          ? WriterResearch.bibliographyHeading(WriterResearch.getStyle(state.doc))
          : (block.heading || 'References');
        wrap.appendChild(h);
        const lines = (typeof WriterResearch !== 'undefined' && WriterResearch.bibliographyLines)
          ? WriterResearch.bibliographyLines(state.doc)
          : [];
        if (!lines.length) {
          const p = document.createElement('p');
          p.className = 'w-p w-bib-empty';
          p.textContent = 'No verified sources yet. Search, verify a DOI, then insert a citation.';
          wrap.appendChild(p);
        } else {
          lines.forEach(/** Update p.className, p.textContent from lines. */ function (line) {
            const p = document.createElement('p');
            p.className = 'w-p w-bib-item';
            p.textContent = line;
            wrap.appendChild(p);
          });
        }
        return wrap;
      }
      if (block.type === 'pageBreak') {
        const d = document.createElement('div');
        d.className = 'w-break';
        d.setAttribute('data-block', block.id);
        d.setAttribute('contenteditable', 'false');
        d.textContent = 'Page break';
        return d;
      }
      if (block.type === 'sectionBreak') {
        const d = document.createElement('div');
        d.className = 'w-break w-section-break';
        d.setAttribute('data-block', block.id);
        d.setAttribute('contenteditable', 'false');
        const cols = block.columns != null ? Number(block.columns) : null;
        d.textContent = cols ? ('Section break · ' + cols + ' column' + (cols > 1 ? 's' : '')) : 'Section break';
        return d;
      }
      if (block.type === 'columnBreak') {
        const d = document.createElement('div');
        d.className = 'w-break w-column-break';
        d.setAttribute('data-block', block.id);
        d.setAttribute('contenteditable', 'false');
        d.style.breakBefore = 'column';
        d.textContent = 'Column break';
        return d;
      }
      if (block.type === 'qr' || block.type === 'barcode' || block.type === 'stamp' || block.type === 'signature') {
        return renderObject(block);
      }
      if (block.type === 'chart') {
        const wrap = document.createElement('div');
        wrap.className = 'w-chart';
        wrap.setAttribute('data-block', block.id);
        wrap.setAttribute('data-object', 'chart');
        wrap.setAttribute('contenteditable', 'false');
        wrap.setAttribute('tabindex', '0');
        if (typeof WriterChart !== 'undefined' && WriterChart.toSvg) {
          wrap.innerHTML = WriterChart.toSvg(block, state.doc);
        } else {
          wrap.textContent = block.title || 'Chart';
        }
        return wrap;
      }
      if (block.type === 'field') {
        const F = typeof WriterForms !== 'undefined' ? WriterForms : null;
        const field = F ? F.normalize(block) : block;
        const wrap = document.createElement('label');
        wrap.className = 'w-field w-field-' + field.kind;
        wrap.setAttribute('data-block', block.id);
        wrap.setAttribute('data-field', field.kind);
        const title = document.createElement('span');
        title.className = 'w-field-label';
        title.textContent = field.label + (field.required ? ' *' : '');
        wrap.appendChild(title);
        let input;
        if (field.kind === 'checkbox') {
          input = document.createElement('input');
          input.type = 'checkbox';
          input.checked = !!field.value;
        } else if (field.kind === 'select') {
          input = document.createElement('select');
          (field.options.length ? field.options : ['Option 1', 'Option 2']).forEach(/** Update o.value, o.textContent, o.selected from the current entry. */ function (opt) {
            const o = document.createElement('option');
            o.value = opt;
            o.textContent = opt;
            if (opt === field.value) o.selected = true;
            input.appendChild(o);
          });
        } else if (field.kind === 'signature') {
          input = document.createElement('input');
          input.type = 'text';
          input.placeholder = field.placeholder || 'Type a name to sign';
          input.value = field.value || '';
          input.className = 'w-field-sign';
        } else if (field.kind === 'date') {
          input = document.createElement('input');
          input.type = 'date';
          input.value = field.value || '';
        } else {
          input = document.createElement('input');
          input.type = 'text';
          input.placeholder = field.placeholder || '';
          input.value = field.value || '';
        }
        input.setAttribute('data-field-input', block.id);
        wrap.appendChild(input);
        return wrap;
      }
      if (block.type === 'figure') {
        const fig = document.createElement('figure');
        fig.className = 'w-fig';
        fig.setAttribute('data-block', block.id);
        fig.setAttribute('data-object', 'figure');
        fig.setAttribute('tabindex', '0');
        const img = document.createElement('img');
        img.src = block.src || '';
        img.alt = block.alt || '';
        img.style.maxWidth = '100%';
        if (block.width) img.style.width = Math.min(block.width, 640) + 'px';
        fig.appendChild(img);
        const tools = document.createElement('div');
        tools.className = 'w-fig-tools';
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'w-fig-edit';
        editBtn.textContent = 'Edit in PhotoLab';
        editBtn.setAttribute('data-edit-photolab', block.id);
        tools.appendChild(editBtn);
        fig.appendChild(tools);
        const cap = document.createElement('figcaption');
        cap.setAttribute('contenteditable', 'true');
        cap.setAttribute('data-fig-caption', '1');
        const line = (typeof WriterNotes !== 'undefined' && WriterNotes.captionLine)
          ? WriterNotes.captionLine(state.doc, block)
          : (block.caption || block.alt || 'Image');
        cap.textContent = line;
        fig.appendChild(cap);
        return fig;
      }
      if (block.type === 'table') {
        const wrap = document.createElement('div');
        wrap.className = 'w-table-wrap';
        wrap.setAttribute('data-block', block.id);
        wrap.setAttribute('data-object', 'table');
        wrap.setAttribute('tabindex', '0');
        const stripe = block.stripe || (block.striped ? 'row' : 'none');
        wrap.classList.add('w-table-' + (block.borders || 'all'));
        wrap.style.setProperty('--tbl-border', block.borderColor || '#D1D5DB');
        wrap.style.setProperty('--tbl-bw', (block.borderWidth == null ? 1 : block.borderWidth) + 'px');
        wrap.style.setProperty('--tbl-bs', block.borderStyle || 'solid');
        wrap.style.setProperty('--tbl-pad', (block.compact ? Math.max(2, (block.cellPad || 8) - 4) : (block.cellPad || 8)) + 'px');
        wrap.style.setProperty('--tbl-align', block.align || 'left');
        wrap.style.setProperty('--tbl-valign', block.valign || 'top');
        wrap.style.setProperty('--tbl-color', block.textColor || '#374151');
        wrap.style.setProperty('--tbl-head-fill', block.headerFill || '#F3F4F6');
        wrap.style.setProperty('--tbl-head-color', block.headerColor || '#111827');
        wrap.style.setProperty('--tbl-body', block.bodyFill || '#ffffff');
        wrap.style.setProperty('--tbl-stripe', block.stripeFill || '#F9FAFB');
        wrap.style.setProperty('--tbl-accent', block.accent || '#111827');
        wrap.style.setProperty('--tbl-fs', (block.fontSize || 13) + 'px');
        wrap.style.setProperty('--tbl-hs', (block.headerSize || block.fontSize || 13) + 'px');
        wrap.style.setProperty('--tbl-ff', block.fontFamily || 'Calibri, sans-serif');
        wrap.style.setProperty('--tbl-lh', String(block.lineHeight || 1.4));
        wrap.style.setProperty('--tbl-min', (block.minHeight || 0) + 'px');
        wrap.style.setProperty('--tbl-radius', (block.radius || 0) + 'px');
        if (block.tableAlign === 'center') wrap.style.margin = '14px auto';
        else if (block.tableAlign === 'right') wrap.style.margin = '14px 0 14px auto';
        if (block.shadow) wrap.classList.add('w-table-shadow');
        if (block.caption && block.captionPos !== 'bottom') {
          const cap = document.createElement('div');
          cap.className = 'w-table-cap';
          const line = (typeof WriterNotes !== 'undefined' && WriterNotes.captionLine)
            ? WriterNotes.captionLine(state.doc, block)
            : block.caption;
          cap.textContent = line;
          wrap.appendChild(cap);
        }
        const table = document.createElement('table');
        table.className = 'w-table';
        if (stripe === 'row' || stripe === 'both') table.classList.add('w-table-striped');
        if (stripe === 'col' || stripe === 'both') table.classList.add('w-table-striped-col');
        table.style.width = (block.widthPct == null ? 100 : block.widthPct) + '%';
        table.style.tableLayout = block.colWidth === 'auto' ? 'auto' : 'fixed';
        const rows = block.rows || [];
        const last = rows.length - 1;
        rows.forEach(/** Update tr.className, thead, tbody from rows. */ function (row, ri) {
          const tr = document.createElement('tr');
          const isHead = block.headerRow && ri === 0;
          const isFoot = block.footerRow && ri === last && last > 0;
          if (isHead) tr.className = 'w-tr-head';
          if (isFoot) tr.className = (tr.className ? tr.className + ' ' : '') + 'w-tr-foot';
          row.forEach(/** Update td.innerHTML from row. */ function (cell, ci) {
            const isColHead = block.headerCol && ci === 0;
            const td = document.createElement(isHead || isColHead ? 'th' : 'td');
            td.setAttribute('contenteditable', 'true');
            td.setAttribute('data-cell', ri + ',' + ci);
            if (block.firstCol && ci === 0) td.classList.add('w-td-first');
            if (block.lastCol && ci === row.length - 1) td.classList.add('w-td-last');
            td.innerHTML = renderInline(cell.text, cell.marks);
            tr.appendChild(td);
          });
          if (isHead && block.repeatHeader) {
            let thead = table.querySelector('thead');
            if (!thead) {
              thead = document.createElement('thead');
              table.appendChild(thead);
            }
            thead.appendChild(tr);
          } else {
            let tbody = table.querySelector('tbody');
            if (!tbody) {
              tbody = document.createElement('tbody');
              table.appendChild(tbody);
            }
            tbody.appendChild(tr);
          }
        });
        wrap.appendChild(table);
        if (block.caption && block.captionPos === 'bottom') {
          const cap = document.createElement('div');
          cap.className = 'w-table-cap';
          const line = (typeof WriterNotes !== 'undefined' && WriterNotes.captionLine)
            ? WriterNotes.captionLine(state.doc, block)
            : block.caption;
          cap.textContent = line;
          wrap.appendChild(cap);
        }
        return wrap;
      }
      const p = document.createElement(block.type === 'heading' ? ('h' + (block.level || 1)) : 'p');
      p.className = styleClass(block);
      p.setAttribute('data-block', block.id);
      p.setAttribute('contenteditable', 'true');
      const writing = opts.getWritingPreferences ? opts.getWritingPreferences() : {};
      p.setAttribute('spellcheck', writing.nativeSpelling === false ? 'false' : 'true');
      if (writing.language) p.lang = writing.language;
      if (block.type === 'heading') {
        const anchor = (typeof WriterToc !== 'undefined' && WriterToc.slug)
          ? WriterToc.slug(block.text, block.id)
          : block.id;
        p.id = anchor;
      }
      if (block.align) p.style.textAlign = block.align;
      if (block.type === 'listItem' && block.indent) {
        p.style.marginLeft = (Number(block.indent) * 24) + 'px';
      }
      const st = M().styleById(state.doc, block.styleId || (block.type === 'heading' ? ('h' + (block.level || 1)) : 'normal'));
      const family = block.fontFamily || (st && st.fontFamily);
      const size = block.fontSize || (st && st.fontSize);
      const color = readableInk(block.color || (st && st.color), (state.doc.pageSetup && state.doc.pageSetup.background) || '#ffffff');
      if (family) p.style.fontFamily = family;
      if (size) p.style.fontSize = size + 'pt';
      if (color) p.style.color = color;
      if (st && st.fontWeight) p.style.fontWeight = st.fontWeight;
      if (st && st.lineHeight) p.style.lineHeight = String(st.lineHeight);
      const marks = paintMarks(block);
      const locked = typeof WriterSections !== 'undefined' && WriterSections.isBlockLocked
        && WriterSections.isBlockLocked(state.doc, block.id);
      p.setAttribute('contenteditable', locked ? 'false' : 'true');
      if (locked) {
        p.classList.add('w-locked');
        p.title = 'Section locked for review';
      }
      p.innerHTML = renderInline(block.text, marks);
      return p;
    }

    /** Paint marks. Returns marks. */
    function paintMarks(block) {
      const marks = (block.marks || []).slice();
      if (state.findHit && state.findHit.blockId === block.id && state.findHit.to > state.findHit.from) {
        marks.push({ type: 'findHit', from: state.findHit.from, to: state.findHit.to });
      }
      (state.proofHits || []).forEach(/** Collect this entry in marks. */ function (hit) {
        if (hit.blockId === block.id && hit.to > hit.from) {
          marks.push({ type: 'proofHit', from: hit.from, to: hit.to, message: hit.message });
        }
      });
      if (typeof WriterTrack !== 'undefined' && WriterTrack.marksForBlock) {
        WriterTrack.marksForBlock(state.doc, block.id).forEach(/** Collect this entry in marks. */ function (m) { marks.push(m); });
      }
      if (typeof WriterComments !== 'undefined' && WriterComments.marksForBlock) {
        WriterComments.marksForBlock(state.getComments() || [], block.id).forEach(/** Collect this entry in marks. */ function (m) { marks.push(m); });
      }
      return marks;
    }

    /** Refresh text block. */
    function refreshTextBlock(block) {
      const el = host.querySelector('[data-block="' + block.id + '"][contenteditable="true"]');
      if (!el || !block) return false;
      el.innerHTML = renderInline(block.text, paintMarks(block));
      return true;
    }

    /** Paint block style. */
    function paintBlockStyle(block) {
      const el = host.querySelector('[data-block="' + block.id + '"][contenteditable="true"]');
      if (!el || !block) return false;
      const st = M().styleById(state.doc, block.styleId || (block.type === 'heading' ? ('h' + (block.level || 1)) : 'normal'));
      const family = block.fontFamily || (st && st.fontFamily);
      const size = block.fontSize || (st && st.fontSize);
      const color = readableInk(block.color || (st && st.color), (state.doc.pageSetup && state.doc.pageSetup.background) || '#ffffff');
      if (family) el.style.fontFamily = family;
      if (size) el.style.fontSize = size + 'pt';
      if (color) el.style.color = color;
      if (block.align) el.style.textAlign = block.align;
      return true;
    }

    /** Restore selection. */
    function restoreSelection(el, from, to) {
      if (!el) return;
      if (el.focus) {
        try { el.focus({ preventScroll: true }); }
        catch (_) { el.focus(); }
      }
      const sel = window.getSelection();
      if (!sel) return;
      /** Compute point. */
      function point(offset) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let left = Math.max(0, offset);
        let n;
        while ((n = walker.nextNode())) {
          if (n.nodeValue.length >= left) return { node: n, offset: left };
          left -= n.nodeValue.length;
        }
        return null;
      }
      const a = point(from);
      const b = point(to);
      const range = document.createRange();
      if (!a || !b) {
        range.selectNodeContents(el);
        range.collapse(false);
      } else {
        range.setStart(a.node, a.offset);
        range.setEnd(b.node, b.offset);
      }
      sel.removeAllRanges();
      sel.addRange(range);
      rememberSelection(selectionRange());
    }

    /** Compute selection range. Returns an object containing el, id, from, to, collapsed. */
    function selectionRange() {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return null;
      const node = sel.anchorNode;
      const el = node && node.nodeType === 1 ? node : (node && node.parentElement);
      const blockEl = el && el.closest && el.closest('[data-block][contenteditable="true"]');
      if (!blockEl) return null;
      const r = sel.getRangeAt(0);
      const pre = r.cloneRange();
      pre.selectNodeContents(blockEl);
      pre.setEnd(r.startContainer, r.startOffset);
      const from = pre.toString().length;
      const to = from + sel.toString().length;
      return { el: blockEl, id: blockEl.getAttribute('data-block'), from: from, to: to, collapsed: r.collapsed };
    }

    /** Compute remember selection. */
    function rememberSelection(range) {
      if (!range) return;
      state.stickySel = { id: range.id, from: range.from, to: range.to, collapsed: range.collapsed };
    }

    /** Mark range. Returns an object containing id, from, to, collapsed. */
    function markRange() {
      const live = selectionRange();
      if (live) {
        rememberSelection(live);
        return live;
      }
      const saved = state.stickySel;
      if (!saved) return null;
      const block = byId(saved.id);
      if (!block) return null;
      const len = String(block.text || '').length;
      const from = Math.max(0, Math.min(Number(saved.from) || 0, len));
      const to = Math.max(from, Math.min(Number(saved.to) || 0, len));
      return { id: saved.id, from: from, to: to, collapsed: !!saved.collapsed || to === from };
    }

    /** Apply mark. */
    async function applyMark(type, attrs) {
      const range = markRange();
      if (!range) return;
      const block = byId(range.id);
      if (!block || !M().isTextBlock(block)) return;
      pushHist('mark:' + type);
      if (type === 'format-painter-apply') {
        if (!state.painterMarks || !state.painterMarks.length) return;
        const from = range.collapsed ? 0 : range.from;
        const to = range.collapsed ? (block.text || '').length : range.to;
        if (to <= from) return;
        block.marks = M().normalizeMarks((block.marks || []).concat(state.painterMarks.map(/** Compute assign. */ function (m) {
          return Object.assign({}, m, { from: from, to: to });
        })));
        state.painterMarks = null;
        document.body.classList.remove('writer-painter');
        showMarks(block, from, to);
        commit();
        return;
      }
      let extra = attrs || null;
      if (type === 'link') {
        const href = await MoreDialog.prompt('Link URL', 'https://');
        if (!href) return;
        extra = { href: href };
      }
      if (type === 'color') {
        const color = (attrs && attrs.color) || await MoreDialog.prompt('Text color (hex)', '#000000');
        if (!color) return;
        extra = { color: color };
      }
      const from = range.collapsed ? 0 : range.from;
      const to = range.collapsed ? (block.text || '').length : range.to;
      if (to <= from) return;
      block.marks = M().toggleMark(block.marks, from, to, type, extra);
      showMarks(block, range.from, range.to);
      commit();
    }

    /** Show marks. */
    function showMarks(block, from, to) {
      state._suppressInput = true;
      const painted = refreshTextBlock(block);
      if (!painted) renderPages({ changedIds: [block.id] });
      state._suppressInput = false;
      const el = host.querySelector('[data-block="' + block.id + '"][contenteditable="true"]');
      if (el) restoreSelection(el, from, to);
    }

    /** Capture painter. */
    function capturePainter() {
      const range = selectionRange();
      if (!range) return false;
      const block = byId(range.id);
      if (!block || !M().isTextBlock(block)) return false;
      const from = range.collapsed ? 0 : range.from;
      const to = range.collapsed ? (block.text || '').length : range.to;
      if (to <= from) return false;
      state.painterMarks = (block.marks || []).filter(/** Complete filter. */ function (m) {
        return m.from <= from && m.to >= to && m.type !== 'findHit' && m.type !== 'proofHit';
      }).map(/** Compute assign. */ function (m) {
        return Object.assign({}, m, { from: 0, to: 1 });
      });
      document.body.classList.add('writer-painter');
      return !!state.painterMarks.length;
    }

    /** Compute change indent. */
    function changeIndent(delta) {
      const range = selectionRange();
      const id = range ? range.id : state.focusId;
      const block = byId(id);
      if (!block || !M().isTextBlock(block)) return;
      pushHist('indent');
      if (block.type !== 'listItem') M().setBlockStyle(block, 'ul');
      block.indent = Math.max(0, Math.min(6, (Number(block.indent) || 0) + delta));
      renderPages();
      commit();
    }

    /** Apply style. */
    function applyStyle(styleId) {
      const range = selectionRange();
      const id = range ? range.id : state.focusId;
      const block = byId(id);
      if (!block || !M().isTextBlock(block)) return;
      pushHist('style');
      M().setBlockStyle(block, styleId);
      renderPages();
      commit();
    }

    /** Insert block. */
    function insertBlock(factory) {
      if (typeof WriterEdition !== 'undefined' && WriterEdition.atCap && WriterEdition.atCap(state.doc)) {
        try { state.onChange(state.doc, { cap: true }); } catch (_) {}
        return;
      }
      const range = selectionRange();
      const id = range ? range.id : (byId(state.focusId) ? state.focusId : (state.doc.content[state.doc.content.length - 1] || {}).id);
      pushHist('insert');
      if (!id) {
        state.doc.content.push(factory());
      } else {
        M().insertAfter(state.doc, id, factory());
      }
      renderPages({ changedIds: [id] });
      commit();
    }

    /** Compute marks same. */
    function marksSame(a, b) {
      /** Compute key. Returns serialized JSON. */
      function key(marks) {
        return JSON.stringify((marks || []).map(/** Build a result with type, from, to, href, color. */ function (m) {
          return {
            type: m.type, from: m.from, to: m.to,
            href: m.href || '', color: m.color || '',
          };
        }).sort(/** Compare x.from with y.from or compare x.to with y.to or compute locale compare. */ function (x, y) {
          return x.from - y.from || x.to - y.to || String(x.type).localeCompare(String(y.type));
        }));
      }
      return key(a) === key(b);
    }

    /** Handle input. */
    function onInput(e) {
      if (state._suppressInput) return;
      const t = e.target;
      if (t.getAttribute && t.getAttribute('data-chrome')) {
        const which = t.getAttribute('data-chrome');
        const secIdx = Number(t.getAttribute('data-sec-idx') || 0) || 0;
        const first = t.getAttribute('data-chrome-first') === '1';
        pushHist('chrome:' + which);
        const raw = (t.innerText || '').replace(/\n/g, ' ').trim();
        const placeholder = raw === 'Header' || raw === 'Footer' || raw === 'First page header' || raw === 'First page footer';
        M().setChromeText(state.doc, which, placeholder ? '' : raw, { sectionIndex: secIdx, first: first });
        commit('chrome:' + which);
        return;
      }
      if (t.getAttribute && t.getAttribute('data-field-input')) {
        const id = t.getAttribute('data-field-input');
        const block = byId(id);
        if (!block || block.type !== 'field') return;
        pushHist('field:' + id);
        if (block.kind === 'checkbox') block.value = !!t.checked;
        else block.value = t.value || '';
        if (typeof WriterForms !== 'undefined') WriterForms.upsertField(state.doc, block);
        commit('field:' + id);
        return;
      }
      if (t.getAttribute && (t.getAttribute('data-fig-caption') || t.getAttribute('data-alt'))) {
        const fig = t.closest('[data-block]');
        const block = fig && byId(fig.getAttribute('data-block'));
        if (block && block.type === 'figure') {
          pushHist('caption');
          let raw = (t.textContent || '').trim();
          raw = raw.replace(/^Figure\s+\d+\.\s*/i, '');
          block.caption = raw;
          if (!block.alt) block.alt = raw;
          commit('caption');
        }
        return;
      }
      if (t.getAttribute && t.getAttribute('data-cell')) {
        const wrap = t.closest('[data-block]');
        const block = wrap && byId(wrap.getAttribute('data-block'));
        if (!block || block.type !== 'table') return;
        const parts = t.getAttribute('data-cell').split(',');
        const cell = block.rows[Number(parts[0])][Number(parts[1])];
        const parsed = parseEditable(t);
        pushHist('cell:' + block.id);
        cell.text = parsed.text;
        cell.marks = parsed.marks;
        const dirty = [block.id];
        if (typeof WriterChart !== 'undefined' && WriterChart.chartsForTable) {
          WriterChart.chartsForTable(state.doc, block.id).forEach(/** Collect this entry in dirty. */ function (c) { dirty.push(c.id); });
        }
        commit('cell:' + block.id);
        renderPages({ changedIds: dirty });
        return;
      }
      const id = t.getAttribute && t.getAttribute('data-block');
      const block = id && byId(id);
      if (!block || !M().isTextBlock(block)) return;
      if (typeof WriterSections !== 'undefined' && WriterSections.isBlockLocked && WriterSections.isBlockLocked(state.doc, id)) {
        renderPages();
        return;
      }
      const parsed = parseEditable(t);
      if (parsed.text === (block.text || '') && marksSame(parsed.marks, block.marks)) return;
      if (typeof WriterTrack !== 'undefined' && WriterTrack.isEnabled(state.doc) && WriterTrack.recordEdit) {
        const oldText = block.text || '';
        if (parsed.text === oldText) return;
        pushHist('track:' + id);
        const r = WriterTrack.recordEdit(state.doc, id, oldText, parsed.text);
        state.focusId = id;
        renderPages();
        if (r && r.ok) commit('track:' + id);
        else commit('track:' + id);
        return;
      }
      pushHist('type:' + id);
      block.text = parsed.text;
      block.marks = parsed.marks;
      state.focusId = id;
      commit('type:' + id);
    }

    /** Handle keydown. */
    function onKeydown(e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        selectAll();
        return;
      }
      if (state.docSelected && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        deleteSelection();
        return;
      }
      const t = e.target;
      const idSlash = t.getAttribute && t.getAttribute('data-block');
      const blockSlash = idSlash && byId(idSlash);
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && blockSlash && M().isTextBlock(blockSlash)) {
        const range = selectionRange();
        if (range && range.collapsed && range.from === 0 && !(blockSlash.text || '').length) {
          e.preventDefault();
          state.onSlash({ id: blockSlash.id });
          return;
        }
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && t.getAttribute && t.getAttribute('data-object')) {
        e.preventDefault();
        pushHist('delobj');
        M().removeBlock(state.doc, t.getAttribute('data-block'));
        renderPages();
        commit();
        return;
      }
      const id = t.getAttribute && t.getAttribute('data-block');
      const block = id && byId(id);
      if (e.key === 'Enter' && !e.shiftKey && block && M().isTextBlock(block)) {
        if (typeof WriterSections !== 'undefined' && WriterSections.isBlockLocked && WriterSections.isBlockLocked(state.doc, id)) {
          e.preventDefault();
          return;
        }
        if (typeof WriterTrack !== 'undefined' && WriterTrack.isEnabled(state.doc)) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        const range = selectionRange();
        const off = range ? range.from : (block.text || '').length;
        pushHist('split');
        if (block.type === 'listItem' && !(block.text || '').length) {
          M().setBlockStyle(block, 'normal');
          renderPages();
          commit();
          const stay = host.querySelector('[data-block="' + block.id + '"]');
          if (stay) restoreCaret(stay, 0);
          return;
        }
        const next = M().splitTextBlock(block, off);
        M().insertAfter(state.doc, block.id, next);
        renderPages();
        commit();
        const elNext = host.querySelector('[data-block="' + next.id + '"]');
        if (elNext) restoreCaret(elNext, 0);
        return;
      }
      if (e.key === 'Backspace' && block && M().isTextBlock(block)) {
        const range = selectionRange();
        if (range && range.collapsed && range.from === 0) {
          const i = M().blockIndex(state.doc, id);
          const prev = i > 0 ? state.doc.content[i - 1] : null;
          if (prev && M().isTextBlock(prev)) {
            e.preventDefault();
            const at = (prev.text || '').length;
            pushHist('merge');
            M().mergeTextBlocks(prev, block);
            M().removeBlock(state.doc, id);
            renderPages();
            commit();
            const el = host.querySelector('[data-block="' + prev.id + '"]');
            if (el) restoreCaret(el, at);
          }
        }
      }
    }

    /** Hide ctx. */
    function hideCtx() {
      const menu = document.getElementById('wr-ctx');
      if (menu) menu.hidden = true;
    }

    /** Show ctx. */
    function showCtx(x, y, items) {
      const menu = document.getElementById('wr-ctx');
      if (!menu) return;
      menu.innerHTML = items.map(/** Complete items.map. */ function (it) {
        if (it === 'sep') return '<div class="wr-ctx-sep"></div>';
        return '<button type="button" role="menuitem" data-act="' + it.id + '">' + it.label + '</button>';
      }).join('');
      menu.hidden = false;
      const w = menu.offsetWidth || 168;
      const h = menu.offsetHeight || 200;
      menu.style.left = Math.min(x, window.innerWidth - w - 8) + 'px';
      menu.style.top = Math.min(y, window.innerHeight - h - 8) + 'px';
      menu.querySelectorAll('[data-act]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
        btn.addEventListener('click', /** Handle click for btn; run hideCtx and runCtx. */ async function () {
          hideCtx();
          runCtx(btn.getAttribute('data-act'));
        });
      });
    }

    let ctxTarget = null;
    /** Compute run ctx. */
    function runCtx(act) {
      const t = ctxTarget || {};
      if (act === 'cut') cutBlock(t.blockId);
      else if (act === 'copy') copyBlock(t.blockId);
      else if (act === 'paste') pasteAt(t.blockId, t.page);
      else if (act === 'duplicate') duplicateBlock(t.blockId);
      else if (act === 'delete') deleteBlock(t.blockId);
      else if (act === 'edit') editObject(t.blockId);
      else if (act === 'photolab') state.onEdit({ type: 'photolab', id: t.blockId });
      else if (act === 'add-page') addPage(t.page);
      else if (act === 'delete-page') deletePage(t.page);
    }

    /** Copy block. */
    function copyBlock(id) {
      const block = byId(id);
      if (!block) return;
      state.clip = M().cloneBlock(block);
      try {
        if (navigator.clipboard && block.text) navigator.clipboard.writeText(block.text);
      } catch (_) {}
    }

    /** Compute cut block. */
    function cutBlock(id) {
      copyBlock(id);
      deleteBlock(id);
    }

    /** Delete block. */
    function deleteBlock(id) {
      if (!id || !byId(id)) return;
      pushHist('del');
      M().removeBlock(state.doc, id);
      renderPages();
      commit();
    }

    /** Duplicate block. */
    function duplicateBlock(id) {
      const block = byId(id);
      if (!block) return;
      pushHist('dup');
      M().insertAfter(state.doc, id, M().cloneBlock(block));
      renderPages();
      commit();
    }

    /** Compute paste at. */
    function pasteAt(afterId, pageIndex) {
      if (!state.clip) return;
      pushHist('paste');
      const copy = M().cloneBlock(state.clip);
      if (afterId && byId(afterId)) M().insertAfter(state.doc, afterId, copy);
      else {
        const page = state.lastLayout && state.lastLayout.pages[pageIndex || 0];
        const last = page && page.blockIds && page.blockIds[page.blockIds.length - 1];
        if (last) M().insertAfter(state.doc, last, copy);
        else state.doc.content.push(copy);
      }
      if (copy.type === 'qr' || copy.type === 'stamp' || copy.type === 'barcode' || copy.type === 'signature' || copy.type === 'chart') {
        M().registerObject(state.doc, copy);
      }
      renderPages();
      commit();
    }

    /** Compute edit object. */
    async function editObject(id) {
      const block = byId(id);
      if (!block) return;
      state.focusId = id;
      if (block.type === 'chart') state.onEdit({ type: 'chart', id: id });
      else if (block.type === 'figure') state.onEdit({ type: 'photolab', id: id });
      else if (block.type === 'stamp' && typeof WriterStudios !== 'undefined') WriterStudios.open('stamp', { block: block });
      else if (block.type === 'qr') {
        const next = await MoreDialog.prompt('QR content', block.value || '');
        if (next == null) return;
        pushHist('qr');
        block.value = next.trim();
        renderPages();
        commit();
      }
    }

    /** Compute sheet text. Returns the value selected by the condition. */
    function sheetText(blocks) {
      const hit = (blocks || []).find(/** Complete find. */ function (b) {
        return b && typeof b.text === 'string' && b.text.trim();
      });
      if (!hit) return 'Empty page';
      const text = hit.text.trim().replace(/\s+/g, ' ');
      return text.length > 72 ? text.slice(0, 69) + '…' : text;
    }

    /** Add page. */
    function addPage(pageIndex) {
      if (state._pageOp) return;
      state._pageOp = true;
      try {
        pushHist('page');
        const layout = L().insertSheet(state.doc, pageIndex, state.measuredHeights || null);
        renderPages();
        commit();
        const el = layout && layout.insertedId && host.querySelector('[data-block="' + layout.insertedId + '"]');
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
      } finally {
        state._pageOp = false;
      }
    }

    /** Delete page. */
    async function deletePage(pageIndex, opts) {
      opts = opts || {};
      if (state._pageOp) return false;
      const pages = (state.lastLayout && state.lastLayout.pages) || [];
      if (pages.length <= 1) return false;
      const idx = pageIndex == null ? 0 : pageIndex;
      if (idx < 0 || idx >= pages.length) return false;
      if (!opts.skipConfirm && typeof MoreDialog !== 'undefined' && MoreDialog.confirm) {
        const ok = await MoreDialog.confirm('This page moves to Trash. You can restore it from the Trash tab.', {
          title: 'Delete page ' + (idx + 1) + '?',
          confirmLabel: 'Delete',
          danger: true,
        });
        if (!ok) return false;
      }
      if (state._pageOp) return;
      state._pageOp = true;
      try {
        const fresh = (state.lastLayout && state.lastLayout.pages) || [];
        if (fresh.length <= 1) return;
        pushHist('delpage');
        const item = L().extractSheet
          ? L().extractSheet(state.doc, idx, state.measuredHeights || null)
          : null;
        if (!item) return;
        if (!Array.isArray(state.doc.trash)) state.doc.trash = [];
        state.doc.trash.push({
          id: M().uid('trash'),
          at: Date.now(),
          pageIndex: item.pageIndex,
          label: sheetText(item.removed),
          removed: item.removed,
          insertBeforeId: item.insertBeforeId,
        });
        renderPages({ full: true, allPages: true });
        commit();
        if (state.onTrash) state.onTrash();
        return true;
      } finally {
        state._pageOp = false;
      }
    }

    /** Restore page. */
    function restorePage(trashId) {
      if (!trashId || !Array.isArray(state.doc.trash)) return;
      const i = state.doc.trash.findIndex(/** Reuse t and match t.id to trash id. */ function (t) { return t && t.id === trashId; });
      if (i < 0) return;
      const item = state.doc.trash[i];
      pushHist('restorepage');
      if (L().restoreSheet) L().restoreSheet(state.doc, item);
      state.doc.trash.splice(i, 1);
      renderPages({ full: true, allPages: true });
      commit();
    }

    /** Clear frames. */
    function clearFrames(except) {
      host.querySelectorAll('.w-obj.is-on,.w-fig.is-on,.w-table-wrap.is-on,.w-chart.is-on').forEach(/** Apply n.classList.remove to this entry. */ function (n) {
        if (except && n === except) return;
        n.classList.remove('is-on');
      });
    }

    /** Check whether page surface. */
    function isPageSurface(t) {
      if (!t || !t.closest) return false;
      if (t.closest('[data-block],[data-object],[data-add-page],button,a,input,textarea,select,label')) return false;
      return !!t.closest('.w-page,.w-body,.w-region,.w-page-fit');
    }

    /** Compute place caret on page. */
    function placeCaretOnPage(e) {
      const page = e.target.closest && e.target.closest('[data-page]');
      if (!page || !state.doc) return;
      const y = e.clientY;
      let afterEl = null;
      page.querySelectorAll('[data-block]').forEach(/** Update afterEl from page.querySelectorAll. */ function (el) {
        const box = el.getBoundingClientRect();
        if (y >= box.top - 4) afterEl = el;
      });
      const afterId = afterEl ? afterEl.getAttribute('data-block') : '';
      const afterBlock = afterId ? byId(afterId) : null;
      if (afterBlock && M().isTextBlock(afterBlock) && !(afterBlock.text || '').length) {
        const el = host.querySelector('[data-block="' + afterBlock.id + '"][contenteditable="true"]');
        if (el) {
          state.focusId = afterBlock.id;
          restoreSelection(el, 0, 0);
          return;
        }
      }
      const idx = afterId ? (state.doc.content || []).findIndex(/** Reuse b and match b.id to after id. */ function (b) { return b && b.id === afterId; }) : -1;
      const next = idx >= 0 ? state.doc.content[idx + 1] : (state.doc.content || [])[0];
      const pageIds = (state.lastLayout.pages[Number(page.getAttribute('data-page'))] || {}).blockIds || [];
      if (next && pageIds.includes(next.id) && M().isTextBlock(next)) {
        const el = host.querySelector('[data-block="' + next.id + '"][contenteditable="true"]');
        if (el) {
          state.focusId = next.id;
          restoreSelection(el, 0, 0);
          return;
        }
      }
      if (typeof WriterEdition !== 'undefined' && WriterEdition.atCap && WriterEdition.atCap(state.doc)) return;
      const para = M().emptyParagraph();
      pushHist('insert');
      if (afterId) M().insertAfter(state.doc, afterId, para);
      else {
        const sheet = state.lastLayout.pages[Number(page.getAttribute('data-page'))] || {};
        const beforeId = pageIds[0] || sheet.createdByBreakId || sheet.closerBreakId;
        const before = state.doc.content.findIndex(/** Match b.id to before id. */ b => b.id === beforeId);
        if (before >= 0) state.doc.content.splice(before, 0, para);
        else if (sheet.openerBreakId) M().insertAfter(state.doc, sheet.openerBreakId, para);
        else state.doc.content.push(para);
      }
      renderPages({ changedIds: [para.id] });
      commit();
      const el = host.querySelector('[data-block="' + para.id + '"][contenteditable="true"]');
      state.focusId = para.id;
      if (el) restoreSelection(el, 0, 0);
    }

    /** Bind interact. */
    function bindInteract() {
      let drag = null;

      /** Scale the supplied value. */
      function scale() {
        return state.pageScale || 1;
      }

      /** Apply offset. */
      function applyOffset(el, block) {
        if (!el || !block) return;
        el.style.position = 'relative';
        el.style.left = (Number(block.dx) || 0) + 'px';
        el.style.top = (Number(block.dy) || 0) + 'px';
        el.style.zIndex = '8';
      }

      /** Compute wants edit. */
      function wantsEdit(t) {
        if (!t || !t.closest) return false;
        if (t.closest('[data-grab], [data-resize]')) return false;
        if (t.closest('td,th,[data-cell],figcaption,[data-field-input],[data-chrome]')) return true;
        return false;
      }

      host.addEventListener('dragstart', /** Handle dragstart for host; run e.target.closest and e.preventDefault. */ function (e) {
        if (e.target && e.target.closest && e.target.closest('[data-object]')) e.preventDefault();
      });

      host.addEventListener('pointerdown', /** Handle pointerdown for host; run t.closest and isFramedType. */ function (e) {
        if (e.button !== 0) return;
        const t = e.target;
        if (!t || !t.closest) return;
        const resize = t.closest('[data-resize]');
        const grab = t.closest('[data-grab]');
        const obj = t.closest('[data-object]');
        if (!obj || !isFramedType(obj.getAttribute('data-object'))) {
          clearFrames();
          return;
        }
        if (!resize && !grab && wantsEdit(t)) return;

        const id = obj.getAttribute('data-block');
        const block = byId(id);
        if (!block) return;
        e.preventDefault();
        e.stopPropagation();
        try { obj.setPointerCapture(e.pointerId); } catch (_) {}
        document.body.classList.add(resize ? 'wr-resizing' : 'wr-grabbing');
        obj.classList.add('is-on');
        state.focusId = id;

        if (resize) {
          drag = {
            kind: 'resize',
            id: id,
            pointerId: e.pointerId,
            el: obj,
            x: e.clientX,
            y: e.clientY,
            w: block.width || block.size || 180,
            h: block.height || block.size || 180,
            pct: block.widthPct || 100,
          };
          return;
        }
        drag = {
          kind: 'move',
          id: id,
          pointerId: e.pointerId,
          el: obj,
          x: e.clientX,
          y: e.clientY,
          dx: Number(block.dx) || 0,
          dy: Number(block.dy) || 0,
        };
      });

      host.addEventListener('pointermove', /** Handle pointermove for host; run byId and scale. */ function (e) {
        if (!drag) return;
        if (drag.pointerId != null && e.pointerId !== drag.pointerId) return;
        const block = byId(drag.id);
        if (!block) return;
        const s = scale() || 1;
        if (drag.kind === 'resize') {
          const dx = (e.clientX - drag.x) / s;
          const dy = (e.clientY - drag.y) / s;
          if (block.type === 'table') {
            block.widthPct = Math.max(25, Math.min(100, Math.round(drag.pct + dx / 4)));
            const el = drag.el.querySelector('table');
            if (el) el.style.width = block.widthPct + '%';
          } else if (block.type === 'figure') {
            block.width = Math.max(80, Math.round(drag.w + dx));
            const img = drag.el.querySelector('img');
            if (img) img.style.width = Math.min(block.width, 640) + 'px';
          } else if (block.type === 'stamp' || block.type === 'qr' || block.type === 'signature') {
            const next = Math.max(48, Math.round(drag.w + dx));
            block.size = next;
            if (block.design) block.design.size = next;
            const vis = drag.el.querySelector('svg, img');
            if (vis) {
              vis.setAttribute('width', String(next));
              vis.setAttribute('height', String(next));
              vis.style.width = next + 'px';
              vis.style.height = next + 'px';
            }
          } else if (block.type === 'chart' || block.type === 'barcode') {
            block.width = Math.max(80, Math.round((drag.w || 200) + dx));
            if (block.height) block.height = Math.max(40, Math.round((drag.h || 64) + dy));
            drag.el.style.width = block.width + 'px';
          }
          return;
        }
        block.dx = Math.round(drag.dx + (e.clientX - drag.x) / s);
        block.dy = Math.round(drag.dy + (e.clientY - drag.y) / s);
        applyOffset(drag.el, block);
      });

      /** End drag. */
      function endDrag(e) {
        if (!drag) return;
        if (e && drag.pointerId != null && e.pointerId !== drag.pointerId) return;
        document.body.classList.remove('wr-grabbing', 'wr-resizing');
        try { if (drag.el && e) drag.el.releasePointerCapture(e.pointerId); } catch (_) {}
        pushHist(drag.kind === 'resize' ? 'resize' : 'move');
        drag = null;
        renderPages();
        commit();
      }

      host.addEventListener('pointerup', endDrag);
      host.addEventListener('pointercancel', endDrag);
      host.addEventListener('lostpointercapture', /** Handle lostpointercapture for host; run document.body.classList.remove and pushHist. */ function () {
        if (drag) {
          document.body.classList.remove('wr-grabbing', 'wr-resizing');
          pushHist(drag.kind === 'resize' ? 'resize' : 'move');
          drag = null;
          renderPages();
          commit();
        }
      });
      host.addEventListener('contextmenu', /** Handle contextmenu for host; run e.target.closest and e.preventDefault. */ function (e) {
        const obj = e.target.closest && e.target.closest('[data-block]');
        const pageEl = e.target.closest && e.target.closest('[data-page]');
        if (!obj && !pageEl) return;
        e.preventDefault();
        const page = pageEl ? Number(pageEl.getAttribute('data-page') || 0) : 0;
        const blockId = obj && obj.getAttribute('data-block');
        const block = blockId && byId(blockId);
        ctxTarget = { blockId: blockId, page: page };
        const items = [];
        if (block) {
          items.push({ id: 'cut', label: 'Cut' }, { id: 'copy', label: 'Copy' }, { id: 'duplicate', label: 'Duplicate' });
          if (state.clip) items.push({ id: 'paste', label: 'Paste' });
          if (block.type === 'stamp' || block.type === 'chart' || block.type === 'qr') {
            items.push({ id: 'edit', label: 'Edit' });
          }
          if (block.type === 'figure' && block.src) {
            items.push({ id: 'photolab', label: 'Edit in PhotoLab' });
          }
          items.push({ id: 'delete', label: 'Delete' }, 'sep');
        } else if (state.clip) {
          items.push({ id: 'paste', label: 'Paste' });
        }
        items.push({ id: 'add-page', label: 'Add page' });
        const pages = (state.lastLayout && state.lastLayout.pages) || [];
        if (pages.length > 1) items.push({ id: 'delete-page', label: 'Delete page' });
        showCtx(e.clientX, e.clientY, items);
      });
      document.addEventListener('click', hideCtx);
    }

    /** Bind the supplied value. */
    function bind() {
      host.addEventListener('beforeinput', /** Handle beforeinput for host; run opts.getWritingPreferences and WriterTrack.isEnabled. */ function (event) {
        if (!opts.getWritingPreferences || !opts.getWritingPreferences().smartPunctuation || typeof WriterWriting === 'undefined' || event.isComposing || event.inputType !== 'insertText' || !event.data || event.data.length !== 1 || typeof WriterTrack !== 'undefined' && WriterTrack.isEnabled(state.doc)) return;
        const element = event.target.closest?.('[data-block][contenteditable=true]'), range = selectionRange(), block = element && byId(element.dataset.block);
        if (!range?.collapsed || range.id !== block?.id) return;
        const edit = WriterWriting.typing(block, range.from, event.data); if (!edit) return;
        event.preventDefault(); pushHist('type:' + block.id); WriterWriting.replace(state.doc, block, range.from, range.from, event.data); pushHist('smart-punctuation'); WriterWriting.replace(state.doc, block, edit.from, edit.to + event.data.length, edit.replacement); state.focusId = block.id;
        renderPages({ changedIds: [block.id] }); const next = host.querySelector('[data-block="' + block.id + '"][contenteditable=true]'); restoreSelection(next, edit.from + edit.replacement.length, edit.from + edit.replacement.length); commit('type:' + block.id);
      });
      host.addEventListener('input', onInput);
      host.addEventListener('keydown', onKeydown);
      document.addEventListener('selectionchange', /** Handle selectionchange for document; run rememberSelection and selectionRange. */ function () {
        rememberSelection(selectionRange());
      });
      host.addEventListener('click', /** Handle click for host; run e.target.closest and e.preventDefault. */ function (e) {
        const btn = e.target.closest && e.target.closest('[data-edit-photolab]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        const id = btn.getAttribute('data-edit-photolab');
        if (id) state.focusId = id;
        state.onEdit({ type: 'photolab', id: id });
      });
      host.addEventListener('focusin', /** Handle focusin for host; run e.target.closest and el.getAttribute. */ function (e) {
        const el = e.target.closest && e.target.closest('[data-block]');
        const id = el && el.getAttribute('data-block');
        if (id) state.focusId = id;
      });
      host.addEventListener('change', /** Handle change for host; run t.getAttribute and onInput. */ function (e) {
        const t = e.target;
        if (t && t.getAttribute && t.getAttribute('data-field-input')) onInput(e);
      });
      host.addEventListener('click', /** Handle click for host; run e.target.closest and isFramedType. */ function (e) {
        const obj = e.target.closest && e.target.closest('[data-object]');
        const framed = obj && isFramedType(obj.getAttribute('data-object'));
        clearFrames(framed ? obj : null);
        if (framed) {
          obj.classList.add('is-on');
          obj.focus();
          const id = obj.getAttribute('data-block');
          if (id) state.focusId = id;
        } else if (isPageSurface(e.target)) {
          placeCaretOnPage(e);
        }
        if (state.docSelected && e.target && !e.target.closest('[data-cmd]')) {
          clearDocSel();
        }
      });
      host.addEventListener('dblclick', /** Handle dblclick for host; run e.target.closest and e.preventDefault. */ async function (e) {
        const chart = e.target.closest && e.target.closest('[data-object="chart"]');
        if (chart) {
          e.preventDefault();
          const id = chart.getAttribute('data-block');
          if (id) state.focusId = id;
          state.onEdit({ type: 'chart', id: id });
          return;
        }
        const qr = e.target.closest && e.target.closest('[data-object="qr"]');
        if (qr) {
          const block = byId(qr.getAttribute('data-block'));
          if (!block) return;
          const next = await MoreDialog.prompt('QR content', block.value || '');
          if (next == null) return;
          pushHist('qr');
          block.value = next.trim();
          renderPages();
          commit();
          return;
        }
        const bar = e.target.closest && e.target.closest('[data-object="barcode"]');
        if (bar) {
          const block = byId(bar.getAttribute('data-block'));
          if (!block) return;
          const next = await MoreDialog.prompt('Barcode value', block.value || '');
          if (next == null) return;
          pushHist('barcode');
          block.value = next.trim();
          renderPages();
          commit();
          return;
        }
        const stamp = e.target.closest && e.target.closest('[data-object="stamp"]');
        if (stamp && typeof WriterStudios !== 'undefined') {
          e.preventDefault();
          const id = stamp.getAttribute('data-block');
          if (id) state.focusId = id;
          WriterStudios.open('stamp', { block: byId(id) });
        }
      });
    }

    /** Set doc. */
    function setDoc(next) {
      state.doc = M().ensureDoc(next);
      state._allPainted = false;
      state.measuredHeights = null;
      state.lastLayout = null;
      renderPages();
    }
    const documentHistories = new Map();
    let documentKey = '';
    /** Compute switch document. */
    function switchDocument(next, key) {
      if (documentKey) documentHistories.set(documentKey, state.hist);
      documentKey = key;
      state.hist = documentHistories.get(key) || H().create();
      if (documentHistories.size > 4) documentHistories.delete(documentHistories.keys().next().value);
      state.focusId = null; state.stickySel = null; state.docSelected = false;
      state.findHit = null; state.proofHits = []; state.typeToken++;
      setDoc(next);
    }

    /** Replace document. */
    function replaceDocument(next, options) {
      pushHist('replace');
      state.doc = M().ensureDoc(next);
      state._allPainted = false;
      state.measuredHeights = null;
      renderPages({ full: true });
      if (!options?.saved) commit();
    }

    /** Read doc. Returns doc from state. */
    function getDoc() {
      return state.doc;
    }

    /** Compute undo. */
    function undo() {
      if (H().undo(state.hist, state.doc)) {
        const ids = H().lastTouched ? H().lastTouched() : [];
        state._suppressInput = true;
        renderPages(ids.length ? { changedIds: ids } : { full: true });
        state._suppressInput = false;
        commit();
      }
    }
    /** Compute redo. */
    function redo() {
      if (H().redo(state.hist, state.doc)) {
        const ids = H().lastTouched ? H().lastTouched() : [];
        state._suppressInput = true;
        renderPages(ids.length ? { changedIds: ids } : { full: true });
        state._suppressInput = false;
        commit();
      }
    }

    /** Find replace. Returns n. */
    function findReplace(q, r, findOpts) {
      pushHist('find');
      const n = M().findReplace(state.doc, q, r, findOpts);
      renderPages();
      commit();
      return n;
    }

    /** Compute page setup. */
    function pageSetup(size, orientation, margins) {
      pushHist('page');
      if (size) M().applyPageSize(state.doc, size, orientation || state.doc.pageSetup.orientation);
      if (margins) state.doc.pageSetup.margins = Object.assign({}, state.doc.pageSetup.margins, margins);
      renderPages();
      commit();
    }

    /** Apply align. */
    function applyAlign(align) {
      const range = markRange();
      const id = range ? range.id : state.focusId;
      const block = byId(id);
      if (!block || !M().isTextBlock(block)) return;
      pushHist('align');
      M().setBlockAlign(block, align);
      state._suppressInput = true;
      if (!paintBlockStyle(block)) renderPages({ changedIds: [block.id] });
      state._suppressInput = false;
      commit();
    }

    /** Apply font. */
    function applyFont(family, size) {
      const range = markRange();
      const id = range ? range.id : state.focusId;
      const block = byId(id);
      if (!block || !M().isTextBlock(block)) return;
      pushHist('font');
      M().setBlockFont(block, family, size);
      state._suppressInput = true;
      if (!paintBlockStyle(block)) renderPages({ changedIds: [block.id] });
      state._suppressInput = false;
      commit();
    }

    /** Set zoom. Returns zoom from state. */
    function setZoom(z) {
      const pct = Math.max(40, Math.min(160, Math.round(Number(z) * 100)));
      state.zoom = pct / 100;
      renderPages();
      return state.zoom;
    }

    /** Compute stats. Returns an object containing pages, words, zoom, readingMinutes, flesch. */
    function stats() {
      const pages = L().paginate(state.doc).pages.length;
      const words = M().wordCount(state.doc);
      const coach = (typeof WriterCoach !== 'undefined' && WriterCoach.stats) ? WriterCoach.stats(state.doc) : null;
      return {
        pages: pages,
        words: words,
        zoom: state.zoom,
        readingMinutes: coach ? coach.readingMinutes : (words ? Math.max(1, Math.round(words / 220)) : 0),
        flesch: coach ? coach.flesch : null,
      };
    }

    /** Insert image. */
    function insertImage(dataUrl, meta) {
      meta = meta || {};
      insertBlock(/** Complete insertBlock; reuse fig. */ function () {
        const fig = M().figureBlock(dataUrl, {
          alt: meta.alt || '',
          width: meta.width,
          height: meta.height,
          assetId: meta.assetId || '',
        });
        if (meta.assetId) {
          if (!Array.isArray(state.doc.assetIds)) state.doc.assetIds = [];
          if (state.doc.assetIds.indexOf(meta.assetId) < 0) state.doc.assetIds.push(meta.assetId);
        }
        if (typeof WriterBrand !== 'undefined' && WriterBrand.trackAsset) {
          WriterBrand.trackAsset(state.doc, meta.assetId);
        }
        return fig;
      });
    }

    bind();
    bindInteract();
    window.addEventListener('resize', /** Handle resize for window; run renderPages. */ function () {
      if (state.doc) renderPages();
    });

    /** Focus block. */
    function focusBlock(id) {
      if (!id) return;
      state.focusId = id;
      renderPages();
      const stageEl = host.querySelector('[data-writer-pages]');
      const el = stageEl && stageEl.querySelector('[data-block="' + id + '"]');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (el && el.focus) {
        try { el.focus(); } catch (_) {}
      }
    }

    /** Compute type blocks. Returns an object containing ok, cancelled, doc. */
    async function typeBlocks(specs, opts) {
      opts = opts || {};
      const list = (specs || []).filter(/** Reuse spec and trim the supplied value. */ function (spec) {
        return spec && String(spec.text || '').trim();
      });
      if (!list.length || !state.doc) return { ok: false, doc: state.doc };
      const myToken = ++state.typeToken;
      const pageBg = (state.doc.pageSetup && state.doc.pageSetup.background) || '#ffffff';
      const ink = readableInk('#111827', pageBg) || '#111827';
      const made = list.map(/** Build a result with block, text. */ function (spec) {
        let block;
        if (spec.type === 'heading') block = M().headingBlock(Math.min(3, Math.max(1, Number(spec.level) || 1)), '');
        else if (spec.type === 'listItem') block = M().listItemBlock(!!spec.ordered, '');
        else block = M().emptyParagraph();
        block.color = ink;
        return { block: block, text: String(spec.text).trim() };
      });
      pushHist('compose');
      const content = state.doc.content || [];
      const onlyEmpty = content.length === 1 && M().isTextBlock(content[0]) && !String(content[0].text || '').trim();
      if (opts.replace) {
        const kept = content.filter(/** Reuse b and exclude m.is text block. */ function (b) { return b && !M().isTextBlock(b); });
        state.doc.content = made.map(/** Select item.block. */ function (item) { return item.block; }).concat(kept);
      } else if (onlyEmpty) {
        state.doc.content = made.map(/** Select item.block. */ function (item) { return item.block; });
      } else {
        let after = state.focusId && content.some(/** Match b.id to state.focus id. */ function (b) { return b.id === state.focusId; })
          ? state.focusId
          : content[content.length - 1].id;
        made.forEach(/** Update after from made. */ function (item) {
          M().insertAfter(state.doc, after, item.block);
          after = item.block.id;
        });
      }
      state.focusId = made[0].block.id;
      state.measuredHeights = null;
      state._suppressInput = true;
      state._allPainted = false;
      renderPages({ full: true });
      if (document.body) document.body.classList.add('writer-typing');

      /** Compute cancelled. */
      function cancelled() { return state.typeToken !== myToken; }
      /** Handle escape. */
      function onEscape(e) {
        if (e.key !== 'Escape') return;
        state.typeToken += 1;
        e.preventDefault();
      }
      document.addEventListener('keydown', onEscape);

      /** Paint block. Returns el. */
      function paint(block) {
        const el = host.querySelector('[data-block="' + block.id + '"]');
        if (!el) return null;
        el.innerHTML = renderInline(block.text || '', []);
        el.style.color = ink;
        el.classList.add('w-typing');
        return el;
      }
      /** Compute clipped. */
      function clipped(el) {
        const page = el.closest && el.closest('.w-page');
        if (!page) return false;
        return el.getBoundingClientRect().bottom > page.getBoundingClientRect().bottom - 6;
      }

      let ticks = 0;
      try {
        for (let i = 0; i < made.length; i++) {
          if (cancelled()) break;
          const block = made[i].block;
          const full = made[i].text;
          state.focusId = block.id;
          let el = paint(block);
          if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          for (let c = 1; c <= full.length; c++) {
            if (cancelled()) break;
            block.text = full.slice(0, c);
            el = paint(block);
            const ch = full.charAt(c - 1);
            if (el && clipped(el)) {
              if (state.measuredHeights) delete state.measuredHeights[block.id];
              renderPages({ full: true });
              el = paint(block);
              if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }
            ticks += 1;
            if (ticks % 20 === 0) {
              try { state.onRender(state.doc); } catch (_) {}
              if (opts.onTick) opts.onTick({ blockId: block.id, index: c, length: full.length });
            }
            const delay = /[.!?]/.test(ch) ? 52 : (ch === ' ' ? 16 : 13);
            await new Promise(/** Connect completion and rejection for the type blocks promise. */ function (resolve) { setTimeout(resolve, delay); });
          }
          const done = host.querySelector('[data-block="' + block.id + '"]');
          if (done) done.classList.remove('w-typing');
          if (state.measuredHeights) delete state.measuredHeights[block.id];
          if (i < made.length - 1) {
            await new Promise(/** Connect completion and rejection for the type blocks promise. */ function (resolve) { setTimeout(resolve, 90); });
          }
        }
      } finally {
        document.removeEventListener('keydown', onEscape);
        state._suppressInput = false;
        if (document.body) document.body.classList.remove('writer-typing');
        const marks = host.querySelectorAll('.w-typing');
        for (let n = 0; n < marks.length; n++) marks[n].classList.remove('w-typing');
        state.measuredHeights = null;
        state._allPainted = false;
        renderPages({ full: true });
        commit();
      }
      return { ok: !cancelled(), cancelled: cancelled(), doc: state.doc };
    }

    return {
      setDoc: setDoc,
      switchDocument: switchDocument,
      clearDocumentHistories: /** Clear document histories. */ function () { documentHistories.clear(); state.hist = H().create(); },
      getFocusId: /** Read focus id. */ function () { return state.focusId || ''; },
      getDoc: getDoc,
      replaceDocument: replaceDocument,
      render: renderPages,
      applyMark: applyMark,
      selectionRange: selectionRange,
      selectAll: selectAll,
      deleteSelection: deleteSelection,
      isDocSelected: /** Check whether doc selected. */ function () { return !!state.docSelected; },
      getDocText: docPlainText,
      capturePainter: capturePainter,
      changeIndent: changeIndent,
      applyStyle: applyStyle,
      insertTable: /** Insert table. */ function (r, c, opts) { insertBlock(/** Complete insertBlock; compute table block. */ function () { return M().tableBlock(r, c, opts); }); },
      insertBreak: /** Insert break. */ function () { insertBlock(/** Complete insertBlock; compute page break block. */ function () { return M().pageBreakBlock(); }); },
      insertColumnBreak: /** Insert column break. */ function () { insertBlock(/** Complete insertBlock; compute column break block. */ function () { return M().columnBreakBlock(); }); },
      insertSectionBreak: /** Insert section break. */ function (opts) {
        pushHist('section');
        let block;
        if (typeof WriterSections !== 'undefined' && WriterSections.startNewSection) {
          block = WriterSections.startNewSection(state.doc, opts || {}).block;
        } else {
          block = M().sectionBreakBlock(opts || {});
        }
        const range = selectionRange();
        const id = range ? range.id : (state.doc.content[state.doc.content.length - 1] || {}).id;
        if (!id) state.doc.content.push(block);
        else M().insertAfter(state.doc, id, block);
        renderPages();
        commit();
      },
      setDifferentFirstPage: /** Set different first page. */ function (on, sectionIndex) {
        pushHist('firstpage');
        M().setDifferentFirstPage(state.doc, on, sectionIndex);
        renderPages();
        commit();
      },
      getDifferentFirstPage: /** Read different first page. */ function (sectionIndex) {
        const sections = state.doc.sections || [];
        const sec = sections[sectionIndex || 0] || sections[0];
        return !!(sec && sec.differentFirstPage);
      },
      insertImage: insertImage,
      insertQr: /** Insert qr. */ function (value, size) {
        insertBlock(/** Complete insertBlock; compute qr block. */ function () { return M().qrBlock(value, size); });
      },
      insertBarcode: /** Insert barcode. */ function (value, opts) {
        insertBlock(/** Complete insertBlock; compute barcode block. */ function () { return M().barcodeBlock(value, opts); });
      },
      insertStamp: /** Insert stamp. */ function (label, opts) {
        insertBlock(/** Complete insertBlock; compute stamp block. */ function () { return M().stampBlock(label, opts); });
      },
      updateStamp: /** Update stamp. */ function (id, opts) {
        const block = byId(id);
        if (!block || block.type !== 'stamp') return;
        pushHist('stamp');
        const next = M().stampBlock((opts && opts.design && opts.design.center) || (opts && opts.label) || block.label, opts);
        block.label = next.label;
        block.color = next.color;
        block.size = next.size;
        block.design = next.design;
        if (opts && opts.src) block.src = opts.src;
        renderPages();
        commit();
      },
      focusedBlock: /** Compute focused block. Returns the result of byId. */ function () { return byId(state.focusId); },
      addPage: addPage,
      deletePage: deletePage,
      restorePage: restorePage,
      insertSignature: /** Insert signature. */ function (opts) {
        insertBlock(/** Complete insertBlock; compute signature block. */ function () { return M().signatureBlock(opts); });
      },
      insertField: /** Insert field. */ function (opts) {
        insertBlock(/** Complete insertBlock; compute field block. */ function () { return M().fieldBlock(opts); });
      },
      insertChart: /** Insert chart. */ function (opts) {
        insertBlock(/** Complete insertBlock; compute chart block. */ function () { return M().chartBlock(opts); });
      },
      insertToc: /** Insert toc. */ function (opts) {
        insertBlock(/** Complete insertBlock; reuse block. */ function () {
          const block = M().tocBlock(opts || {});
          if (typeof WriterToc !== 'undefined' && WriterToc.refresh) WriterToc.refresh(block, state.doc);
          return block;
        });
      },
      refreshToc: /** Refresh toc. */ function (id) {
        const block = byId(id);
        if (!block || block.type !== 'toc') return;
        pushHist('toc');
        if (typeof WriterToc !== 'undefined' && WriterToc.refresh) WriterToc.refresh(block, state.doc);
        renderPages();
        commit();
      },
      insertBlocks: /** Insert blocks. */ function (blocks) {
        if (!blocks || !blocks.length) return;
        pushHist('blocks');
        const range = selectionRange();
        let last = range ? range.id : (state.doc.content[state.doc.content.length - 1] || {}).id;
        blocks.forEach(/** Update last from blocks. */ function (b) {
          M().insertAfter(state.doc, last, b);
          last = b.id;
        });
        renderPages();
        commit();
      },
      updateChart: /** Update chart. */ function (id, patch) {
        const block = byId(id);
        if (!block || block.type !== 'chart') return;
        pushHist('chart');
        Object.keys(patch || {}).forEach(/** Update block.k from Object.keys. */ function (k) { block[k] = patch[k]; });
        renderPages();
        commit();
      },
      insertCitation: /** Insert citation. Returns an object containing ok. */ function (source) {
        const R = typeof WriterResearch !== 'undefined' ? WriterResearch : null;
        if (!R || !R.canInsert(source)) return { ok: false, error: 'Only a verified DOI can be inserted.' };
        pushHist('cite');
        R.upsertSource(state.doc, source);
        const range = selectionRange();
        let block = range ? byId(range.id) : byId(state.focusId);
        if (!block || !M().isTextBlock(block)) {
          block = (state.doc.content || []).filter(/** Check whether text block. */ function (b) { return M().isTextBlock(b); }).pop();
        }
        if (!block) {
          block = M().emptyParagraph();
          state.doc.content.push(block);
        }
        const cite = (R.formatInText || R.formatApaInText)(source, R.getStyle ? R.getStyle(state.doc) : 'apa');
        const at = range ? (range.collapsed ? range.from : range.to) : (block.text || '').length;
        const chunk = (range && !range.collapsed ? ' ' : '') + cite;
        M().insertText(block, at, chunk, { type: 'citation', sourceId: source.id });
        renderPages();
        commit();
        return { ok: true };
      },
      insertBibliography: /** Insert bibliography. */ function () {
        const exists = (state.doc.content || []).some(/** Check b.type against citationGroup. */ function (b) { return b.type === 'citationGroup'; });
        if (!exists) {
          insertBlock(/** Complete insertBlock; compute citation group block. */ function () { return M().citationGroupBlock(); });
        } else {
          renderPages();
          commit();
        }
      },
      insertFootnote: /** Insert footnote. Returns an object containing ok, note. */ function (text) {
        if (typeof WriterNotes === 'undefined') return { ok: false };
        pushHist('footnote');
        WriterNotes.ensure(state.doc);
        const note = WriterNotes.addFootnote(state.doc, text);
        const range = selectionRange();
        let block = range ? byId(range.id) : byId(state.focusId);
        if (!block || !M().isTextBlock(block)) {
          block = (state.doc.content || []).filter(/** Check whether text block. */ function (b) { return M().isTextBlock(b); }).pop();
        }
        if (!block) {
          block = M().emptyParagraph();
          state.doc.content.push(block);
        }
        const at = range ? (range.collapsed ? range.from : range.to) : (block.text || '').length;
        M().insertText(block, at, '1', { type: 'footnote', noteId: note.id });
        WriterNotes.renumber(state.doc);
        renderPages();
        commit();
        return { ok: true, note: note };
      },
      insertXref: /** Insert xref. Returns an object containing ok. */ function (targetId) {
        if (typeof WriterNotes === 'undefined' || !targetId) return { ok: false };
        pushHist('xref');
        const target = WriterNotes.targetOf(state.doc, targetId);
        if (!target) return { ok: false, error: 'Target not found' };
        const range = selectionRange();
        let block = range ? byId(range.id) : byId(state.focusId);
        if (!block || !M().isTextBlock(block)) {
          block = (state.doc.content || []).filter(/** Check whether text block. */ function (b) { return M().isTextBlock(b); }).pop();
        }
        if (!block) {
          block = M().emptyParagraph();
          state.doc.content.push(block);
        }
        const at = range ? (range.collapsed ? range.from : range.to) : (block.text || '').length;
        M().insertText(block, at, target.label, { type: 'xref', targetId: target.id, kind: target.kind });
        renderPages();
        commit();
        return { ok: true };
      },
      insertMergeField: /** Insert merge field. Returns an object containing ok, token. */ function (name) {
        if (typeof WriterMerge === 'undefined') return { ok: false };
        const token = WriterMerge.tokenFor(name);
        if (!token || token === '{{}}') return { ok: false };
        pushHist('mergefield');
        WriterMerge.ensure(state.doc);
        if (state.doc.mailMerge && state.doc.mailMerge.templateContent) {
          delete state.doc.mailMerge.templateContent;
        }
        const range = selectionRange();
        let block = range ? byId(range.id) : byId(state.focusId);
        if (!block || !M().isTextBlock(block)) {
          block = (state.doc.content || []).filter(/** Check whether text block. */ function (b) { return M().isTextBlock(b); }).pop();
        }
        if (!block) {
          block = M().emptyParagraph();
          state.doc.content.push(block);
        }
        let at = range ? range.from : (block.text || '').length;
        if (range && !range.collapsed && range.to > range.from) {
          const del = range.to - range.from;
          block.text = (block.text || '').slice(0, range.from) + (block.text || '').slice(range.to);
          block.marks = M().shiftMarks(block.marks, range.to, -del);
          at = range.from;
        }
        M().insertText(block, at, token, null);
        state.focusId = block.id;
        renderPages();
        commit();
        return { ok: true, token: token };
      },
      previewMerge: /** Compute preview merge. Returns result. */ function (index) {
        if (typeof WriterMerge === 'undefined') return { ok: false };
        const result = WriterMerge.preview(state.doc, index);
        if (!result.ok) return result;
        replaceDocument(result.doc);
        return result;
      },
      finishMerge: /** Compute finish merge. Returns result. */ function () {
        if (typeof WriterMerge === 'undefined') return { ok: false };
        const result = WriterMerge.mergeAll(state.doc);
        if (!result.ok) return result;
        replaceDocument(result.doc);
        if (result.doc.meta && result.doc.meta.title) {
          /* title update via onChange */
        }
        return result;
      },
      restoreMergeTemplate: /** Restore merge template. Returns r. */ function () {
        if (typeof WriterMerge === 'undefined') return { ok: false };
        pushHist('mergerestore');
        const r = WriterMerge.restoreTemplate(state.doc);
        if (r.ok) {
          renderPages();
          commit();
        }
        return r;
      },
      refreshNotes: /** Refresh notes. */ function () {
        if (typeof WriterNotes === 'undefined') return;
        pushHist('notes');
        WriterNotes.renumber(state.doc);
        renderPages();
        commit();
      },
      removeCitationSource: /** Remove citation source. */ function (sourceId) {
        const R = typeof WriterResearch !== 'undefined' ? WriterResearch : null;
        if (!R) return;
        pushHist('uncite');
        R.removeSource(state.doc, sourceId);
        renderPages();
        commit();
      },
      applyAlign: applyAlign,
      applyFont: applyFont,
      setZoom: setZoom,
      stats: stats,
      setHeaderEnabled: /** Set header enabled. */ function (on) {
        pushHist('chrome');
        M().setHeaderEnabled(state.doc, on);
        renderPages();
        commit();
      },
      setFooterEnabled: /** Set footer enabled. */ function (on) {
        pushHist('chrome');
        M().setFooterEnabled(state.doc, on);
        renderPages();
        commit();
      },
      setPageNumbers: /** Set page numbers. */ function (on) {
        pushHist('chrome');
        M().setPageNumbers(state.doc, on);
        renderPages();
        commit();
      },
      setBackground: /** Set background. */ function (color) {
        pushHist('page');
        state.doc.pageSetup.background = color || '#ffffff';
        renderPages();
        commit();
      },
      setColumns: /** Set columns. */ function (n) {
        pushHist('page');
        state.doc.pageSetup.columns = Math.max(1, Math.min(3, Number(n) || 1));
        renderPages();
        commit();
      },
      undo: undo,
      redo: redo,
      findReplace: findReplace,
      findNext: /** Find next. Returns an object containing ok, count, index, hit. */ function (query, dir, opts) {
        if (typeof WriterReview === 'undefined') return { ok: false, count: 0 };
        const matches = WriterReview.findMatches(state.doc, query, opts || {});
        if (!matches.length) {
          state.findHit = null;
          renderPages();
          return { ok: false, count: 0 };
        }
        const cur = (state.findHit && state.findHit.index != null) ? state.findHit.index : -1;
        const next = WriterReview.findNextIndex(matches, cur, dir < 0 ? -1 : 1);
        const hit = matches[next];
        state.findHit = {
          blockId: hit.blockId,
          from: hit.from,
          to: hit.to,
          index: next,
          query: query,
        };
        state.focusId = hit.blockId;
        renderPages();
        const el = stage.querySelector('[data-block="' + hit.blockId + '"]');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return { ok: true, count: matches.length, index: next, hit: hit };
      },
      clearFindHit: /** Clear find hit. */ function () {
        state.findHit = null;
        renderPages();
      },
      runProof: /** Compute run proof. Returns an object containing ok, issues, count. */ function () {
        if (typeof WriterReview === 'undefined') return { ok: false, issues: [] };
        const issues = WriterReview.proofScan(state.doc);
        state.proofHits = issues.filter(/** Complete issues.filter. */ function (i) { return i.to > i.from; }).slice(0, 120);
        renderPages();
        return { ok: true, issues: issues, count: issues.length };
      },
      applyProofFixes: /** Apply proof fixes. Returns r. */ function () {
        if (typeof WriterReview === 'undefined' || !WriterReview.applyAllFixes) return { ok: false, count: 0 };
        const issues = WriterReview.proofScan(state.doc);
        pushHist('proof-fix');
        const r = WriterReview.applyAllFixes(state.doc, issues);
        state.proofHits = [];
        renderPages();
        commit();
        return r;
      },
      clearProof: /** Clear proof. */ function () {
        state.proofHits = [];
        renderPages();
      },
      setSectionLocked: /** Set section locked. Returns the result of WriterSections.isLocked. */ function (on) {
        if (typeof WriterSections === 'undefined') return false;
        const focus = state.focusId;
        const idx = focus
          ? M().blockIndex(state.doc, focus)
          : 0;
        const secIdx = WriterSections.sectionIndexAtContent(state.doc, Math.max(0, idx));
        pushHist('lock');
        WriterSections.setLocked(state.doc, secIdx, on);
        renderPages();
        commit();
        return WriterSections.isLocked(state.doc, secIdx);
      },
      isSectionLocked: /** Check whether section locked. Returns the result of WriterSections.isContentIndexLocked. */ function () {
        if (typeof WriterSections === 'undefined') return false;
        const focus = state.focusId;
        const idx = focus ? M().blockIndex(state.doc, focus) : 0;
        return WriterSections.isContentIndexLocked(state.doc, Math.max(0, idx));
      },
      setTrackEnabled: /** Set track enabled. Returns enabled. */ function (on) {
        if (typeof WriterTrack === 'undefined') return false;
        pushHist('track');
        const enabled = WriterTrack.setEnabled(state.doc, on);
        renderPages();
        commit();
        return enabled;
      },
      isTrackEnabled: /** Check whether track enabled. */ function () {
        return typeof WriterTrack !== 'undefined' && WriterTrack.isEnabled(state.doc);
      },
      suggestDelete: /** Compute suggest delete. Returns r. */ function () {
        if (typeof WriterTrack === 'undefined') return { ok: false };
        const range = selectionRange();
        if (!range || range.collapsed) return { ok: false, error: 'Select text to delete' };
        pushHist('suggest');
        const r = WriterTrack.suggestDelete(state.doc, range.id, range.from, range.to);
        if (r.ok) { renderPages(); commit(); }
        return r;
      },
      suggestReplace: /** Compute suggest replace. Returns r. */ function (newText) {
        if (typeof WriterTrack === 'undefined') return { ok: false };
        const range = selectionRange();
        if (!range || range.collapsed) return { ok: false, error: 'Select text to replace' };
        pushHist('suggest');
        const r = WriterTrack.suggestReplace(state.doc, range.id, range.from, range.to, newText);
        if (r.ok) { renderPages(); commit(); }
        return r;
      },
      suggestInsert: /** Compute suggest insert. Returns r. */ function (newText) {
        if (typeof WriterTrack === 'undefined') return { ok: false };
        const range = selectionRange();
        let blockId = range ? range.id : state.focusId;
        let at = range ? range.from : 0;
        if (!blockId) {
          const last = (state.doc.content || []).filter(/** Check whether text block. */ function (b) { return M().isTextBlock(b); }).pop();
          if (last) { blockId = last.id; at = (last.text || '').length; }
        }
        if (!blockId) return { ok: false, error: 'Click in a paragraph first' };
        pushHist('suggest');
        const r = WriterTrack.suggestInsert(state.doc, blockId, at, newText);
        if (r.ok) { renderPages(); commit(); }
        return r;
      },
      acceptSuggestion: /** Accept suggestion. Returns r. */ function (id) {
        if (typeof WriterTrack === 'undefined') return { ok: false };
        pushHist('accept');
        const r = id ? WriterTrack.acceptOne(state.doc, id) : WriterTrack.acceptAll(state.doc);
        if (r.ok) { renderPages(); commit(); }
        return r;
      },
      rejectSuggestion: /** Reject suggestion. Returns r. */ function (id) {
        if (typeof WriterTrack === 'undefined') return { ok: false };
        pushHist('reject');
        const r = id ? WriterTrack.rejectOne(state.doc, id) : WriterTrack.rejectAll(state.doc);
        if (r.ok) { renderPages(); commit(); }
        return r;
      },
      nextSuggestion: /** Compute next suggestion. Returns n. */ function (dir) {
        if (typeof WriterTrack === 'undefined') return null;
        const cur = WriterTrack.active(state.doc);
        const n = WriterTrack.next(state.doc, cur && cur.id, dir);
        if (n) {
          WriterTrack.setActive(state.doc, n.id);
          state.focusId = n.blockId;
          renderPages();
          const el = stage.querySelector('[data-block="' + n.blockId + '"]');
          if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return n;
      },
      pageSetup: pageSetup,
      getSelection: selectionRange,
      getFocusId: /** Read focus id. Returns focus id from state. */ function () { return state.focusId; },
      goToBlock: focusBlock,
      focusBlock: focusBlock,
      showWritingHit: /** Show writing hit. */ function (hit) { state.proofHits = [hit]; state.focusId = hit.blockId; renderPages(); const el = host.querySelector('[data-block="' + hit.blockId + '"][contenteditable=true]'); if (el) { restoreSelection(el, hit.from, hit.to); el.scrollIntoView({ block: 'center' }); } },
      moveOutlineSection: /** Move outline section. Returns result. */ function (headingId, dir) {
        if (typeof WriterOutline === 'undefined') return { ok: false };
        pushHist('outline');
        const result = WriterOutline.moveSection(state.doc, headingId, dir);
        if (result.ok) {
          if (typeof WriterToc !== 'undefined' && WriterToc.refresh) {
            (state.doc.content || []).forEach(/** Apply WriterToc.refresh to this entry. */ function (b) {
              if (b && b.type === 'toc') WriterToc.refresh(b, state.doc);
            });
          }
          if (typeof WriterNotes !== 'undefined' && WriterNotes.renumber) WriterNotes.renumber(state.doc);
          renderPages();
          commit();
        }
        return result;
      },
      typeBlocks: typeBlocks,
    };
  }

  return { create, renderInline, parseEditable, readableInk };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterEditor = WriterEditor;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterEditor;
