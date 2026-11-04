/* writer.js — Editor boot: cloud file + IndexedDB autosave.
 * Rebuilt after accidental deletion (Phase 5 recovery). Core boot + ribbon wiring.
 */
(/** Initialize the writer module in its private scope. May navigate the current page. */ function () {
  'use strict';

  const API = (typeof moreApiBase === 'function' && moreApiBase())
    || (location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      ? 'http://localhost:3001'
      : (document.querySelector('meta[name="more-api"]') || {}).content || location.origin);
  const TOKEN = localStorage.getItem('more_api_token') || '';
  const projectRequested = new URLSearchParams(location.hash.slice(1)).has('project') || !location.hash;
  if (!TOKEN && !projectRequested) {
    location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname + location.hash);
    return;
  }

  let fileId = null;
  let fileName = 'Untitled document';
  let doc = null;
  let editor = null;
  let bookWorkspace = null;
  let projectState = null;
  let projectWrites = Promise.resolve();
  const sceneRevisions = new Map();
  let projectDirty = false;
  let projectSaveError = null;
  let projectPending = 0;
  let projectProtection = null;
  const blockedJournals = new Map();

  /** Compute project queue. Returns next. */
  function projectQueue(action) {
    const next = projectWrites.then(action);
    projectWrites = next.catch(/** Handle a rejected project queue operation; run setStatus. */ function (error) { setStatus(error.message || 'Could not save on this device'); });
    return next;
  }
  /** Persist project. Returns the result of projectQueue.catch.finally. */
  function persistProject(label) {
    if (!projectState || !doc) return Promise.resolve();
    if (projectSaveError) {
      const error = projectSaveError;
      const blockedJournalId = blockedJournals.get(projectState.activeId) || WriterProject.uid('draft');
      blockedJournals.set(projectState.activeId, blockedJournalId);
      return WriterProject.stageDraft(projectState.project.id, projectState.activeId, doc, sceneRevisions.get(projectState.activeId) || 0, blockedJournalId).then(/** Continue the persist project workflow after completion. */ function () { if (bookWorkspace) bookWorkspace.protectionChanged(); throw error; });
    }
    if (!projectDirty && !label) return projectWrites.then(/** Continue the persist project workflow after completion. */ function () { if (projectSaveError) throw projectSaveError; });
    const projectId = projectState.project.id, nodeId = projectState.activeId;
    const draft = WriterProject.clone(doc);
    projectDirty = false; projectPending++;
    const staged = WriterProject.stageDraft(projectId, nodeId, draft, sceneRevisions.get(nodeId) || 0).then(/** Build a result with id. */ id => ({ id }), /** Build a result with error. */ error => ({ error }));
    return projectQueue(/** Complete projectQueue; run WriterProject.saveScene and Error. */ async function () {
      const journal = await staged; if (journal.error) throw journal.error;
      const result = await WriterProject.saveScene(projectId, nodeId, draft, sceneRevisions.get(nodeId) || 0, label, journal.id, blockedJournals.get(nodeId));
      projectState.project = result.project;
      if (result.conflict) throw Error('This scene changed in another tab. Your local draft was saved as a recovery snapshot. Reopen the project to resolve it.');
      sceneRevisions.set(nodeId, result.scene.revision);
      blockedJournals.delete(nodeId);
      projectSaveError = null;
      setStatus(projectPending > 1 || projectDirty ? 'Saving…' : 'Saved on this device');
      if (bookWorkspace) bookWorkspace.refresh();
    }).catch(/** Handle a rejected persist project operation; run setStatus and bookWorkspace.protectionChanged. */ function (error) { projectSaveError = error; projectDirty = true; setStatus(error.message || 'Save interrupted — open Protection'); if (bookWorkspace) bookWorkspace.protectionChanged(); throw error; }).finally(/** Finish the persist project operation; reset projectPending. */ function () { projectPending--; });
  }
  let saveTimer = null;
  let commentThreads = [];
  let focusMode = false;
  let liveUrl = '';

  const el = {
    title: document.getElementById('doc-title'),
    status: document.getElementById('save-status'),
    findbar: document.getElementById('findbar'),
    findQ: document.getElementById('find-q'),
    findR: document.getElementById('find-r'),
  };

  /** Compute idb key. */
  function idbKey() {
    return 'more_writer:' + (fileId || 'draft');
  }

  /** Set status. */
  function setStatus(msg) {
    if (el.status) el.status.textContent = msg || '';
  }

  /** Schedule save. */
  function scheduleSave() {
    clearTimeout(saveTimer);
    setStatus('Saving…');
    saveTimer = setTimeout(/** Defer save.catch and save until this scheduled callback. */ function () { save().catch(/** Ignore this rejected optional operation. */ function () {}); }, projectState ? (Number(projectState.project.autosaveSeconds) || 30) * 1000 : 900);
    persistLocal();
  }

  /** Persist local. */
  function persistLocal() {
    if (projectState) { persistProject().catch(/** Ignore this rejected optional operation. */ function () {}); return; }
    if (!fileId || !doc || typeof LocalStore === 'undefined' || !LocalStore.set) return;
    try {
      LocalStore.set(idbKey(), { data: doc, name: fileName, savedAt: Date.now() });
    } catch (_) {}
  }

  /** Save the supplied value. Returns the result of persistProject. Performs a network request. */
  async function save() {
    if (projectState) return persistProject();
    if (!fileId || !doc) return;
    persistLocal();
    try {
      const r = await fetch(API + '/files/' + fileId, {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: doc, name: fileName }),
      });
      if (!r.ok) throw new Error();
      setStatus('Saved');
      pushNewsroomBridgeReturn();
    } catch (_) {
      setStatus('Saved locally');
      pushNewsroomBridgeReturn();
    }
  }

  /** Compute plain from writer doc. Returns the result of d.content.map.filter.join. */
  function plainFromWriterDoc(d) {
    if (!d || !Array.isArray(d.content)) return '';
    return d.content.map(/** Compute string or build the formatted text. */ function (b) {
      return (b && b.text) ? String(b.text) : '';
    }).filter(Boolean).join('\n\n');
  }

  /** Push newsroom bridge return. Updates browser storage. */
  function pushNewsroomBridgeReturn() {
    let bridge;
    try {
      bridge = JSON.parse(localStorage.getItem('more-newsroom-bridge') || '');
    } catch (_) {
      return;
    }
    if (!bridge || !bridge.articleId) return;
    const payload = {
      articleId: bridge.articleId,
      megFileId: bridge.megFileId || '',
      title: fileName || bridge.title || '',
      body: (typeof WriterEdition !== 'undefined' && WriterEdition.plainBody)
        ? WriterEdition.plainBody(doc).body
        : plainFromWriterDoc(doc),
      deck: (typeof WriterEdition !== 'undefined' && WriterEdition.plainBody)
        ? WriterEdition.plainBody(doc).deck
        : (bridge.deck || ''),
      writerFileId: fileId || '',
      status: 'copyedit',
      at: new Date().toISOString(),
    };
    if (typeof WriterEdition !== 'undefined' && WriterEdition.articlePayload) {
      Object.assign(payload, WriterEdition.articlePayload(doc, {
        articleId: bridge.articleId,
        megFileId: bridge.megFileId,
        writerFileId: fileId,
      }));
    }
    try {
      localStorage.setItem('more-newsroom-bridge-return', JSON.stringify(payload));
    } catch (_) {}
  }

  /** Refresh chrome. */
  function refreshChrome() {
    if (el.title && document.activeElement !== el.title) {
      el.title.value = fileName || 'Untitled document';
    }
    const chip = document.getElementById('live-chip');
    if (chip) {
      if (liveUrl) {
        chip.hidden = false;
        chip.href = liveUrl;
      } else {
        chip.hidden = true;
      }
    }
    const openLive = document.getElementById('export-open-live');
    const copyLive = document.getElementById('export-copy-live');
    if (openLive) openLive.hidden = !liveUrl;
    if (copyLive) copyLive.hidden = !liveUrl;
    const localeChip = document.getElementById('stat-locale');
    if (localeChip && doc && typeof WriterTranslate !== 'undefined') {
      const id = (doc.meta && doc.meta.locale) || 'en';
      const match = (WriterTranslate.LOCALES || []).find(/** Match loc.id to id. */ function (loc) { return loc.id === id; });
      localeChip.textContent = match ? match.label : id;
    }
    const outputs = document.getElementById('stat-outputs');
    if (outputs && typeof WriterPublish !== 'undefined' && WriterPublish.statusText && doc) {
      outputs.textContent = document.body.classList.contains('writer-books') ? 'PDF · DOCX' : WriterPublish.statusText(doc);
      outputs.title = 'Book PDF and manuscript DOCX';
    }
    if (typeof WriterLayout !== 'undefined' && WriterLayout.applyPrintGeometry && doc) {
      try { WriterLayout.applyPrintGeometry(doc); } catch (_) {}
    }
  }

  /** Compute decorate comment marks. */
  function decorateCommentMarks() {}
  /** Paint outline. */
  function paintOutline() {
    const list = document.getElementById('outline-list');
    if (!list || typeof WriterOutline === 'undefined' || !doc) return;
    const items = WriterOutline.list(doc) || [];
    list.innerHTML = items.map(/** Complete items.map; run esc. */ function (it) {
      return '<button type="button" class="wr-outline-item" data-outline="' + it.id + '" style="padding-left:' +
        (8 + (it.level || 1) * 10) + 'px">' + esc(it.text || 'Heading') + '</button>';
    }).join('') || '<p class="wr-muted">No headings yet.</p>';
    list.querySelectorAll('[data-outline]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run editor.focusBlock and btn.getAttribute. */ function () {
        if (editor && editor.focusBlock) editor.focusBlock(btn.getAttribute('data-outline'));
      });
    });
  }
  /** Paint suggestion cards. */
  function paintSuggestionCards() {}

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Synchronize type bar. */
  function syncTypeBar() {
    if (!editor || !doc || typeof WriterModel === 'undefined') return;
    const focused = editor.focusedBlock && editor.focusedBlock();
    const block = (focused && WriterModel.isTextBlock(focused))
      ? focused
      : (doc.content || []).find(/** Check whether text block. */ function (b) { return WriterModel.isTextBlock(b); });
    if (!block) return;
    const st = WriterModel.styleById(doc, block.styleId || (block.type === 'heading' ? ('h' + (block.level || 1)) : 'normal'));
    const family = block.fontFamily || (st && st.fontFamily) || 'Calibri, sans-serif';
    const size = block.fontSize || (st && st.fontSize) || 11;
    const font = document.getElementById('font-select');
    const sizeEl = document.getElementById('size-select');
    if (font && document.activeElement !== font) {
      const label = (typeof WriterFonts !== 'undefined' && WriterFonts.labelOf) ? WriterFonts.labelOf(family) : family;
      let matched = '';
      for (let i = 0; i < font.options.length; i++) {
        const optLabel = (typeof WriterFonts !== 'undefined' && WriterFonts.labelOf)
          ? WriterFonts.labelOf(font.options[i].value)
          : font.options[i].textContent;
        if (optLabel === label) { matched = font.options[i].value; break; }
      }
      if (!matched) {
        const opt = document.createElement('option');
        opt.value = family;
        opt.textContent = label;
        opt.style.fontFamily = family;
        font.appendChild(opt);
        matched = family;
      }
      font.value = matched;
    }
    if (sizeEl && document.activeElement !== sizeEl) sizeEl.value = String(size);
    syncMarks();
  }

  /** Mark pressed. Returns the result of WriterModel.rangeHasMark. */
  function markPressed(block, type, range) {
    if (!block || typeof WriterModel === 'undefined') return false;
    if (type === 'bold') {
      const st = WriterModel.styleById(doc, block.styleId || (block.type === 'heading' ? ('h' + (block.level || 1)) : 'normal'));
      if (block.type === 'heading' || (st && Number(st.fontWeight) >= 600)) return true;
    }
    if (!range || range.id !== block.id) return false;
    const marks = block.marks || [];
    if (range.collapsed) {
      const caret = range.from;
      return marks.some(/** Complete marks.some. */ function (m) {
        if (!m || m.type !== type || !(m.to > m.from)) return false;
        if (caret <= 0) return m.from <= 0 && m.to > 0;
        return m.from < caret && m.to >= caret;
      });
    }
    return WriterModel.rangeHasMark(marks, range.from, range.to, type);
  }

  /** Synchronize marks. */
  function syncMarks() {
    if (!editor || typeof document === 'undefined') return;
    const range = editor.selectionRange ? editor.selectionRange() : null;
    let block = null;
    if (range && doc) {
      block = (doc.content || []).find(/** Match b.id to range.id. */ function (b) { return b.id === range.id; });
    }
    if (!block && editor.focusedBlock) {
      const focused = editor.focusedBlock();
      if (focused && WriterModel.isTextBlock(focused)) block = focused;
    }
    ['bold', 'italic', 'underline'].forEach(/** Apply document.querySelector and btn.setAttribute to this entry. */ function (type) {
      const btn = document.querySelector('.wr-ribbon [data-cmd="' + type + '"]');
      if (!btn) return;
      btn.setAttribute('aria-pressed', markPressed(block, type, range) ? 'true' : 'false');
    });
    const align = (block && block.align) || 'left';
    ['left', 'center', 'right', 'justify'].forEach(/** Apply document.querySelector and btn.setAttribute to this entry. */ function (name) {
      const btn = document.querySelector('.wr-ribbon [data-cmd="' + name + '"]');
      if (btn) btn.setAttribute('aria-pressed', align === name ? 'true' : 'false');
    });
  }

  /** Mount editor. */
  function mountEditor() {
    const host = document.getElementById('writer-app');
    if (!host || typeof WriterEditor === 'undefined') {
      setStatus('Editor failed to load');
      return;
    }
    editor = WriterEditor.create(host, {
      getWritingPreferences: /** Read writing preferences. Returns the value selected by the condition. */ function () { return projectState && typeof WriterWriting !== 'undefined' ? WriterWriting.preferences(projectState.project) : {}; },
      onChange: /** Handle change. */ function (next) {
        doc = next;
        if (projectState) projectDirty = true;
        if (typeof WriterBook !== 'undefined') WriterBook.refreshContents(doc);
        if (doc.meta) doc.meta.title = fileName;
        scheduleSave();
        refreshChrome();
        refreshStats();
        if (projectState) WriterWriting.applyView(host, WriterWriting.preferences(projectState.project), editor.getFocusId(), true);
      },
      onEdit: /** Handle edit. */ function (info) {
        if (info && info.type === 'chart') openChartStudio(info.id);
        if (info && info.type === 'photolab') editFigureInPhotoLab(info.id);
      },
      onRender: /** Handle render. */ function () {
        if (projectState) WriterWriting.applyView(host, WriterWriting.preferences(projectState.project), editor?.getFocusId());
        decorateCommentMarks();
        paintOutline();
        paintTrash();
        paintSuggestionCards();
        refreshStats();
        syncTypeBar();
      },
      onSlash: /** Handle slash. */ function () {
        openCommandPalette('/');
      },
      onTrash: /** Handle trash. */ function () { openPropPane('trash'); },
      getComments: /** Read comments. Returns the value selected by the condition. */ function () { return projectState ? (doc.bookComments || []) : (commentThreads || []); },
    });
    if (!bookWorkspace && projectState && typeof WriterProjectUI !== 'undefined') {
      bookWorkspace = WriterProjectUI.mount(document.getElementById('book-sidebar'), {
        project: /** Compute project. Returns project from projectState. */ function () { return projectState.project; }, doc: /** Compute doc. Returns doc. */ function () { return doc; }, activeId: /** Compute active id. Returns active id from projectState. */ function () { return projectState.activeId; },
        locate: /** Compute locate. */ async function (hit) { await selectProjectItem(hit.sceneId); if (hit.expectedText != null && doc.content.find(/** Match b.id to hit.block id. */ b => b.id === hit.blockId)?.text !== hit.expectedText) { editor.focusBlock(hit.blockId); setStatus('This passage changed. Run the writing report again for current offsets.'); } else editor.showWritingHit(hit); },
        applyWritingPreferences: applyWritingPreferences,
        referenceImage: /** Compute reference image. */ async function (entry, source) { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.referenceImage. */ async function () { projectState.project = await WriterProject.referenceImage(projectState.project, entry, source); }); },
        correctWriting: /** Compute correct writing. */ async function (sceneId, change) { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.correctWriting and editor.replaceDocument. */ async function () { const result = await WriterProject.correctWriting(projectState.project, sceneId, change); projectState.project = result.project; if (result.count && sceneId === projectState.activeId) { sceneRevisions.set(sceneId, result.scene.revision); doc = result.scene.doc; editor.replaceDocument(doc, { saved: true }); } }); await persistProject(); },
        select: selectProjectItem, flush: /** Flush the supplied value. Returns the result of persistProject. */ function () { return persistProject(); },
        backupBundle: /** Compute backup bundle. Returns bundle. */ async function () {
          let error; try { await persistProject(); } catch (failure) { error = failure; }
          const bundle = await WriterProject.archive(projectState.project);
          if (error) bundle.drafts.push(emergencyProjectDraft()); return bundle;
        },
        protection: /** Compute protection. Returns project protection. */ function () { return projectProtection; }, saveError: /** Save error. */ function () { return projectSaveError?.message || ''; },
        retrySave: /** Retry save. Returns the result of persistProject. */ function () { projectSaveError = null; projectDirty = true; return persistProject(); },
        history: /** Compute history. */ async function (direction) { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.history and result.project.nodes.some. */ async function () { const result = await WriterProject.history(projectState.project, direction); projectState.project = result.project; if (!result.project.nodes.some(/** Match n.id to project state.active id. */ n => n.id === projectState.activeId)) projectState.activeId = result.id; }); await reloadProjectItem(); },
        remove: /** Remove id. */ async function (id) { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.remove. */ async function () { projectState.project = await WriterProject.remove(projectState.project, id); }); await reloadProjectItem(); },
        restoreDeleted: /** Restore deleted. */ async function (id) { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.restoreDeleted. */ async function () { projectState.project = await WriterProject.restoreDeleted(projectState.project, id); }); await reloadProjectItem(); },
        recover: /** Compute recover. */ async function (store, id) {
          // A failed current save is already retained by the journal/recovery snapshot. Keep it; never overwrite its source.
          if (!projectSaveError) await persistProject(); else { await persistProject().catch(/** Ignore this rejected optional operation. */ function () {}); await projectWrites; }
          let recovered; await projectQueue(/** Complete projectQueue; run WriterProject.recover. */ async function () { recovered = await WriterProject.recover(projectState.project, store, id); projectState.project = recovered.project; });
          projectSaveError = null; projectDirty = false; projectState.activeId = recovered.id; await reloadProjectItem();
        },
        attach: /** Attach file. */ async function (file) { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.attach. */ async function () { await WriterProject.attach(projectState.project.id, file); projectState.project = await WriterProject.get('projects', projectState.project.id); }); },
        replaceDoc: /** Replace doc. */ function (next) { doc = next; editor.replaceDocument(next); },
        renameProject: /** Compute rename project. */ function () { fileName = projectState.project.title; if (el.title) el.title.value = fileName; },
        update: /** Update mutate. Returns the result of projectQueue. */ async function (mutate) { await persistProject(); return projectQueue(/** Complete projectQueue; run WriterProject.update. */ async function () { projectState.project = await WriterProject.update(projectState.project, mutate); }); },
        add: /** Add kind and title and parent id. */ async function (kind, title, parentId) { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.add. */ async function () { const result = await WriterProject.add(projectState.project, kind, title, parentId); projectState.project = result.project; }); await selectProjectItem(projectState.project.nodes[projectState.project.nodes.length - 1].id); },
        snapshot: /** Capture label. Returns the result of persistProject. */ function (label) { return persistProject(label); },
        duplicate: duplicateProjectItem,
        split: /** Split title and range. */ async function (title, range) { await persistProject(); await projectQueue(/** Complete projectQueue; run editor.clearDocumentHistories. */ async function () { const result = await WriterProject.split(projectState.project, projectState.activeId, range, title); projectState.project = result.project; const old = await WriterProject.get('scenes', projectState.activeId); sceneRevisions.set(old.id, old.revision); editor.clearDocumentHistories(); }); const currentIndex = projectState.project.nodes.findIndex(/** Match n.id to project state.active id. */ n => n.id === projectState.activeId); await selectProjectItem(projectState.project.nodes[currentIndex + 1].id); },
        merge: /** Merge the supplied value. */ async function () { await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.merge and editor.clearDocumentHistories. */ async function () { const result = await WriterProject.merge(projectState.project, projectState.activeId); projectState.project = result.project; const row = await WriterProject.get('scenes', result.id); sceneRevisions.set(result.id, row.revision); doc = row.doc; editor.clearDocumentHistories(); editor.switchDocument(doc, result.id); }); },
        selection: /** Compute selection. Returns the result of editor.selectionRange. */ function () { return editor.selectionRange(); },
        cover: /** Compute cover. */ async function (file, src, aspect) {
          await persistProject(); await projectQueue(/** Complete projectQueue; run WriterProject.cover. */ async function () { const result = await WriterProject.cover(projectState.project, file, src, aspect); projectState.project = result.project; });
        },
        replace: /** Replace query and replacement and options. Returns count. */ async function (query, replacement, options) {
          await persistProject(); let count = 0;
          await projectQueue(/** Complete projectQueue; run editor.switchDocument. */ async function () { const result = await WriterProject.replace(projectState.project, query, replacement, options); projectState.project = result.project; count = result.count;
            const current = await WriterProject.get('scenes', projectState.activeId); sceneRevisions.set(current.id, current.revision); doc = current.doc; editor.switchDocument(doc, current.id);
          });
          return count;
        },
        compile: compileProject,
        preflight: /** Compute preflight. Returns report. */ async function (options) { await persistProject(); const manuscript = await WriterProject.compile(projectState.project, options); const report = WriterPublishing.inspect(manuscript, options.format === 'epub2' ? 'epub' : options.format); if (!report.errors.length && ['epub','epub2','pdf'].includes(options.format)) { try { const ready = await WriterPublishing.prepare(manuscript, options.format); report.warnings = [...new Set(report.warnings.concat(ready.report.warnings))]; } catch (error) { report.errors.push(error.message); } } return report; },
        openPanel: openPropPane,
        track: /** Track the supplied value. */ function () { editor.setTrackEnabled(!editor.isTrackEnabled()); },
      });
    } else if (!bookWorkspace && typeof WriterBook !== 'undefined' && document.getElementById('book-sidebar')) {
      bookWorkspace = WriterBook.mount(document.getElementById('book-sidebar'), {
        getDoc: /** Read doc. Returns doc. */ function () { return doc; },
        commit: /** Commit next. */ function (next) { editor.replaceDocument(next); },
        focus: /** Focus id. */ function (id) { if (editor.focusBlock) editor.focusBlock(id); },
        focusedId: /** Compute focused id. Returns the value selected by the condition. */ function () { return editor.getFocusId ? editor.getFocusId() : ''; },
      });
      const bookToggle = document.getElementById('book-toggle');
      if (bookToggle) bookToggle.addEventListener('click', /** Handle click for bookToggle; run document.body.classList.toggle and bookToggle.setAttribute. */ function () {
        const hidden = document.body.classList.toggle('book-sidebar-closed');
        bookToggle.setAttribute('aria-expanded', String(!hidden));
      });
    }
    editor.setDoc(doc);
    if (projectState && editor.switchDocument) editor.switchDocument(doc, projectState.activeId);
    if (projectState) {
      const toggle = document.getElementById('book-toggle');
      if (toggle) toggle.addEventListener('click', /** Handle click for toggle; run document.body.classList.toggle and toggle.setAttribute. */ function () { const closed = document.body.classList.toggle('book-sidebar-closed'); toggle.setAttribute('aria-expanded', String(!closed)); });
    }
    host.addEventListener('focusin', /** Handle focusin for host; run syncTypeBar and WriterWriting.applyView. */ function (event) { syncTypeBar(); if (projectState) WriterWriting.applyView(host, WriterWriting.preferences(projectState.project), event.target.closest('[data-block]')?.dataset.block || editor.getFocusId()); });
    document.addEventListener('selectionchange', /** Handle selectionchange for document; run syncMarks and document.getElementById. */ function () {
      syncMarks();
      if (projectState) {
        let label = document.getElementById('project-selection-count');
        if (!label) { label = document.createElement('span'); label.id = 'project-selection-count'; document.querySelector('.wr-status').prepend(label); }
        const range = editor.selectionRange(), text = range && !range.collapsed ? window.getSelection().toString() : '';
        label.hidden = !text; label.textContent = text ? text.trim().split(/\s+/).filter(Boolean).length + ' selected words · ' + text.length + ' characters' : '';
      }
    });
    syncTypeBar();
    refreshChrome();
    refreshStats();
  }

  /** Parse hash. Returns parts. */
  function parseHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    const parts = {};
    raw.split('&').forEach(/** Update parts.file, parts from raw.split. */ function (pair) {
      const i = pair.indexOf('=');
      if (i < 0) {
        if (pair) parts.file = decodeURIComponent(pair);
        return;
      }
      try {
        parts[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1));
      } catch (_) {}
    });
    return parts;
  }

  /** Compute emergency project draft. Returns an object containing id, projectId, nodeId, doc, baseRevision, at. */
  function emergencyProjectDraft() {
    return { id: WriterProject.uid('draft'), projectId: projectState.project.id, nodeId: projectState.activeId,
      doc: WriterProject.clone(doc), baseRevision: sceneRevisions.get(projectState.activeId) || 0, at: Date.now(), label: 'Unsaved editor draft' };
  }
  /** Compute reload project item. Updates browser storage. */
  async function reloadProjectItem() {
    const active = projectState.project.nodes.find(/** Match n.id to project state.active id. */ n => n.id === projectState.activeId) || projectState.project.nodes.find(/** Check n.kind against scene. */ n => n.kind === 'scene') || projectState.project.nodes[0];
    if (!active) throw Error('No manuscript item is available.');
    const scene = await WriterProject.get('scenes', active.id); if (!scene) throw Error('Manuscript item missing. Restore a project backup.');
    projectState.activeId = active.id; sceneRevisions.set(active.id, scene.revision); doc = scene.doc;
    projectDirty = false; editor.clearDocumentHistories(); editor.switchDocument(doc, active.id);
    try { localStorage.setItem('more_book_active:' + projectState.project.id, active.id); } catch (_) {}
    if (bookWorkspace) bookWorkspace.refresh(); refreshStats();
  }
  /** Select project item. Updates browser storage. */
  async function selectProjectItem(id) {
    if (!projectState || id === projectState.activeId) return;
    await persistProject();
    const scene = await WriterProject.get('scenes', id);
    if (!scene || scene.projectId !== projectState.project.id) throw Error('Scene not found in this project');
    projectState.activeId = id; sceneRevisions.set(id, scene.revision);
    doc = scene.doc; WriterModel.ensureDoc(doc);
    if (editor.switchDocument) editor.switchDocument(doc, id); else editor.setDoc(doc);
    try { localStorage.setItem('more_book_active:' + projectState.project.id, id); } catch (_) {}
    if (bookWorkspace) bookWorkspace.refresh();
    refreshStats();
  }
  /** Duplicate project item. */
  async function duplicateProjectItem(id) {
    await persistProject();
    let created;
    await projectQueue(/** Complete projectQueue; run WriterProject.duplicate. */ async function () {
      created = await WriterProject.duplicate(projectState.project, id);
      projectState.project = created.project;
    });
    await selectProjectItem(created.id);
  }
  /** Compute compile project. */
  async function compileProject(kind, options) {
    await persistProject();
    const project = projectState.project, manuscript = await WriterProject.compile(project, options || {});
    const base = project.title.replace(/[^\w\-]+/g, '-') || 'book';
    if (kind === 'docx') WriterExport.download(await WriterExport.toDocxAsync(manuscript, exportOpts()), base + '.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    else if (kind === 'pdf') WriterExport.download(await WriterExport.toPdfAsync(manuscript), base + '.pdf', 'application/pdf');
    else if (kind === 'epub' || kind === 'epub2') WriterExport.download(await WriterProjectExport.epubAsync(manuscript, project, kind === 'epub2' ? 2 : 3), base + '.epub', 'application/epub+zip');
    else if (kind === 'rtf') WriterExport.download(WriterProjectExport.rtf(manuscript), base + '.rtf', 'application/rtf');
    else if (kind === 'text') WriterExport.download(WriterProject.text(manuscript), base + '.txt', 'text/plain');
    else if (kind === 'markdown') WriterExport.download(WriterMarkdown.toMarkdown(manuscript), base + '.md', 'text/markdown');
    else if (kind === 'html') WriterExport.download(WriterExport.toHtml(manuscript), base + '.html', 'text/html');
    else if (kind === 'link') { await MoreDialog.alert('Local projects are stored on this device. Use Compile → Download project ZIP to share a copy.'); return; }
    else if (kind === 'print') { await MoreDialog.alert('Compile a PDF, then print the downloaded book.'); return; }
    else throw Error('Choose a book format in Compile.');
    setStatus('Compiled ' + kind.toUpperCase());
  }

  /** Load id. Performs a network request. */
  async function load(id) {
    const r = await fetch(API + '/files/' + id, {
      headers: { Authorization: 'Bearer ' + TOKEN },
    });
    if (!r.ok) throw new Error('load-failed');
    const data = await r.json();
    const file = data.file || data;
    fileId = file.id || id;
    fileName = file.name || 'Untitled document';
    if (window.moreSpine && moreSpine.rememberProject) moreSpine.rememberProject(fileId, 'writer');
    doc = file.data || data.data;
    if (!doc || doc.product !== 'writer') throw new Error('not-writer');
    if (typeof WriterModel !== 'undefined') WriterModel.ensureDoc(doc);
    if (typeof WriterBrand !== 'undefined' && WriterBrand.hydrateOnOpen) {
      try { await WriterBrand.hydrateOnOpen(doc); } catch (_) {}
    }
    if (typeof WriterEdition !== 'undefined' && WriterEdition.ensure) WriterEdition.ensure(doc);
    readFormLink();
    if (el.title) el.title.value = fileName;
    liveUrl = (doc.publish && (doc.publish.url || doc.publish.liveUrl)) || '';
    if (!liveUrl && fileId) {
      try {
        const liveRes = await fetch(API + '/deploy/more/url?file_id=' + encodeURIComponent(fileId), {
          headers: { Authorization: 'Bearer ' + TOKEN },
        });
        if (liveRes.ok) {
          const liveData = await liveRes.json();
          if (liveData && liveData.url) {
            liveUrl = liveData.url;
            if (typeof WriterPublish !== 'undefined' && WriterPublish.ensure) {
              const pub = WriterPublish.ensure(doc);
              if (pub && !pub.url) {
                pub.url = liveData.url;
                scheduleSave();
              }
            }
          }
        }
      } catch (_) {}
    }
    mountEditor();
    applyPhotoLabResult();
    refreshChrome();
    setStatus('Saved');
    loadRecent();
  }

  /** Compute consume photo lab return. Updates browser storage. */
  async function consumePhotoLabReturn() {
    try {
      const raw = localStorage.getItem('more-photolab-return');
      if (!raw) return;
      localStorage.removeItem('more-photolab-return');
    } catch (_) {}
  }

  /** Open chart studio. */
  function openChartStudio() {
    setStatus('Chart studio unavailable in recovery boot');
  }

  /** Find content block. */
  function findContentBlock(id) {
    const list = (doc && doc.content) || [];
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }

  /** Apply photo lab result. */
  function applyPhotoLabResult() {
    if (!window.PhotoLabHandoff || !doc || !fileId) return;
    const result = PhotoLabHandoff.peekResult();
    if (!result || result.returnTo !== 'writer' || result.returnFile !== fileId || !result.src) return;
    const block = findContentBlock(result.returnTarget);
    if (!block || block.type !== 'figure') return;
    PhotoLabHandoff.clearResult();
    block.src = result.poster || result.src;
    if (result.assetId) block.assetId = result.assetId;
    if (result.photoFile) block.photolabFile = result.photoFile;
    if (result.poster) block.poster = result.poster;
    if (editor && editor.replaceDocument) editor.replaceDocument(doc);
    else if (editor && editor.setDoc) editor.setDoc(doc);
    scheduleSave();
    setStatus('Photo updated');
  }

  /** Compute edit figure in photo lab. */
  async function editFigureInPhotoLab(blockId) {
    if (!blockId || !fileId || !window.PhotoLabHandoff) return;
    const block = findContentBlock(blockId);
    if (!block || !block.src) {
      setStatus('This picture has no image yet');
      return;
    }
    try {
      await save();
      await PhotoLabHandoff.open({
        src: block.src,
        fileId: block.photolabFile || '',
        name: block.alt || fileName || 'Photo',
        assetId: block.assetId || '',
        returnTo: 'writer',
        returnFile: fileId,
        returnTarget: blockId,
        returnHref: 'writer.html#file=' + encodeURIComponent(fileId),
      });
    } catch (err) {
      setStatus((err && err.message) || 'Could not open PhotoLab');
    }
  }

  /** Open writer doc. Performs a network request and updates browser storage and may navigate the current page. */
  async function openWriterDoc() {
    const hash = parseHash();
    if (hash.project || (!hash.file && !hash.fromMeg && !hash.article)) {
      try {
        const project = hash.project && hash.project !== 'new' ? await WriterProject.get('projects', hash.project) : await WriterProject.create('Untitled book');
        if (!project) throw Error('This local project is not stored in this browser. Restore its project ZIP or open a project on this device.');
        let activeId;
        try { activeId = localStorage.getItem('more_book_active:' + project.id); } catch (_) {}
        if (!project.nodes.some(/** Match n.id to active id. */ n => n.id === activeId)) activeId = project.nodes.find(/** Check n.kind against scene. */ n => n.kind === 'scene')?.id || project.nodes[0]?.id;
        if (!activeId) throw Error('The book has no manuscript items');
        const scene = await WriterProject.get('scenes', activeId);
        if (!scene) throw Error('Manuscript item missing. Restore a project backup.');
        projectState = { project, activeId }; sceneRevisions.set(activeId, scene.revision);
        window.moreBookAiConsent = /** Compute window.more book ai consent. */ async function () {
          if (projectState.project.aiAssistOptIn) return true;
          const allowed = await MoreDialog.confirm('Enable optional AI assistance for this book? The selected scene or passage will be sent to your configured AI provider when you ask for help. Provider privacy and retention terms apply. Proposed prose will require your approval before insertion.');
          if (allowed) await projectQueue(/** Complete projectQueue; run WriterProject.update. */ async function () { projectState.project = await WriterProject.update(projectState.project, /** Complete WriterProject.update; reuse next. */ next => { next.aiAssistOptIn = true; return next; }); });
          return !!allowed;
        };
        fileId = project.id; fileName = project.title; doc = scene.doc;
        history.replaceState(null, '', 'writer.html#project=' + encodeURIComponent(project.id));
        mountEditor(); setStatus('Saved on this device');
        projectProtection = WriterProtection.start(/** Complete WriterProtection.start; select project state.project. */ () => projectState.project, /** Complete WriterProtection.start; persist project. */ () => persistProject(), /** Complete WriterProtection.start; run bookWorkspace.protectionChanged. */ () => { if (bookWorkspace) bookWorkspace.protectionChanged(); }, emergencyProjectDraft);
        bookWorkspace.protectionChanged(); applyWritingPreferences();
        if ('serviceWorker' in navigator) navigator.serviceWorker.register('/writer-book-sw.js').catch(/** Ignore this rejected optional operation. */ function () { /* Project data still works in the loaded tab; shell caching needs HTTPS or localhost. */ });
        if (window.moreLoad) moreLoad.done();
      } catch (error) { setStatus(error.message); if (window.moreLoad) moreLoad.fail(null, { message: error.message }); }
      return;
    }
    let id = hash.file;
    if (!id && (hash.fromMeg || hash.article)) {
      try {
        let bridge = {};
        try { bridge = JSON.parse(localStorage.getItem('more-newsroom-bridge') || '{}'); } catch (_) {}
        const name = (hash.title || bridge.title || 'Newsroom story').slice(0, 120);
        const starter = (typeof WriterTemplates !== 'undefined' && WriterTemplates.build)
          ? WriterTemplates.build('blank')
          : { product: 'writer', schemaVersion: 1, content: [], meta: { title: name } };
        if (starter.meta) starter.meta.title = name;
        if (bridge.body && Array.isArray(starter.content)) {
          starter.content = [
            { id: 'h1', type: 'heading', level: 1, text: name, marks: [] },
            { id: 'p1', type: 'paragraph', text: bridge.body, marks: [] },
          ];
        } else if (name) {
          starter.content = [
            { id: 'h1', type: 'heading', level: 1, text: name, marks: [] },
            { id: 'p1', type: 'paragraph', text: bridge.deck || '', marks: [] },
          ];
        }
        if (typeof WriterModel !== 'undefined' && WriterModel.ensureDoc) WriterModel.ensureDoc(starter);
        const r = await fetch(API + '/files', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name, kind: 'writer', data: starter }),
        });
        if (r.ok) {
          const d = await r.json();
          id = d.file && d.file.id;
          try {
            bridge.writerFileId = id;
            localStorage.setItem('more-newsroom-bridge', JSON.stringify(bridge));
          } catch (_) {}
          history.replaceState(null, '', 'writer.html#file=' + encodeURIComponent(id) +
            '&fromMeg=' + encodeURIComponent(hash.fromMeg || '') +
            '&article=' + encodeURIComponent(hash.article || ''));
        }
      } catch (_) {}
    }
    if (!id) {
      location.href = 'dashboard.html#writer';
      return;
    }
    if (window.moreLoad) moreLoad.boot(null, 'Opening document…');
    try {
      await load(id);
      await consumePhotoLabReturn();
      if (window.moreLoad) moreLoad.done();
    } catch (_) {
      try {
        fileId = id;
        if (typeof LocalStore !== 'undefined' && LocalStore.get) {
          const local = await LocalStore.get(idbKey());
          if (local && local.data && local.data.product === 'writer') {
            doc = local.data;
            WriterModel.ensureDoc(doc);
            fileName = local.name || 'Untitled document';
            if (el.title) el.title.value = fileName;
            mountEditor();
            setStatus('Offline copy');
            await consumePhotoLabReturn();
            if (window.moreLoad) moreLoad.done();
            return;
          }
        }
      } catch (__) {}
      if (window.moreLoad) {
        moreLoad.fail(null, {
          message: moreLoad.say('Couldn’t open this Writer document'),
          home: 'dashboard.html#writer',
          retry: openWriterDoc,
        });
      } else {
        await MoreDialog.alert('Could not open this Writer document.');
        location.href = 'dashboard.html#writer';
      }
    }
  }

  /** Download blob. */
  function downloadBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /** Export opts. Returns an object containing comments, fileId, apiBase, title. */
  function exportOpts() {
    const comments = (typeof WriterComments !== 'undefined' && WriterComments.forExport)
      ? WriterComments.forExport(commentThreads)
      : (commentThreads || []);
    return { comments: comments, fileId: fileId, apiBase: API, title: fileName };
  }

  /** Mark kind. */
  function markKind(kind) {
    if (!doc || typeof WriterPublish === 'undefined' || !WriterPublish.markExport) return;
    const map = { pdf: 'pdf', print: 'pdf', html: 'html', markdown: 'markdown', publish: 'live' };
    if (map[kind]) WriterPublish.markExport(doc, map[kind]);
    refreshChrome();
    scheduleSave();
  }

  /** Compute run export. */
  async function runExport(kind) {
    if (projectState) { try { await compileProject(kind, { preset: 'submission' }); } catch (error) { await MoreDialog.alert(error.message); } return; }
    if (!doc || typeof WriterExport === 'undefined') {
      setStatus('Export unavailable');
      return;
    }
    const base = (fileName || 'document').replace(/[^\w\-]+/g, '-');
    const opts = exportOpts();
    try {
      if (kind === 'print') {
        if (typeof WriterLayout !== 'undefined' && WriterLayout.applyPrintGeometry) {
          WriterLayout.applyPrintGeometry(doc);
        }
        markKind('print');
        window.print();
        return;
      }
      if (kind === 'html') {
        const html = WriterExport.toHtml(doc, opts);
        downloadBlob(new Blob([html], { type: 'text/html' }), base + '.html');
        markKind('html');
        setStatus('HTML exported');
        return;
      }
      if (kind === 'markdown' && typeof WriterMarkdown !== 'undefined') {
        const md = WriterMarkdown.toMarkdown ? WriterMarkdown.toMarkdown(doc) : '';
        downloadBlob(new Blob([md || ''], { type: 'text/markdown' }), base + '.md');
        markKind('markdown');
        setStatus('Markdown exported');
        return;
      }
      if (kind === 'docx') {
        const bytes = WriterExport.toDocxAsync
          ? await WriterExport.toDocxAsync(doc, opts)
          : WriterExport.toDocx(doc, [], opts);
        downloadBlob(new Blob([bytes], {
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        }), base + '.docx');
        setStatus('DOCX exported');
        return;
      }
      if (kind === 'pdf') {
        if (WriterExport.toPdfAsync) {
          const bytes = await WriterExport.toPdfAsync(doc);
          downloadBlob(new Blob([bytes], { type: 'application/pdf' }), base + '.pdf');
        } else if (WriterExport.toPdf) {
          downloadBlob(new Blob([WriterExport.toPdf(doc)], { type: 'application/pdf' }), base + '.pdf');
        } else {
          window.print();
        }
        markKind('pdf');
        setStatus('PDF exported');
        return;
      }
      if (kind === 'link') {
        const url = location.origin + location.pathname + '#file=' + encodeURIComponent(fileId || '');
        if (navigator.clipboard) await navigator.clipboard.writeText(url);
        setStatus('Link copied');
        return;
      }
      if (kind === 'open-live' && liveUrl) {
        window.open(liveUrl, '_blank');
        return;
      }
      if (kind === 'copy-live' && liveUrl) {
        if (navigator.clipboard) await navigator.clipboard.writeText(liveUrl);
        setStatus('Live URL copied');
        return;
      }
      if (kind === 'formbuilder') {
        openForms();
        return;
      }
      if (kind === 'studio') {
        await sendToStudio();
        return;
      }
      if (kind === 'design') {
        await sendToDesign();
        return;
      }
      if (kind === 'publish') {
        await publishLive();
        return;
      }
      setStatus('Export: ' + kind);
    } catch (err) {
      setStatus(err.message || 'Export failed');
    }
  }

  /** Compute publish live. */
  async function publishLive() {
    if (!fileId) return;
    if (doc && typeof WriterShip !== 'undefined' && WriterShip.inspect) {
      const report = WriterShip.inspect(doc, { comments: commentThreads });
      if (report && !report.ready) {
        setStatus('Fix ship blockers first');
        openShipDesk();
        return;
      }
    }
    const btn = document.getElementById('btn-ship');
    if (window.moreLoad) moreLoad.action(btn, true, 'Publishing…');
    try {
      if (typeof WriterPublish !== 'undefined' && WriterPublish.publish) {
        const res = await WriterPublish.publish({
          api: API,
          token: TOKEN,
          fileId: fileId,
          doc: doc,
          fileName: fileName,
          comments: (exportOpts().comments),
          gate: /** Compute gate. Returns the result of WriterShip.gate. */ function (d) {
            if (typeof WriterShip === 'undefined' || !WriterShip.gate) return { ok: true };
            return WriterShip.gate(d, { comments: commentThreads });
          },
        });
        liveUrl = (res && (res.url || res.liveUrl)) || liveUrl;
        if (liveUrl && doc && typeof WriterPublish !== 'undefined' && WriterPublish.ensure) {
          const pub = WriterPublish.ensure(doc);
          if (pub && !pub.url) pub.url = liveUrl;
        }
        refreshChrome();
        scheduleSave();
        const again = doc && doc.publish && Number(doc.publish.count) > 1;
        setStatus(liveUrl ? (again ? 'Republished' : 'Published') : 'Publish done');
      } else {
        setStatus('Publish module unavailable');
      }
    } catch (err) {
      setStatus(err.message || 'Publish failed');
    } finally {
      if (window.moreLoad) moreLoad.action(btn, false);
    }
  }

  /** Read form link. */
  function readFormLink() {
    if (!doc || !fileId) return;
    try {
      const link = JSON.parse(localStorage.getItem('more-writer-form-link') || '');
      if (link && link.writerFileId === fileId && link.formFileId && doc.formFileId !== link.formFileId) {
        doc.formFileId = link.formFileId;
        scheduleSave();
      }
    } catch (_) {}
  }

  /** Open forms. Updates browser storage and may navigate the current page. */
  function openForms() {
    if (!fileId) {
      location.href = 'formbuilder.html';
      return;
    }
    try {
      if (typeof WriterExport !== 'undefined' && WriterExport.toFormBuilder && doc) {
        localStorage.setItem('more-writer-form', JSON.stringify(WriterExport.toFormBuilder(doc, { title: fileName, fileId: fileId })));
      }
    } catch (_) {}
    const formFileId = doc && doc.formFileId;
    const writer = 'writerFile=' + encodeURIComponent(fileId);
    location.href = formFileId
      ? ('formbuilder.html#file=' + encodeURIComponent(formFileId) + '&' + writer)
      : ('formbuilder.html#' + writer);
  }

  /** Send to studio. Performs a network request and may navigate the current page. */
  async function sendToStudio() {
    if (!doc || typeof WriterExport === 'undefined' || !WriterExport.toStudio) {
      setStatus('Studio export unavailable');
      return;
    }
    const envelope = WriterExport.toStudio(doc);
    let bridge = null;
    try { bridge = JSON.parse(localStorage.getItem('more-newsroom-bridge') || ''); } catch (_) {}
    if (bridge && bridge.articleId) {
      pushNewsroomBridgeReturn();
      setStatus('Story updated — return to Studio to refresh the spread');
      return;
    }
    if (!fileId) {
      setStatus('Save the document first');
      return;
    }
    try {
      const r = await fetch(API + '/files', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: (fileName || 'Story') + ' edition',
          kind: 'studio',
          data: envelope,
        }),
      });
      const data = await r.json().catch(/** Handle a rejected send to studio operation. */ function () { return {}; });
      if (!r.ok) throw new Error(data.error || 'Could not create edition');
      const id = (data.file && data.file.id) || data.id;
      setStatus('Opened in Studio');
      if (id) location.href = 'studio.html#file=' + encodeURIComponent(id);
    } catch (err) {
      setStatus(err.message || 'Studio handoff failed');
    }
  }

  /** Send to design. Performs a network request and may navigate the current page. */
  async function sendToDesign() {
    if (!doc || typeof WriterExport === 'undefined' || !WriterExport.toDesign) {
      setStatus('Design export unavailable');
      return;
    }
    if (!fileId) {
      setStatus('Save the document first');
      return;
    }
    try {
      const r = await fetch(API + '/files', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: (fileName || 'Document') + ' design',
          kind: 'design',
          data: WriterExport.toDesign(doc),
        }),
      });
      const data = await r.json().catch(/** Handle a rejected send to design operation. */ function () { return {}; });
      if (!r.ok) throw new Error(data.error || 'Could not create design');
      const id = (data.file && data.file.id) || data.id;
      setStatus('Opened in Design');
      if (id) location.href = 'app.html#file=' + encodeURIComponent(id);
    } catch (err) {
      setStatus(err.message || 'Design handoff failed');
    }
  }

  /** Open command palette. */
  function openCommandPalette(seed) {
    if (typeof WriterCommand !== 'undefined' && WriterCommand.open) {
      WriterCommand.open({
        seed: seed || '',
        run: /** Compute run. */ async function (id) { runCmd(id); },
      });
      return;
    }
    setStatus('Command palette unavailable');
  }

  /** Compute switch tab. */
  function switchTab(tab) {
    document.querySelectorAll('.wr-tabs [data-tab]').forEach(/** Apply b.classList.toggle and b.getAttribute to this entry. */ function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('[data-pane]').forEach(/** Update p.hidden from document.querySelectorAll. */ function (p) {
      p.hidden = p.getAttribute('data-pane') !== tab;
    });
  }

  /** Open prop pane. */
  function openPropPane(name) {
    document.querySelectorAll('[data-prop]').forEach(/** Apply b.classList.toggle and b.getAttribute to this entry. */ function (b) {
      b.classList.toggle('on', b.getAttribute('data-prop') === name);
    });
    document.querySelectorAll('[data-prop-pane]').forEach(/** Update p.hidden from document.querySelectorAll. */ function (p) {
      p.hidden = p.getAttribute('data-prop-pane') !== name;
    });
    const props = document.querySelector('.wr-props');
    if (props) {
      props.classList.remove('wr-props-closed');
      props.classList.toggle('wr-props-ai', name === 'ai');
    }
    const reopen = document.getElementById('ai-reopen');
    if (reopen) reopen.hidden = true;
    const back = document.getElementById('ai-back');
    if (back) back.hidden = name === 'ai';
    if (name === 'outline') paintOutline();
    if (name === 'trash') paintTrash();
  }

  /** Paint trash. */
  function paintTrash() {
    const list = document.getElementById('writer-trash');
    const tab = document.getElementById('prop-trash');
    const items = (doc && Array.isArray(doc.trash)) ? doc.trash : [];
    if (tab) tab.textContent = items.length ? ('Trash (' + items.length + ')') : 'Trash';
    if (!list) return;
    if (!items.length) {
      list.innerHTML = '<p class="wr-muted">Nothing in Trash.</p>';
      return;
    }
    list.innerHTML = items.slice().reverse().map(/** Complete items.slice.reverse.map; run esc. */ function (item) {
      return '<button type="button" class="wr-rail-card" data-restore-page="' + esc(item.id) + '">' +
        '<strong>Restore</strong> · ' + esc(item.label || 'Page') + '</button>';
    }).join('');
    list.querySelectorAll('[data-restore-page]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run editor.restorePage and btn.getAttribute. */ function () {
        if (editor && editor.restorePage) editor.restorePage(btn.getAttribute('data-restore-page'));
      });
    });
  }

  /** Compute fail pane. */
  function failPane(root, msg, retry) {
    if (window.moreLoad && moreLoad.failInline) {
      moreLoad.failInline(root, { message: msg, retry: retry });
    } else {
      setStatus(msg);
    }
  }

  /** Compute run cmd. */
  function runCmd(cmd) {
    if (!editor || !doc) return;
    const map = {
      bold: /** Compute bold. */ function () { editor.applyMark('bold'); },
      italic: /** Compute italic. */ function () { editor.applyMark('italic'); },
      underline: /** Compute underline. */ function () { editor.applyMark('underline'); },
      strike: /** Compute strike. */ function () { editor.applyMark('strike'); },
      sub: /** Compute sub. */ function () { editor.applyMark('sub'); },
      sup: /** Compute sup. */ function () { editor.applyMark('sup'); },
      highlight: /** Compute highlight. */ function () { editor.applyMark('highlight'); },
      code: /** Compute code. */ function () { editor.applyMark('code'); },
      undo: /** Compute undo. */ function () { editor.undo && editor.undo(); },
      redo: /** Compute redo. */ function () { editor.redo && editor.redo(); },
      'select-all': /** Select all. */ function () { editor.selectAll && editor.selectAll(); },
      delete: /** Delete the supplied value. */ function () { editor.deleteSelection && editor.deleteSelection(); },
      'indent-more': /** Compute indent more. */ function () { editor.changeIndent && editor.changeIndent(1); },
      'indent-less': /** Compute indent less. */ function () { editor.changeIndent && editor.changeIndent(-1); },
      left: /** Compute left. */ function () { editor.applyAlign && editor.applyAlign('left'); },
      center: /** Compute center. */ function () { editor.applyAlign && editor.applyAlign('center'); },
      right: /** Compute right. */ function () { editor.applyAlign && editor.applyAlign('right'); },
      justify: /** Compute justify. */ function () { editor.applyAlign && editor.applyAlign('justify'); },
      normal: /** Compute normal. */ function () { editor.applyStyle && editor.applyStyle('normal'); },
      h1: /** Compute h1. */ function () { editor.applyStyle && editor.applyStyle('h1'); },
      h2: /** Compute h2. */ function () { editor.applyStyle && editor.applyStyle('h2'); },
      h3: /** Compute h3. */ function () { editor.applyStyle && editor.applyStyle('h3'); },
      ul: /** Compute ul. */ function () { editor.applyStyle && editor.applyStyle('ul'); },
      ol: /** Compute ol. */ function () { editor.applyStyle && editor.applyStyle('ol'); },
      table: /** Compute table. */ function () { editor.insertTable && editor.insertTable(3, 3); },
      break: /** Compute break. */ function () { editor.insertBreak && editor.insertBreak(); },
      'column-break': /** Compute column break. */ function () { editor.insertColumnBreak && editor.insertColumnBreak(); },
      'section-break': /** Compute section break. */ function () { editor.insertSectionBreak && editor.insertSectionBreak({ columns: 1 }); },
      'cols-2': /** Compute cols 2. */ function () { editor.insertSectionBreak && editor.insertSectionBreak({ columns: 2 }); },
      'cols-3': /** Compute cols 3. */ function () { editor.insertSectionBreak && editor.insertSectionBreak({ columns: 3 }); },
      toc: /** Compute toc. */ function () { editor.insertToc && editor.insertToc({}); },
      chart: /** Compute chart. */ function () { editor.insertChart && editor.insertChart({}); },
      qr: /** Compute qr. */ async function () {
        const v = await MoreDialog.prompt('QR value', location.href);
        if (v != null) editor.insertQr && editor.insertQr(v, 120);
      },
      barcode: /** Compute barcode. */ async function () {
        const v = await MoreDialog.prompt('Barcode value', '123456789012');
        if (v != null) editor.insertBarcode && editor.insertBarcode(v, {});
      },
      stamp: /** Compute stamp. */ function () { editor.insertStamp && editor.insertStamp('APPROVED', {}); },
      sign: /** Sign the supplied value. */ function () {
        if (typeof WriterStudios !== 'undefined') WriterStudios.open('sign');
        else editor.insertSignature && editor.insertSignature({});
      },
      field: /** Compute field. */ function () {
        if (typeof WriterStudios !== 'undefined') WriterStudios.open('field');
        else editor.insertField && editor.insertField({ kind: 'text', label: 'Field', name: 'field1' });
      },
      find: /** Find the supplied value. */ function () {
        if (el.findbar) el.findbar.hidden = false;
        if (el.findQ) el.findQ.focus();
      },
      ship: /** Compute ship. */ function () { openShipDesk(); },
      publish: /** Compute publish. */ function () { publishLive(); },
      'export-html': /** Export html. */ function () { runExport('html'); },
      'comment-mode': /** Compute comment mode. */ function () { setStatus('Comments: use Comments panel'); openPropPane('comments'); },
      'track-mode': /** Track mode. */ function () {
        const bar = document.getElementById('trackbar');
        if (bar) bar.hidden = !bar.hidden;
        const btn = document.getElementById('btn-track-mode');
        if (btn) btn.setAttribute('aria-pressed', bar && !bar.hidden ? 'true' : 'false');
      },
      'diff-first': /** Compute diff first. */ function () {
        if (!editor.setDifferentFirstPage) return;
        const on = !editor.getDifferentFirstPage();
        editor.setDifferentFirstPage(on);
        const btn = document.getElementById('btn-diff-first');
        if (btn) btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      },
      'lock-section': /** Compute lock section. */ function () { setStatus('Section lock requires full Writer build'); },
      'edit-photolab': /** Compute edit photolab. */ function () {
        const id = editor && editor.getFocusId && editor.getFocusId();
        const block = id && findContentBlock(id);
        if (!block || block.type !== 'figure' || !block.src) {
          setStatus('Right-click a picture, or select one, then Edit in PhotoLab');
          return;
        }
        editFigureInPhotoLab(id);
      },
      footnote: /** Compute footnote. */ function () {
        if (editor.insertFootnote) editor.insertFootnote('Note');
        else setStatus('Footnote: use References tools when fully restored');
      },
      xref: /** Compute xref. */ function () { setStatus('Cross-ref: use References tools when fully restored'); },
      cite: /** Compute cite. */ function () { openPropPane('research'); },
      'merge-field': /** Merge field. */ function () {
        if (editor.insertMergeField) editor.insertMergeField('FirstName');
        else setStatus('Merge fields: open Mailings when fully restored');
      },
      'merge-finish': /** Merge finish. */ function () { setStatus('Mail merge finish: open Mailings studio'); },
      proof: /** Compute proof. */ function () {
        if (editor.proofSpacing) editor.proofSpacing();
        else setStatus('Proof tool unavailable in recovery boot');
      },
      coach: /** Compute coach. */ function () { openPropPane('ai'); },
      'comments-panel': /** Compute comments panel. */ function () { openPropPane('comments'); },
      'format-painter': /** Format painter. */ function () { if (editor.capturePainter) editor.capturePainter(); },
      paste: /** Compute paste. */ function () { setStatus('Use Ctrl+V to paste'); },
      cut: /** Compute cut. */ function () { document.execCommand('cut'); },
      copy: /** Copy the supplied value. */ function () { document.execCommand('copy'); },
      link: /** Compute link. */ async function () {
        const href = await MoreDialog.prompt('Link URL', 'https://');
        if (href) editor.applyMark('link', { href: href });
      },
      color: /** Compute color. */ async function () {
        const c = await MoreDialog.prompt('Text color (hex)', '#111827');
        if (c) editor.applyMark('color', { color: c });
      },
    };
    if (map[cmd]) map[cmd]();
    else setStatus('Command: ' + cmd);
  }

  /** Refresh stats. */
  function refreshStats() {
    if (bookWorkspace) bookWorkspace.refresh();
    let stats = null;
    try {
      if (editor && editor.stats) stats = editor.stats();
    } catch (_) {}
    if (!stats) {
      const words = (typeof WriterModel !== 'undefined' && doc) ? WriterModel.wordCount(doc) : 0;
      stats = {
        pages: 1,
        words: words || 0,
        zoom: 1,
        readingMinutes: words ? Math.max(1, Math.round(words / 220)) : 0,
      };
    }
    const w = stats.words || 0;
    const wordsEl = document.getElementById('stat-words');
    if (wordsEl) wordsEl.textContent = w + (w === 1 ? ' word' : ' words') + (projectState ? ' · current item' : '');
    const readEl = document.getElementById('stat-read');
    if (readEl) readEl.textContent = (stats.readingMinutes || 0) + ' min';
    const pageEl = document.getElementById('stat-page');
    if (pageEl) pageEl.textContent = 'Page 1 of ' + (stats.pages || 1);
    const metaW = document.getElementById('meta-words');
    if (metaW) metaW.textContent = String(w);
    const metaP = document.getElementById('meta-pages');
    if (metaP) metaP.textContent = String(stats.pages || 1);
    const zoomText = Math.round((stats.zoom || 1) * 100) + '%';
    const zoomEl = document.getElementById('zoom-label');
    if (zoomEl) zoomEl.textContent = zoomText;
    const canvasZoomEl = document.getElementById('canvas-zoom-label');
    if (canvasZoomEl) canvasZoomEl.textContent = zoomText;
    try {
      if (typeof WriterShip !== 'undefined' && WriterShip.inspect && doc) {
        const report = WriterShip.inspect(doc, { comments: commentThreads });
        const chip = document.getElementById('stat-ship');
        if (chip) chip.textContent = 'Review — ' + (report.label || '—');
      }
    } catch (_) {}
    refreshChrome();
  }

  /** Paint ship desk. Returns report. */
  function paintShipDesk() {
    const score = document.getElementById('ship-score');
    const list = document.getElementById('ship-issues');
    if (typeof WriterShip === 'undefined' || !WriterShip.inspect) {
      if (score) score.textContent = 'Ship module unavailable';
      return null;
    }
    const report = WriterShip.inspect(doc, { comments: commentThreads });
    if (score) {
      score.textContent = 'Score ' + report.score + ' — ' + report.label +
        (report.ready ? '. Ready to publish.' : '. Fix blockers first.');
    }
    const outputsEl = document.getElementById('ship-outputs');
    if (outputsEl && typeof WriterPublish !== 'undefined' && WriterPublish.statusText) {
      outputsEl.textContent = WriterPublish.statusText(doc);
    }
    if (list) {
      list.innerHTML = (report.issues || []).map(/** Complete map; run esc. */ function (i) {
        const msg = esc(i.message);
        const apply = i.action === 'brand-apply'
          ? ' <button type="button" data-ship-action="brand-apply">Apply kit</button>'
          : '';
        if (!i.blockId) {
          return '<li class="lvl-' + esc(i.level) + '" data-level="' + esc(i.level) + '">' + msg + apply + '</li>';
        }
        return '<li class="lvl-' + esc(i.level) + '" data-level="' + esc(i.level) + '"><button type="button" data-ship-block="' +
          esc(i.blockId) + '">' + msg + '</button>' + apply + '</li>';
      }).join('') || '<li>No issues. Ready to ship.</li>';
      list.querySelectorAll('[data-ship-block]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
        btn.addEventListener('click', /** Handle click for btn; run editor.focusBlock and btn.getAttribute. */ function () {
          if (editor && editor.focusBlock) editor.focusBlock(btn.getAttribute('data-ship-block'));
          const dlg = document.getElementById('ship-dialog');
          if (dlg && dlg.close) dlg.close();
        });
      });
      list.querySelectorAll('[data-ship-action="brand-apply"]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
        btn.addEventListener('click', /** Handle click for btn; run e.preventDefault and applyBrandKit. */ function (e) {
          e.preventDefault();
          applyBrandKit();
        });
      });
    }
    const chip = document.getElementById('stat-ship');
    if (chip) chip.textContent = 'Ship — ' + (report.label || '—');
    const pubBtn = document.getElementById('ship-publish');
    if (pubBtn) {
      pubBtn.textContent = (typeof WriterPublish !== 'undefined' && WriterPublish.lastUrl && WriterPublish.lastUrl(doc))
        ? 'Republish live URL'
        : 'Publish live URL';
    }
    return report;
  }

  /** Open ship desk. */
  function openShipDesk() {
    if (!doc) {
      setStatus('Open a document first');
      return;
    }
    const dlg = document.getElementById('ship-dialog');
    if (!dlg) {
      setStatus('Ship desk unavailable');
      return;
    }
    paintShipDesk();
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.hidden = false;
    }
  }

  /** Load recent. Performs a network request. */
  async function loadRecent() {
    const root = document.getElementById('recent-files');
    const empty = document.getElementById('recent-empty');
    if (!root) return;
    try {
      const r = await fetch(API + '/files?kind=writer&limit=8', {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      if (!r.ok) throw new Error();
      const data = await r.json();
      const files = data.files || data || [];
      root.innerHTML = files.slice(0, 8).map(/** Complete files.slice.map; run slice.toUpperCase and slice. */ function (f) {
        const label = (f.name || 'Doc').slice(0, 1).toUpperCase();
        const name = (f.name || 'Doc').replace(/\.[^.]+$/, '').slice(0, 8);
        return '<a class="wr-recent-item" href="writer.html#file=' + encodeURIComponent(f.id) + '" title="' +
          esc(f.name || 'Untitled') + '"><span>' + esc(label) + '</span><span class="wr-nav-label">' +
          esc(name) + '</span></a>';
      }).join('');
      if (empty) empty.hidden = files.length > 0;
    } catch (_) {
      root.innerHTML = '';
      if (empty) empty.hidden = false;
    }
  }

  /** Connect ui. */
  function wireUi() {
    const projectButton = document.getElementById('book-project-new');
    if (projectButton) projectButton.addEventListener('click', /** Handle click for projectButton; run MoreDialog.confirm and WriterProject.create. May navigate the current page. */ async function () {
      try {
        if (projectState) return;
        if (doc && !await MoreDialog.confirm('Create a local-first book project copy? Your existing cloud document stays unchanged. The new project is stored in this browser and can be backed up as a ZIP.')) return;
        const created = await WriterProject.create(fileName || 'Untitled book', doc);
        if (doc) await save();
        location.hash = 'project=' + created.id; location.reload();
      } catch (error) { await MoreDialog.alert(error.message); }
    });
    window.addEventListener('beforeunload', /** Handle beforeunload for window; run event.preventDefault. */ function (event) { if (projectState && (projectDirty || projectPending || projectSaveError)) { event.preventDefault(); event.returnValue = ''; } });
    window.addEventListener('pagehide', /** Handle pagehide for window; run persistProject.catch and persistProject. */ function () { if (projectState && doc) persistProject().catch(/** Ignore this rejected optional operation. */ function () {}); });
    window.addEventListener('blur', /** Handle blur for window; run save.catch and save. */ function () { if (doc) save().catch(/** Ignore this rejected optional operation. */ function () {}); });
    document.addEventListener('visibilitychange', /** Handle visibilitychange for document; run save.catch and save. */ function () { if (document.hidden && doc) save().catch(/** Ignore this rejected optional operation. */ function () {}); });
    if (el.title) {
      el.title.addEventListener('change', /** Handle change for el.title; run scheduleSave and projectQueue. */ function () {
        fileName = el.title.value.trim() || 'Untitled document';
        if (doc && doc.meta) doc.meta.title = fileName;
        scheduleSave();
        if (projectState) projectQueue(/** Complete projectQueue; run WriterProject.update and bookWorkspace.refresh. */ async function () { projectState.project = await WriterProject.update(projectState.project, /** Complete WriterProject.update; reuse next. */ next => { next.title = fileName; return next; }); if (bookWorkspace) bookWorkspace.refresh(); });
      });
    }

    document.getElementById('btn-back') && document.getElementById('btn-back').addEventListener('click', /** Handle click for document.getElementById; update location.href. May navigate the current page. */ function () {
      location.href = 'dashboard.html#writer';
    });
    document.getElementById('btn-forms') && document.getElementById('btn-forms').addEventListener('click', openForms);
    document.getElementById('nav-forms') && document.getElementById('nav-forms').addEventListener('click', openForms);
    document.getElementById('btn-share') && document.getElementById('btn-share').addEventListener('click', /** Handle click for document.getElementById; run runExport. */ function () {
      runExport('link');
    });
    document.getElementById('btn-ship') && document.getElementById('btn-ship').addEventListener('click', openShipDesk);
    document.getElementById('view-ship') && document.getElementById('view-ship').addEventListener('click', openShipDesk);
    document.getElementById('stat-ship') && document.getElementById('stat-ship').addEventListener('click', openShipDesk);
    document.getElementById('btn-focus') && document.getElementById('btn-focus').addEventListener('click', toggleFocus);
    document.getElementById('view-focus') && document.getElementById('view-focus').addEventListener('click', toggleFocus);
    document.querySelectorAll('[data-customize]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run e.preventDefault and e.stopPropagation. */ function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof WriterStudios !== 'undefined') WriterStudios.open(btn.getAttribute('data-customize'));
      });
    });
    if (typeof WriterStudios !== 'undefined' && WriterStudios.init) {
      WriterStudios.init({
        getEditor: /** Read editor. Returns editor. */ function () { return editor; },
        getDoc: /** Read doc. Returns doc. */ function () { return doc; },
      });
    }
    wireShipDesk();
    document.getElementById('cmd-search') && document.getElementById('cmd-search').addEventListener('click', /** Handle click for document.getElementById; run openCommandPalette. */ function () {
      openCommandPalette('');
    });
    document.getElementById('home-commands') && document.getElementById('home-commands').addEventListener('click', /** Handle click for document.getElementById; run openCommandPalette. */ function () {
      openCommandPalette('');
    });

    const exportBtn = document.getElementById('btn-export');
    const exportMenu = document.getElementById('export-menu');
    if (exportBtn && exportMenu) {
      exportBtn.addEventListener('click', /** Handle click for exportBtn; run e.stopPropagation. */ function (e) {
        e.stopPropagation();
        exportMenu.hidden = !exportMenu.hidden;
      });
      exportMenu.querySelectorAll('[data-export]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
        btn.addEventListener('click', /** Handle click for btn; run runExport and btn.getAttribute. */ function () {
          exportMenu.hidden = true;
          runExport(btn.getAttribute('data-export'));
        });
      });
      document.addEventListener('click', /** Handle click for document; update exportMenu.hidden. */ function () { exportMenu.hidden = true; });
    }

    document.querySelectorAll('.wr-tabs [data-tab]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run switchTab and btn.getAttribute. */ function () { switchTab(btn.getAttribute('data-tab')); });
    });

    const keepSelection = {
      bold: 1, italic: 1, underline: 1, strike: 1, sub: 1, sup: 1,
      highlight: 1, code: 1, link: 1, color: 1,
      left: 1, center: 1, right: 1, justify: 1, undo: 1, redo: 1,
      normal: 1, h1: 1, h2: 1, h3: 1, ul: 1, ol: 1,
    };
    document.querySelectorAll('[data-cmd]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('mousedown', /** Handle mousedown for btn; run btn.getAttribute and e.preventDefault. */ function (e) {
        if (keepSelection[btn.getAttribute('data-cmd')]) e.preventDefault();
      });
      btn.addEventListener('click', /** Handle click for btn; run runCmd and btn.getAttribute. */ function () {
        runCmd(btn.getAttribute('data-cmd'));
      });
    });

    document.querySelectorAll('[data-prop]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run openPropPane and btn.getAttribute. */ function () {
        openPropPane(btn.getAttribute('data-prop'));
      });
    });

    const font = document.getElementById('font-select');
    const size = document.getElementById('size-select');
    /** Compute chosen size. Returns n. */
    function chosenSize() {
      if (!size) return null;
      const n = (typeof WriterFonts !== 'undefined' && WriterFonts.parseSize)
        ? WriterFonts.parseSize(size.value)
        : parseFloat(size.value);
      if (n == null || !isFinite(n)) return null;
      size.value = String(n);
      return n;
    }
    if (font) {
      font.addEventListener('pointerdown', /** Handle pointerdown for font; run WriterFonts.addInstalled. */ function () {
        if (typeof WriterFonts !== 'undefined' && WriterFonts.addInstalled) WriterFonts.addInstalled();
      });
      font.addEventListener('change', /** Handle change for font; run editor.applyFont and chosenSize. */ function () {
        if (editor && editor.applyFont) editor.applyFont(font.value, chosenSize());
      });
    }
    if (size) {
      size.addEventListener('change', /** Handle change for size; run editor.applyFont and chosenSize. */ function () {
        if (editor && editor.applyFont) editor.applyFont(font ? font.value : null, chosenSize());
      });
      size.addEventListener('keydown', /** Handle keydown for size; run e.preventDefault and size.blur. */ function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        size.blur();
      });
    }
    const styleSel = document.getElementById('style-select');
    if (styleSel) styleSel.addEventListener('change', /** Handle change for styleSel; run editor.applyStyle. */ function () {
      if (editor && editor.applyStyle) editor.applyStyle(styleSel.value);
    });

    wirePageSetup();
    wireFind();
    wireFiles();
    wireNav();
    wireView();

    document.addEventListener('keydown', /** Handle keydown for document; run e.key.toLowerCase and e.preventDefault. */ function (e) {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCommandPalette('');
      }
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
      if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        runCmd('find');
      }
      if (mod && e.key === '.') {
        e.preventDefault();
        openShipDesk();
      }
      const field = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
      if (!field && mod && !e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) runCmd('redo');
        else runCmd('undo');
      }
      if (!field && mod && !e.altKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        runCmd('redo');
      }
      if (!field && mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        runCmd('bold');
      }
      if (!field && mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        runCmd('italic');
      }
      if (!field && mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        runCmd('underline');
      }
      if (e.key === 'Escape' && focusMode && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        toggleFocus();
      }
    });
  }

  /** Connect ship desk. */
  function wireShipDesk() {
    const autofix = document.getElementById('ship-autofix');
    const md = document.getElementById('ship-md');
    const pub = document.getElementById('ship-publish');
    if (autofix) autofix.addEventListener('click', /** Handle click for autofix; run WriterShip.autoFix and editor.setDoc. */ function () {
      if (!doc || typeof WriterShip === 'undefined' || !WriterShip.autoFix) return;
      const ctx = { comments: commentThreads };
      doc = WriterShip.autoFix(doc, ctx);
      if (ctx.comments) commentThreads = ctx.comments;
      if (editor) editor.setDoc(doc);
      scheduleSave();
      paintShipDesk();
      refreshStats();
    });
    if (md) md.addEventListener('click', /** Handle click for md; run runExport. */ function () { runExport('markdown'); });
    if (pub) pub.addEventListener('click', /** Handle click for pub; run publishLive. */ function () { publishLive(); });
    const htmlBtn = document.getElementById('ship-html');
    const pdfBtn = document.getElementById('ship-pdf');
    if (htmlBtn) htmlBtn.addEventListener('click', /** Handle click for htmlBtn; run runExport. */ function () { runExport('html'); });
    if (pdfBtn) pdfBtn.addEventListener('click', /** Handle click for pdfBtn; run runExport. */ function () { runExport('pdf'); });
  }

  /** Apply brand kit. */
  function applyBrandKit() {
    if (!doc || typeof WriterBrand === 'undefined' || !WriterBrand.conform) return;
    const n = WriterBrand.conform(doc);
    if (editor) editor.setDoc(doc);
    scheduleSave();
    paintShipDesk();
    refreshStats();
    setStatus(n ? ('Applied kit to ' + n + ' off-brand ' + (n === 1 ? 'value' : 'values')) : 'Kit already applied');
  }

  /** Apply writing preferences. */
  function applyWritingPreferences() {
    if (!projectState) return;
    const prefs = WriterWriting.preferences(projectState.project); focusMode = !prefs.focus; toggleFocus();
    WriterWriting.applyView(document.getElementById('writer-app'), prefs, editor.getFocusId());
  }
  /** Toggle focus. */
  function toggleFocus() {
    focusMode = !focusMode;
    document.body.classList.toggle('wr-focus', focusMode);
    const btn = document.getElementById('btn-focus');
    if (btn) {
      btn.setAttribute('aria-pressed', focusMode ? 'true' : 'false');
      btn.textContent = focusMode ? 'Exit focus' : 'Focus';
    }
    const view = document.getElementById('view-focus');
    if (view) view.setAttribute('aria-pressed', focusMode ? 'true' : 'false');
  }

  /** Connect page setup. */
  function wirePageSetup() {
    const size = document.getElementById('page-size');
    const orient = document.getElementById('page-orient');
    const margin = document.getElementById('margin-in');
    const bg = document.getElementById('page-bg');
    const cols = document.getElementById('page-cols');
    /** Apply the supplied value. */
    function apply() {
      if (!editor || !doc) return;
      const inches = margin ? parseFloat(margin.value) || 1 : 1;
      const px = Math.round(inches * 96);
      editor.pageSetup && editor.pageSetup(
        size ? size.value : 'letter',
        orient ? orient.value : 'portrait',
        { top: px, right: px, bottom: px, left: px }
      );
      if (bg && doc.pageSetup) doc.pageSetup.background = bg.value;
      if (cols && doc.pageSetup) doc.pageSetup.columns = parseInt(cols.value, 10) || 1;
      if (editor.render) editor.render();
      scheduleSave();
    }
    [size, orient, margin, bg, cols].forEach(/** Apply node.addEventListener to this entry. */ function (node) {
      if (node) node.addEventListener('change', apply);
    });
    const hdr = document.getElementById('chk-header');
    const nums = document.getElementById('chk-pagenum');
    const diff = document.getElementById('chk-diff-first');
    if (hdr) hdr.addEventListener('change', /** Handle change for hdr; run scheduleSave. */ function () {
      if (doc && doc.pageSetup) doc.pageSetup.headerFooter = hdr.checked;
      scheduleSave();
    });
    if (nums) nums.addEventListener('change', /** Handle change for nums; run scheduleSave. */ function () {
      if (doc && doc.pageSetup) doc.pageSetup.pageNumbers = nums.checked;
      scheduleSave();
    });
    if (diff) diff.addEventListener('change', /** Handle change for diff; run editor.setDifferentFirstPage. */ function () {
      if (editor && editor.setDifferentFirstPage) editor.setDifferentFirstPage(diff.checked);
    });
  }

  /** Connect find. */
  function wireFind() {
    const next = document.getElementById('btn-find-next');
    const prev = document.getElementById('btn-find-prev');
    const go = document.getElementById('btn-find-go');
    const count = document.getElementById('find-count');
    /** Compute opts. Returns an object containing caseSensitive, wholeWord, regex. */
    function opts() {
      return {
        caseSensitive: !!(document.getElementById('find-case') || {}).checked,
        wholeWord: !!(document.getElementById('find-word') || {}).checked,
        regex: !!(document.getElementById('find-regex') || {}).checked,
      };
    }
    if (go) go.addEventListener('click', /** Handle click for go; run editor.findReplace and opts. */ function () {
      if (!editor || !el.findQ) return;
      const n = editor.findReplace(el.findQ.value, (el.findR && el.findR.value) || '', opts());
      if (count) count.textContent = (n || 0) + ' replaced';
      scheduleSave();
    });
    if (next) next.addEventListener('click', /** Handle click for next; run editor.findNext and opts. */ function () {
      if (editor && editor.findNext) editor.findNext(el.findQ.value, opts());
    });
    if (prev) prev.addEventListener('click', /** Handle click for prev; run editor.findPrev and opts. */ function () {
      if (editor && editor.findPrev) editor.findPrev(el.findQ.value, opts());
    });
  }

  /** Connect files. */
  function wireFiles() {
    /** Read file. */
    function readFile(input, handler) {
      if (!input) return;
      input.addEventListener('change', /** Handle change for input; run handler. */ function () {
        const file = input.files && input.files[0];
        if (!file) return;
        handler(file);
        input.value = '';
      });
    }
    /** Insert image file. */
    async function insertImageFile(file) {
      if (!editor || !editor.insertImage) return;
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ function () {
        editor.insertImage(reader.result, { alt: file.name });
        scheduleSave();
      };
      reader.readAsDataURL(file);
    }
    readFile(document.getElementById('img-file'), insertImageFile);
    readFile(document.getElementById('home-img-file'), insertImageFile);
    /** Open image library. */
    function openImageLibrary() {
      if (!window.MoreLibrary || !editor) return;
      MoreLibrary.open({
        onPick: /** Handle pick. */ async function (item) {
          const source = item.kind === 'video'
            ? Object.assign({}, item, { src: item.poster || item.src, name: (item.name || 'Clip') + ' still' })
            : item;
          if (item.kind === 'video' && !item.poster) throw new Error('This clip has no preview frame');
          const file = await MoreLibrary.toFile(source);
          await insertImageFile(file);
        },
      });
    }
    const homeLib = document.getElementById('btn-home-library');
    const insertLib = document.getElementById('btn-insert-library');
    if (homeLib) homeLib.addEventListener('click', openImageLibrary);
    if (insertLib) insertLib.addEventListener('click', openImageLibrary);
    readFile(document.getElementById('docx-file'), /** Complete readFile; run setStatus and document.getElementById. */ async function (file) {
      if (typeof WriterDocxImport === 'undefined') {
        setStatus('DOCX import unavailable');
        return;
      }
      const btn = document.getElementById('docx-file');
      if (window.moreLoad) moreLoad.action(btn, true, 'Importing…');
      try {
        const buf = await file.arrayBuffer();
        const imported = await WriterDocxImport.fromArrayBuffer(buf, { title: file.name });
        if (imported && imported.doc) {
          doc = imported.doc;
          if (editor) editor.replaceDocument(doc);
          scheduleSave();
          setStatus('DOCX imported');
        }
      } catch (err) {
        setStatus(err.message || 'Import failed');
      } finally {
        if (window.moreLoad) moreLoad.action(btn, false);
      }
    });
    readFile(document.getElementById('md-file'), /** Complete readFile; run file.text and WriterMarkdown.fromMarkdown. */ async function (file) {
      const text = await file.text();
      if (typeof WriterMarkdown !== 'undefined' && WriterMarkdown.fromMarkdown) {
        doc = WriterMarkdown.fromMarkdown(text, { title: file.name });
        if (editor) editor.replaceDocument(doc);
        scheduleSave();
      } else {
        setStatus('Markdown import unavailable');
      }
    });
    document.getElementById('home-templates') && document.getElementById('home-templates').addEventListener('click', openTemplates);
    document.getElementById('nav-templates') && document.getElementById('nav-templates').addEventListener('click', openTemplates);
  }

  /** Open templates. */
  async function openTemplates() {
    const bookStarters = document.getElementById('book-starters');
    if (bookStarters) { bookStarters.click(); return; }
    if (typeof WriterTemplates === 'undefined') {
      setStatus('Templates unavailable');
      return;
    }
    const list = WriterTemplates.list();
    const pick = await MoreDialog.prompt('Template id:\n' + list.map(/** Complete list.map. */ function (t) { return t.id + ' — ' + t.name; }).join('\n'), 'blank');
    if (!pick) return;
    const next = WriterTemplates.build(pick);
    if (!next) return;
    doc = next;
    if (editor) editor.replaceDocument(doc);
    scheduleSave();
  }

  /** Compute version record. Returns payload. */
  function versionRecord(payload) {
    if (!payload) return null;
    if (payload.version) return payload.version;
    return payload;
  }

  /** Paint versions. */
  async function paintVersions() {
    const list = document.getElementById('ver-list');
    const status = document.getElementById('ver-status');
    const diff = document.getElementById('ver-diff');
    if (diff) diff.hidden = true;
    if (!list || typeof WriterVersions === 'undefined') return;
    if (!fileId) {
      list.innerHTML = '<p class="wr-muted">Save the document before naming a version.</p>';
      return;
    }
    if (status) status.textContent = 'Loading versions…';
    try {
      const rows = await WriterVersions.list(fileId);
      if (status) {
        status.textContent = rows.length
          ? 'Restore keeps page setup and the live URL.'
          : 'No named versions yet.';
      }
      list.innerHTML = rows.map(/** Complete rows.map; run esc and WriterVersions.formatWhen. */ function (v) {
        return '<article class="ver-card" data-ver="' + esc(v.id) + '"><h3>' + esc(v.label || 'Version') +
          '</h3><div class="meta">' + esc(WriterVersions.formatWhen(v.created_at)) + '</div>' +
          '<button type="button" class="wr-link" data-ver-compare="' + esc(v.id) + '">Compare</button> ' +
          '<button type="button" class="wr-link wr-link-strong" data-ver-restore="' + esc(v.id) + '">Restore</button></article>';
      }).join('') || '<p class="wr-muted">No named versions yet.</p>';
      list.querySelectorAll('[data-ver-compare]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
        btn.addEventListener('click', /** Handle click for btn; run compareVersion and btn.getAttribute. */ function () { compareVersion(btn.getAttribute('data-ver-compare')); });
      });
      list.querySelectorAll('[data-ver-restore]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
        btn.addEventListener('click', /** Handle click for btn; run restoreNamedVersion and btn.getAttribute. */ function () { restoreNamedVersion(btn.getAttribute('data-ver-restore')); });
      });
    } catch (err) {
      if (status) status.textContent = err.message || 'Could not load versions';
      list.innerHTML = '';
    }
  }

  /** Open versions. */
  function openVersions() {
    const studio = document.getElementById('versions-studio');
    if (!studio) {
      setStatus('Versions unavailable');
      return;
    }
    studio.hidden = false;
    paintVersions();
  }

  /** Save named version. */
  async function saveNamedVersion() {
    if (!fileId || typeof WriterVersions === 'undefined') {
      setStatus('Save the document first');
      return;
    }
    const label = await MoreDialog.prompt('Version name', fileName || 'Named version');
    if (!label) return;
    await save();
    try {
      await WriterVersions.save(fileId, label);
      setStatus('Version saved');
      paintVersions();
    } catch (err) {
      setStatus(err.message || 'Could not save version');
    }
  }

  /** Compute compare version. */
  async function compareVersion(versionId) {
    if (!fileId || !doc || typeof WriterVersions === 'undefined') return;
    try {
      const payload = await WriterVersions.get(fileId, versionId);
      const named = versionRecord(payload);
      const rows = WriterVersions.diffDocs(doc, named && named.data ? named.data : named);
      const box = document.getElementById('ver-diff');
      const title = document.getElementById('ver-diff-title');
      const body = document.getElementById('ver-diff-body');
      if (title) title.textContent = 'Compare — ' + ((named && named.label) || 'Version');
      if (body) body.innerHTML = WriterVersions.diffHtml(rows);
      if (box) box.hidden = false;
    } catch (err) {
      setStatus(err.message || 'Could not compare');
    }
  }

  /** Restore named version. */
  async function restoreNamedVersion(versionId) {
    if (!fileId || !doc || typeof WriterVersions === 'undefined' || !WriterVersions.restoreOnto) return;
    try {
      const payload = await WriterVersions.get(fileId, versionId);
      const named = versionRecord(payload);
      doc = WriterVersions.restoreOnto(doc, named);
      if (doc.meta && doc.meta.title) fileName = doc.meta.title;
      if (editor && editor.replaceDocument) editor.replaceDocument(doc);
      else if (editor && editor.setDoc) editor.setDoc(doc);
      liveUrl = (doc.publish && doc.publish.url) || liveUrl;
      refreshChrome();
      scheduleSave();
      setStatus('Restored ' + ((named && named.label) || 'version'));
      paintVersions();
    } catch (err) {
      setStatus(err.message || 'Could not restore');
    }
  }

  /** Connect nav. */
  function wireNav() {
    document.getElementById('nav-outline') && document.getElementById('nav-outline').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('outline');
    });
    document.getElementById('view-outline') && document.getElementById('view-outline').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('outline');
    });
    document.getElementById('nav-comments') && document.getElementById('nav-comments').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('comments');
    });
    document.getElementById('nav-research') && document.getElementById('nav-research').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('research');
    });
    document.getElementById('nav-versions') && document.getElementById('nav-versions').addEventListener('click', /** Handle click for document.getElementById; run openVersions. */ function () {
      openVersions();
    });
    document.getElementById('ver-back') && document.getElementById('ver-back').addEventListener('click', /** Handle click for document.getElementById; run document.getElementById. */ function () {
      const studio = document.getElementById('versions-studio');
      if (studio) studio.hidden = true;
    });
    document.getElementById('ver-save') && document.getElementById('ver-save').addEventListener('click', /** Handle click for document.getElementById; run saveNamedVersion. */ function () {
      saveNamedVersion();
    });
    document.getElementById('nav-brand') && document.getElementById('nav-brand').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('brand');
    });
    document.getElementById('nav-assets') && document.getElementById('nav-assets').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('assets');
    });
    document.getElementById('btn-research') && document.getElementById('btn-research').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('research');
    });
    document.getElementById('design-brand') && document.getElementById('design-brand').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('brand');
    });
    const moreBtn = document.getElementById('nav-more');
    const moreMenu = document.getElementById('nav-more-menu');
    if (moreBtn && moreMenu) {
      moreBtn.addEventListener('click', /** Handle click for moreBtn; run e.stopPropagation and moreBtn.setAttribute. */ function (e) {
        e.stopPropagation();
        moreMenu.hidden = !moreMenu.hidden;
        moreMenu.style.top = moreBtn.offsetTop + 'px';
        moreBtn.setAttribute('aria-expanded', moreMenu.hidden ? 'false' : 'true');
        moreBtn.classList.toggle('on', !moreMenu.hidden);
      });
      moreMenu.addEventListener('click', /** Handle click for moreMenu; run e.stopPropagation and e.target.closest. */ function (e) {
        e.stopPropagation();
        if (e.target.closest('button, a')) {
          moreMenu.hidden = true;
          moreBtn.setAttribute('aria-expanded', 'false');
          moreBtn.classList.remove('on');
        }
      });
      document.addEventListener('click', /** Handle click for document; run moreBtn.setAttribute and moreBtn.classList.remove. */ function () {
        moreMenu.hidden = true;
        moreBtn.setAttribute('aria-expanded', 'false');
        moreBtn.classList.remove('on');
      });
    }
    const props = document.querySelector('.wr-props');
    const ask = document.getElementById('ai-ask');
    const askInput = document.getElementById('ai-ask-input');
    if (ask) {
      ask.addEventListener('submit', /** Handle submit for ask; run e.preventDefault and String. */ function (e) {
        e.preventDefault();
        const text = askInput ? String(askInput.value || '').trim() : '';
        if (!text) return;
        runIntel('ask', text);
      });
    }
    document.getElementById('ai-view-all') && document.getElementById('ai-view-all').addEventListener('click', /** Handle click for document.getElementById; run document.getElementById and grid.scrollIntoView. */ function () {
      const grid = document.getElementById('ai-tool-grid');
      if (grid) grid.scrollIntoView({ block: 'nearest' });
    });
    document.getElementById('ai-min') && document.getElementById('ai-min').addEventListener('click', /** Handle click for document.getElementById; run props.classList.toggle. */ function () {
      if (props) props.classList.toggle('wr-ai-min');
    });
    document.getElementById('ai-expand') && document.getElementById('ai-expand').addEventListener('click', /** Handle click for document.getElementById; run props.classList.toggle. */ function () {
      if (props) props.classList.toggle('wr-ai-wide');
    });
    document.getElementById('ai-close') && document.getElementById('ai-close').addEventListener('click', /** Handle click for document.getElementById; run props.classList.add and document.getElementById. */ function () {
      if (props) props.classList.add('wr-props-closed');
      const reopen = document.getElementById('ai-reopen');
      if (reopen) reopen.hidden = false;
    });
    document.getElementById('ai-reopen') && document.getElementById('ai-reopen').addEventListener('click', /** Handle click for document.getElementById; run openPropPane. */ function () {
      openPropPane('ai');
    });
    ['rail-translate', 'home-translate', 'btn-translate', 'stat-locale'].forEach(/** Apply document.getElementById and btn.addEventListener to this entry. */ function (id) {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', openTranslate);
    });
    const translateDialog = document.getElementById('translate-dialog');
    if (translateDialog) {
      translateDialog.addEventListener('close', /** Handle close for translateDialog; run runTranslate. */ function () {
        if (translateDialog.returnValue === 'ok') runTranslate();
      });
    }
    document.querySelectorAll('[data-intel]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run runIntel and btn.getAttribute. */ function () {
        runIntel(btn.getAttribute('data-intel'));
      });
    });
  }

  /** Compute intel source. Returns an object containing blockId, from, to, text, selected. */
  function intelSource() {
    const range = editor && editor.selectionRange ? editor.selectionRange() : null;
    const id = (range && range.blockId) || (editor && editor.getFocusId && editor.getFocusId()) || '';
    const block = id ? findContentBlock(id) : null;
    if (!block || block.text == null) return null;
    const text = String(block.text || '');
    const hasRange = !!(range && range.blockId === id && range.from != null && range.to != null && range.to > range.from);
    if (hasRange) {
      return {
        blockId: id,
        from: range.from,
        to: range.to,
        text: text.slice(range.from, range.to),
        selected: true,
      };
    }
    // Caret in a block → that block (not the whole document).
    return { blockId: id, from: 0, to: text.length, text: text, selected: false };
  }

  let writerTurns = [];

  /** Push ai message. */
  function pushAiMessage(role, text) {
    const thread = document.getElementById('ai-thread');
    const line = String(text || '').trim();
    if (thread && line) {
      thread.hidden = false;
      const div = document.createElement('div');
      div.className = 'wr-ai-msg wr-ai-msg-' + role;
      div.textContent = line;
      thread.appendChild(div);
      if (thread.scrollIntoView) thread.scrollIntoView({ block: 'nearest' });
    }
    const copy = document.getElementById('rail-intel-copy');
    if (copy && line && role !== 'user') copy.textContent = line;
    if (line) setStatus(line);
    if (line) openPropPane('ai');
  }

  /** Show ai note. */
  function showAiNote(text) {
    const copy = document.getElementById('rail-intel-copy');
    if (copy) copy.textContent = text || '';
    setStatus(text || '');
    if (text) openPropPane('ai');
  }

  /** Compute intel font names. Returns the value selected by the condition. */
  function intelFontNames() {
    return typeof WriterFonts !== 'undefined' && WriterFonts.names ? WriterFonts.names() : null;
  }

  /** Compute say intel. */
  function sayIntel(note) {
    writerTurns.push({ role: 'assistant', content: note });
    pushAiMessage('assistant', note);
  }

  /** Commit intel doc. */
  function commitIntelDoc() {
    if (editor && editor.replaceDocument) editor.replaceDocument(doc);
    else if (editor && editor.setDoc) editor.setDoc(doc);
    doc = (editor && editor.getDoc && editor.getDoc()) || doc;
    scheduleSave();
    refreshStats();
    syncTypeBar();
    syncMarks();
  }

  /** Apply assistant command. */
  async function applyAssistantCommand(cmd) {
    if (!cmd || !cmd.op || cmd.op === 'answer' || cmd.op === 'write') return false;
    const source = intelSource();
    const scopeIds = source && source.blockId ? [source.blockId] : null;
    if (cmd.op === 'page') {
      const count = editor && editor.stats ? editor.stats().pages : 1;
      if (cmd.action === 'add' && editor && editor.addPage) {
        editor.addPage();
        doc = (editor.getDoc && editor.getDoc()) || doc;
        scheduleSave();
        refreshStats();
        sayIntel('A page was added. The document now has ' + ((editor.stats && editor.stats().pages) || (count + 1)) + ' pages.');
        return true;
      }
      if (cmd.action === 'delete') {
        if (!editor || !editor.deletePage || count <= 1) {
          sayIntel('This document has one page, so the last page stays.');
          return true;
        }
        const idx = cmd.which === 'last' ? count - 1 : cmd.index;
        if (idx == null || idx < 0 || idx >= count) {
          sayIntel('There is no page ' + ((idx || 0) + 1) + '. This document has ' + count + ' pages.');
          return true;
        }
        const removed = await editor.deletePage(idx, { skipConfirm: true });
        doc = (editor.getDoc && editor.getDoc()) || doc;
        scheduleSave();
        refreshStats();
        const left = editor.stats ? editor.stats().pages : count - 1;
        sayIntel(removed
          ? 'Page ' + (idx + 1) + ' was deleted. ' + left + ' page' + (left === 1 ? '' : 's') + ' remain. Restore it from Trash if you want it back.'
          : 'The page was not deleted.');
        return true;
      }
      return false;
    }
    if (cmd.op === 'image') {
      pushAiMessage('status', 'Finding a photo…');
      const resolved = WriterIntel.resolveImage
        ? await WriterIntel.resolveImage(cmd)
        : null;
      if (!resolved || !resolved.src) {
        sayIntel('No matching photo was found. Try a shorter subject, or paste an image URL.');
        return true;
      }
      if (editor && editor.insertImage) {
        editor.insertImage(resolved.src, { alt: resolved.alt || cmd.alt || '' });
        doc = (editor.getDoc && editor.getDoc()) || doc;
        scheduleSave();
        refreshStats();
        sayIntel('Inserted a photo' + (resolved.alt ? ' of ' + resolved.alt : '') + '.');
        return true;
      }
      sayIntel('Image insert is not available in this view.');
      return true;
    }
    if (cmd.op === 'align') {
      doc = WriterIntel.applyAlign(doc, cmd.align, cmd.scope, scopeIds);
      commitIntelDoc();
      const word = cmd.align === 'justify' ? 'justified' : (cmd.align === 'center' ? 'centered' : cmd.align + '-aligned');
      const target = scopeIds
        ? (source && source.selected ? 'The selection is ' : 'This paragraph is ')
        : (cmd.scope === 'heading' ? 'The headings are ' : 'The text is ');
      sayIntel(target + word + '.');
      return true;
    }
    if (cmd.op === 'format') {
      let family = cmd.family;
      if (family && typeof WriterFonts !== 'undefined' && WriterFonts.names && WriterFonts.stack) {
        const hit = WriterFonts.names().find(/** Match name.to lower case to string.to lower case. */ function (name) { return name.toLowerCase() === String(family).toLowerCase(); });
        family = hit ? WriterFonts.stack(hit) : null;
      }
      if (!family && !cmd.size) {
        sayIntel('Say a font name, such as Tahoma, or a size such as 20.');
        return true;
      }
      doc = WriterIntel.applyFormat(doc, { family: family, size: cmd.size }, scopeIds);
      commitIntelDoc();
      const label = family && typeof WriterFonts !== 'undefined' && WriterFonts.labelOf
        ? WriterFonts.labelOf(family)
        : (family || '');
      const where = scopeIds
        ? (source && source.selected ? 'The selection' : 'This paragraph')
        : 'The page';
      sayIntel((label ? where + ' is set in ' + label : where + ' size is updated')
        + (cmd.size ? (label ? ', ' : ' to ') + cmd.size + ' pt' : '') + '.');
      return true;
    }
    if (cmd.op === 'mark') {
      const next = JSON.parse(JSON.stringify(doc || {}));
      (next.content || []).forEach(/** Update block.marks from the current entry. */ function (block) {
        if (!block || typeof block.text !== 'string' || !block.text) return;
        if (scopeIds && scopeIds.indexOf(block.id) < 0) return;
        const from = (source && source.selected && source.blockId === block.id) ? source.from : 0;
        const to = (source && source.selected && source.blockId === block.id) ? source.to : block.text.length;
        if (cmd.on === false && typeof WriterModel !== 'undefined' && WriterModel.removeMarkType) {
          block.marks = WriterModel.removeMarkType(block.marks || [], from, to, cmd.mark);
        } else if (typeof WriterModel !== 'undefined' && WriterModel.addMark) {
          block.marks = WriterModel.addMark(block.marks || [], from, to, cmd.mark);
        }
      });
      doc = next;
      commitIntelDoc();
      sayIntel(cmd.on === false ? ('The ' + cmd.mark + ' formatting was removed.') : ('The text is ' + cmd.mark + '.'));
      return true;
    }
    if (cmd.op === 'clear') {
      const layout = typeof WriterLayout !== 'undefined' && WriterLayout.paginate ? WriterLayout.paginate(doc) : null;
      const pages = (layout && layout.pages) || [];
      const page = pages[cmd.index];
      if (!page) {
        sayIntel('There is no page ' + (cmd.index + 1) + '. This document has ' + (pages.length || 1) + ' page' + (pages.length === 1 ? '' : 's') + '.');
        return true;
      }
      const ids = {};
      (page.blockIds || []).forEach(/** Update ids.id from the current entry. */ function (id) { ids[id] = true; });
      const next = JSON.parse(JSON.stringify(doc || {}));
      next.content = (next.content || []).filter(/** Reuse block and exclude ids. */ function (block) { return block && !ids[block.id]; });
      const hasBody = (next.content || []).some(/** Reuse block and exclude block.type against pageBreak and exclude block.type against sectionBreak. */ function (block) {
        return block && block.type !== 'pageBreak' && block.type !== 'sectionBreak';
      });
      if (!hasBody) next.content.push({ type: 'paragraph', text: '' });
      doc = next;
      commitIntelDoc();
      sayIntel('The text on page ' + (cmd.index + 1) + ' was removed.');
      return true;
    }
    return false;
  }

  /** Compute type onto page. */
  async function typeOntoPage(askText) {
    const source = intelSource();
    const reviseSel = source && String(source.text || '').trim()
      && (source.selected || (WriterIntel.isRevision && WriterIntel.isRevision(askText)));
    // Selection / focused paragraph: edit that text only — never wipe the whole page.
    if (reviseSel && WriterIntel.rewritePlan) {
      pushAiMessage('status', source.selected ? 'Editing the selection…' : 'Editing this paragraph…');
      const plan = await WriterIntel.rewritePlan(doc, {
        mode: 'rewrite',
        prompt: askText,
        text: source.text,
        blockId: source.blockId,
        from: source.from,
        to: source.to,
      });
      if (projectState && !await MoreDialog.confirm('Apply this proposed revision?\n\n' + String(plan.text || '').slice(0, 6000))) { sayIntel('The proposed revision was not applied.'); return; }
      doc = WriterIntel.applyPlan(doc, plan);
      commitIntelDoc();
      writerTurns.push({ role: 'assistant', content: plan.text || '' });
      pushAiMessage('assistant', 'Updated ' + (source.selected ? 'the selection' : 'the paragraph') + ': '
        + String(plan.text || '').slice(0, 240));
      return;
    }

    pushAiMessage('status', 'Writing on the page…');
    const plan = await WriterIntel.composePlan(doc, askText, writerTurns);
    const figures = (plan.blocks || []).filter(/** Reuse b and check b.type against figure and select b.src. */ function (b) { return b && b.type === 'figure' && b.src; });
    const textBlocks = (plan.blocks || []).filter(/** Reuse b and select b.text. */ function (b) { return b && b.text; });
    if (projectState && !await MoreDialog.confirm('Insert this proposed writing?\n\n' + textBlocks.map(/** Select b.text. */ b => b.text).join('\n\n').slice(0, 6000))) { sayIntel('The proposed writing was not inserted.'); return; }

    for (let i = 0; i < figures.length; i++) {
      const fig = figures[i];
      if (!editor || !editor.insertImage) continue;
      let src = fig.src;
      const alt = fig.alt || fig.caption || '';
      // Model often emits placeholders — swap for a library photo when we have a subject.
      if (WriterIntel.resolveImage && (!src || /placehold|via\.placeholder|example\.com/i.test(src) || alt)) {
        const resolved = await WriterIntel.resolveImage({
          src: /^(https?:|data:)/i.test(src) && !/placehold|via\.placeholder/i.test(src) ? src : null,
          query: alt || fig.caption || 'photograph',
          alt: alt,
        });
        if (resolved && resolved.src) src = resolved.src;
      }
      if (src) editor.insertImage(src, { alt: alt });
    }

    if (textBlocks.length && editor && editor.typeBlocks) {
      // Always insert — never replace the entire document from chat.
      const typed = await editor.typeBlocks(textBlocks, { replace: false });
      doc = (typed && typed.doc) || (editor.getDoc && editor.getDoc()) || doc;
    } else if (textBlocks.length) {
      doc = WriterIntel.applyPlan(doc, Object.assign({}, plan, { blocks: textBlocks }));
      if (editor && editor.replaceDocument) editor.replaceDocument(doc);
      else if (editor && editor.setDoc) editor.setDoc(doc);
    } else {
      doc = (editor && editor.getDoc && editor.getDoc()) || doc;
    }

    const written = textBlocks.map(/** Select b.text. */ function (b) { return b.text; }).join('\n\n');
    const note = figures.length
      ? ((written ? written.slice(0, 200) + ' · ' : '') + figures.length + ' image' + (figures.length === 1 ? '' : 's') + ' inserted')
      : written.slice(0, 280);
    writerTurns.push({ role: 'assistant', content: note || written });
    scheduleSave();
    refreshStats();
    pushAiMessage('assistant', note ? ('On the page: ' + note) : 'Nothing was written.');
  }

  let intelBusy = false;
  /** Compute run intel. */
  async function runIntel(id, askText) {
    if (intelBusy) {
      pushAiMessage('assistant', 'Still working on the last request.');
      return;
    }
    if (typeof WriterIntel === 'undefined') {
      showAiNote('AI is not loaded. Refresh the page.');
      return;
    }
    if (!doc) {
      showAiNote('The document is still opening.');
      return;
    }
    intelBusy = true;
    showAiNote('Working…');
    try {
      if (id === 'toc') {
        runCmd('toc');
        showAiNote('Table of contents inserted.');
        return;
      }
      if (id === 'ask') {
        const input = document.getElementById('ai-ask-input');
        if (input) input.value = '';
        pushAiMessage('user', askText);
        writerTurns.push({ role: 'user', content: askText });
        const names = intelFontNames();
        const direct = WriterIntel.commandRequest && WriterIntel.commandRequest(askText, names);
        if (direct) {
          await applyAssistantCommand(direct);
          return;
        }
        const writing = WriterIntel.continuesWriting
          ? WriterIntel.continuesWriting(askText, doc, writerTurns)
          : WriterIntel.isWriteRequest(askText);
        if (writing) {
          await typeOntoPage(askText);
          return;
        }
        const question = /^(what|why|how|when|who|where|which)\b/i.test(String(askText || '').trim());
        if (!question && WriterIntel.planFollowUp) {
          let planned = null;
          try {
            planned = await WriterIntel.planFollowUp(askText, writerTurns, {
              pages: editor && editor.stats ? editor.stats().pages : 1,
              names: names,
            });
          } catch (err) {
            planned = { op: 'answer', text: (err && err.message) || 'The assistant could not read that request.' };
          }
          if (planned && planned.op === 'write') {
            await typeOntoPage(askText);
            return;
          }
          if (planned && planned.op && planned.op !== 'answer') {
            const applied = await applyAssistantCommand(planned);
            if (applied) return;
          }
          sayIntel((planned && planned.text) || 'That request did not change the page.');
          return;
        }
        const context = WriterIntel.plainText(doc).slice(0, 6000);
        const answer = await WriterIntel.ask(
          'You help with the open document. Answer in plain sentences. Follow the latest request and do not ignore earlier ones. Do not invent facts that are not in the document. You cannot edit the document from this reply, so never say that text was justified, deleted, or restyled.',
          'Document:\n' + context + '\n\nRequest:\n' + askText,
          800,
          writerTurns
        );
        writerTurns.push({ role: 'assistant', content: answer });
        pushAiMessage('assistant', answer || 'No answer.');
        return;
      }
      let plan = null;
      if (id === 'clean') {
        plan = WriterIntel.consistencyPlan(doc);
      } else if (id === 'coach') {
        const text = WriterIntel.plainText(doc).slice(0, 8000);
        if (!text.trim()) throw new Error('The document is empty.');
        const tips = await WriterIntel.ask(
          'You are a writing coach. Give three short, specific tips about this document. Do not rewrite it. Do not invent facts.',
          text,
          600
        );
        showAiNote(tips || 'No tips.');
        return;
      } else if (id === 'rewrite' || id === 'shorten' || id === 'expand') {
        const source = intelSource();
        if (!source || !String(source.text || '').trim()) {
          throw new Error('Click a paragraph, or select the text to change.');
        }
        plan = await WriterIntel.rewritePlan(doc, {
          mode: id,
          text: source.text,
          blockId: source.blockId,
          from: source.from,
          to: source.to,
        });
      } else if (id === 'summarize') {
        plan = await WriterIntel.summarizePlan(doc);
      } else if (id === 'improve') {
        plan = await WriterIntel.improvePlan(doc);
      } else {
        showAiNote('That tool is not available.');
        return;
      }
      if (!plan) return;
      if (plan.kind === 'replaceTexts' && !(plan.fixes || []).length) {
        showAiNote(plan.summary || 'No changes.');
        return;
      }
      if (plan.kind === 'replaceRange' && !String(plan.text || '').trim()) {
        throw new Error('The model returned an empty rewrite.');
      }
      doc = WriterIntel.applyPlan(doc, plan);
      if (editor && editor.replaceDocument) editor.replaceDocument(doc);
      else if (editor && editor.setDoc) editor.setDoc(doc);
      scheduleSave();
      refreshStats();
      showAiNote((plan.title || 'Done') + (plan.summary ? '. ' + plan.summary : '.'));
    } catch (err) {
      const message = (err && err.message) || 'AI request failed';
      pushAiMessage('assistant', message);
      showAiNote(message);
    } finally {
      intelBusy = false;
    }
  }

  /** Compute fill translate locales. */
  function fillTranslateLocales() {
    const sel = document.getElementById('tr-locale');
    if (!sel || typeof WriterTranslate === 'undefined') return;
    const current = sel.value;
    sel.innerHTML = (WriterTranslate.LOCALES || []).map(/** Complete map; run esc. */ function (loc) {
      return '<option value="' + esc(loc.id) + '">' + esc(loc.label) + '</option>';
    }).join('');
    if (current && sel.querySelector('option[value="' + current + '"]')) sel.value = current;
  }

  /** Open translate. */
  function openTranslate() {
    if (!doc) {
      showAiNote('Open a document first.');
      return;
    }
    if (typeof WriterTranslate === 'undefined') {
      showAiNote('Translate is not loaded. Refresh the page.');
      return;
    }
    fillTranslateLocales();
    const sel = document.getElementById('tr-locale');
    const current = (doc.meta && doc.meta.locale) || 'en';
    if (sel) {
      const pick = (WriterTranslate.LOCALES || []).find(/** Exclude matching loc.id and current. */ function (loc) { return loc.id !== current; });
      sel.value = pick ? pick.id : current;
    }
    const dlg = document.getElementById('translate-dialog');
    if (!dlg) return;
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.hidden = false;
    }
  }

  let translateBusy = false;
  /** Compute run translate. Performs a network request and writes the HTTP response. */
  async function runTranslate() {
    if (translateBusy || !doc || typeof WriterTranslate === 'undefined') return;
    const sel = document.getElementById('tr-locale');
    const localeId = sel ? sel.value : '';
    const locale = (WriterTranslate.LOCALES || []).find(/** Match loc.id to locale id. */ function (loc) { return loc.id === localeId; });
    if (!locale) {
      showAiNote('Choose a language.');
      return;
    }
    const onlySelection = document.getElementById('tr-selection') && document.getElementById('tr-selection').checked;
    const source = onlySelection ? intelSource() : null;
    const opts = {};
    if (source && String(source.text || '').trim() && source.to > source.from) {
      opts.blockId = source.blockId;
      opts.from = source.from;
      opts.to = source.to;
    }
    const items = WriterTranslate.collect(doc, opts);
    if (!items.length) {
      showAiNote('There is no text to translate.');
      return;
    }
    translateBusy = true;
    showAiNote('Translating to ' + locale.label + '…');
    try {
      const token = localStorage.getItem('more_api_token') || TOKEN;
      const res = await fetch(API + '/writer/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        credentials: 'include',
        body: JSON.stringify({
          locale: locale.label,
          items: items.map(/** Build a result with id, text. */ function (it) { return { id: it.id, text: it.text }; }),
        }),
      });
      const data = await res.json().catch(/** Handle a rejected run translate operation. */ function () { return {}; });
      if (!res.ok) throw new Error(data.error || ('Translate failed (' + res.status + ')'));
      const merged = WriterTranslate.merge(items, data.items || []);
      const next = WriterTranslate.applyItems(doc, merged);
      if (!next.meta) next.meta = { title: fileName || 'Untitled document', locale: locale.id };
      next.meta.locale = locale.id;
      doc = next;
      if (editor && editor.replaceDocument) editor.replaceDocument(doc);
      else if (editor && editor.setDoc) editor.setDoc(doc);
      scheduleSave();
      refreshStats();
      showAiNote('Translated to ' + locale.label + '.');
    } catch (err) {
      showAiNote(err.message || 'Translate failed');
    } finally {
      translateBusy = false;
    }
  }

  /** Connect view. */
  function wireView() {
    let zoom = 0.75;
    /** Apply zoom. */
    function applyZoom(next) {
      const pct = Math.max(40, Math.min(160, Math.round(next * 100)));
      zoom = pct / 100;
      if (editor && editor.setZoom) zoom = editor.setZoom(zoom) || zoom;
      refreshStats();
    }
    /** Bind zoom. */
    function bindZoom(id, delta) {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', /** Handle click for btn; run applyZoom. */ function () { applyZoom(zoom + delta); });
    }
    bindZoom('zoom-in', 0.1);
    bindZoom('zoom-out', -0.1);
    bindZoom('canvas-zoom-in', 0.1);
    bindZoom('canvas-zoom-out', -0.1);
    document.getElementById('view-zoom-fit') && document.getElementById('view-zoom-fit').addEventListener('click', /** Handle click for document.getElementById; run applyZoom. */ function () {
      applyZoom(1);
    });
    document.getElementById('view-rulers') && document.getElementById('view-rulers').addEventListener('click', /** Handle click for document.getElementById; run document.body.classList.toggle and document.getElementById. */ function () {
      document.body.classList.toggle('wr-rulers-on');
      const btn = document.getElementById('view-rulers');
      if (btn) btn.setAttribute('aria-pressed', document.body.classList.contains('wr-rulers-on') ? 'true' : 'false');
    });
    document.getElementById('view-print-preview') && document.getElementById('view-print-preview').addEventListener('click', /** Handle click for document.getElementById; run document.body.classList.toggle and document.body.classList.contains. */ function () {
      document.body.classList.toggle('wr-print-preview');
      document.body.classList.toggle('writer-print-preview');
      const on = document.body.classList.contains('wr-print-preview');
      const bar = document.getElementById('print-preview-bar');
      if (bar) bar.hidden = !on;
      if (on && typeof WriterLayout !== 'undefined' && WriterLayout.applyPrintGeometry && doc) {
        WriterLayout.applyPrintGeometry(doc);
      }
    });
    document.getElementById('btn-exit-preview') && document.getElementById('btn-exit-preview').addEventListener('click', /** Handle click for document.getElementById; run document.body.classList.remove and document.getElementById. */ function () {
      document.body.classList.remove('wr-print-preview');
      document.body.classList.remove('writer-print-preview');
      const bar = document.getElementById('print-preview-bar');
      if (bar) bar.hidden = true;
    });
    document.getElementById('btn-print-now') && document.getElementById('btn-print-now').addEventListener('click', /** Handle click for document.getElementById; run WriterLayout.applyPrintGeometry and markKind. */ function () {
      if (typeof WriterLayout !== 'undefined' && WriterLayout.applyPrintGeometry && doc) {
        WriterLayout.applyPrintGeometry(doc);
      }
      markKind('print');
      window.print();
    });
  }

  // Failsafe: never leave splash forever
  setTimeout(/** Defer moreLoad.done and document.querySelector until this scheduled callback. */ function () {
    if (window.moreLoad && moreLoad.done) {
      try { moreLoad.done(); } catch (_) {}
    }
    const splash = document.querySelector('.sv-load, .loading-overlay, [data-load-overlay]');
    if (splash && splash.remove) splash.remove();
  }, 12000);

  wireUi();
  if (typeof WriterRibbonIcons !== 'undefined' && WriterRibbonIcons.apply) {
    try { WriterRibbonIcons.apply(); } catch (_) {}
  }
  openWriterDoc();
})();
