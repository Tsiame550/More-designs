/**
 * writer/export.js — HTML, DOCX, PDF, and one-way Design / Studio / FormBuilder handoff.
 */
const WriterExport = (/** Initialize the export module in its private scope. */ () => {
  'use strict';

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Compute xml. Returns the transformed text. */
  function xml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /** Compute title of. */
  function titleOf(doc) {
    return (doc && doc.meta && doc.meta.title) || 'Untitled document';
  }

  /** Compute slug. */
  function slug(name) {
    return String(name || 'document').replace(/[^\w]+/g, ' ').trim().replace(/\s+/g, '-') || 'document';
  }

  /**
   * Inline renderer shared by every HTML surface (export, live page, print).
   * Deterministic: the same text + marks always yield the same markup, so the
   * live URL is byte-identical to the HTML export.
   */
  function inlineHtml(text, marks) {
    text = text || '';
    marks = (marks || []).filter(Boolean);
    const ghosts = marks.filter(/** Check m.type against tcInsert and select m.ghost. */ function (m) { return m.type === 'tcInsert' && m.ghost; });
    const spans = marks.filter(/** Exclude m.type against tcInsert. */ function (m) { return m.type !== 'tcInsert'; });
    /** Compute ghost at. Returns out. */
    function ghostAt(pos) {
      let out = '';
      ghosts.forEach(/** Update out from ghosts. */ function (m) {
        if (m.from === pos) {
          out += '<ins class="wr-ins" data-suggestion="' + esc(m.suggestionId || '') + '">' + esc(m.ghost) + '</ins>';
        }
      });
      return out;
    }
    if (!spans.length) return ghostAt(0) + esc(text) + (text.length ? ghostAt(text.length) : '');
    const pts = { 0: 1 };
    pts[text.length] = 1;
    spans.forEach(/** Update pts from spans. */ function (m) {
      if (m.from >= 0) pts[m.from] = 1;
      if (m.to >= 0) pts[m.to] = 1;
    });
    const uniq = Object.keys(pts).map(Number).sort(/** Compare a with b. */ function (a, b) { return a - b; });
    let html = ghostAt(0);
    for (let i = 0; i < uniq.length - 1; i++) {
      const a = uniq[i];
      const b = uniq[i + 1];
      if (b <= a) continue;
      let inner = esc(text.slice(a, b));
      spans.filter(/** Complete spans.filter. */ function (m) { return m.from <= a && m.to >= b; }).forEach(/** Update inner from spans.filter. */ function (m) {
        if (m.type === 'bold') inner = '<strong>' + inner + '</strong>';
        else if (m.type === 'italic') inner = '<em>' + inner + '</em>';
        else if (m.type === 'underline') inner = '<u>' + inner + '</u>';
        else if (m.type === 'strike') inner = '<s>' + inner + '</s>';
        else if (m.type === 'sub') inner = '<sub>' + inner + '</sub>';
        else if (m.type === 'sup') inner = '<sup>' + inner + '</sup>';
        else if (m.type === 'highlight') inner = '<mark class="w-hl">' + inner + '</mark>';
        else if (m.type === 'code') inner = '<code>' + inner + '</code>';
        else if (m.type === 'color') inner = '<span style="color:' + esc(m.color || '#000000') + '">' + inner + '</span>';
        else if (m.type === 'link') inner = '<a href="' + esc(m.href || '#') + '" rel="noopener">' + inner + '</a>';
        else if (m.type === 'citation') inner = '<cite class="w-cite" data-source="' + esc(m.sourceId || '') + '">' + inner + '</cite>';
        else if (m.type === 'footnote') {
          inner = '<sup class="w-fn"><a href="#fn-' + esc(m.noteId || '') + '">' + inner + '</a></sup>';
        }
        else if (m.type === 'xref') {
          inner = '<a class="w-xref" href="#' + esc(m.targetId || '') + '">' + inner + '</a>';
        }
        else if (m.type === 'cmtRange') {
          inner = '<mark class="wr-cmt" data-comment="' + esc(m.commentId || '') + '">' + inner + '</mark>';
        }
        else if (m.type === 'tcDelete') {
          inner = '<del class="wr-del" data-suggestion="' + esc(m.suggestionId || '') + '">' + inner + '</del>';
        }
      });
      html += inner + ghostAt(b);
    }
    return html || esc(text);
  }

  /** Marks to render for a block: stored marks + comment ranges + pending suggestions. */
  function renderMarks(block, doc, opts) {
    opts = opts || {};
    let marks = (block.marks || []).slice();
    if (opts.comments && opts.comments.length && typeof WriterComments !== 'undefined' && WriterComments.marksForBlock) {
      marks = marks.concat(WriterComments.marksForBlock(opts.comments, block.id));
    }
    if (opts.suggestions !== false && typeof WriterTrack !== 'undefined' && WriterTrack.marksForBlock &&
      doc && doc.trackChanges && (doc.trackChanges.suggestions || []).length) {
      marks = marks.concat(WriterTrack.marksForBlock(doc, block.id));
    }
    return marks;
  }

  /** Compute bib html. */
  function bibHtml(doc) {
    const lines = (typeof WriterResearch !== 'undefined' && WriterResearch.bibliographyLines)
      ? WriterResearch.bibliographyLines(doc)
      : [];
    const heading = (typeof WriterResearch !== 'undefined' && WriterResearch.bibliographyHeading)
      ? WriterResearch.bibliographyHeading(WriterResearch.getStyle(doc))
      : 'References';
    const items = lines.length
      ? lines.map(/** Complete lines.map; run esc. */ function (ln) { return '<p>' + esc(ln) + '</p>'; }).join('')
      : '<p>No verified sources yet.</p>';
    return '<section class="refs"><h2>' + esc(heading) + '</h2>' + items + '</section>';
  }

  /** Compute bib plain. Returns the result of concat. */
  function bibPlain(doc) {
    const lines = (typeof WriterResearch !== 'undefined' && WriterResearch.bibliographyLines)
      ? WriterResearch.bibliographyLines(doc)
      : [];
    const heading = (typeof WriterResearch !== 'undefined' && WriterResearch.bibliographyHeading)
      ? WriterResearch.bibliographyHeading(WriterResearch.getStyle(doc))
      : 'References';
    return [heading].concat(lines.length ? lines : ['No verified sources yet.']);
  }

  // ── Form controls (Phase 6: the letter is the form) ───────────────────────

  /** Compute field control. */
  function fieldControl(block) {
    const name = esc(block.name || block.id);
    const id = 'f-' + esc(block.id);
    const req = block.required ? ' required' : '';
    const kind = block.kind || 'text';
    const label = esc(block.label || block.name || 'Field');
    const options = Array.isArray(block.options) ? block.options : [];
    const value = block.value == null ? '' : String(block.value);
    let control = '';
    if (kind === 'textarea') {
      control = '<textarea id="' + id + '" name="' + name + '" rows="4"' + req + ' placeholder="' + esc(block.placeholder || '') + '">' + esc(value) + '</textarea>';
    } else if (kind === 'select') {
      control = '<select id="' + id + '" name="' + name + '"' + req + '><option value="">Choose…</option>' +
        options.map(/** Complete options.map; run esc and String. */ function (o) {
          const v = typeof o === 'string' ? o : (o && (o.value != null ? o.value : o.label)) || '';
          const l = typeof o === 'string' ? o : (o && (o.label != null ? o.label : o.value)) || '';
          return '<option value="' + esc(v) + '"' + (String(v) === value ? ' selected' : '') + '>' + esc(l) + '</option>';
        }).join('') + '</select>';
    } else if (kind === 'multiselect') {
      const chosen = value.split(',').map(/** Trim the supplied value. */ function (s) { return s.trim(); }).filter(Boolean);
      control = '<div class="wr-choices">' + options.map(/** Complete options.map; run esc and chosen.indexOf. */ function (o, i) {
        const v = typeof o === 'string' ? o : (o && (o.value != null ? o.value : o.label)) || '';
        const l = typeof o === 'string' ? o : (o && (o.label != null ? o.label : o.value)) || '';
        return '<label><input type="checkbox" name="' + name + '" value="' + esc(v) + '"' + (chosen.indexOf(String(v)) >= 0 ? ' checked' : '') + (i === 0 && req ? ' data-required-group="1"' : '') + ' /> ' + esc(l) + '</label>';
      }).join('') + '</div>';
    } else if (kind === 'checkbox') {
      control = '<label class="wr-check"><input type="checkbox" id="' + id + '" name="' + name + '" value="true"' + req + (value === 'true' || block.value === true ? ' checked' : '') + ' /> ' + label + '</label>';
      return '<div class="wr-field" data-kind="checkbox" data-required="' + (req ? 'true' : 'false') + '">' + control + '</div>';
    } else if (kind === 'rating') {
      const max = Math.max(3, Math.min(10, Number(block.max) || 5));
      let stars = '';
      for (let i = 1; i <= max; i++) {
        stars += '<label><input type="radio" name="' + name + '" value="' + i + '"' + (i === 1 ? req : '') + (String(i) === value ? ' checked' : '') + ' /><span>' + i + '</span></label>';
      }
      control = '<div class="wr-rating">' + stars + '</div>';
    } else if (kind === 'file') {
      control = '<input type="file" id="' + id + '" name="' + name + '"' + req + ' />';
    } else if (kind === 'signature') {
      control = '<input type="text" id="' + id + '" name="' + name + '" class="wr-sign-input" autocomplete="name" placeholder="Type your full name to sign"' + req + ' value="' + esc(value) + '" />';
    } else if (kind === 'date') {
      control = '<input type="date" id="' + id + '" name="' + name + '"' + req + ' value="' + esc(value) + '" />';
    } else {
      const type = kind === 'email' ? 'email' : kind === 'number' ? 'number' : kind === 'tel' ? 'tel' : kind === 'url' ? 'url' : 'text';
      control = '<input type="' + type + '" id="' + id + '" name="' + name + '"' + req + ' placeholder="' + esc(block.placeholder || '') + '" value="' + esc(value) + '" />';
    }
    return '<div class="wr-field" data-kind="' + esc(kind) + '" data-required="' + (req ? 'true' : 'false') + '">' +
      '<label class="wr-field-label" for="' + id + '">' + label + (req ? ' <span class="wr-req" aria-hidden="true">*</span>' : '') + '</label>' +
      control + '</div>';
  }

  /** Check whether fields. Returns the result of some. */
  function hasFields(doc) {
    return ((doc && doc.content) || []).some(/** Reuse b and check b.type against field. */ function (b) { return b && b.type === 'field'; });
  }

  /** Compute form script. */
  function formScript(fileId, apiBase) {
    const endpoint = fileId ? (String(apiBase || '').replace(/\/$/, '') + '/forms/' + encodeURIComponent(fileId) + '/submit') : '';
    return '<script>(function(){var f=document.getElementById("more-form");if(!f)return;' +
      'var ep=' + JSON.stringify(endpoint) + ';var st=document.getElementById("more-form-status");' +
      'function say(m,bad){if(!st)return;st.textContent=m;st.className="wr-form-status"+(bad?" is-error":" is-ok");}' +
      'f.addEventListener("submit",function(e){e.preventDefault();if(!ep){say("This form is not connected yet. Publish it from Writer to accept responses.",true);return;}' +
      'var fd=new FormData(f);var answers={};fd.forEach(function(v,k){if(k.charAt(0)==="_")return;if(v instanceof File){v=v.name;}if(answers[k]!=null){answers[k]=[].concat(answers[k],v);}else{answers[k]=v;}});' +
      'var btn=f.querySelector("button[type=submit]");if(btn)btn.disabled=true;say("Sending…");' +
      'fetch(ep,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({answers:answers,_gotcha:fd.get("_gotcha")||""})})' +
      '.then(function(r){return r.json().catch(function(){return {};}).then(function(d){if(!r.ok)throw new Error(d.error||"Could not send");return d;});})' +
      '.then(function(){say("Thanks — your response was recorded.");f.reset();})' +
      '.catch(function(err){say(err.message||"Could not send",true);})' +
      '.then(function(){if(btn)btn.disabled=false;});});})();</script>';
  }

  // ── Comments (Phase 5: review that survives handoff) ──────────────────────

  /** Compute anchor for. Returns block id. */
  function anchorFor(doc, blockId) {
    const b = ((doc && doc.content) || []).find(/** Reuse x and match x.id to block id. */ function (x) { return x && x.id === blockId; });
    if (b && b.type === 'heading' && typeof WriterToc !== 'undefined' && WriterToc.slug) return WriterToc.slug(b.text, b.id);
    return blockId;
  }

  /** Compute comments html. */
  function commentsHtml(doc, comments) {
    const list = (comments || []).filter(/** Reuse c and select c.node id. */ function (c) { return c && c.node_id; });
    if (!list.length) return '';
    const C = typeof WriterComments !== 'undefined' ? WriterComments : null;
    const byBlock = {};
    list.forEach(/** Update byBlock from list. */ function (c) {
      if (!byBlock[c.node_id]) byBlock[c.node_id] = [];
      byBlock[c.node_id].push(c);
    });
    const order = (doc.content || []).map(/** Reuse b and select b.id. */ function (b) { return b && b.id; });
    let html = '<aside class="wr-comments" aria-label="Comments"><h2>Comments</h2>';
    Object.keys(byBlock).sort(/** Compare order.index of with order.index of. */ function (a, b) { return order.indexOf(a) - order.indexOf(b); }).forEach(/** Update html from Object.keys.sort. */ function (blockId) {
      const threads = byBlock[blockId];
      const label = C && C.blockLabel ? C.blockLabel(doc, blockId) : blockId;
      html += '<section class="wr-thread" data-block="' + esc(blockId) + '"><a class="wr-thread-anchor" href="#' + esc(anchorFor(doc, blockId)) + '">' + esc(label) + '</a>';
      threads.forEach(/** Update html from threads. */ function (c) {
        const author = C && C.authorName ? C.authorName(c) : ((c.author && (c.author.name || c.author.email)) || 'Someone');
        const body = C && C.stripRangeMeta ? C.stripRangeMeta(c.content) : String(c.content || '');
        html += '<div class="wr-comment' + (c.resolved ? ' is-resolved' : '') + (c.parent_id ? ' is-reply' : '') + '" id="comment-' + esc(c.id) + '" data-comment="' + esc(c.id) + '">' +
          '<span class="wr-comment-author">' + esc(author) + '</span>' +
          (c.created_at ? ' <time datetime="' + esc(c.created_at) + '">' + esc(String(c.created_at).slice(0, 16)) + '</time>' : '') +
          (c.resolved ? ' <span class="wr-comment-state">Resolved</span>' : '') +
          '<p>' + esc(body) + '</p></div>';
      });
      html += '</section>';
    });
    return html + '</aside>';
  }

  /** Block html. */
  function blockHtml(block, doc, opts) {
    opts = opts || {};
    if (!block) return '';
    if (block.type === 'pageBreak') return '<hr class="page-break" />';
    if (block.type === 'sectionBreak') {
      const cols = block.columns != null ? Number(block.columns) : null;
      const label = cols ? ('Section break · ' + cols + ' columns') : 'Section break';
      return '<hr class="page-break section-break" data-columns="' + esc(cols || '') + '" />'
        + '<!-- ' + esc(label) + ' -->';
    }
    if (block.type === 'columnBreak') return '<div class="column-break" style="break-before:column"></div>';
    if (block.type === 'citationGroup') return bibHtml(doc);
    if (block.type === 'heading') {
      const lv = Math.min(3, block.level || 1);
      const anchor = (typeof WriterToc !== 'undefined' && WriterToc.slug)
        ? WriterToc.slug(block.text, block.id)
        : (block.id || '');
      return '<h' + lv + ' id="' + esc(anchor) + '">' + inlineHtml(block.text, renderMarks(block, doc, opts)) + '</h' + lv + '>';
    }
    if (block.type === 'toc') {
      return (typeof WriterToc !== 'undefined' && WriterToc.toHtml)
        ? WriterToc.toHtml(block, doc)
        : '<nav class="toc"><h2>' + esc(block.title || 'Contents') + '</h2></nav>';
    }
    if (block.type === 'listItem') {
      const tag = block.ordered ? 'ol' : 'ul';
      return '<' + tag + '><li>' + inlineHtml(block.text, renderMarks(block, doc, opts)) + '</li></' + tag + '>';
    }
    if (block.type === 'table') {
      const headFill = block.headerFill || '#F3F4F6';
      const headColor = block.headerColor || '#111827';
      const textColor = block.textColor || '#374151';
      const stripe = block.stripeFill || '#F9FAFB';
      const stripeMode = block.stripe || (block.striped ? 'row' : 'none');
      let rows = '';
      (block.rows || []).forEach(/** Update rows from the current entry. */ function (row, ri) {
        const isHead = !!(block.headerRow && ri === 0);
        const bodyIndex = block.headerRow ? ri - 1 : ri;
        const striped = !isHead && (stripeMode === 'row' || stripeMode === 'both') && bodyIndex >= 0 && (bodyIndex % 2 === 1);
        let cells = '';
        row.forEach(/** Update cells from row. */ function (cell) {
          const tag = isHead ? 'th' : 'td';
          const bg = isHead ? headFill : (striped ? stripe : (block.bodyFill || '#ffffff'));
          const ink = isHead ? headColor : textColor;
          cells += '<' + tag + ' style="background:' + esc(bg) + ';color:' + esc(ink) + '">' +
            inlineHtml(cell.text, cell.marks) + '</' + tag + '>';
        });
        rows += '<tr>' + cells + '</tr>';
      });
      const cap = (typeof WriterNotes !== 'undefined' && WriterNotes.captionLine)
        ? '<caption>' + esc(WriterNotes.captionLine(doc, block)) + '</caption>'
        : (block.caption ? '<caption>' + esc(block.caption) + '</caption>' : '');
      return '<table id="' + esc(block.id) + '" style="color:' + esc(textColor) + '">' + cap + rows + '</table>';
    }
    if (block.type === 'figure') {
      const cap = (typeof WriterNotes !== 'undefined' && WriterNotes.captionLine)
        ? WriterNotes.captionLine(doc, block)
        : (block.caption || block.alt || '');
      return '<figure id="' + esc(block.id) + '"><img src="' + esc(block.src) + '" alt="' + esc(block.alt || '') + '" />' +
        (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
    }
    if (block.type === 'qr') {
      let svg = '';
      if (typeof WriterQR !== 'undefined' && WriterQR.toSvg) {
        const out = WriterQR.toSvg(block.value || '', block.size || 128);
        svg = (out && out.svg) ? out.svg : (typeof out === 'string' ? out : '');
      }
      if (svg) return '<figure class="qr">' + svg + '<figcaption>' + esc(block.value || 'QR') + '</figcaption></figure>';
      return '<p><strong>QR</strong> ' + esc(block.value || '') + '</p>';
    }
    if (block.type === 'barcode') {
      let svg = '';
      if (typeof WriterBarcode !== 'undefined' && WriterBarcode.toSvg) {
        const out = WriterBarcode.toSvg(block.value || '0', {
          height: block.height || 64,
          barWidth: block.barWidth || 2,
          showText: block.showText !== false,
        });
        svg = (out && out.svg) ? out.svg : '';
      }
      if (svg) return '<figure class="barcode">' + svg + '<figcaption>' + esc(block.value || 'Barcode') + '</figcaption></figure>';
      return '<p><strong>Barcode</strong> ' + esc(block.value || '') + '</p>';
    }
    if (block.type === 'stamp') {
      let svg = '';
      if (typeof WriterStamp !== 'undefined' && WriterStamp.toSvg) svg = WriterStamp.toSvg(block.design || { center: block.label });
      return '<div class="stamp">' + svg + '<p>' + esc((block.design && block.design.center) || block.label || 'Stamp') + '</p></div>';
    }
    if (block.type === 'signature') {
      if (block.src) return '<p><img src="' + esc(block.src) + '" alt="' + esc(block.name || 'Signature') + '" /></p>';
      return '<p class="sign">' + esc(block.name || 'Signature') + '</p>';
    }
    if (block.type === 'field') {
      if (opts.fieldsAsText) {
        const line = (typeof WriterForms !== 'undefined' && WriterForms.plain) ? WriterForms.plain(block) : ((block.label || 'Field') + ': ' + (block.value || ''));
        return '<p class="field">' + esc(line) + '</p>';
      }
      return fieldControl(block);
    }
    if (block.type === 'chart') {
      const svg = (typeof WriterChart !== 'undefined' && WriterChart.toSvg) ? WriterChart.toSvg(block, doc) : '';
      const line = (typeof WriterChart !== 'undefined' && WriterChart.plain) ? WriterChart.plain(block, doc) : (block.title || 'Chart');
      return '<figure class="chart"' + (block.tableId ? ' data-table="' + esc(block.tableId) + '"' : '') + '>' + svg + '<figcaption>' + esc(line) + '</figcaption></figure>';
    }
    const cls = block.styleId && block.styleId !== 'normal' ? ' class="style-' + esc(block.styleId) + '"' : '';
    const align = block.align && block.align !== 'left' ? ' style="text-align:' + esc(block.align) + '"' : '';
    return '<p' + cls + align + '>' + inlineHtml(block.text, renderMarks(block, doc, opts)) + '</p>';
  }

  /** Stamp the block id onto the outermost element so comments/anchors survive export. */
  function anchored(html, block) {
    if (!block || !block.id || !html) return html;
    if (html.indexOf('id="' + block.id + '"') >= 0) return html.replace(/^<(\w+)/, '<$1 data-block="' + esc(block.id) + '"');
    if (/^<h[1-6]\b/.test(html)) return html.replace(/^<(h[1-6])/, '<$1 data-block="' + esc(block.id) + '"');
    return html.replace(/^<(\w+)/, '<$1 id="' + esc(block.id) + '" data-block="' + esc(block.id) + '"');
  }

  /** Compute body html. Returns html. */
  function bodyHtml(doc, opts) {
    opts = opts || {};
    const content = doc.content || [];
    let cols = (typeof WriterSections !== 'undefined' && WriterSections.baseColumns)
      ? WriterSections.baseColumns(doc)
      : Math.max(1, Number((doc.pageSetup && doc.pageSetup.columns) || 1));
    let html = '';
    let buf = [];
    /** Flush the supplied value. */
    function flush() {
      if (!buf.length) return;
      const inner = buf.join('\n');
      buf = [];
      if (cols > 1) {
        html += '<div class="cols" data-columns="' + cols + '">' + inner + '</div>\n';
      } else {
        html += inner + '\n';
      }
    }
    content.forEach(/** Update html, cols from content. */ function (b) {
      if (!b) return;
      if (b.type === 'sectionBreak') {
        flush();
        html += blockHtml(b, doc, opts) + '\n';
        if (b.columns != null) cols = Math.max(1, Math.min(3, Number(b.columns) || 1));
        return;
      }
      if (b.type === 'pageBreak') {
        flush();
        html += blockHtml(b, doc, opts) + '\n';
        return;
      }
      buf.push(anchored(blockHtml(b, doc, opts), b));
    });
    flush();
    return html;
  }

  /** Blocks for one layout page, using the same membership as the canvas. */
  function pageBodyHtml(doc, blockIds, byId, opts) {
    opts = opts || {};
    let cols = (typeof WriterSections !== 'undefined' && WriterSections.baseColumns)
      ? WriterSections.baseColumns(doc)
      : Math.max(1, Number((doc.pageSetup && doc.pageSetup.columns) || 1));
    if (blockIds && blockIds.length && typeof WriterSections !== 'undefined' && WriterSections.columnsAt) {
      const first = byId[blockIds[0]];
      const idx = (doc.content || []).indexOf(first);
      if (idx >= 0) cols = WriterSections.columnsAt(doc, idx);
    }
    const buf = [];
    (blockIds || []).forEach(/** Update cols from the current entry. */ function (id) {
      const b = byId[id];
      if (!b) return;
      if (b.type === 'pageBreak') return;
      if (b.type === 'sectionBreak') {
        if (b.columns != null) cols = Math.max(1, Math.min(3, Number(b.columns) || 1));
        return;
      }
      buf.push(anchored(blockHtml(b, doc, opts), b));
    });
    const inner = buf.join('\n');
    if (!inner) return '<p class="wr-empty-page"></p>';
    if (cols > 1) return '<div class="cols" data-columns="' + cols + '">' + inner + '</div>';
    return inner;
  }

  /** Compute sheet chrome. Returns an object containing header, footer, chrome. */
  function sheetChrome(doc, layout, pageIndex) {
    const S = typeof WriterSections !== 'undefined' ? WriterSections : null;
    const chrome = S && S.chromeForPage
      ? S.chromeForPage(doc, layout.pages, pageIndex)
      : { headerOn: false, footerOn: false, pageNumbers: false, header: '', headerRight: '', footer: '', pageLabel: String(pageIndex + 1) };
    let header = '';
    let footer = '';
    if (chrome.headerOn) {
      header = '<header class="wr-header" data-slot="header"><span class="wr-header-left">' + esc(chrome.header) +
        '</span><span class="wr-header-right">' + esc(chrome.headerRight) + '</span></header>\n';
    }
    if (chrome.footerOn) {
      footer = '<footer class="wr-footer" data-slot="footer"><span class="wr-footer-left">' + esc(chrome.footer) + '</span>' +
        (chrome.pageNumbers ? '<span class="wr-page-number">Page <span class="wr-page-n">' + esc(chrome.pageLabel) + '</span></span>' : '') +
        '</footer>\n';
    }
    return { header: header, footer: footer, chrome: chrome };
  }

  /**
   * One `.wr-sheet` per canvas page. Print, the live URL, and the owned HTML
   * commit all read this — not a second flow layout.
   */
  function sheetsHtml(doc, opts) {
    opts = opts || {};
    if (typeof WriterLayout === 'undefined' || !WriterLayout.paginate) {
      const chrome = chromeHtml(doc);
      const title = titleOf(doc);
      const first = (doc.content || []).find(/** Reuse b and check b.type against heading and trim the supplied value. */ function (b) {
        return b && b.type === 'heading' && (b.text || '').trim();
      });
      const skipTitle = first && (first.text || '').trim() === title;
      const body = (skipTitle ? '' : '<h1>' + esc(title) + '</h1>\n') + bodyHtml(doc, opts);
      return '<article class="wr-sheet" data-page="1">\n' + chrome.header +
        '<main class="wr-doc">\n' + body + '\n</main>\n' + chrome.footer + '</article>';
    }
    const layout = WriterLayout.paginate(doc, opts.heights ? { heights: opts.heights } : {});
    const byId = {};
    (doc.content || []).forEach(/** Update byId from the current entry. */ function (b) { if (b && b.id) byId[b.id] = b; });
    const title = titleOf(doc);
    const first = (doc.content || []).find(/** Reuse b and check b.type against heading and trim the supplied value. */ function (b) {
      return b && b.type === 'heading' && (b.text || '').trim();
    });
    const skipTitle = first && (first.text || '').trim() === title;
    return (layout.pages || []).map(/** Complete map; run sheetChrome and pageBodyHtml. */ function (page, pi) {
      const ch = sheetChrome(doc, layout, pi);
      let main = pageBodyHtml(doc, page.blockIds, byId, opts);
      if (pi === 0 && !skipTitle) main = '<h1>' + esc(title) + '</h1>\n' + main;
      return '<article class="wr-sheet" data-page="' + (pi + 1) + '" data-section="' +
        (ch.chrome.sectionIndex || 0) + '">\n' + ch.header +
        '<main class="wr-doc">\n' + main + '\n</main>\n' + ch.footer + '</article>';
    }).join('\n');
  }

  // ── Tokens → CSS (Phase 2: code a dev can merge) ──────────────────────────

  /** Compute css safe id. */
  function cssSafeId(id) {
    return String(id || '').replace(/[^a-z0-9_-]/gi, '') || 'normal';
  }

  /** Style tokens only (one custom property per style attribute). */
  function styleTokens(doc) {
    const out = {};
    ((doc && doc.styles) || []).forEach(/** Update out from the current entry. */ function (st) {
      if (!st || !st.id) return;
      const id = cssSafeId(st.id);
      out['--wr-' + id + '-family'] = st.fontFamily || 'Calibri, sans-serif';
      out['--wr-' + id + '-size'] = (st.fontSize || 11) + 'pt';
      out['--wr-' + id + '-weight'] = String(st.fontWeight || (st.kind === 'heading' ? 700 : 400));
      out['--wr-' + id + '-leading'] = String(st.lineHeight || 1.5);
      out['--wr-' + id + '-after'] = (st.spaceAfter == null ? 8 : st.spaceAfter) + 'px';
      out['--wr-' + id + '-color'] = st.color || '#111827';
    });
    return out;
  }

  /** Page tokens: the same box the canvas and PDF use. */
  function pageTokens(doc) {
    const geo = (typeof WriterLayout !== 'undefined' && WriterLayout.geometry)
      ? WriterLayout.geometry(doc)
      : (/** Initialize the local pageTokens subtask immediately. */ function () {
        const s = (doc && doc.pageSetup) || {};
        const m = Object.assign({ top: 96, right: 96, bottom: 96, left: 96 }, s.margins || {});
        return { pageWidth: s.width || 816, pageHeight: s.height || 1056, margins: m, columns: s.columns || 1, background: s.background || '#ffffff', columnGap: 28 };
      })();
    return {
      '--wr-page-width': geo.pageWidth + 'px',
      '--wr-page-height': geo.pageHeight + 'px',
      '--wr-margin-top': geo.margins.top + 'px',
      '--wr-margin-right': geo.margins.right + 'px',
      '--wr-margin-bottom': geo.margins.bottom + 'px',
      '--wr-margin-left': geo.margins.left + 'px',
      '--wr-columns': String(geo.columns || 1),
      '--wr-column-gap': (geo.columnGap || 28) + 'px',
      '--wr-page-bg': geo.background || '#ffffff',
    };
  }

  /** Compute token map. Returns a merged object. */
  function tokenMap(doc) {
    const brand = (typeof WriterBrand !== 'undefined' && WriterBrand.tokens) ? WriterBrand.tokens(doc) : {};
    return Object.assign({}, styleTokens(doc), pageTokens(doc), brand);
  }

  /** Compute root css. */
  function rootCss(tokens) {
    return ':root{' + Object.keys(tokens).map(/** Complete Object.keys.map. */ function (k) { return k + ':' + tokens[k]; }).join(';') + '}';
  }

  /** Compute style rules css. Returns rules. */
  function styleRulesCss(doc) {
    let rules = '';
    ((doc && doc.styles) || []).forEach(/** Update rules from the current entry. */ function (st) {
      if (!st || !st.id) return;
      const id = cssSafeId(st.id);
      const sel = id === 'normal' ? 'p, li, td, th, .wr-field' : (id === 'h1' || id === 'h2' || id === 'h3' ? id : '.style-' + id);
      rules += sel + '{font-family:var(--wr-' + id + '-family);font-size:var(--wr-' + id + '-size);font-weight:var(--wr-' + id + '-weight);line-height:var(--wr-' + id + '-leading);margin:0 0 var(--wr-' + id + '-after);color:var(--wr-' + id + '-color)}\n';
    });
    return rules;
  }

  /**
   * The whole stylesheet for the owned HTML. Every Writer style is a token,
   * every page-setup boolean is honoured through a `body[data-*]` attribute,
   * and `@page` carries the exact sheet size so print matches the canvas.
   */
  function toCss(doc) {
    doc = doc || {};
    const tokens = tokenMap(doc);
    const geo = (typeof WriterLayout !== 'undefined' && WriterLayout.geometry) ? WriterLayout.geometry(doc) : null;
    const pageSize = geo ? ((geo.pageWidth * 0.75).toFixed(2) + 'pt ' + (geo.pageHeight * 0.75).toFixed(2) + 'pt') : 'letter';
    return '/* Generated by more Writer — edit freely; tokens live in :root */\n' +
      rootCss(tokens) + '\n' +
      styleRulesCss(doc) +
      'html{background:#f3f4f6}\n' +
      'body{margin:0;padding:48px 16px;font-family:var(--wr-normal-family,Calibri,sans-serif);color:var(--wr-normal-color,#374151);line-height:var(--wr-normal-leading,1.55)}\n' +
      '.wr-sheet{box-sizing:border-box;width:var(--wr-page-width);max-width:var(--wr-page-width);min-height:var(--wr-page-height);height:var(--wr-page-height);margin:0 auto 28px;background:var(--wr-page-bg,#fff);padding:var(--wr-margin-top) var(--wr-margin-right) var(--wr-margin-bottom) var(--wr-margin-left);box-shadow:0 1px 2px rgba(17,24,39,.08),0 12px 32px rgba(17,24,39,.08);position:relative;overflow:hidden;page-break-after:always;break-after:page}\n' +
      '.wr-sheet:last-of-type{margin-bottom:0;page-break-after:auto;break-after:auto}\n' +
      '.wr-header,.wr-footer{display:flex;justify-content:space-between;gap:16px;font-size:9pt;color:#6b7280;letter-spacing:.02em}\n' +
      '.wr-header{margin:calc(var(--wr-margin-top) * -1 + 28px) 0 0;padding-bottom:12px;min-height:16px}\n' +
      '.wr-footer{margin:24px 0 calc(var(--wr-margin-bottom) * -1 + 28px);padding-top:12px;min-height:16px}\n' +
      'body[data-header="false"] .wr-header{display:none}\n' +
      'body[data-footer="false"] .wr-footer{display:none}\n' +
      'body[data-page-numbers="false"] .wr-page-number{display:none}\n' +
      '.wr-page-number{counter-increment:none}\n' +
      '.wr-doc>h1:first-child{margin-top:0}\n' +
      'li{margin:0 0 4px}ul,ol{margin:0 0 var(--wr-normal-after);padding-left:1.4em}\n' +
      'table{border-collapse:collapse;width:100%;margin:14px 0;font-size:13px}\n' +
      'th,td{border:1px solid #D1D5DB;padding:8px 10px;text-align:left;vertical-align:top;margin:0}\n' +
      'th{font-weight:650}\n' +
      'caption{caption-side:top;text-align:left;font-size:12px;color:#6B7280;margin-bottom:6px}\n' +
      '.page-break{display:none}\n' +
      '.section-break{display:none}\n' +
      '.cols{margin:0 0 12px;column-gap:var(--wr-column-gap);column-rule:1px solid #E5E7EB}\n' +
      '.cols[data-columns="2"]{column-count:2}.cols[data-columns="3"]{column-count:3}\n' +
      '.column-break{break-before:column;height:0;margin:0;padding:0}\n' +
      'img{max-width:100%;height:auto}.sign{font-family:cursive;font-size:28px}\n' +
      'figure{margin:14px 0}figcaption{font-size:12px;color:#6B7280;margin-top:6px}\n' +
      '.toc{margin:18px 0 24px;padding:16px 18px;border:1px solid #E5E7EB;border-radius:10px;background:#F9FAFB}\n' +
      '.toc h2{margin:0 0 10px;font-size:16px}.toc ol{margin:0;padding-left:1.1rem}.toc a{color:var(--wr-brand-accent,#1D4ED8);text-decoration:none}\n' +
      '.toc-empty{color:#6B7280;font-size:13px}\n' +
      'a{color:var(--wr-brand-accent,#1D4ED8)}sup.w-fn a{text-decoration:none}.w-xref{text-decoration:none}\n' +
      '.w-cite{font-style:normal}\n' +
      '.footnotes{margin-top:32px;padding-top:16px;border-top:1px solid #E5E7EB;font-size:13px}\n' +
      '.footnotes ol{padding-left:1.2rem}\n' +
      '.wr-field{margin:0 0 14px}.wr-field-label{display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:4px}\n' +
      '.wr-req{color:#b91c1c}\n' +
      '.wr-field input[type=text],.wr-field input[type=email],.wr-field input[type=date],.wr-field input[type=number],.wr-field input[type=tel],.wr-field input[type=url],.wr-field textarea,.wr-field select{box-sizing:border-box;width:100%;padding:8px 10px;border:1px solid #d1d5db;border-radius:6px;font:inherit;background:#fff}\n' +
      '.wr-sign-input{font-family:cursive;font-size:22px}\n' +
      '.wr-choices label,.wr-check{display:block;margin:4px 0}\n' +
      '.wr-rating{display:flex;gap:6px}.wr-rating label{cursor:pointer}.wr-rating input{position:absolute;opacity:0;width:0;height:0}\n' +
      '.wr-rating span{display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;border:1px solid #d1d5db;border-radius:6px}\n' +
      '.wr-rating input:checked+span{background:var(--wr-brand-accent,#1D4ED8);color:#fff;border-color:transparent}\n' +
      '.wr-form-actions{max-width:var(--wr-page-width);margin:18px auto 0}.wr-form-actions button{font:inherit;padding:10px 18px;border:0;border-radius:8px;background:var(--wr-brand-accent,#1D4ED8);color:#fff;cursor:pointer}\n' +
      '.wr-form-status{margin-top:10px;font-size:13px;min-height:1.2em}.wr-form-status.is-error{color:#b91c1c}.wr-form-status.is-ok{color:#047857}\n' +
      '.wr-honeypot{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}\n' +
      'mark.wr-cmt{background:#fef3c7;color:inherit}\n' +
      'ins.wr-ins{background:#dcfce7;text-decoration:none}del.wr-del{background:#fee2e2}\n' +
      '.wr-comments{max-width:var(--wr-page-width);margin:24px auto 0;padding:16px 20px;background:#fff;border:1px solid #e5e7eb;border-radius:10px;font-size:13px}\n' +
      '.wr-comments h2{margin:0 0 10px;font-size:14px}.wr-thread{padding:8px 0;border-top:1px solid #f3f4f6}\n' +
      '.wr-thread-anchor{font-weight:600;text-decoration:none}.wr-comment{margin:6px 0 0}.wr-comment.is-reply{margin-left:16px}\n' +
      '.wr-comment.is-resolved{opacity:.6}.wr-comment-author{font-weight:600}.wr-comment time,.wr-comment-state{color:#6b7280;font-size:12px}\n' +
      '.wr-comment p{margin:2px 0 0}\n' +
      '@media print{' + ((typeof WriterLayout !== 'undefined' && WriterLayout.printPageRule) ? WriterLayout.printPageRule(doc) : ('@page{size:' + pageSize + ';margin:0}')) +
      'html{background:#fff}body{padding:0}' +
      '.wr-sheet{max-width:none;width:100%;min-height:0;height:auto;box-shadow:none;margin:0;overflow:hidden;page-break-after:always;break-after:page}' +
      '.wr-sheet:last-of-type{page-break-after:auto;break-after:auto}' +
      '.wr-comments{display:none}.wr-form-actions{display:none}}\n';
  }

  /** Backwards-compatible alias: tokens + element rules only. */
  function styleTokenCss(doc) {
    return rootCss(tokenMap(doc)) + styleRulesCss(doc);
  }

  /** Page-setup booleans as real booleans (sections are explicit after ensureDoc). */
  function pageFlags(doc) {
    const setup = (doc && doc.pageSetup) || {};
    const sec = ((doc && doc.sections) || [])[0] || {};
    const header = !!(sec.header && sec.header.enabled === true);
    const pageNumbers = !!(sec.footer && sec.footer.pageNumbers === true);
    const footer = !!(sec.footer && (sec.footer.enabled === true || pageNumbers));
    return {
      header: header,
      footer: footer,
      pageNumbers: pageNumbers,
      numbers: pageNumbers,
      columns: Math.max(1, Math.min(3, Number(setup.columns) || 1)),
      differentFirstPage: !!sec.differentFirstPage,
      brandKitId: (doc && (doc.brandKitId || (doc.brandKit && doc.brandKit.id))) || '',
    };
  }

  /** Compute chrome html. Returns an object containing header, footer, flags. */
  function chromeHtml(doc) {
    const flags = pageFlags(doc);
    const S = typeof WriterSections !== 'undefined' ? WriterSections : null;
    const sec = ((doc && doc.sections) || [])[0] || {};
    const headerLeft = S && S.slotText ? S.slotText(sec.header) : (sec.header && sec.header.text) || '';
    const headerRight = (sec.header && sec.header.right) || '';
    const footerLeft = S && S.slotText ? S.slotText(sec.footer) : (sec.footer && sec.footer.text) || '';
    let header = '';
    let footer = '';
    if (flags.header) {
      header = '<header class="wr-header" data-slot="header"><span class="wr-header-left">' + esc(headerLeft) + '</span><span class="wr-header-right">' + esc(headerRight) + '</span></header>\n';
    }
    if (flags.footer) {
      footer = '<footer class="wr-footer" data-slot="footer"><span class="wr-footer-left">' + esc(footerLeft) + '</span>' +
        (flags.pageNumbers ? '<span class="wr-page-number">Page <span class="wr-page-n">1</span></span>' : '') +
        '</footer>\n';
    }
    return { header: header, footer: footer, flags: flags };
  }

  /**
   * Owned HTML.
   * opts.cssHref    — link an external stylesheet (site zip) instead of inlining <style>
   * opts.fileId     — wires field blocks to POST /forms/:fileId/submit
   * opts.apiBase    — API origin for the form endpoint
   * opts.comments   — comment threads to export (anchored to blocks)
   * opts.fieldsAsText — render fields as plain lines (Markdown-ish handoff)
   */
  function toHtml(doc, opts) {
    doc = doc || {};
    opts = opts || {};
    if (typeof WriterNotes !== 'undefined' && WriterNotes.renumber) WriterNotes.renumber(doc);
    const title = titleOf(doc);
    const chrome = chromeHtml(doc);
    const flags = chrome.flags;
    const fontsHref = (typeof WriterBrand !== 'undefined' && WriterBrand.googleFontsHref) ? WriterBrand.googleFontsHref(doc) : '';
    const lang = (doc.meta && doc.meta.locale) ? String(doc.meta.locale).slice(0, 5) : 'en';
    const css = opts.cssHref
      ? '<link rel="stylesheet" href="' + esc(opts.cssHref) + '" />'
      : '<style>' + toCss(doc) + '</style>';
    const isForm = hasFields(doc) && !opts.fieldsAsText;
    const apiBase = opts.apiBase || '';
    const sheets = sheetsHtml(doc, opts);
    const notes = (typeof WriterNotes !== 'undefined' && WriterNotes.footnotesHtml)
      ? WriterNotes.footnotesHtml(doc)
      : '';
    let inner = sheets + (notes ? '<aside class="footnotes">' + notes + '</aside>' : '');
    if (isForm) {
      const action = opts.fileId ? (String(apiBase).replace(/\/$/, '') + '/forms/' + encodeURIComponent(opts.fileId) + '/submit') : '';
      inner = '<form id="more-form" class="wr-form" method="post"' + (action ? ' action="' + esc(action) + '"' : '') +
        (opts.fileId ? ' data-file-id="' + esc(opts.fileId) + '"' : '') + ' novalidate>' +
        '<input class="wr-honeypot" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
        inner +
        '<div class="wr-form-actions"><button type="submit">' + esc((doc.meta && doc.meta.submitLabel) || 'Send') + '</button>' +
        '<div id="more-form-status" class="wr-form-status" role="status"></div></div></form>';
    }
    const dataAttrs = ' data-header="' + flags.header + '" data-footer="' + flags.footer +
      '" data-page-numbers="' + flags.pageNumbers + '" data-columns="' + flags.columns +
      '" data-different-first-page="' + flags.differentFirstPage + '" data-paginated="true"' +
      (flags.brandKitId ? ' data-brand-kit="' + esc(flags.brandKitId) + '"' : '') +
      (opts.fileId ? ' data-file-id="' + esc(opts.fileId) + '"' : '');
    return '<!DOCTYPE html><html lang="' + esc(lang) + '"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />' +
      '<title>' + esc(title) + '</title><meta name="generator" content="more Writer" />' +
      (fontsHref ? '<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="stylesheet" href="' + esc(fontsHref) + '" />' : '') +
      css + '</head><body' + dataAttrs + '>\n' +
      inner + '\n' +
      commentsHtml(doc, opts.comments) +
      (isForm ? formScript(opts.fileId, apiBase) : '') +
      '</body></html>';
  }

  const CRC_TABLE = (/** Initialize the export module in its private scope. */ function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  /** Compute crc32. */
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  /** Compute u8. Returns a derived array. */
  function u8(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const arr = [];
    for (let i = 0; i < str.length; i++) arr.push(str.charCodeAt(i) & 0xff);
    return Uint8Array.from(arr);
  }

  /** Compute u8 latin1. Returns arr. */
  function u8Latin1(str) {
    const s = String(str || '');
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i) & 0xff;
    return arr;
  }

  /** Compute zip store. Returns out. */
  function zipStore(files) {
    const locals = [];
    const centrals = [];
    let offset = 0;
    files.forEach(/** Update offset from files. */ function (f) {
      const name = u8(f.name);
      const data = f.data instanceof Uint8Array ? f.data : u8(String(f.data));
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length + data.length);
      const v = new DataView(local.buffer);
      v.setUint32(0, 0x04034b50, true);
      v.setUint16(4, 20, true);
      v.setUint16(8, 0, true);
      v.setUint16(10, 0, true);
      v.setUint16(12, 0, true);
      v.setUint32(14, crc, true);
      v.setUint32(18, data.length, true);
      v.setUint32(22, data.length, true);
      v.setUint16(26, name.length, true);
      local.set(name, 30);
      local.set(data, 30 + name.length);
      locals.push(local);
      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      central.set(name, 46);
      centrals.push(central);
      offset += local.length;
    });
    const centralSize = centrals.reduce(/** Combine n and b.length. */ function (n, b) { return n + b.length; }, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    const out = new Uint8Array(offset + centralSize + 22);
    let p = 0;
    locals.forEach(/** Update p from locals. */ function (b) { out.set(b, p); p += b.length; });
    centrals.forEach(/** Update p from centrals. */ function (b) { out.set(b, p); p += b.length; });
    out.set(end, p);
    return out;
  }

  /** Compute runs xml. */
  function runsXml(text, marks, colorHex, rev) {
    text = text || '';
    marks = marks || [];
    rev = rev || { n: 1 };
    const pts = { 0: 1 };
    pts[text.length] = 1;
    marks.forEach(/** Update pts from marks. */ function (m) {
      if (m.from >= 0) pts[m.from] = 1;
      if (m.to >= 0) pts[m.to] = 1;
    });
    const uniq = Object.keys(pts).map(Number).sort(/** Compare a with b. */ function (a, b) { return a - b; });
    const baseColor = colorHex ? String(colorHex).replace('#', '') : '';
    let out = '';
    /** Compute r pr of. Returns the value selected by the condition. */
    function rPrOf(active) {
      let rPr = '';
      if (baseColor) rPr += '<w:color w:val="' + baseColor + '"/>';
      active.forEach(/** Update rPr from active. */ function (m) {
        if (m.type === 'bold') rPr += '<w:b/>';
        if (m.type === 'italic') rPr += '<w:i/>';
        if (m.type === 'underline') rPr += '<w:u w:val="single"/>';
      });
      return rPr ? '<w:rPr>' + rPr + '</w:rPr>' : '';
    }
    /** Emit ins. */
    function emitIns(ghost, author, date) {
      if (!ghost) return;
      const id = rev.n++;
      out += '<w:ins w:id="' + id + '" w:author="' + xml(author || 'Reviewer') + '" w:date="' + xml(date || '') + '">' +
        '<w:r><w:t xml:space="preserve">' + xml(ghost) + '</w:t></w:r></w:ins>';
    }
    for (let i = 0; i < uniq.length - 1; i++) {
      const a = uniq[i];
      const b = uniq[i + 1];
      marks.forEach(/** Apply emitIns to this entry. */ function (m) {
        if (m.type === 'tcInsert' && m.from === a && m.ghost) {
          emitIns(m.ghost, m.author, m.date);
        }
      });
      if (b <= a) continue;
      const slice = text.slice(a, b);
      const active = marks.filter(/** Complete marks.filter. */ function (m) { return m.from <= a && m.to >= b; });
      const del = active.filter(/** Check m.type against tcDelete. */ function (m) { return m.type === 'tcDelete'; })[0];
      const rPr = rPrOf(active);
      if (del) {
        const id = rev.n++;
        out += '<w:del w:id="' + id + '" w:author="' + xml(del.author || 'Reviewer') + '" w:date="' + xml(del.date || '') + '">' +
          '<w:r>' + rPr + '<w:delText xml:space="preserve">' + xml(slice) + '</w:delText></w:r></w:del>';
      } else {
        out += '<w:r>' + rPr + '<w:t xml:space="preserve">' + xml(slice) + '</w:t></w:r>';
      }
    }
    marks.forEach(/** Apply emitIns to this entry. */ function (m) {
      if (m.type === 'tcInsert' && m.from === text.length && m.ghost) emitIns(m.ghost, m.author, m.date);
    });
    return out || '<w:r><w:t xml:space="preserve"></w:t></w:r>';
  }

  /** Compute p xml. */
  function pXml(text, marks, style, colorHex, rev) {
    const st = style ? '<w:pPr><w:pStyle w:val="' + style + '"/></w:pPr>' : '';
    return '<w:p>' + st + runsXml(text, marks, colorHex, rev) + '</w:p>';
  }

  /** Compute comment wrap. Returns the transformed text. */
  function commentWrap(p, commentIds) {
    if (!commentIds || !commentIds.length) return p;
    let start = '';
    let end = '';
    commentIds.forEach(/** Update start, end from commentIds. */ function (id) {
      start += '<w:commentRangeStart w:id="' + id + '"/>';
      end += '<w:commentRangeEnd w:id="' + id + '"/>' +
        '<w:r><w:rPr><w:rStyle w:val="CommentReference"/></w:rPr><w:commentReference w:id="' + id + '"/></w:r>';
    });
    return p.replace(/^<w:p>/, '<w:p>' + start).replace(/<\/w:p>$/, end + '</w:p>');
  }

  /** Compute comments xml. */
  function commentsXml(comments) {
    const C = typeof WriterComments !== 'undefined' ? WriterComments : null;
    const list = (comments || []).filter(/** Reuse c and select c.node id or select c.id. */ function (c) { return c && (c.node_id || c.id); });
    if (!list.length) return '';
    let body = '';
    list.forEach(/** Update body from list. */ function (c, i) {
      const author = C && C.authorName ? C.authorName(c) : ((c.author && (c.author.name || c.author.email)) || 'Someone');
      const initials = author.replace(/[^A-Za-z]/g, '').slice(0, 3) || 'S';
      const text = C && C.stripRangeMeta ? C.stripRangeMeta(c.content) : String(c.content || '');
      const date = c.created_at ? String(c.created_at).replace(' ', 'T') : new Date().toISOString();
      body += '<w:comment w:id="' + i + '" w:author="' + xml(author) + '" w:date="' + xml(date) + '" w:initials="' + xml(initials) + '">' +
        '<w:p><w:r><w:t xml:space="preserve">' + xml(text) + '</w:t></w:r></w:p></w:comment>';
    });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' + body + '</w:comments>';
  }

  /** Compute comment index. Returns map. */
  function commentIndex(comments) {
    const map = {};
    (comments || []).forEach(/** Update map from the current entry. */ function (c, i) {
      if (!c || !c.node_id) return;
      if (!map[c.node_id]) map[c.node_id] = [];
      map[c.node_id].push(i);
    });
    return map;
  }

  /** Block marks for docx. Returns marks. */
  function blockMarksForDocx(doc, block, opts) {
    let marks = (block && block.marks) ? block.marks.slice() : [];
    if (opts && opts.comments && typeof WriterComments !== 'undefined' && WriterComments.marksForBlock) {
      marks = marks.concat(WriterComments.marksForBlock(opts.comments, block.id));
    }
    if (typeof WriterTrack !== 'undefined' && WriterTrack.marksForBlock &&
      doc && doc.trackChanges && (doc.trackChanges.suggestions || []).length) {
      const extra = WriterTrack.marksForBlock(doc, block.id);
      extra.forEach(/** Update m.author, m.date from extra. */ function (m) {
        const sug = ((doc.trackChanges && doc.trackChanges.suggestions) || []).find(/** Reuse s and match s.id to m.suggestion id. */ function (s) { return s && s.id === m.suggestionId; });
        if (sug) {
          m.author = sug.author || 'Reviewer';
          m.date = sug.createdAt || '';
        }
      });
      marks = marks.concat(extra);
    }
    return marks;
  }

  /** Compute emu. Returns the result of Math.max. */
  function emu(px) {
    return Math.max(1, Math.round(Number(px) || 1) * 9525);
  }

  /** Compute drawing xml. */
  function drawingXml(rid, cx, cy) {
    return '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">' +
      '<wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
      '<wp:docPr id="' + rid + '" name="Picture ' + rid + '"/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
      '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="0" name="img"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="rId' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
      '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }

  /** Compute svg to data url. */
  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /** Compute esc xml. Returns the transformed text. */
  function escXml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Compute signature svg. */
  function signatureSvg(name) {
    const label = escXml(name || 'Signature');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="90">' +
      '<text x="12" y="58" font-family="Segoe Script, Brush Script MT, cursive" font-size="36" fill="#111827">' +
      label + '</text></svg>';
  }

  /** Sync data URL for figures / generated SVG media (Design, Studio, site pack). */
  function mediaDataUrl(block, doc) {
    if (!block) return '';
    if ((block.type === 'figure' || block.type === 'signature') && block.src) return block.src;
    if (block.type === 'signature' && block.name) return svgToDataUrl(signatureSvg(block.name));
    if (block.type === 'qr' && typeof WriterQR !== 'undefined' && WriterQR.toSvg) {
      const out = WriterQR.toSvg(block.value || '', block.size || 160);
      const svg = (out && out.svg) ? out.svg : (typeof out === 'string' ? out : '');
      return svg ? svgToDataUrl(svg) : '';
    }
    if (block.type === 'barcode' && typeof WriterBarcode !== 'undefined' && WriterBarcode.toSvg) {
      const out = WriterBarcode.toSvg(block.value || '0', {
        height: block.height || 64,
        barWidth: block.barWidth || 2,
        showText: block.showText !== false,
      });
      return out && out.svg ? svgToDataUrl(out.svg) : '';
    }
    if (block.type === 'stamp' && typeof WriterStamp !== 'undefined' && WriterStamp.toSvg) {
      return svgToDataUrl(WriterStamp.toSvg(block.design || { center: block.label }));
    }
    if (block.type === 'chart' && typeof WriterChart !== 'undefined' && WriterChart.toSvg) {
      return svgToDataUrl(WriterChart.toSvg(block, doc));
    }
    return '';
  }

  /** Decode base64. Returns the result of u8. */
  function decodeBase64(b64) {
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    }
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
    return u8('');
  }

  /** Pack site files. Returns files. */
  function packSiteFiles(html) {
    const files = [];
    let n = 0;
    let out = String(html || '');
    out = out.replace(/src="(data:([^";]+)(?:;charset=[^";]+)?;base64,([^"]+))"/gi, /** Complete out.replace; run String and m.indexOf. */ function (_, _full, mime, b64) {
      n += 1;
      const m = String(mime || '').toLowerCase();
      const ext = m.indexOf('png') >= 0 ? 'png'
        : (m.indexOf('jpeg') >= 0 || m.indexOf('jpg') >= 0) ? 'jpg'
          : m.indexOf('gif') >= 0 ? 'gif'
            : m.indexOf('webp') >= 0 ? 'webp'
              : m.indexOf('svg') >= 0 ? 'svg' : 'bin';
      const name = 'assets/media-' + n + '.' + ext;
      files.push({ name: name, data: decodeBase64(b64) });
      return 'src="' + name + '"';
    });
    out = out.replace(/src="(data:image\/svg\+xml(?:;charset=[^",]+)?,([^"]+))"/gi, /** Complete out.replace; run decodeURIComponent. */ function (_, _full, payload) {
      n += 1;
      const name = 'assets/media-' + n + '.svg';
      let svg = payload;
      try { svg = decodeURIComponent(payload); } catch (_) {}
      files.push({ name: name, data: svg });
      return 'src="' + name + '"';
    });
    out = out.replace(/<figure([^>]*)>(\s*<svg[\s\S]*?<\/svg>)([\s\S]*?)<\/figure>/gi, /** Complete out.replace. */ function (_, attrs, svg, rest) {
      n += 1;
      const name = 'assets/figure-' + n + '.svg';
      files.push({ name: name, data: svg.trim() });
      return '<figure' + attrs + '><img src="' + name + '" alt="" />' + rest + '</figure>';
    });
    if (!files.length) {
      files.push({ name: 'assets/.keep', data: '' });
    }
    files.unshift({ name: 'index.html', data: out });
    return files;
  }

  /** Load image. Returns a new Promise value. */
  function loadImage(src) {
    return new Promise(/** Connect completion and rejection for the load image promise. */ function (resolve, reject) {
      if (!src || typeof Image === 'undefined') return resolve(null);
      const img = new Image();
      img.onload = /** Compute img.onload. */ function () { resolve(img); };
      img.onerror = /** Compute img.onerror. */ function () { resolve(null); };
      img.crossOrigin = 'anonymous';
      img.src = src;
    });
  }

  /** Compute canvas to png. Returns an object containing bytes, width, height, dataUrl. */
  function canvasToPng(img, maxW) {
    if (!img || typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    const w = Math.max(1, img.naturalWidth || img.width || 1);
    const h = Math.max(1, img.naturalHeight || img.height || 1);
    const scale = Math.min(1, (maxW || 520) / w);
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    const raw = dataUrl.split(',')[1] || '';
    const bin = atob(raw);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes: bytes, width: canvas.width, height: canvas.height, dataUrl: dataUrl };
  }

  /** Compute raster from src. Returns the result of canvasToPng. */
  async function rasterFromSrc(src, maxW) {
    const img = await loadImage(src);
    return canvasToPng(img, maxW);
  }

  /** Compute raster from svg. Returns the result of rasterFromSrc. */
  async function rasterFromSvg(svg, maxW) {
    if (!svg) return null;
    return rasterFromSrc(svgToDataUrl(svg), maxW);
  }

  /** Collect rasters. Returns out. */
  async function collectRasters(doc) {
    const out = [];
    const blocks = (doc && doc.content) || [];
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      let raster = null;
      let caption = '';
      if (block.type === 'figure' && block.src) {
        raster = await rasterFromSrc(block.src, block.width || 480);
        caption = block.alt || 'Image';
      } else if (block.type === 'signature') {
        if (block.src) {
          raster = await rasterFromSrc(block.src, 360);
        } else if (block.name) {
          raster = await rasterFromSvg(signatureSvg(block.name), 360);
        }
        caption = block.name || 'Signature';
      } else if (block.type === 'qr' && typeof WriterQR !== 'undefined' && WriterQR.toSvg) {
        const out = WriterQR.toSvg(block.value || '', block.size || 160);
        const svg = (out && out.svg) ? out.svg : (typeof out === 'string' ? out : '');
        raster = await rasterFromSvg(svg, block.size || 160);
        caption = block.value || 'QR';
      } else if (block.type === 'barcode' && typeof WriterBarcode !== 'undefined' && WriterBarcode.toSvg) {
        const out = WriterBarcode.toSvg(block.value || '0', {
          height: block.height || 64,
          barWidth: block.barWidth || 2,
          showText: block.showText !== false,
        });
        raster = await rasterFromSvg(out.svg, Math.max(160, out.width || 240));
        caption = block.value || 'Barcode';
      } else if (block.type === 'stamp' && typeof WriterStamp !== 'undefined' && WriterStamp.toSvg) {
        raster = await rasterFromSvg(WriterStamp.toSvg(block.design || { center: block.label }), block.size || 180);
        caption = (block.design && block.design.center) || block.label || 'Stamp';
      } else if (block.type === 'chart' && typeof WriterChart !== 'undefined' && WriterChart.toSvg) {
        raster = await rasterFromSvg(WriterChart.toSvg(block, doc), block.width || 420);
        caption = (typeof WriterChart.plain === 'function') ? WriterChart.plain(block, doc) : (block.title || 'Chart');
      }
      if (raster && raster.bytes) {
        out.push({ index: i, raster: raster, caption: caption, type: block.type });
      }
    }
    return out;
  }

  /** Convert to docx. Returns the result of zipStore. */
  function toDocx(doc, rasters, opts) {
    if (rasters && !Array.isArray(rasters)) {
      opts = rasters;
      rasters = [];
    }
    rasters = rasters || [];
    opts = opts || {};
    const comments = Array.isArray(opts.comments) ? opts.comments : [];
    const cIndex = commentIndex(comments);
    const rev = { n: 1 };
    const byIndex = {};
    rasters.forEach(/** Update byIndex from rasters. */ function (r, n) { byIndex[r.index] = { n: n + 1, item: r }; });
    const production = doc.meta?.book?.publishing;
    const firstBookBlock = (doc.content || []).find(/** Select b.book group. */ b => b.bookGroup);
    let bookGroup = firstBookBlock?.bookGroup || 'body', bookNoFolio = !!firstBookBlock?.bookNoFolio, firstSection = true, bodyStarted = false, frontStarted = false;
    /** Compute book section. */
    function bookSection(group, noFolio, initial) {
      const setup = doc.pageSetup, mm = setup.margins, twip = /** Compute twip. Returns the result of Math.round. */ px => Math.round(px * 15);
      const submission = production.submission, front = group === 'front' && !submission;
      let refs = '';
      if (submission || production.runningHeader) refs += '<w:headerReference w:type="default" r:id="' + (!submission && (front || noFolio) ? 'rIdHeaderBlank' : 'rIdHeader') + '"/>';
      if (submission && firstBookBlock?.bookCover) refs += '<w:headerReference w:type="first" r:id="rIdHeaderBlank"/>';
      if (!submission && production.pageNumbers) refs += '<w:footerReference w:type="default" r:id="' + (noFolio ? 'rIdFooterBlank' : 'rIdFooter') + '"/>';
      return '<w:sectPr>' + refs + '<w:type w:val="nextPage"/><w:pgSz w:w="' + twip(setup.width) + '" w:h="' + twip(setup.height) + '"/><w:pgMar w:top="' + twip(mm.top) + '" w:right="' + twip(mm.right) + '" w:bottom="' + twip(mm.bottom) + '" w:left="' + twip(mm.left) + '" w:header="360" w:footer="360"/><w:pgNumType w:fmt="' + (front ? 'lowerRoman' : 'decimal') + '"' + (front ? !frontStarted ? ' w:start="1"' : '' : !bodyStarted ? ' w:start="1"' : '') + '/>' + (submission && firstBookBlock?.bookCover ? '<w:titlePg/>' : '') + '</w:sectPr>';
    }
    let body = '';
    let orderedListNumber = 0;
    const mediaFiles = [];
    let relsExtra = '';
    /** Emit p. Returns the result of commentWrap. */
    function emitP(block, xmlFrag) {
      if (doc.meta && doc.meta.book && doc.meta.book.projectCompile && block) {
        const st = (doc.styles || []).find(/** Complete find. */ s => s.id === (block.styleId || (block.type === 'heading' ? 'h' + (block.level || 1) : 'normal'))) || {};
        const family = String(block.fontFamily || st.fontFamily || 'Times New Roman').split(',')[0].replace(/["']/g, '').trim();
        const size = Math.max(2, Math.round(Number(block.fontSize || st.fontSize || 12) * 2));
        const align = ['left', 'right', 'center', 'justify'].includes(block.align) ? block.align === 'justify' ? 'both' : block.align : 'left';
        const properties = (block.type === 'heading' ? '<w:keepNext/>' : '') + (block.bookIndent != null ? '<w:ind w:firstLine="' + Math.round(block.bookIndent * 15) + '"/>' : '') + '<w:widowControl/><w:jc w:val="' + align + '"/><w:spacing w:line="' + Math.round((Number(st.lineHeight) || 1.6) * 240) + '" w:lineRule="auto" w:after="' + Math.round((Number(st.spaceAfter) || 0) * 20) + '"/>';
        xmlFrag = xmlFrag.includes('<w:pPr>') ? xmlFrag.replace('<w:pPr>', '<w:pPr>' + properties) : xmlFrag.replace('<w:p>', '<w:p><w:pPr>' + properties + '</w:pPr>');
        const rawColor = String(block.color || st.color || '#111827').replace('#', '');
        const color = /^[0-9a-f]{6}$/i.test(rawColor) ? rawColor : '111827';
        const run = '<w:rFonts w:ascii="' + escXml(family) + '" w:hAnsi="' + escXml(family) + '"/><w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/><w:color w:val="' + color + '"/>';
        xmlFrag = xmlFrag.replace(/<w:r>(<w:rPr>)?/g, /** Complete xmlFrag.replace. */ function (_, has) { return '<w:r><w:rPr>' + run + (has ? '' : '</w:rPr>'); });
      }
      return commentWrap(xmlFrag, cIndex[block && block.id] || []);
    }
    (doc.content || []).forEach(/** Update orderedListNumber, body, bodyStarted from the current entry. */ function (block, bi) {
      if (block.type === 'listItem' && block.ordered) orderedListNumber++; else orderedListNumber = 0;
      if (block.type === 'pageBreak' || block.type === 'sectionBreak') {
        const next = (doc.content || []).slice(bi + 1).find(/** Select b.book group. */ b => b.bookGroup), previous = (doc.content || []).slice(0, bi).reverse().find(/** Select b.book group. */ b => b.bookGroup);
        if (production && !production.submission && next && (next.bookGroup !== bookGroup || bookGroup === 'front' && next.bookItemId !== previous?.bookItemId)) {
          body += '<w:p><w:pPr>' + bookSection(bookGroup, bookNoFolio, firstSection) + '</w:pPr></w:p>';
          if (bookGroup !== 'front') bodyStarted = true; else if (!previous?.bookCover) frontStarted = true;
          firstSection = false; bookGroup = next.bookGroup; bookNoFolio = !!next.bookNoFolio;
        } else body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        return;
      }
      if (block.type === 'columnBreak') {
        body += '<w:p><w:r><w:br w:type="column"/></w:r></w:p>';
        return;
      }
      if (block.type === 'citationGroup') {
        bibPlain(doc).forEach(/** Update body from bibPlain. */ function (ln) {
          body += pXml(ln, [], (ln === 'References' || ln === 'Works Cited') ? 'Heading1' : null, null, rev);
        });
        return;
      }
      if (block.type === 'toc') {
        if (typeof WriterToc !== 'undefined' && WriterToc.refresh) WriterToc.refresh(block, doc);
        body += pXml(block.title || 'Contents', [], 'Heading1', null, rev);
        body += '<w:p>' +
          '<w:r><w:fldChar w:fldCharType="begin"/></w:r>' +
          '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r>' +
          '<w:r><w:fldChar w:fldCharType="separate"/></w:r></w:p>';
        (block.entries || []).forEach(/** Update body from the current entry. */ function (e) {
          const pad = new Array(Math.max(0, (e.level || 1) - 1) + 1).join('  ');
          body += pXml(pad + (e.text || '') + (e.page != null ? '\t' + e.page : ''), [], null, null, rev);
        });
        if (!(block.entries || []).length) {
          body += pXml('Update this field in Word to refresh the table of contents.', [], null, null, rev);
        }
        body += '<w:p><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';
        return;
      }
      if (block.type === 'heading') {
        body += emitP(block, pXml(block.text, blockMarksForDocx(doc, block, opts), 'Heading' + (block.level || 1), null, rev));
        return;
      }
      if (block.type === 'listItem') {
        body += emitP(block, pXml((block.ordered ? orderedListNumber + '. ' : '• ') + (block.text || ''), blockMarksForDocx(doc, block, opts), null, null, rev));
        return;
      }
      if (block.type === 'table') {
        const border = block.borderColor || 'D1D5DB';
        const hex = String(border).replace('#', '');
        body += '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>' +
          '<w:tblBorders>' +
          '<w:top w:val="single" w:sz="8" w:color="' + hex + '"/>' +
          '<w:left w:val="single" w:sz="8" w:color="' + hex + '"/>' +
          '<w:bottom w:val="single" w:sz="8" w:color="' + hex + '"/>' +
          '<w:right w:val="single" w:sz="8" w:color="' + hex + '"/>' +
          '<w:insideH w:val="single" w:sz="8" w:color="' + hex + '"/>' +
          '<w:insideV w:val="single" w:sz="8" w:color="' + hex + '"/>' +
          '</w:tblBorders></w:tblPr>';
        if (block.caption) body += pXml(block.caption, []);
        (block.rows || []).forEach(/** Update body from the current entry. */ function (row, ri) {
          const isHead = !!(block.headerRow && ri === 0);
          const isFoot = !!(block.footerRow && ri === (block.rows || []).length - 1);
          const bodyIndex = block.headerRow ? ri - 1 : ri;
          const stripeMode = block.stripe || (block.striped ? 'row' : 'none');
          const striped = !isHead && (stripeMode === 'row' || stripeMode === 'both') && bodyIndex >= 0 && (bodyIndex % 2 === 1);
          body += '<w:tr>';
          row.forEach(/** Update fill, body from row. */ function (cell) {
            let fill = '';
            if (isHead) fill = String(block.headerFill || '#F3F4F6').replace('#', '');
            else if (striped) fill = String(block.stripeFill || '#F9FAFB').replace('#', '');
            else if (block.bodyFill) fill = String(block.bodyFill).replace('#', '');
            const shd = fill ? '<w:shd w:val="clear" w:fill="' + fill + '"/>' : '';
            const marks = (cell.marks || []).slice();
            if (isHead || isFoot) marks.push({ type: 'bold', from: 0, to: String(cell.text || '').length });
            const ink = isHead ? (block.headerColor || '#ffffff') : (block.textColor || '#374151');
            body += '<w:tc><w:tcPr>' + shd + '<w:tcW w:w="0" w:type="auto"/></w:tcPr>' +
              pXml(cell.text, marks, null, ink) + '</w:tc>';
          });
          body += '</w:tr>';
        });
        body += '</w:tbl>';
        return;
      }
      const hit = byIndex[bi];
      if (hit) {
        const r = hit.item.raster;
        const name = 'image' + hit.n + '.png';
        mediaFiles.push({ name: 'word/media/' + name, data: r.bytes });
        relsExtra += '<Relationship Id="rId' + hit.n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + name + '"/>';
        body += drawingXml(hit.n, emu(r.width), emu(r.height));
        if (hit.item.caption) body += pXml(hit.item.caption, []);
        return;
      }
      if (block.type === 'qr') {
        body += pXml('QR: ' + (block.value || ''), []);
        return;
      }
      if (block.type === 'barcode') {
        body += pXml('Barcode: ' + (block.value || ''), []);
        return;
      }
      if (block.type === 'stamp') {
        body += pXml('Stamp: ' + ((block.design && block.design.center) || block.label || 'Stamp'), []);
        return;
      }
      if (block.type === 'signature') {
        body += pXml('Signature: ' + (block.name || ''), []);
        return;
      }
      if (block.type === 'figure') {
        body += pXml(
          (typeof WriterNotes !== 'undefined' && WriterNotes.captionLine)
            ? WriterNotes.captionLine(doc, block)
            : (block.caption || block.alt || 'Image'),
          []
        );
        return;
      }
      if (block.type === 'field') {
        body += emitP(block, pXml((typeof WriterForms !== 'undefined' && WriterForms.plain) ? WriterForms.plain(block) : (block.label || 'Field'), [], null, null, rev));
        return;
      }
      if (block.type === 'chart') {
        body += emitP(block, pXml((typeof WriterChart !== 'undefined' && WriterChart.plain) ? WriterChart.plain(block, doc) : (block.title || 'Chart'), [], null, null, rev));
        return;
      }
      body += emitP(block, pXml(block.text, blockMarksForDocx(doc, block, opts), null, null, rev));
    });
    if (typeof WriterNotes !== 'undefined' && WriterNotes.footnotesPlain) {
      const notes = WriterNotes.footnotesPlain(doc);
      if (notes.length) {
        body += pXml('Notes', [], 'Heading1');
        notes.forEach(/** Update body from notes. */ function (ln) { body += pXml(ln, []); });
      }
    }
    const setup = doc.pageSetup || {};
    const w = Math.round(((setup.width || 816) / 96) * 1440);
    const h = Math.round(((setup.height || 1056) / 96) * 1440);
    const m = setup.margins || {};
    const mt = Math.round(((m.top || 96) / 96) * 1440);
    const mr = Math.round(((m.right || 96) / 96) * 1440);
    const mb = Math.round(((m.bottom || 96) / 96) * 1440);
    const ml = Math.round(((m.left || 96) / 96) * 1440);

    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const headerLeft = M && M.headerText ? M.headerText(doc) : '';
    const headerRight = M && M.headerRight ? M.headerRight(doc) : '';
    const footerLeft = M && M.footerText ? M.footerText(doc) : '';
    const sec0 = (doc.sections || [])[0] || {};
    const headerOn = !(sec0.header && sec0.header.enabled === false);
    const footerOn = !(sec0.footer && sec0.footer.enabled === false);
    const pageNumbers = !(sec0.footer && sec0.footer.pageNumbers === false);

    let headerXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:p><w:pPr><w:jc w:val="both"/>' + (sec0.header && sec0.header.bookPageNumbers ? '<w:tabs><w:tab w:val="right" w:pos="' + Math.max(1, w - ml - mr) + '"/></w:tabs>' : '') + '</w:pPr>' +
      '<w:r><w:rPr><w:sz w:val="18"/><w:color w:val="6B7280"/></w:rPr><w:t>' + escXml(headerLeft || ' ') + '</w:t></w:r>' +
      '<w:r><w:tab/></w:r>' +
      '<w:r><w:rPr><w:sz w:val="18"/><w:color w:val="6B7280"/></w:rPr><w:t>' + escXml(headerRight || '') + '</w:t></w:r>' +
      (sec0.header && sec0.header.bookPageNumbers ? '<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple>' : '') +
      '</w:p></w:hdr>';
    if (production?.submission) headerXml = headerXml.replace(/w:sz w:val="18"/g, 'w:sz w:val="24"').replace(/6B7280/g, '000000');
    const footerXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:p><w:pPr><w:jc w:val="' + (production ? 'center' : 'both') + '"/></w:pPr>' +
      '<w:r><w:rPr><w:sz w:val="18"/><w:color w:val="6B7280"/></w:rPr><w:t>' + escXml(footerLeft || '') + '</w:t></w:r>' +
      (pageNumbers
        ? (production ? '' : '<w:r><w:tab/></w:r>') + '<w:r><w:fldChar w:fldCharType="begin"/></w:r>' +
          '<w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>' +
          '<w:r><w:fldChar w:fldCharType="end"/></w:r>'
        : '') +
      '</w:p></w:ftr>';

    let sectExtra = '';
    let headerFooterFiles = [];
    let headerFooterRels = '';
    let headerFooterTypes = '';
    if (headerOn) {
      sectExtra += '<w:headerReference w:type="default" r:id="rIdHeader"/>';
      headerFooterRels += '<Relationship Id="rIdHeader" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>';
      headerFooterTypes += '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>';
      headerFooterFiles.push({ name: 'word/header1.xml', data: headerXml });
    }
    if (footerOn) {
      sectExtra += '<w:footerReference w:type="default" r:id="rIdFooter"/>';
      headerFooterRels += '<Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>';
      headerFooterTypes += '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>';
      headerFooterFiles.push({ name: 'word/footer1.xml', data: footerXml });
    }

    if (production) {
      headerFooterFiles.push({ name: 'word/header-blank.xml', data: '<?xml version="1.0"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p/></w:hdr>' }, { name: 'word/footer-blank.xml', data: '<?xml version="1.0"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p/></w:ftr>' }, { name: 'word/settings.xml', data: '<?xml version="1.0"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' + (!production.submission ? '<w:mirrorMargins/>' : '') + '<w:updateFields w:val="true"/></w:settings>' });
      headerFooterRels += '<Relationship Id="rIdHeaderBlank" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header-blank.xml"/><Relationship Id="rIdFooterBlank" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer-blank.xml"/><Relationship Id="rIdBookSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>';
      headerFooterTypes += '<Override PartName="/word/header-blank.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer-blank.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>';
    }
    const commentsXmlDoc = commentsXml(comments);
    if (commentsXmlDoc) {
      headerFooterTypes += '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/>';
      headerFooterRels += '<Relationship Id="rIdComments" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/>';
      headerFooterFiles.push({ name: 'word/comments.xml', data: commentsXmlDoc });
    }

    if (production) body += bookSection(bookGroup, bookNoFolio, firstSection);
    else body += '<w:sectPr>' + sectExtra +
      '<w:pgSz w:w="' + w + '" w:h="' + h + '"/>' +
      '<w:pgMar w:top="' + mt + '" w:right="' + mr + '" w:bottom="' + mb + '" w:left="' + ml + '"/></w:sectPr>';

    const documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
      'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
      'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>' +
      body + '</w:body></w:document>';
    const types = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      headerFooterTypes +
      '</Types>';
    const rels = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>';
    const docRels = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      headerFooterRels +
      relsExtra +
      '</Relationships>';
    let styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:style w:type="paragraph" w:styleId="Normal"><w:name w:val="Normal"/>' +
      '<w:rPr><w:sz w:val="22"/><w:szCs w:val="22"/><w:color w:val="374151"/></w:rPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/>' +
      '<w:pPr><w:outlineLvl w:val="0"/><w:spacing w:before="120" w:after="120"/></w:pPr>' +
      '<w:rPr><w:b/><w:sz w:val="36"/><w:szCs w:val="36"/><w:color w:val="111827"/></w:rPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/>' +
      '<w:pPr><w:outlineLvl w:val="1"/><w:spacing w:before="160" w:after="80"/></w:pPr>' +
      '<w:rPr><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/><w:color w:val="111827"/></w:rPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/>' +
      '<w:pPr><w:outlineLvl w:val="2"/><w:spacing w:before="120" w:after="60"/></w:pPr>' +
      '<w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="111827"/></w:rPr></w:style>' +
      '</w:styles>';
    if (doc.meta && doc.meta.book && doc.meta.book.projectCompile) {
      const normal = (doc.styles || []).find(/** Check s.id against normal. */ s => s.id === 'normal') || {};
      const family = String(normal.fontFamily || 'Times New Roman').split(',')[0].replace(/["']/g, '').trim();
      styles = styles.replace(/<w:style w:type="paragraph" w:styleId="Normal">[\s\S]*?<\/w:style>/, '<w:style w:type="paragraph" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:widowControl/><w:spacing w:line="' + Math.round((Number(normal.lineHeight) || 1.6) * 240) + '" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="' + escXml(family) + '" w:hAnsi="' + escXml(family) + '"/><w:sz w:val="' + Math.round((Number(normal.fontSize) || 12) * 2) + '"/></w:rPr></w:style>');
    }
    const files = [
      { name: '[Content_Types].xml', data: types },
      { name: '_rels/.rels', data: rels },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/_rels/document.xml.rels', data: docRels },
      { name: 'word/styles.xml', data: styles },
    ].concat(headerFooterFiles).concat(mediaFiles);
    return zipStore(files);
  }

  /** Convert to docx async. Returns the result of toDocx. */
  async function toDocxAsync(doc, opts) {
    const rasters = await collectRasters(doc);
    return toDocx(doc, rasters, opts);
  }

  /** Compute pdf latin1. Returns the transformed text. */
  function pdfLatin1(s) {
    return String(s || '')
      .replace(/[\u2018\u2019\u201A]/g, "'")
      .replace(/[\u201C\u201D\u201E]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/[\u00A0\u202F]/g, ' ')
      .replace(/[\u00B7\u2022\u2219]/g, '-')
      .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
  }

  /** Compute pdf esc. Returns the transformed text. */
  function pdfEsc(s) {
    return pdfLatin1(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }

  /** Wrap lines. Returns the value selected by the condition. */
  function wrapLines(text, max) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let cur = '';
    words.forEach(/** Update cur from words. */ function (w) {
      if (!w) return;
      const next = cur ? cur + ' ' + w : w;
      if (next.length > max && cur) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }

  /** Compute pdf style of. Returns an object containing size, bold, family, weight, leading, spaceAfter. */
  function pdfStyleOf(doc, block) {
    const sid = (block && block.styleId) ||
      (block && block.type === 'heading' ? ('h' + (block.level || 1)) : 'normal');
    const st = (doc.styles || []).find(/** Match s.id to sid. */ function (s) { return s.id === sid; }) || null;
    const level = block && block.type === 'heading' ? (block.level || 1) : 0;
    const fallback = level === 1 ? 26 : level === 2 ? 16 : level === 3 ? 13 : 11;
    const defaultColor = level ? '#111827' : '#374151';
    return {
      size: Number((block && block.fontSize) || (st && st.fontSize) || fallback) || fallback,
      bold: !!(block && block.type === 'heading') || !!(st && Number(st.fontWeight) >= 600),
      family: (block && block.fontFamily) || (st && st.fontFamily) || 'Calibri, sans-serif',
      weight: Number((block && block.fontWeight) || (st && st.fontWeight) || (level ? 700 : 400)) || 400,
      leading: Number((st && st.lineHeight) || 1.45),
      spaceAfter: Number(st && st.spaceAfter != null ? st.spaceAfter : level ? 10 : 8),
      color: (block && block.color) || (st && st.color) || defaultColor,
    };
  }

  /** Compute pdf rgb. Returns an object containing r, g, b, fill, stroke. */
  function pdfRgb(hex, fallbackHex) {
    let h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6 || /[^0-9a-fA-F]/.test(h)) {
      h = String(fallbackHex || '111827').replace('#', '');
    }
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return {
      r: r, g: g, b: b,
      fill: r + ' ' + g + ' ' + b + ' rg',
      stroke: r + ' ' + g + ' ' + b + ' RG',
    };
  }

  /** Compute pdf gray. Returns the result of Math.max. */
  function pdfGray(hex, fallback) {
    const rgb = pdfRgb(hex, fallback == null ? 'F3F4F6' : null);
    if (fallback != null && (!hex || String(hex).replace('#', '').length !== 6)) return fallback;
    return Math.max(0, Math.min(1, 0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b));
  }

  /** WinAnsi widths (32–126), thousandths of an em. Space is 278, not a full em. */
  const HELVETICA_WIDTHS = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const HELVETICA_BOLD_WIDTHS = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

  /** Compute pdf font dict. */
  function pdfFontDict(baseFont) {
    const widths = String(baseFont).indexOf('Bold') >= 0 ? HELVETICA_BOLD_WIDTHS : HELVETICA_WIDTHS;
    return '<< /Type /Font /Subtype /Type1 /BaseFont /' + baseFont +
      ' /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 126 /Widths [' +
      widths.join(' ') + '] >>';
  }

  /** Compute glyph units. */
  function glyphUnits(ch, bold) {
    const table = bold ? HELVETICA_BOLD_WIDTHS : HELVETICA_WIDTHS;
    const c = ch.charCodeAt(0);
    if (c >= 32 && c < 32 + table.length) return table[c - 32];
    return 500;
  }

  /** Compute text width pt. Returns w. */
  function textWidthPt(text, fontSize, bold, face) {
    const size = Number(fontSize) || 11;
    if (face && face.advance && face.glyphId) {
      const s = String(text || '');
      let w = 0;
      for (let i = 0; i < s.length; i++) {
        let cp = s.charCodeAt(i);
        if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < s.length) {
          const next = s.charCodeAt(i + 1);
          if (next >= 0xDC00 && next <= 0xDFFF) {
            cp = 0x10000 + ((cp - 0xD800) << 10) + (next - 0xDC00);
            i += 1;
          }
        }
        w += face.advance(face.glyphId(cp) || 0) * size / (face.unitsPerEm || 1000);
      }
      return w;
    }
    const s = pdfLatin1(text);
    let w = 0;
    for (let i = 0; i < s.length; i++) w += glyphUnits(s.charAt(i), bold) * size / 1000;
    return w;
  }

  /** Compute pdf show word. */
  function pdfShowWord(word, face) {
    if (!face || !face.glyphId) return '(' + pdfEsc(word) + ') Tj';
    let hex = '';
    const s = String(word || '');
    for (let i = 0; i < s.length; i++) {
      let cp = s.charCodeAt(i);
      if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < s.length) {
        const next = s.charCodeAt(i + 1);
        if (next >= 0xDC00 && next <= 0xDFFF) {
          cp = 0x10000 + ((cp - 0xD800) << 10) + (next - 0xDC00);
          i += 1;
        }
      }
      const gid = face.glyphId(cp) || 0;
      hex += ('0000' + gid.toString(16)).slice(-4);
    }
    return '<' + hex + '> Tj';
  }

  /**
   * Wrap on real Helvetica widths so a line never runs past the content box.
   * Character-count wrapping used a short average and then drew a wider face,
   * which is what made readers reflow the paragraph.
   */
  function measureWrapped(text, fontSize, maxWidth, bold, item) {
    const sx = item && Number(item.sx);
    if (sx > 0 && typeof WriterLayout !== 'undefined' && WriterLayout.wrapText) {
      const pxSize = (Number(fontSize) || 11) * 96 / 72;
      const maxPx = (Number(maxWidth) || 0) / sx;
      const lines = WriterLayout.wrapText(
        text,
        pxSize,
        (item && item.family) || 'Calibri, sans-serif',
        (item && item.weight) || (bold ? 700 : 400),
        maxPx
      );
      const fits = lines.every(/** Complete lines.every; run textWidthPt and Number. */ function (ln) {
        return !ln || textWidthPt(ln, fontSize, bold) <= (Number(maxWidth) || 0) + 0.75;
      });
      if (fits) return lines;
    }
    const size = Number(fontSize) || 11;
    const limit = Math.max(size, Number(maxWidth) || 0);
    const space = textWidthPt(' ', size, bold);
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = [];
    let width = 0;
    /** Push word. */
    function pushWord(word) {
      const ww = textWidthPt(word, size, bold);
      if (ww > limit && word.length > 1) {
        let part = '';
        for (let i = 0; i < word.length; i++) {
          const next = part + word.charAt(i);
          if (part && textWidthPt(next, size, bold) > limit) {
            pushWord(part);
            part = word.charAt(i);
          } else part = next;
        }
        if (part) pushWord(part);
        return;
      }
      const nextW = cur.length ? width + space + ww : ww;
      if (cur.length && nextW > limit) {
        lines.push(cur.join(' '));
        cur = [word];
        width = ww;
      } else {
        cur.push(word);
        width = nextW;
      }
    }
    words.forEach(pushWord);
    if (cur.length) lines.push(cur.join(' '));
    return lines.length ? lines : [''];
  }

  /**
   * Place every word with its own text matrix. A reader that mis-measures the
   * space glyph (WPS does this on unembedded Helvetica) can no longer stretch
   * the gaps, because the space character is not what positions the next word.
   */
  function pdfTextLine(line, x, y, maxWidth, fontSize, bold, align, face) {
    const words = String(line || '').split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    const size = Number(fontSize) || 11;
    const space = textWidthPt(' ', size, bold, face);
    const widths = words.map(/** Compute text width pt. */ function (w) { return textWidthPt(w, size, bold, face); });
    let wordsW = 0;
    widths.forEach(/** Update wordsW from widths. */ function (w) { wordsW += w; });
    const natural = wordsW + space * Math.max(0, words.length - 1);
    let gap = space;
    let start = x;
    if (align === 'center') start = x + Math.max(0, (maxWidth - natural) / 2);
    else if (align === 'right') start = x + Math.max(0, maxWidth - natural);
    else if (align === 'justify' && words.length > 1 && natural < maxWidth - 0.5) {
      gap = (maxWidth - wordsW) / (words.length - 1);
    }
    let cx = start;
    let out = '';
    words.forEach(/** Update out, cx from words. */ function (w, i) {
      out += '1 0 0 1 ' + pt2(cx) + ' ' + pt2(y) + ' Tm ' + pdfShowWord(w, face) + '\n';
      cx += widths[i] + (i < words.length - 1 ? gap : 0);
    });
    return out;
  }

  /** Build pdf flow. Returns flow. */
  function buildPdfFlow(doc, rasters) {
    rasters = rasters || [];
    const byIndex = {};
    rasters.forEach(/** Update byIndex from rasters. */ function (r, n) {
      byIndex[r.index] = Object.assign({ im: n + 1 }, r);
    });
    const flow = [];
    let orderedListNumber = 0;

    (doc.content || []).forEach(/** Update orderedListNumber, text from the current entry. */ function (block, bi) {
      if (!block) return;
      if (block.type === 'listItem' && block.ordered) orderedListNumber++; else orderedListNumber = 0;
      if (block.type === 'pageBreak' || block.type === 'sectionBreak') {
        flow.push({ kind: 'break', blockId: block.id });
        return;
      }
      if (block.type === 'columnBreak') return;
      if (byIndex[bi] && byIndex[bi].raster && byIndex[bi].raster.jpeg) {
        flow.push({ kind: 'image', item: byIndex[bi], blockId: block.id });
        if (byIndex[bi].caption) {
          flow.push({ kind: 'text', text: byIndex[bi].caption, blockId: block.id, size: 9, bold: false, spaceAfter: 10, color: '#6B7280' });
        }
        return;
      }
      if (block.type === 'citationGroup') {
        bibPlain(doc).forEach(/** Collect this entry in flow. */ function (ln, i) {
          flow.push({
            kind: 'text',
            text: ln,
            size: i === 0 ? 16 : 10,
            bold: i === 0,
            spaceAfter: i === 0 ? 8 : 4,
          });
        });
        flow.push({ kind: 'spacer', h: 8 });
        return;
      }
      if (block.type === 'toc') {
        if (typeof WriterToc !== 'undefined' && WriterToc.refresh) WriterToc.refresh(block, doc);
        flow.push({ kind: 'text', text: block.title || 'Contents', blockId: block.id, size: 16, bold: true, spaceAfter: 8 });
        (block.entries || []).forEach(/** Apply join and Array to this entry. */ function (e) {
          const pad = new Array(Math.max(0, (e.level || 1) - 1) + 1).join('  ');
          flow.push({ kind: 'text', text: pad + (e.text || ''), blockId: block.id, size: 11, spaceAfter: 3, color: '#1D4ED8' });
        });
        if (!(block.entries || []).length) {
          flow.push({ kind: 'text', text: 'No headings yet.', size: 10, spaceAfter: 8, color: '#6B7280' });
        }
        flow.push({ kind: 'spacer', h: 8 });
        return;
      }
      if (block.type === 'table') {
        flow.push({ kind: 'table', block: block, blockId: block.id });
        flow.push({ kind: 'spacer', h: 10 });
        return;
      }
      const style = pdfStyleOf(doc, block);
      let text = '';
      if (block.type === 'heading') text = block.text || '';
      else if (block.type === 'listItem') text = (block.ordered ? orderedListNumber + '. ' : '• ') + (block.text || '');
      else if (block.type === 'qr' || block.type === 'barcode' || block.type === 'stamp' ||
        block.type === 'signature' || block.type === 'figure' || block.type === 'chart') {
        // Prefer rasters (handled above). Skip caption-as-body text fallbacks.
        flow.push({ kind: 'spacer', h: 8 });
        return;
      }
      else if (block.type === 'field') text = (typeof WriterForms !== 'undefined' && WriterForms.plain) ? WriterForms.plain(block) : (block.label || 'Field');
      else text = block.text || '';
      if (!(text || '').trim() && block.type !== 'heading') {
        flow.push({ kind: 'spacer', h: 6 });
        return;
      }
      flow.push({
        kind: 'text',
        text: text,
        size: style.size,
        bold: style.bold,
        spaceAfter: style.spaceAfter,
        leading: style.leading,
        color: style.color,
        align: (block && block.align) || 'left',
        family: style.family,
        weight: style.weight,
        marks: textMarks(block, text),
        blockId: block.id,
      });
    });
    if (typeof WriterNotes !== 'undefined' && WriterNotes.footnotesPlain) {
      const notes = WriterNotes.footnotesPlain(doc);
      if (notes.length) {
        flow.push({ kind: 'spacer', h: 14 });
        flow.push({ kind: 'text', text: 'Notes', size: 14, bold: true, spaceAfter: 8 });
        notes.forEach(/** Collect this entry in flow. */ function (ln) {
          flow.push({ kind: 'text', text: ln, size: 10, spaceAfter: 4, color: '#374151' });
        });
      }
    }
    return flow;
  }

  /** CSS pixels → PDF points. 96px = 72pt, same ratio print uses. */
  function pxPt(px) {
    const n = (Number(px) || 0) * 0.75;
    return Math.round(n * 100) / 100;
  }

  /** Compute pt2. Returns the result of String. */
  function pt2(n) {
    return String(Math.round((Number(n) || 0) * 100) / 100);
  }

  /**
   * Exact ISO boxes. 794×1123 CSS pixels become 595.5×842.25 pt, which WPS
   * does not accept as A4 (210×297 mm is 595.28×841.89 pt).
   */
  const PAPER_PT = {
    letter: { w: 612, h: 792 },
    a4: { w: 595.28, h: 841.89 },
    legal: { w: 612, h: 1008 },
  };

  /** Page box shared with the canvas: WriterLayout.geometry, in points. */
  function pdfBox(doc) {
    const geo = (typeof WriterLayout !== 'undefined' && WriterLayout.geometry)
      ? WriterLayout.geometry(doc)
      : null;
    const setup = (doc && doc.pageSetup) || {};
    const m = (geo && geo.margins) || Object.assign({ top: 96, right: 96, bottom: 96, left: 96 }, setup.margins || {});
    const pageWidth = geo ? geo.pageWidth : (Number(setup.width) || 816);
    const pageHeight = geo ? geo.pageHeight : (Number(setup.height) || 1056);
    const sizeId = (geo && geo.size) || setup.size || 'letter';
    const orient = (geo && geo.orientation) || setup.orientation || 'portrait';
    const paper = PAPER_PT[sizeId] || null;
    let pageW;
    let pageH;
    let sx = 0.75;
    let sy = 0.75;
    if (paper && pageWidth > 0 && pageHeight > 0) {
      const landscape = orient === 'landscape';
      pageW = landscape ? paper.h : paper.w;
      pageH = landscape ? paper.w : paper.h;
      sx = pageW / pageWidth;
      sy = pageH / pageHeight;
    } else {
      pageW = pxPt(pageWidth);
      pageH = pxPt(pageHeight);
    }
    /** Compute ax. */
    function ax(px) { return Math.round((Number(px) || 0) * sx * 100) / 100; }
    /** Compute ay. */
    function ay(px) { return Math.round((Number(px) || 0) * sy * 100) / 100; }
    const marginL = ax(m.left);
    const marginR = ax(m.right);
    const marginT = ay(m.top);
    const marginB = ay(m.bottom);
    return {
      geo: geo,
      pageW: pageW,
      pageH: pageH,
      marginL: marginL,
      marginR: marginR,
      marginT: marginT,
      marginB: marginB,
      contentWidth: Math.round((pageW - marginL - marginR) * 100) / 100,
      sx: sx,
      sy: sy,
      headerTop: ay((geo && geo.headerTop) || 28),
      footerBottom: ay((geo && geo.footerBottom) || 28),
      columnGap: ax((geo && geo.columnGap) || 28),
      background: (geo && geo.background) || setup.background || '#ffffff',
    };
  }

  /**
   * One PDF page per canvas page. Block membership comes from
   * WriterLayout.paginate — the PDF does not paginate again.
   */
  function pdfPlan(doc, rasters, opts) {
    opts = opts || {};
    const box = pdfBox(doc);
    const flow = buildPdfFlow(doc, rasters);
    flow.forEach(/** Update item.sx from flow. */ function (item) { if (item) item.sx = box.sx; });
    if (doc.meta?.book?.publishing && typeof WriterPublishing !== 'undefined' && opts.faces?.['Liberation Serif']) return WriterPublishing.plan(doc, flow, box, opts.faces['Liberation Serif']);
    const layout = (typeof WriterLayout !== 'undefined' && WriterLayout.paginate)
      ? WriterLayout.paginate(doc, opts.heights ? { heights: opts.heights } : {})
      : { pages: [{ blockIds: (doc.content || []).map(/** Reuse b and select b.id. */ function (b) { return b && b.id; }).filter(Boolean), columns: 1 }] };
    const byId = {};
    const tail = [];
    flow.forEach(/** Update byId from flow. */ function (item) {
      if (!item || item.kind === 'break') return;
      if (item.blockId == null) { tail.push(item); return; }
      if (!byId[item.blockId]) byId[item.blockId] = [];
      byId[item.blockId].push(item);
    });
    const pages = (layout.pages || []).map(/** Build a result with blockIds, columns, sectionIndex, items. */ function (page) {
      const items = [];
      (page.blockIds || []).forEach(/** Apply forEach to this entry. */ function (id) {
        (byId[id] || []).forEach(/** Collect this entry in items. */ function (it) { items.push(it); });
      });
      return {
        blockIds: (page.blockIds || []).slice(),
        columns: page.columns || (box.geo && box.geo.columns) || 1,
        sectionIndex: page.sectionIndex || 0,
        items: items,
      };
    });
    if (!pages.length) pages.push({ blockIds: [], columns: 1, sectionIndex: 0, items: [] });
    tail.forEach(/** Collect this entry in pages.items. */ function (item) { pages[pages.length - 1].items.push(item); });
    return { box: box, pages: pages, layout: layout };
  }

  /** Compute pdf item height. */
  function pdfItemHeight(item, width) {
    if (!item) return 0;
    if (item.kind === 'spacer') return item.h || 8;
    if (item.kind === 'image' && item.item && item.item.raster) {
      const r = item.item.raster;
      const scale = Math.min(1, width / Math.max(1, r.width));
      return Math.round(r.height * scale) + 12;
    }
    if (item.kind === 'table') {
      const rows = (item.block.rows || []).length || 1;
      const fs = item.block.fontSize || 10;
      const pad = 6;
      return rows * (fs + pad * 2) + (item.block.caption ? 16 : 0) + 8;
    }
    if (item.kind === 'text') {
      const lines = measureWrapped(item.text, item.size, width, item.bold, item);
      item._lines = lines;
      return lines.length * item.size * (item.leading || 1.35) + (item.spaceAfter == null ? 8 : item.spaceAfter);
    }
    return 12;
  }

  /** Header and footer sit where the canvas puts them: 28px from the sheet edge. */
  function pdfChrome(doc, layout, pi, box, paint) {
    if (typeof WriterSections === 'undefined' || !WriterSections.chromeForPage || !layout) return '';
    const chrome = WriterSections.chromeForPage(doc, layout.pages, pi);
    let s = '';
    const ink = pdfRgb(doc.meta?.book?.publishing?.submission ? '#000000' : '#6B7280', '6B7280');
    const fs = doc.meta?.book?.publishing?.submission ? 12 : 8;
    if (chrome.headerOn && (chrome.header || chrome.headerRight)) {
      const y = box.pageH - box.headerTop - fs;
      s += ink.fill + '\n';
      if (chrome.header) {
        s += paint ? paint(chrome.header, 'bold', box.marginL, y, fs) : 'BT /F2 ' + fs + ' Tf 1 0 0 1 ' + box.marginL + ' ' + y + ' Tm (' + pdfEsc(chrome.header) + ') Tj ET\n';
      }
      if (chrome.headerRight) {
        const approx = Math.min(box.contentWidth / 2, String(chrome.headerRight).length * fs * 0.5);
        const x = Math.max(box.marginL, box.pageW - box.marginR - approx);
        s += paint ? paint(chrome.headerRight, 'regular', x, y, fs) : 'BT /F1 ' + fs + ' Tf 1 0 0 1 ' + x + ' ' + y + ' Tm (' + pdfEsc(chrome.headerRight) + ') Tj ET\n';
      }
    }
    if (chrome.footerOn && (chrome.footer || chrome.pageNumbers)) {
      const y = box.footerBottom;
      s += ink.fill + '\n';
      if (chrome.footer) {
        s += paint ? paint(chrome.footer, 'regular', box.marginL, y, fs) : 'BT /F1 ' + fs + ' Tf 1 0 0 1 ' + box.marginL + ' ' + y + ' Tm (' + pdfEsc(chrome.footer) + ') Tj ET\n';
      }
      if (chrome.pageNumbers) {
        const label = chrome.pageLabel || String(pi + 1);
        const approx = String(label).length * fs * 0.5;
        const x = doc.meta?.book?.publishing ? (box.pageW - approx) / 2 : Math.max(box.marginL, box.pageW - box.marginR - approx);
        s += paint ? paint(label, 'regular', x, y, fs) : 'BT /F1 ' + fs + ' Tf 1 0 0 1 ' + x + ' ' + y + ' Tm (' + pdfEsc(label) + ') Tj ET\n';
      }
    }
    return s;
  }

  /** Draw pdf table. Returns an object containing stream, height. */
  function drawPdfTable(block, x, yTop, width) {
    const rows = block.rows || [];
    if (!rows.length) return { stream: '', height: 0 };
    const cols = rows.reduce(/** Compute max. */ function (m, r) { return Math.max(m, (r || []).length); }, 1);
    const colW = width / cols;
    const fs = Math.max(8, Math.min(12, Number(block.fontSize) || 10));
    const pad = Math.max(4, Math.min(10, Number(block.cellPad) || 6));
    const rowH = fs + pad * 2;
    const headerFill = pdfRgb(block.headerFill || '#F3F4F6', 'F3F4F6');
    const headerColor = pdfRgb(block.headerColor || '#111827', '111827');
    const bodyFill = pdfRgb(block.bodyFill || '#ffffff', 'ffffff');
    const stripeFill = pdfRgb(block.stripeFill || '#F9FAFB', 'F9FAFB');
    const textColor = pdfRgb(block.textColor || '#374151', '374151');
    const accent = pdfRgb(block.accent || '#111827', '111827');
    const border = pdfRgb(block.borderColor || '#D1D5DB', 'D1D5DB');
    const stripeMode = block.stripe || (block.striped ? 'row' : 'none');
    const borders = block.borders || 'all';
    const bw = Math.max(0.4, Math.min(2, Number(block.borderWidth) || 0.7));
    let stream = '';
    let y = yTop;

    if (block.caption) {
      const cap = pdfRgb('#6B7280', '6B7280');
      stream += cap.fill + '\n';
      stream += 'BT /F1 9 Tf 1 0 0 1 ' + x + ' ' + y + ' Tm (' + pdfEsc(block.caption) + ') Tj ET\n';
      stream += '0 0 0 rg\n';
      y -= 14;
    }

    const tableTop = y;
    rows.forEach(/** Update stream, c, y from rows. */ function (row, ri) {
      const isHead = !!(block.headerRow && ri === 0);
      const isFoot = !!(block.footerRow && ri === rows.length - 1 && rows.length > 1);
      const bodyIndex = block.headerRow ? ri - 1 : ri;
      const striped = !isHead && (stripeMode === 'row' || stripeMode === 'both') && bodyIndex >= 0 && (bodyIndex % 2 === 1);
      const fill = isHead ? headerFill : (striped ? stripeFill : bodyFill);
      if (isHead || striped || (block.bodyFill && block.bodyFill.toLowerCase() !== '#ffffff')) {
        stream += fill.fill + ' ' + x + ' ' + (y - rowH) + ' ' + width + ' ' + rowH + ' re f\n';
      }
      for (let c = 0; c < cols; c++) {
        const cell = (row && row[c]) || { text: '' };
        const tx = x + c * colW + pad;
        const ty = y - pad - fs * 0.85;
        const font = (isHead || isFoot || (block.firstCol && c === 0) || (block.lastCol && c === cols - 1 && !isHead))
          ? '/F2' : '/F1';
        const ink = isHead ? headerColor : ((block.firstCol && c === 0) ? accent : textColor);
        stream += ink.fill + '\n';
        stream += 'BT ' + font + ' ' + fs + ' Tf 1 0 0 1 ' + tx + ' ' + ty + ' Tm (' +
          pdfEsc(String(cell.text || '').slice(0, 48)) + ') Tj ET\n';
      }
      y -= rowH;
    });
    const tableBottom = y;
    const tableH = tableTop - tableBottom;
    stream += border.stroke + ' ' + bw + ' w\n';
    if (borders === 'none') {
      /* no strokes */
    } else if (borders === 'horizontal') {
      stream += x + ' ' + tableTop + ' m ' + (x + width) + ' ' + tableTop + ' l S\n';
      stream += x + ' ' + tableBottom + ' m ' + (x + width) + ' ' + tableBottom + ' l S\n';
      for (let r = 1; r < rows.length; r++) {
        const hy = tableTop - r * rowH;
        stream += x + ' ' + hy + ' m ' + (x + width) + ' ' + hy + ' l S\n';
      }
    } else if (borders === 'vertical') {
      stream += x + ' ' + tableBottom + ' m ' + x + ' ' + tableTop + ' l S\n';
      stream += (x + width) + ' ' + tableBottom + ' m ' + (x + width) + ' ' + tableTop + ' l S\n';
      for (let c = 1; c < cols; c++) {
        const vx = x + c * colW;
        stream += vx + ' ' + tableBottom + ' m ' + vx + ' ' + tableTop + ' l S\n';
      }
    } else if (borders === 'bottom') {
      stream += x + ' ' + tableBottom + ' m ' + (x + width) + ' ' + tableBottom + ' l S\n';
    } else if (borders === 'outer') {
      stream += x + ' ' + tableBottom + ' ' + width + ' ' + tableH + ' re S\n';
    } else {
      /* all / inner / default */
      stream += x + ' ' + tableBottom + ' ' + width + ' ' + tableH + ' re S\n';
      for (let c = 1; c < cols; c++) {
        const vx = x + c * colW;
        stream += vx + ' ' + tableBottom + ' m ' + vx + ' ' + tableTop + ' l S\n';
      }
      for (let r = 1; r < rows.length; r++) {
        const hy = tableTop - r * rowH;
        stream += x + ' ' + hy + ' m ' + (x + width) + ' ' + hy + ' l S\n';
      }
    }
    stream += '0 0 0 rg 0 0 0 RG 1 w\n';
    return { stream: stream, height: (block.caption ? 14 : 0) + tableH };
  }

  /** Compute assemble pdf. Returns out. */
  function assemblePdf(objs, catalogId, infoId) {
    const parts = [];
    /** Push x. */
    function push(x) { parts.push(typeof x === 'string' ? u8Latin1(x) : x); }
    push('%PDF-1.4\n');
    const offsets = [0];
    objs.forEach(/** Apply push to this entry. */ function (obj, i) {
      let size = 0;
      parts.forEach(/** Update size from parts. */ function (p) { size += p.length; });
      offsets.push(size);
      push((i + 1) + ' 0 obj\n');
      push(obj);
      push('\nendobj\n');
    });
    let xrefAt = 0;
    parts.forEach(/** Update xrefAt from parts. */ function (p) { xrefAt += p.length; });
    push('xref\n0 ' + (objs.length + 1) + '\n');
    push('0000000000 65535 f \n');
    for (let i = 1; i < offsets.length; i++) {
      push(('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n');
    }
    push('trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalogId + ' 0 R' + (infoId ? ' /Info ' + infoId + ' 0 R' : '') + ' >>\nstartxref\n' + xrefAt + '\n%%EOF');
    let total = 0;
    parts.forEach(/** Update total from parts. */ function (p) { total += p.length; });
    const out = new Uint8Array(total);
    let pos = 0;
    parts.forEach(/** Update pos from parts. */ function (p) { out.set(p, pos); pos += p.length; });
    return out;
  }

  /** Compute font label. */
  function fontLabel(family) {
    if (typeof WriterFonts !== 'undefined' && WriterFonts.labelOf) return WriterFonts.labelOf(family || '');
    return String(family || 'Calibri').split(',')[0].replace(/["']/g, '').trim() || 'Calibri';
  }

  /** Compute embedded face. Returns face. */
  function embeddedFace(library, family, kind) {
    const pack = library && library[fontLabel(family)];
    const face = pack && pack[kind];
    if (!face || !face.embeddable || !face.bytes) return null;
    return face;
  }

  /** Compute text marks. Returns a derived array. */
  function textMarks(block, text) {
    const raw = ((block && block.marks) || []).filter(/** Complete filter. */ function (m) {
      return m && (m.type === 'bold' || m.type === 'italic' || m.type === 'underline' || m.type === 'strike') && m.to > m.from;
    });
    if (!block || block.type !== 'listItem') return raw;
    const prefix = String(text || '').length - String(block.text || '').length;
    if (prefix <= 0) return raw;
    return raw.map(/** Compute assign. */ function (m) {
      return Object.assign({}, m, { from: m.from + prefix, to: m.to + prefix });
    });
  }

  /** Compute run kind. */
  function runKind(bold, italic) {
    if (bold && italic) return 'boldItalic';
    if (bold) return 'bold';
    if (italic) return 'italic';
    return 'regular';
  }

  /** Compute style runs. Returns runs. */
  function styleRuns(text, from, to, marks, baseBold) {
    const pts = {};
    pts[from] = 1;
    pts[to] = 1;
    (marks || []).forEach(/** Update pts from the current entry. */ function (m) {
      if (!m || m.to <= from || m.from >= to) return;
      pts[Math.max(from, m.from)] = 1;
      pts[Math.min(to, m.to)] = 1;
    });
    const keys = Object.keys(pts).map(Number).sort(/** Compare a with b. */ function (a, b) { return a - b; });
    const runs = [];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (b <= a) continue;
      const slice = String(text || '').slice(a, b);
      if (!slice) continue;
      let bold = !!baseBold;
      let italic = false;
      let underline = false;
      let strike = false;
      (marks || []).forEach(/** Update bold, italic, underline from the current entry. */ function (m) {
        if (m.from <= a && m.to >= b) {
          if (m.type === 'bold') bold = true;
          if (m.type === 'italic') italic = true;
          if (m.type === 'underline') underline = true;
          if (m.type === 'strike') strike = true;
        }
      });
      runs.push({
        text: slice,
        bold: bold,
        italic: italic,
        underline: underline, strike: strike,
        kind: runKind(bold, italic),
      });
    }
    return runs;
  }

  /** Compute hex4. Returns the result of slice.toUpperCase. */
  function hex4(n) {
    return ('0000' + (Number(n) || 0).toString(16)).slice(-4).toUpperCase();
  }

  /** Compute font file stream. Returns out. */
  function fontFileStream(bytes) {
    const head = u8('<< /Length ' + bytes.length + ' /Length1 ' + bytes.length + ' >>\nstream\n');
    const tail = u8('\nendstream');
    const out = new Uint8Array(head.length + bytes.length + tail.length);
    out.set(head, 0);
    out.set(bytes, head.length);
    out.set(tail, head.length + bytes.length);
    return out;
  }

  /** Convert to unicode body. Returns body. */
  function toUnicodeBody(face, doc) {
    const maps = [], seenGlyphs = new Set();
    /** Add cp. */
    function add(cp) {
      const gid = face.glyphId(cp);
      if (!gid || seenGlyphs.has(gid)) return;
      seenGlyphs.add(gid);
      maps.push('<' + hex4(gid) + '> <' + hex4(cp) + '>');
    }
    for (let cp = 32; cp < 127; cp++) add(cp);
    for (let cp = 160; cp < 256; cp++) add(cp);
    if (doc) { const text = (doc.content || []).map(/** Select b.text or build the formatted text. */ b => b.text || '').join(' ') + ' ' + (doc.meta?.title || '') + ' ' + (doc.meta?.book?.author || ''); for (const cp of new Set(Array.from(text).map(/** Compute code point at. */ ch => ch.codePointAt(0)))) if (cp >= 256 && cp <= 65535) add(cp); }
    let body = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n' +
      '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n' +
      '/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n' +
      '1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
    for (let i = 0; i < maps.length; i += 100) {
      const chunk = maps.slice(i, i + 100);
      body += chunk.length + ' beginbfchar\n' + chunk.join('\n') + '\nendbfchar\n';
    }
    body += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
    return body;
  }

  /** Compute cid width array. Returns the result of parts.join. */
  function cidWidthArray(face) {
    const n = Math.min(face.numGlyphs || 0, 6000);
    const em = face.unitsPerEm || 1000;
    const parts = [];
    let i = 0;
    while (i < n) {
      const start = i;
      const run = [];
      while (i < n && run.length < 80) {
        run.push(Math.round(face.advance(i) * 1000 / em));
        i += 1;
      }
      parts.push(start + ' [' + run.join(' ') + ']');
    }
    return parts.join(' ');
  }

  /** Render structured pdf. Returns the result of assemblePdf. */
  function renderStructuredPdf(doc, rasters, opts) {
    opts = opts || {};
    const plan = pdfPlan(doc, rasters, opts);
    const box = plan.box;
    const faceList = [];
    /** Ensure slot. Returns slot. */
    function ensureSlot(face) {
      for (let i = 0; i < faceList.length; i++) {
        if (faceList[i].face === face) return faceList[i];
      }
      const slot = { face: face };
      faceList.push(slot);
      return slot;
    }
    /** Compute item kinds. Returns the result of Object.keys. */
    function itemKinds(item) {
      const kinds = {};
      const marks = item.marks || [];
      let hasBold = !!item.bold;
      let hasItalic = false;
      marks.forEach(/** Update hasBold, hasItalic from marks. */ function (m) {
        if (!m || !(m.to > m.from)) return;
        if (m.type === 'bold') hasBold = true;
        if (m.type === 'italic') hasItalic = true;
      });
      kinds[item.bold ? 'bold' : 'regular'] = 1;
      if (!item.bold) kinds.regular = 1;
      if (hasBold) kinds.bold = 1;
      if (hasItalic) kinds.italic = 1;
      if (hasBold && hasItalic) kinds.boldItalic = 1;
      return Object.keys(kinds);
    }
    if (doc.meta?.book?.publishing) Object.values(opts.faces?.['Liberation Serif'] || {}).forEach(ensureSlot);
    (plan.pages || []).forEach(/** Apply forEach to this entry. */ function (page) {
      (page.items || []).forEach(/** Update item._face from the current entry. */ function (item) {
        if (!item || item.kind !== 'text') return;
        const primary = embeddedFace(opts.faces, item.family, item.bold ? 'bold' : 'regular');
        if (primary) item._face = ensureSlot(primary);
        itemKinds(item).forEach(/** Apply embeddedFace and ensureSlot to this entry. */ function (kind) {
          const face = embeddedFace(opts.faces, item.family, kind);
          if (face) ensureSlot(face);
        });
      });
    });
    const pages = plan.pages;
    const pageW = box.pageW;
    const pageH = box.pageH;

    const objs = [];
    /** Add obj. Returns length from objs. */
    function addObj(body) {
      objs.push(body);
      return objs.length;
    }

    const fontReg = addObj(pdfFontDict('Helvetica'));
    const fontBold = addObj(pdfFontDict('Helvetica-Bold'));
    const fontItalic = addObj(pdfFontDict('Helvetica-Oblique'));
    const fontBoldItalic = addObj(pdfFontDict('Helvetica-BoldOblique'));
    let faceNameN = 5;
    faceList.forEach(/** Update slot.name, faceNameN, slot.fileId from faceList. */ function (slot) {
      const face = slot.face;
      slot.name = '/F' + faceNameN;
      faceNameN += 1;
      const italicFace = /italic|oblique/i.test(face.postScript || '');
      const fileId = addObj(fontFileStream(face.bytes));
      const desc = addObj(
        '<< /Type /FontDescriptor /FontName /' + face.postScript +
        ' /Flags ' + (italicFace ? 96 : 32) +
        ' /FontBBox [' + face.xMin + ' ' + face.yMin + ' ' + face.xMax + ' ' + face.yMax + ']' +
        ' /ItalicAngle ' + (italicFace ? -12 : 0) +
        ' /Ascent ' + face.ascent + ' /Descent ' + face.descent +
        ' /CapHeight ' + face.capHeight + ' /StemV 80 /FontFile2 ' + fileId + ' 0 R >>'
      );
      slot.fileId = fileId; slot.descriptorId = desc;
      const uniBody = toUnicodeBody(face, doc);
      const uni = addObj('<< /Length ' + uniBody.length + ' >>\nstream\n' + uniBody + 'endstream');
      const dw = Math.round((face.advance(face.glyphId(32) || 0) * 1000) / (face.unitsPerEm || 1000)) || 500;
      const cid = addObj(
        '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /' + face.postScript +
        ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >>' +
        ' /FontDescriptor ' + desc + ' 0 R /DW ' + dw +
        ' /W [' + cidWidthArray(face) + '] /CIDToGIDMap /Identity >>'
      );
      slot.id = addObj(
        '<< /Type /Font /Subtype /Type0 /BaseFont /' + face.postScript +
        ' /Encoding /Identity-H /DescendantFonts [' + cid + ' 0 R] /ToUnicode ' + uni + ' 0 R >>'
      );
    });
    if (doc.meta?.book?.publishing && opts.faces?.['Liberation Serif']) {
      const standardIds = [fontReg, fontBold, fontItalic, fontBoldItalic];
      ['regular', 'bold', 'italic', 'boldItalic'].forEach(/** Update cp, objs from the current entry. */ function (kind, index) {
        const slot = faceList.find(/** Match s.face to opts.faces.liberation serif.kind. */ s => s.face === opts.faces['Liberation Serif'][kind]);
        if (!slot) throw Error('The publishing font was not embedded.');
        const face = slot.face, widths = [];
        for (let cp = 32; cp <= 255; cp++) widths.push(Math.round(face.advance(face.glyphId(cp)) / face.unitsPerEm * 1000));
        objs[standardIds[index] - 1] = '<< /Type /Font /Subtype /TrueType /BaseFont /' + face.postScript + ' /FontDescriptor ' + slot.descriptorId + ' 0 R /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [' + widths.join(' ') + '] >>';
      });
    }
    const extraFonts = faceList.map(/** Complete faceList.map. */ function (slot) {
      return slot.name + ' ' + slot.id + ' 0 R';
    }).join(' ');

    /** Compute standard font. */
    function standardFont(kind) {
      if (kind === 'bold') return '/F2';
      if (kind === 'italic') return '/F3';
      if (kind === 'boldItalic') return '/F4';
      return '/F1';
    }
    /** Resolve face. Returns an object containing face, font. */
    function resolveFace(item, kind) {
      const face = embeddedFace(opts.faces, item.family, kind);
      if (!face) return { face: null, font: standardFont(kind) };
      const slot = ensureSlot(face);
      return { face: face, font: slot.name };
    }
    /** Compute char width at. Returns the result of textWidthPt. */
    function charWidthAt(item, index) {
      const ch = String(item.text || '').charAt(index);
      const marks = item.marks || [];
      let bold = !!item.bold;
      let italic = false;
      marks.forEach(/** Update bold, italic from marks. */ function (m) {
        if (!m || index < m.from || index >= m.to) return;
        if (m.type === 'bold') bold = true;
        if (m.type === 'italic') italic = true;
      });
      const drawn = resolveFace(item, runKind(bold, italic));
      return textWidthPt(ch, item.size, bold, drawn.face);
    }
    /** Compute layout marked. Returns lines. */
    function layoutMarked(item, maxWidth) {
      const s = String(item.text || '');
      const size = Number(item.size) || 11;
      const limit = Math.max(size * 2, Number(maxWidth) || 0);
      const lines = [];
      let i = 0;
      while (i < s.length) {
        while (lines.length && i < s.length && /\s/.test(s.charAt(i))) i++;
        if (i >= s.length) break;
        let end = i;
        let width = 0;
        let lastSpace = -1;
        while (end < s.length) {
          const w = charWidthAt(item, end);
          if (end > i && width + w > limit) {
            if (lastSpace > i) end = lastSpace;
            break;
          }
          width += w;
          if (/\s/.test(s.charAt(end))) lastSpace = end;
          end++;
        }
        if (end === i) end = Math.min(s.length, i + 1);
        let drawEnd = end;
        while (drawEnd > i && /\s/.test(s.charAt(drawEnd - 1))) drawEnd--;
        if (drawEnd === i) drawEnd = end;
        lines.push({ from: i, to: drawEnd, text: s.slice(i, drawEnd) });
        i = end;
        if (i < s.length && /\s/.test(s.charAt(i))) i++;
      }
      if (!lines.length) lines.push({ from: 0, to: 0, text: '' });
      return lines;
    }
    /** Paint marked line. Returns out. */
    function paintMarkedLine(item, line, x, y, colW, align) {
      const runs = styleRuns(item.text, line.from, line.to, item.marks, item.bold);
      const pieces = runs.map(/** Build a result with run, face, font, width. */ function (run) {
        const drawn = resolveFace(item, run.kind);
        return {
          run: run,
          face: drawn.face,
          font: drawn.font,
          width: textWidthPt(run.text, item.size, run.bold, drawn.face),
        };
      });
      let natural = 0;
      pieces.forEach(/** Update natural from pieces. */ function (p) { natural += p.width; });
      const spaces = (line.text.match(/ /g) || []).length;
      let start = x;
      let extra = 0;
      if (align === 'center') start = x + Math.max(0, (colW - natural) / 2);
      else if (align === 'right') start = x + Math.max(0, colW - natural);
      else if (align === 'justify' && spaces > 0 && natural < colW - 0.5) extra = (colW - natural) / spaces;
      let cx = start;
      let out = '';
      const unders = [];
      pieces.forEach(/** Update out, cx from pieces. */ function (p) {
        const x0 = cx;
        if (extra && / /.test(p.run.text)) {
          String(p.run.text).split(/(\s+)/).forEach(/** Update cx, out from String.split. */ function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              cx += textWidthPt(part, item.size, p.run.bold, p.face) + extra * (part.match(/ /g) || []).length;
              return;
            }
            out += 'BT ' + p.font + ' ' + item.size + ' Tf 0 Tc 0 Tw 100 Tz\n';
            out += '1 0 0 1 ' + pt2(cx) + ' ' + pt2(y) + ' Tm ' + pdfShowWord(part, p.face) + '\nET\n';
            cx += textWidthPt(part, item.size, p.run.bold, p.face);
          });
        } else if (p.run.text) {
          out += 'BT ' + p.font + ' ' + item.size + ' Tf 0 Tc 0 Tw 100 Tz\n';
          out += '1 0 0 1 ' + pt2(cx) + ' ' + pt2(y) + ' Tm ' + pdfShowWord(p.run.text, p.face) + '\nET\n';
          cx += p.width;
        }
        if (p.run.strike) unders.push(pt2(x0) + ' ' + pt2(y + item.size * .3) + ' m ' + pt2(cx) + ' ' + pt2(y + item.size * .3) + ' l S\n');
        if (p.run.underline && String(p.run.text).replace(/\s/g, '')) {
          const yLine = y - Math.max(0.8, (Number(item.size) || 11) * 0.15);
          unders.push(pt2(x0) + ' ' + pt2(yLine) + ' m ' + pt2(cx) + ' ' + pt2(yLine) + ' l S\n');
        }
      });
      if (unders.length) out += '0.75 w\n' + unders.join('') + '1 w\n';
      return out;
    }

    const imageIds = (rasters || []).map(/** Add obj. */ function (r) {
      if (!r.raster || !r.raster.jpeg) return 0;
      const jpg = r.raster.jpeg;
      const head = u8(
        '<< /Type /XObject /Subtype /Image /Width ' + r.raster.width +
        ' /Height ' + r.raster.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length +
        ' >>\nstream\n'
      );
      const tail = u8('\nendstream');
      const combined = new Uint8Array(head.length + jpg.length + tail.length);
      combined.set(head, 0);
      combined.set(jpg, head.length);
      combined.set(tail, head.length + jpg.length);
      return addObj(combined);
    });

    const xobj = imageIds.map(/** Choose the value for the matching condition. */ function (id, n) {
      return id ? ('/Im' + (n + 1) + ' ' + id + ' 0 R') : '';
    }).filter(Boolean).join(' ');

    const contentIds = pages.map(/** Add obj. */ function (page, pi) {
      const cols = Math.max(1, Math.min(3, Number(page.columns) || 1));
      const colW = cols > 1
        ? (box.contentWidth - box.columnGap * (cols - 1)) / cols
        : box.contentWidth;
      let col = 0;
      const top = pageH - box.marginT;
      const floor = box.marginB + 4;
      let y = top;
      const mirrored = doc.meta?.book?.publishing && !doc.meta.book.publishing.submission && pi % 2;
      const leftMargin = mirrored ? box.marginR : box.marginL;
      /** Compute x of. */
      function xOf() { return leftMargin + col * (colW + box.columnGap); }
      /** Compute reserve. */
      function reserve(need) {
        if (y - need < floor && col + 1 < cols) {
          col += 1;
          y = top;
        }
      }
      let stream = '';
      const pageBg = pdfRgb(box.background || '#ffffff', 'ffffff');
      if (!(pageBg.r > 0.99 && pageBg.g > 0.99 && pageBg.b > 0.99)) {
        stream += pageBg.fill + ' 0 0 ' + pageW + ' ' + pageH + ' re f\n';
      }
      stream += pdfChrome(doc, plan.layout, pi, { ...box, marginL: leftMargin }, doc.meta?.book?.publishing ? /** Run resolveFace and pdfShowWord for render structured pdf. */ function (text, kind, x, y, size) { const face = resolveFace({ family: 'Liberation Serif' }, kind); return 'BT ' + face.font + ' ' + size + ' Tf 1 0 0 1 ' + x + ' ' + y + ' Tm ' + pdfShowWord(text, face.face) + ' ET\n'; } : null);
      (page.items || []).forEach(/** Update y, stream, item._lines from the current entry. */ function (item) {
        if (item.kind === 'spacer') {
          reserve(item.h || 8);
          y -= item.h || 8;
          return;
        }
        if (item.kind === 'image') {
          const r = item.item.raster;
          const scale = item.bookImageScale == null ? Math.min(1, colW / Math.max(1, r.width)) : item.bookImageScale;
          const dw = Math.round(r.width * scale);
          const dh = Math.round(r.height * scale);
          reserve(dh + 8);
          y -= dh;
          stream += 'q ' + dw + ' 0 0 ' + dh + ' ' + xOf() + ' ' + y + ' cm /Im' + item.item.im + ' Do Q\n';
          y -= 8;
          return;
        }
        if (item.kind === 'table') {
          reserve(pdfItemHeight(item, colW));
          const drawn = drawPdfTable(item.block, xOf(), y, colW);
          stream += drawn.stream;
          y -= drawn.height + 8;
          return;
        }
        if (item.kind === 'text') {
          const marked = (item.marks || []).some(/** Complete some. */ function (m) {
            return m && (m.type === 'bold' || m.type === 'italic' || m.type === 'underline' || m.type === 'strike') && m.to > m.from;
          });
          const ink = pdfRgb(item.color || '#111827', '111827');
          const indent = item.bookIndentPoints || 0;
          const x = xOf() + indent;
          const textWidth = colW - indent;
          stream += ink.fill + ' ' + ink.stroke + '\n';
          if (marked) {
            const lines = item.bookLine ? [{ from: 0, to: item.text.length, text: item.text }] : layoutMarked(item, colW);
            const leading = item.size * (item.leading || 1.35);
            reserve(Math.max(1, lines.length) * leading + (item.spaceAfter == null ? 8 : item.spaceAfter));
            lines.forEach(/** Update y, align, stream from lines. */ function (ln, li) {
              y -= item.size;
              let align = item.align || 'left';
              if (align === 'justify' && (item.bookLine ? item.bookFinal : li === lines.length - 1)) align = 'left';
              stream += paintMarkedLine(item, ln, x, y, textWidth, align);
              y -= leading - item.size;
            });
            y -= item.spaceAfter == null ? 8 : item.spaceAfter;
            return;
          }
          const lines = item.bookLine ? [item.text] : measureWrapped(item.text, item.size, textWidth, item.bold, item);
          item._lines = lines;
          const leading = item.size * (item.leading || 1.35);
          reserve(lines.length * leading + (item.spaceAfter == null ? 8 : item.spaceAfter));
          const slot = item._face || null;
          const font = slot ? slot.name : (item.bold ? '/F2' : '/F1');
          const face = slot ? slot.face : null;
          stream += 'BT ' + font + ' ' + item.size + ' Tf 0 Tc 0 Tw 100 Tz\n';
          lines.forEach(/** Update y, align, stream from lines. */ function (ln, li) {
            y -= item.size;
            let align = item.align || 'left';
            if (align === 'justify' && (item.bookLine ? item.bookFinal : li === lines.length - 1)) align = 'left';
            stream += pdfTextLine(ln, x, y, textWidth, item.size, item.bold, align, face);
            y -= leading - item.size;
          });
          stream += 'ET\n';
          y -= item.spaceAfter == null ? 8 : item.spaceAfter;
        }
      });
      const bytes = u8Latin1(stream);
      return addObj('<< /Length ' + bytes.length + ' >>\nstream\n' + stream + '\nendstream');
    });

    const pageIds = contentIds.map(/** Add obj. */ function (cid) {
      return addObj(
        '<< /Type /Page /Parent 0 0 R /MediaBox [0 0 ' + pageW + ' ' + pageH +
        '] /CropBox [0 0 ' + pageW + ' ' + pageH +
        '] /Contents ' + cid + ' 0 R /Resources << /Font << /F1 ' + fontReg +
        ' 0 R /F2 ' + fontBold + ' 0 R /F3 ' + fontItalic + ' 0 R /F4 ' + fontBoldItalic +
        ' 0 R' + (extraFonts ? ' ' + extraFonts : '') + ' >>' +
        (xobj ? ' /XObject << ' + xobj + ' >>' : '') +
        ' >> >>'
      );
    });
    const pagesId = addObj(
      '<< /Type /Pages /Count ' + pageIds.length +
      ' /MediaBox [0 0 ' + pageW + ' ' + pageH + '] /Kids [' +
      pageIds.map(/** Complete pageIds.map. */ function (id) { return id + ' 0 R'; }).join(' ') + '] >>'
    );
    let bookCatalog = '', infoId;
    if (doc.meta?.book?.publishing) {
      const unicode = /** Compute unicode. */ value => '<FEFF' + String(value || '').split('').map(/** Compute hex4. */ c => hex4(c.charCodeAt(0))).join('') + '>';
      infoId = addObj('<< /Title ' + unicode(doc.meta.title) + ' /Author ' + unicode(doc.meta.book.author) + ' /Creator (More Writer) /Producer (More Writer book publishing) >>');
      const labels = pages.map(/** Complete pages.map; run pdfEsc and WriterPublishing.chrome. */ (page, i) => i + ' << /P (' + pdfEsc(WriterPublishing.chrome(doc, plan.layout.pages, i).pageLabel) + ') >>').join(' ');
      bookCatalog += ' /PageLabels << /Nums [' + labels + '] >>';
      const headings = (doc.content || []).filter(/** Check b.type against heading. */ b => b.type === 'heading').map(/** Build a result with block, page. */ block => ({ block, page: pages.findIndex(/** Check membership in p.block ids. */ p => p.blockIds.includes(block.id)) })).filter(/** Check h.page against 0. */ h => h.page >= 0);
      if (headings.length) {
        const root = addObj(''), ids = headings.map(/** Add obj. */ () => addObj(''));
        headings.forEach(/** Update objs from headings. */ (entry, i) => { objs[ids[i] - 1] = '<< /Title ' + unicode(entry.block.text) + ' /Parent ' + root + ' 0 R /Dest [' + pageIds[entry.page] + ' 0 R /XYZ null null null]' + (i ? ' /Prev ' + ids[i - 1] + ' 0 R' : '') + (i < ids.length - 1 ? ' /Next ' + ids[i + 1] + ' 0 R' : '') + ' >>'; });
        objs[root - 1] = '<< /Type /Outlines /First ' + ids[0] + ' 0 R /Last ' + ids.at(-1) + ' 0 R /Count ' + ids.length + ' >>'; bookCatalog += ' /Outlines ' + root + ' 0 R';
      }
    }
    const catalogId = addObj('<< /Type /Catalog /Pages ' + pagesId + ' 0 R' + bookCatalog + ' >>');
    pageIds.forEach(/** Update objs from pageIds. */ function (pid) {
      objs[pid - 1] = String(objs[pid - 1]).replace('/Parent 0 0 R', '/Parent ' + pagesId + ' 0 R');
    });
    return assemblePdf(objs, catalogId, infoId);
  }

  /** Convert to pdf. Returns the result of renderStructuredPdf. */
  function toPdf(doc, opts) {
    return renderStructuredPdf(doc, [], opts);
  }

  const installedFaceCache = {};

  /** Choose installed. */
  function chooseInstalled(matches, kind) {
    /** Check whether italic. Returns the result of test. */
    function isItalic(f) { return /italic|oblique/i.test(f.style || ''); }
    /** Check whether bold. Returns the result of test. */
    function isBold(f) { return /bold|black|semibold|heavy/i.test((f.style || '') + ' ' + (f.fullName || '')); }
    if (kind === 'boldItalic') return matches.find(/** Check whether bold and check whether italic. */ function (f) { return isBold(f) && isItalic(f); }) || null;
    if (kind === 'italic') return matches.find(/** Check whether italic and exclude is bold. */ function (f) { return isItalic(f) && !isBold(f); }) || null;
    if (kind === 'bold') return matches.find(/** Check whether bold and exclude is italic. */ function (f) { return isBold(f) && !isItalic(f); }) || null;
    return matches.find(/** Exclude is italic and exclude is bold. */ function (f) { return !isItalic(f) && !isBold(f); }) || null;
  }

  /** Compute face from installed. */
  async function faceFromInstalled(font) {
    if (!font || !font.blob) return null;
    const key = (font.family || '') + '|' + (font.style || '') + '|' + (font.fullName || '');
    if (installedFaceCache[key]) return installedFaceCache[key];
    try {
      const buf = new Uint8Array(await (await font.blob()).arrayBuffer());
      const face = (typeof WriterPdfFont !== 'undefined' && WriterPdfFont.parse) ? WriterPdfFont.parse(buf) : null;
      installedFaceCache[key] = face && face.embeddable ? face : null;
      return installedFaceCache[key];
    } catch (_) {
      installedFaceCache[key] = null;
      return null;
    }
  }

  /** Load installed faces. Returns out. */
  async function loadInstalledFaces(doc) {
    const out = {};
    if (typeof window === 'undefined' || !window.queryLocalFonts || typeof WriterPdfFont === 'undefined') return out;
    let installed = [];
    try { installed = await window.queryLocalFonts(); } catch (_) { return out; }
    const want = {};
    (doc.content || []).forEach(/** Update want.label, want.label.regular, want.label.bold from the current entry. */ function (block) {
      if (!block) return;
      const style = pdfStyleOf(doc, block);
      const label = fontLabel(style.family);
      if (!want[label]) want[label] = {};
      const marks = block.marks || [];
      let hasBold = !!style.bold;
      let hasItalic = false;
      marks.forEach(/** Update hasBold, hasItalic from marks. */ function (m) {
        if (!m || !(m.to > m.from)) return;
        if (m.type === 'bold') hasBold = true;
        if (m.type === 'italic') hasItalic = true;
      });
      want[label][style.bold ? 'bold' : 'regular'] = 1;
      if (!style.bold) want[label].regular = 1;
      if (hasBold) want[label].bold = 1;
      if (hasItalic) want[label].italic = 1;
      if (hasBold && hasItalic) want[label].boldItalic = 1;
    });
    const labels = Object.keys(want);
    for (let i = 0; i < labels.length; i++) {
      const label = labels[i];
      const matches = installed.filter(/** Match f.family to label. */ function (f) { return f.family === label; });
      if (!matches.length) continue;
      out[label] = {};
      const kinds = Object.keys(want[label]);
      for (let k = 0; k < kinds.length; k++) {
        const chosen = chooseInstalled(matches, kinds[k]);
        if (chosen) out[label][kinds[k]] = await faceFromInstalled(chosen);
      }
    }
    return out;
  }

  /** Compute png to jpeg. Returns a new Promise value. */
  function pngToJpeg(raster) {
    if (!raster || !raster.dataUrl || typeof document === 'undefined') return Promise.resolve(null);
    return new Promise(/** Connect completion and rejection for the png to jpeg promise. */ function (resolve) {
      const img = new Image();
      img.onload = /** Compute img.onload. */ function () {
        const canvas = document.createElement('canvas');
        canvas.width = raster.width;
        canvas.height = raster.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const raw = dataUrl.split(',')[1] || '';
        const bin = atob(raw);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        resolve(bytes);
      };
      img.onerror = /** Compute img.onerror. */ function () { resolve(null); };
      img.src = raster.dataUrl;
    });
  }

  /** Convert to pdf async. Returns the result of renderStructuredPdf. */
  async function toPdfAsync(doc) {
    const production = doc.meta?.book?.publishing && typeof WriterPublishing !== 'undefined' ? await WriterPublishing.prepare(doc, 'pdf') : null;
    const rasters = await collectRasters(doc);
    const withJpeg = [];
    for (let i = 0; i < rasters.length; i++) {
      const jpg = await pngToJpeg(rasters[i].raster);
      if (jpg) {
        withJpeg.push({
          index: rasters[i].index,
          caption: rasters[i].caption,
          raster: Object.assign({}, rasters[i].raster, { jpeg: jpg }),
        });
      }
    }
    const faces = production ? production.faces : await loadInstalledFaces(doc);
    return renderStructuredPdf(doc, withJpeg, { faces: faces });
  }

  /** Compute uid. */
  function uid(p) {
    return (p || 'id') + '-' + Math.random().toString(36).slice(2, 10);
  }

  /** Convert to design. Returns an object containing version, pages. */
  function toDesign(doc) {
    const setup = doc.pageSetup || { width: 816, height: 1056 };
    const layout = (typeof WriterLayout !== 'undefined' && WriterLayout.paginate)
      ? WriterLayout.paginate(doc)
      : { pages: [{ blockIds: (doc.content || []).map(/** Select b.id. */ function (b) { return b.id; }) }] };
    const byId = {};
    (doc.content || []).forEach(/** Update byId from the current entry. */ function (b) { byId[b.id] = b; });
    const pages = layout.pages.map(/** Build a result with id, name, elements, layerOrder, frameWidth, frameHeight. */ function (pg, pi) {
      const elements = {};
      const layerOrder = [];
      let y = 48;
      (pg.blockIds || []).forEach(/** Update elements.eid, y, text from the current entry. */ function (id) {
        const block = byId[id];
        if (!block || block.type === 'pageBreak' || block.type === 'sectionBreak' || block.type === 'columnBreak') return;
        const eid = uid('el');
        const media = mediaDataUrl(block, doc);
        if (media && (block.type === 'figure' || block.type === 'qr' || block.type === 'barcode' ||
          block.type === 'stamp' || block.type === 'signature' || block.type === 'chart')) {
          const wh = block.type === 'barcode'
            ? { w: Math.max(240, (setup.width || 816) - 96), h: Math.min(block.height || 64, 120) + 24 }
            : { w: Math.min(block.width || block.size || 280, (setup.width || 816) - 96), h: Math.min(block.height || block.size || 180, 320) };
          elements[eid] = {
            id: eid, type: 'image', label: (block.alt || block.title || block.name || block.label || block.type || 'Image').slice(0, 24),
            x: 48, y: y, width: wh.w, height: wh.h,
            src: media, fill: 'transparent',
            visible: true, opacity: 100, rotation: 0,
          };
          layerOrder.push(eid);
          y += wh.h + 16;
          return;
        }
        let text = block.text || '';
        if (block.type === 'citationGroup') text = bibPlain(doc).join('\n');
        if (block.type === 'toc') {
          if (typeof WriterToc !== 'undefined' && WriterToc.refresh) WriterToc.refresh(block, doc);
          text = (typeof WriterToc !== 'undefined' && WriterToc.plain) ? WriterToc.plain(block) : (block.title || 'Contents');
        }
        if (block.type === 'table') {
          text = (block.rows || []).map(/** Compute join. */ function (row) {
            return row.map(/** Select c.text or build the formatted text. */ function (c) { return c.text || ''; }).join('  ');
          }).join('\n');
        }
        if (block.type === 'field') text = (typeof WriterForms !== 'undefined' && WriterForms.plain) ? WriterForms.plain(block) : (block.label || 'Field');
        const h = block.type === 'heading' ? 48 : Math.max(28, Math.ceil(String(text).length / 70) * 22);
        elements[eid] = {
          id: eid, type: 'text', label: text.slice(0, 24) || 'Text',
          x: 48, y: y, width: Math.max(320, (setup.width || 816) - 96), height: h,
          fill: 'transparent', text: text, textColor: '#111827',
          fontFamily: 'Inter, system-ui', fontSize: block.type === 'heading' ? 28 : 14,
          fontWeight: block.type === 'heading' ? 700 : 400, lineHeight: 1.5, textAlign: block.align || 'left',
          visible: true, opacity: 100, rotation: 0,
        };
        layerOrder.push(eid);
        y += h + 16;
      });
      if (!layerOrder.length) {
        const eid = uid('el');
        elements[eid] = {
          id: eid, type: 'text', label: 'Text', x: 48, y: 48, width: 400, height: 40,
          fill: 'transparent', text: titleOf(doc), textColor: '#111827',
          fontFamily: 'Inter, system-ui', fontSize: 18, fontWeight: 600, visible: true, opacity: 100,
        };
        layerOrder.push(eid);
      }
      return {
        id: uid('pg'),
        name: 'Page ' + (pi + 1),
        elements: elements,
        layerOrder: layerOrder,
        frameWidth: setup.width || 816,
        frameHeight: setup.height || 1056,
      };
    });
    return { version: 1, pages: pages };
  }

  /** Convert to form builder. Returns an object containing product, version, title, source, fields, index. */
  function toFormBuilder(doc) {
    if (typeof WriterForms !== 'undefined' && WriterForms.exportEnvelope) {
      return WriterForms.exportEnvelope(doc);
    }
    return {
      product: 'formbuilder',
      version: 1,
      title: titleOf(doc),
      source: { product: 'writer', title: titleOf(doc) },
      fields: [],
      index: Array.isArray(doc && doc.fields) ? doc.fields.slice() : [],
    };
  }

  /**
   * Owned site bundle: index.html + styles.css + assets/. The same bytes that
   * `publish` pushes to the live URL, so what you commit is what is live.
   */
  function siteFiles(doc, opts) {
    opts = opts || {};
    const html = toHtml(doc, Object.assign({}, opts, { cssHref: 'styles.css' }));
    const files = packSiteFiles(html);
    files.splice(1, 0, { name: 'styles.css', data: toCss(doc) });
    if (opts.includeMarkdown !== false) {
      files.push({ name: 'README.md', data: toMarkdown(doc) });
    }
    return files;
  }

  /** Convert to site zip. Returns a new Blob value. */
  function toSiteZip(doc, opts) {
    const bytes = zipStore(siteFiles(doc, opts));
    if (typeof Blob === 'undefined') return bytes;
    return new Blob([bytes], { type: 'application/zip' });
  }

  /** Convert to studio. Returns an object containing product, version, format, pages. */
  function toStudio(doc) {
    const setup = doc.pageSetup || { width: 816, height: 1056 };
    const layout = (typeof WriterLayout !== 'undefined' && WriterLayout.paginate)
      ? WriterLayout.paginate(doc)
      : { pages: [{ blockIds: (doc.content || []).map(/** Select b.id. */ function (b) { return b.id; }) }] };
    const byId = {};
    (doc.content || []).forEach(/** Update byId from the current entry. */ function (b) { byId[b.id] = b; });
    const pages = layout.pages.map(/** Build a result with id, name, width, height, background, blocks. */ function (pg, pi) {
      const blocks = [];
      let y = 64;
      (pg.blockIds || []).forEach(/** Update wh.w, wh.h, y from the current entry. */ function (id) {
        const block = byId[id];
        if (!block || block.type === 'pageBreak' || block.type === 'sectionBreak' || block.type === 'columnBreak') return;
        const media = mediaDataUrl(block, doc);
        if (media && (block.type === 'figure' || block.type === 'qr' || block.type === 'barcode' ||
          block.type === 'stamp' || block.type === 'signature' || block.type === 'chart')) {
          const wh = {
            w: Math.min(block.width || block.size || 280, (setup.width || 816) - 96),
            h: Math.min(block.height || block.size || 200, 320),
          };
          if (block.type === 'barcode') { wh.w = Math.max(280, (setup.width || 816) - 96); wh.h = 96; }
          blocks.push({
            id: uid('blk'), type: 'image', x: 48, y: y, width: wh.w, height: wh.h,
            src: media, text: block.alt || block.title || block.name || block.label || '',
            fontSize: 14, fontFamily: 'Geist, system-ui, sans-serif',
            fontWeight: 400, color: '#111827', align: 'left',
            fill: 'transparent', opacity: 1, rotation: 0, locked: false,
          });
          y += wh.h + 12;
          return;
        }
        let type = 'body';
        let fontSize = 15;
        let text = block.text || '';
        if (block.type === 'citationGroup') text = bibPlain(doc).join('\n');
        if (block.type === 'heading' && (block.level || 1) === 1) { type = 'headline'; fontSize = 36; }
        else if (block.type === 'heading') { type = 'subhead'; fontSize = 22; }
        else if (block.type === 'listItem') text = (block.ordered ? '1. ' : '• ') + text;
        else if (block.type === 'toc') {
          type = 'subhead';
          if (typeof WriterToc !== 'undefined' && WriterToc.refresh) WriterToc.refresh(block, doc);
          text = (typeof WriterToc !== 'undefined' && WriterToc.plain) ? WriterToc.plain(block) : (block.title || 'Contents');
        }
        else if (block.type === 'table') {
          type = 'table';
          text = (block.rows || []).map(/** Compute join. */ function (row) {
            return row.map(/** Select c.text or build the formatted text. */ function (c) { return c.text || ''; }).join(' | ');
          }).join('\n');
        } else if (block.type === 'field') text = (typeof WriterForms !== 'undefined' && WriterForms.plain) ? WriterForms.plain(block) : (block.label || 'Field');
        const h = type === 'headline' ? 72 : type === 'table' ? 120 : 56;
        blocks.push({
          id: uid('blk'), type: type, x: 48, y: y, width: Math.max(280, (setup.width || 816) - 96), height: h,
          text: text, fontSize: fontSize, fontFamily: 'Geist, system-ui, sans-serif',
          fontWeight: type === 'headline' ? 300 : 400, color: '#111827', align: 'left',
          fill: 'transparent', opacity: 1, rotation: 0, locked: false,
        });
        y += h + 12;
      });
      if (!blocks.length) {
        blocks.push({
          id: uid('blk'), type: 'headline', x: 48, y: 64, width: 400, height: 72,
          text: titleOf(doc), fontSize: 36, fontFamily: 'Fraunces, Georgia, serif',
          fontWeight: 300, color: '#111827', fill: 'transparent', opacity: 1,
        });
      }
      return {
        id: uid('pg'),
        name: pi === 0 ? 'Cover' : 'Page ' + (pi + 1),
        width: setup.width || 816,
        height: setup.height || 1056,
        background: '#ffffff',
        blocks: blocks,
      };
    });
    return {
      product: 'studio',
      version: 1,
      format: (setup.size === 'a4') ? 'a4' : 'letter',
      pages: pages,
    };
  }

  /** Convert to markdown. */
  function toMarkdown(doc) {
    if (typeof WriterMarkdown !== 'undefined' && WriterMarkdown.toMarkdown) {
      return WriterMarkdown.toMarkdown(doc);
    }
    return titleOf(doc) + '\n';
  }

  /** Download bytes and filename and mime. */
  function download(bytes, filename, mime) {
    const blob = new Blob([bytes], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(/** Defer URL.revokeObjectURL and a.remove until this scheduled callback. */ function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }

  return {
    titleOf, slug, toHtml, toDocx, toDocxAsync, toPdf, toPdfAsync, pdfPlan, pdfBox, collectRasters, toDesign, toStudio, toFormBuilder, toSiteZip, siteFiles, toMarkdown, download,
    toCss, sheetsHtml, bodyHtml, pageTokens, tokenMap, zipStore, crc32,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterExport = WriterExport;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterExport;
