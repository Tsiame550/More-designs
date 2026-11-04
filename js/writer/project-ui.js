/* Progressive book workspace: one active tool, one independent manuscript item. */
const WriterProjectUI = (/** Initialize the project ui module in its private scope. */ () => {
  'use strict';
  const P = /** Compute p. Returns writer project. */ () => WriterProject;
  const esc = /** Escape text before inserting it into generated markup. Returns the transformed text. */ value => String(value == null ? '' : value).replace(/[&<>"']/g, /** Complete String.replace; select c. */ c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MODES = [['write', 'Manuscript'], ['plan', 'Plan'], ['bible', 'Story Bible'], ['research', 'Research'], ['progress', 'Progress'], ['revision', 'Revision'], ['compile', 'Compile']];
  const BEATS = {
    'Three act': ['Setup', 'Confrontation', 'Resolution'],
    'Four act': ['Setup', 'Response', 'Attack', 'Resolution'],
    "Hero’s journey": ['Ordinary world', 'Call to adventure', 'Threshold', 'Trials', 'Ordeal', 'Reward', 'Return'],
    'Save the cat': ['Opening image', 'Theme', 'Setup', 'Catalyst', 'Debate', 'Break into two', 'B story', 'Fun and games', 'Midpoint', 'Bad guys close in', 'All is lost', 'Dark night', 'Break into three', 'Finale', 'Final image'],
    'Seven point': ['Hook', 'Plot turn 1', 'Pinch 1', 'Midpoint', 'Pinch 2', 'Plot turn 2', 'Resolution'],
    Romance: ['Meet', 'Connection', 'Deepening', 'Separation', 'Reunion'],
  };
  const field = /** Compute field. */ (name, label, value = '', type = 'text') => '<label>' + esc(label) + '<input name="' + name + '" type="' + type + '" value="' + esc(value) + '"' + (type === 'number' ? ' min="0"' : '') + '></label>';
  const area = /** Compute area. */ (name, label, value = '') => '<label>' + esc(label) + '<textarea name="' + name + '" rows="4">' + esc(value) + '</textarea></label>';
  /** Mount host and api. Returns an object containing refresh, setMode, protectionChanged. */
  function mount(host, api) {
    let mode = 'write', busy = false, filter = '', bibleId = '', noteId = '', report = '', compare = '', selectedSnapshot = '';
    let outlineView = true, planView = 'outline', timelineEdit = '', timelineOrder = 'date';
    let planningFilter = {}, activeCollection = '', consistencyReport = null;
    let writingHits = [], writingState = { scope: 'scene', spelling: true, style: true, scanned: 0, limited: false }, pendingFocus = null;
    let splitRange = null;
    let commentRange = null;
    let recoveryPreview = '';
    let publishingReport = '';
    let protectionTimer;
    const sessionStart = Object.values(api.project().activity).reduce(/** Combine sum and n. */ (sum, n) => sum + n, 0);
    const collapsed = new Set();
    const panel = document.createElement('section'); panel.id = 'project-tool'; panel.className = 'project-tool project-table-view'; panel.hidden = true;
    document.querySelector('.wr-mid').insertBefore(panel, document.querySelector('.wr-status'));
    const bar = document.createElement('div'); bar.className = 'project-mode-bar';
    bar.innerHTML = '<nav aria-label="Book workspace">' + MODES.map(/** Complete MODES.map. */ ([id, title]) => '<button type="button" data-project-mode="' + id + '"' + (id === 'write' ? ' aria-current="page"' : '') + '>' + title + '</button>').join('') + '</nav><input id="project-search" type="search" placeholder="Search your book…" aria-label="Search manuscript, notes and story bible"><select id="project-search-type" aria-label="Search area"><option value="all">All areas</option><option value="manuscript">Manuscript</option><option value="bible">Story Bible</option><option value="notes">Research notes</option><option value="attachment">Files</option></select><button type="button" data-project-action="writing-tools">Writing tools</button><button type="button" data-project-action="help" aria-label="Book workspace help">?</button>';
    document.querySelector('.wr-top').after(bar);
    host.innerHTML = '<header><img src="/img/more-logo.svg?v=cube-1" class="project-brand" alt="More"><span class="book-eyebrow">BOOK WORKSPACE</span><h2 id="project-title"></h2><p>Your words. Your book.</p></header>' +
      '<div class="project-actions"><button type="button" data-project-action="projects">Projects</button><button type="button" data-project-action="settings">Book settings</button></div>' +
      '<div class="project-tree-tools"><select id="project-add" aria-label="Add manuscript item"><option value="">＋ Add to book</option><option value="part">Part</option><option value="chapter">Chapter</option><option value="scene">Scene</option><optgroup label="Front matter"><option value="front|Title page">Title page</option><option value="front|Copyright">Copyright</option><option value="front|Contents">Table of contents</option><option value="front|Dedication">Dedication</option><option value="front|Preface">Preface</option></optgroup><optgroup label="Back matter"><option value="back|Acknowledgments">Acknowledgments</option><option value="back|About the author">About the author</option><option value="back|Appendix">Appendix</option></optgroup></select><button type="button" data-project-action="collapse" aria-label="Collapse or expand all branches">⇅</button></div>' +
      '<div class="project-protection-tools"><button type="button" data-project-action="protection">Protection</button><button type="button" data-project-action="undo-structure" title="Undo manuscript structure">Undo structure</button><button type="button" data-project-action="redo-structure" title="Redo manuscript structure">Redo</button></div><div id="project-protection-notice" class="project-protection-notice" role="status" hidden></div><input id="project-filter" type="search" placeholder="Filter title, status, label or POV" aria-label="Filter manuscript tree"><select id="project-collection" aria-label="Saved manuscript view"><option value="">All manuscript items</option></select><div id="project-tree" class="project-tree" role="tree" aria-label="Manuscript structure"></div><div class="project-inspect" id="project-inspect"></div>' +
      '<footer class="book-progress"><span id="project-word-total"></span><progress id="project-word-progress" max="100" value="0" aria-label="Book word target"></progress><small>Saved on this device. Export a project backup to move it.</small></footer>';
    const crumb = document.createElement('div'); crumb.className = 'project-breadcrumb'; crumb.id = 'project-breadcrumb'; bar.after(crumb);
    /** Compute act. */
    async function act(task) {
      if (busy) return; busy = true; host.setAttribute('aria-busy', 'true');
      const manuscript = document.getElementById('writer-app');
      host.inert = true; panel.inert = true; bar.inert = true; if (manuscript) manuscript.inert = true;
      try { await task(); await refresh(true); }
      catch (error) { pendingFocus = null; await MoreDialog.alert(error.message || 'The operation could not be completed. Your saved project has been kept.'); }
      finally { busy = false; host.removeAttribute('aria-busy'); host.inert = false; panel.inert = false; bar.inert = false; if (manuscript) manuscript.inert = false; if (pendingFocus) { const hit = pendingFocus; pendingFocus = null; requestAnimationFrame(/** Defer api.locate.catch and api.locate until this scheduled callback. */ () => api.locate(hit).catch(/** Handle a rejected act operation; run MoreDialog.alert. */ error => MoreDialog.alert(error.message))); } }
    }
    /** Compute change. */
    async function change(mutate) { await api.update(mutate); }
    /** Compute current. Returns the result of api.project.nodes.find. */
    function current() { return api.project().nodes.find(/** Match n.id to api.active id. */ n => n.id === api.activeId()); }
    /** Compute headline. */
    function headline(title, subtitle) { return '<header class="project-page-head"><span class="book-eyebrow">' + esc(api.project().title) + '</span><h1>' + title + '</h1><p>' + subtitle + '</p></header>'; }
    /** Compute scene options. */
    function sceneOptions(ids = []) { const p = api.project(), ordered = P().ordered(p), missing = ids.filter(/** Exclude p.nodes.some. */ id => !p.nodes.some(/** Match n.id to id. */ n => n.id === id)); return ordered.map(/** Complete ordered.map; run esc. */ n => '<option value="' + esc(n.id) + '"' + (ids.includes(n.id) ? ' selected' : '') + '>' + esc(n.title) + '</option>').join('') + missing.map(/** Complete missing.map; run esc and flatMap.find. */ id => '<option value="' + esc(id) + '" selected>Deleted or missing item · ' + esc((p.trash || []).flatMap(/** Complete flatMap; select t.nodes. */ t => t.nodes).find(/** Match n.id to id. */ n => n.id === id)?.title || id) + '</option>').join(''); }
    /** Compute inspector. */
    function inspector(item) {
      if (!item) return '';
      const statuses = [...new Set(P().STATUS.concat(api.project().customStatuses || []))];
      return '<details><summary>Item details</summary><form data-project-form="node"><label>Status<select name="status">' + statuses.map(/** Complete statuses.map; run esc. */ s => '<option' + (s === item.status ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select></label>' +
        field('label', 'Label / tag', item.label) + field('target', 'Word target', item.target || 0, 'number') + field('pov', 'Point of view', item.pov) + field('date', 'Story date', item.date) +
        area('synopsis', 'Synopsis', item.synopsis) + '<label class="project-check"><input type="checkbox" name="include"' + (item.include ? ' checked' : '') + '>Include in compile</label><button class="book-primary">Save item details</button></form>' +
        '<div class="project-item-tools"><button type="button" data-project-action="rename">Rename</button><button type="button" data-project-action="duplicate">Duplicate</button><button type="button" data-project-action="move">Move…</button><button type="button" data-project-action="up">Move up</button><button type="button" data-project-action="down">Move down</button><button type="button" data-project-action="cut">Mark as Cut</button><button type="button" data-project-action="delete">Move to deleted items</button>' + (item.kind === 'scene' ? '<button type="button" data-project-action="split">Split at cursor</button><button type="button" data-project-action="merge">Merge next scene</button>' : '') + '</div></details>' +
        '<details><summary>Linked references</summary>' + api.project().bible.filter(/** Check membership in. */ e => (e.sceneIds || []).includes(item.id)).map(/** Complete api.project.bible.filter.map; run esc. */ e => '<button type="button" class="project-record" data-project-bible="' + esc(e.id) + '">' + esc(e.name) + '</button>').join('') + api.project().notes.filter(/** Check membership in. */ e => (e.sceneIds || []).includes(item.id)).map(/** Complete api.project.notes.filter.map; run esc. */ e => '<button type="button" class="project-record" data-project-note="' + esc(e.id) + '">' + esc(e.title) + '</button>').join('') + '</details>';
    }
    /** Refresh input. */
    async function refresh(force = false) {
      const project = api.project(), item = current(); if (!project) return;
      host.querySelector('#project-title').textContent = project.title;
      const tree = P().ordered(project), counts = { part: 0, chapter: 0, scene: 0 };
      const totals = new Map(project.nodes.map(/** Build a result tuple. */ n => [n.id, n.words || 0]));
      for (const n of tree.slice().reverse()) if (n.parentId && totals.has(n.parentId)) totals.set(n.parentId, totals.get(n.parentId) + totals.get(n.id));
      const chapterNumbers = new Map(); let number = 0;
      tree.forEach(/** Update number from tree. */ n => { if (n.kind === 'chapter') chapterNumbers.set(n.id, ++number); });
      const criteria = { ...planningFilter, query: filter || planningFilter.query || '' }, hasFilter = Object.entries(criteria).some(/** Reuse value and exclude. */ ([key,value]) => value && !(key === 'include' && value === 'all'));
      const included = WriterPlanning.included(project), matched = tree.filter(/** Check whether. */ n => WriterPlanning.matches(n, criteria, included)), visibleIds = new Set(matched.map(/** Select n.id. */ n => n.id));
      if (hasFilter) for (const n of matched) { let parent = n.parentId; while (parent) { visibleIds.add(parent); parent = project.nodes.find(/** Match row.id to parent. */ row => row.id === parent)?.parentId; } }
      const visible = tree.filter(/** Report success. */ n => {
        if (!visibleIds.has(n.id)) return false;
        let parent = n.parentId;
        while (parent) { if (collapsed.has(parent) && !hasFilter) return false; parent = project.nodes.find(/** Match row.id to parent. */ row => row.id === parent)?.parentId; }
        return true;
      });
      host.querySelector('#project-collection').innerHTML = '<option value="">All manuscript items</option>' + (project.collections || []).map(/** Complete map; run esc. */ c => '<option value="' + esc(c.id) + '"' + (c.id === activeCollection ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
      if (host.querySelector('#project-filter') !== document.activeElement) host.querySelector('#project-filter').value = criteria.query;
      tree.forEach(/** Update counts from tree. */ n => { counts[n.kind] = (counts[n.kind] || 0) + 1; });
      host.querySelector('#project-tree').innerHTML = visible.map(/** Complete visible.map; run project.nodes.some and api.activeId. */ n => {
        const children = project.nodes.some(/** Match row.parent id to n.id. */ row => row.parentId === n.id);
        const count = totals.get(n.id) || 0;
        const chapterLabel = n.title.replace(/^Chapter\s+\d+\s*[:—-]?\s*/i, '').trim();
        const title = n.kind === 'chapter' ? chapterLabel ? chapterNumbers.get(n.id) + ' · ' + chapterLabel : 'Chapter ' + chapterNumbers.get(n.id) : n.title;
        return '<div class="project-tree-row' + (n.id === api.activeId() ? ' is-active' : '') + '" role="treeitem" aria-level="' + (n.depth + 1) + '" aria-selected="' + (n.id === api.activeId()) + '" draggable="true" data-project-node="' + esc(n.id) + '" style="padding-left:' + Math.min(120, n.depth * 14) + 'px">' +
          '<button type="button" data-project-collapse="' + esc(n.id) + '" aria-label="' + (collapsed.has(n.id) ? 'Expand ' : 'Collapse ') + esc(n.title) + '"' + (!children ? ' disabled' : '') + '>' + (children ? collapsed.has(n.id) ? '›' : '⌄' : '·') + '</button><button type="button" data-project-select="' + esc(n.id) + '"><span>' + esc(title || 'Chapter ' + chapterNumbers.get(n.id)) + '</span><small>' + esc(n.kind) + ' · ' + esc(n.status) + ' · ' + count.toLocaleString() + ' words' + (n.include && n.status !== 'Cut' ? '' : ' · excluded') + '</small></button><span class="project-status-dot" title="' + esc(n.status) + '" data-status="' + esc(n.status) + '"></span></div>';
      }).join('') || '<p class="book-empty">No matching manuscript items.</p>';
      const total = project.nodes.reduce(/** Accumulate the next refresh result. */ (sum, n) => sum + (n.words || 0), 0);
      host.querySelector('#project-word-total').textContent = total.toLocaleString() + ' / ' + Number(project.target || 0).toLocaleString() + ' words';
      host.querySelector('#project-word-progress').value = project.target ? Math.min(100, total / project.target * 100) : 0;
      const path = []; let node = item;
      while (node) { path.unshift(node); node = project.nodes.find(/** Match n.id to node.parent id. */ n => n.id === node.parentId); }
      crumb.innerHTML = '<span>' + esc(project.title) + '</span>' + path.map(/** Complete path.map; run esc. */ n => '<span aria-hidden="true">›</span><button type="button" data-project-select="' + esc(n.id) + '">' + esc(n.title) + '</button>').join('') + '<span class="project-local-badge">On this device</span>';
      if (!host.querySelector('#project-inspect').contains(document.activeElement)) host.querySelector('#project-inspect').innerHTML = inspector(item);
      host.querySelector('[data-project-action=undo-structure]').disabled = !(project.historyUndo || []).length;
      host.querySelector('[data-project-action=redo-structure]').disabled = !(project.historyRedo || []).length;
      if (force) { await refreshProtectionSummary(); if (mode !== 'write') await renderView(); }
    }
    /** Compute recovery items. Returns the result of drafts.map.concat.sort. */
    async function recoveryItems() {
      const id = api.project().id;
      const [drafts, snapshots] = await Promise.all([P().all('drafts', id), P().all('snapshots', id)]);
      return drafts.map(/** Build a result with source. */ d => ({ ...d, source: 'drafts' })).concat(snapshots.filter(/** Check d.kind against recovery and exclude d.recovered at. */ d => d.kind === 'recovery' && !d.recoveredAt).map(/** Build a result with source. */ d => ({ ...d, source: 'snapshots' }))).sort(/** Compare b.at with a.at. */ (a, b) => b.at - a.at);
    }
    /** Refresh protection summary. */
    async function refreshProtectionSummary() {
      const records = await recoveryItems(), backup = api.protection() && await api.protection().status(), error = api.saveError();
      const notice = host.querySelector('#project-protection-notice');
      notice.hidden = !records.length && !error && !backup?.error;
      notice.innerHTML = '<span>' + esc(error ? 'Writing needs save recovery.' : records.length ? records.length + ' draft(s) available for recovery.' : backup?.error || '') + '</span><button type="button" data-project-action="protection">Review protection</button>';
    }
    /** Compute protection changed. */
    function protectionChanged() {
      clearTimeout(protectionTimer);
      protectionTimer = setTimeout(/** Defer refreshProtectionSummary and panel.contains until this scheduled callback. */ async () => {
        try { await refreshProtectionSummary(); if (!busy && mode === 'protection' && !panel.contains(document.activeElement)) await renderView(); } catch (_) { /* Normal save errors remain visible in the save indicator. */ }
      }, 150);
    }
    /** Compute protection view. */
    async function protectionView() {
      const p = api.project(), backup = api.protection() ? await api.protection().status() : { supported: false }, recoveries = await recoveryItems();
      const undo = p.historyUndo?.length ? await P().get('operations', p.historyUndo.at(-1)) : null;
      const redo = p.historyRedo?.length ? await P().get('operations', p.historyRedo.at(-1)) : null;
      const reviewed = (await P().all('snapshots', p.id)).filter(/** Select s.recovered at. */ s => s.recoveredAt).sort(/** Compare b.at with a.at. */ (a, b) => b.at - a.at);
      const recoveryRows = recoveries.map(/** Complete recoveries.map; run esc and toLocaleString. */ d => '<article class="project-protection-row"><div><strong>' + esc(d.label || 'Interrupted draft') + '</strong><small>' + esc(new Date(d.at).toLocaleString()) + ' · ' + P().words(d.doc).toLocaleString() + ' words · ' + (d.source === 'drafts' ? 'Interrupted save' : 'Retained draft') + '</small></div><div><button type="button" data-project-recovery-preview="' + d.source + '|' + esc(d.id) + '">Preview</button><button type="button" data-project-recover="' + d.source + '|' + esc(d.id) + '">Recover as new scene</button><button type="button" data-project-dismiss="' + d.source + '|' + esc(d.id) + '">Dismiss</button></div></article>').join('');
      return headline('Manuscript protection', 'Back up your book outside this browser, recover writing and safely reverse structural changes.') +
        (api.saveError() ? '<div class="project-save-error" role="alert"><strong>Some writing has not reached the main save.</strong><p>' + esc(api.saveError()) + '</p><button type="button" data-project-action="retry-save">Retry save</button></div>' : '') +
        '<section class="project-protection-section"><div class="project-section-heading"><h2>Automatic folder backups</h2><span class="project-backup-state">' + (backup.enabled ? backup.error || backup.permission !== 'granted' ? 'Needs attention' : 'Connected' : 'Not connected') + '</span></div><p class="project-hint">Choose a folder on your computer or a mounted drive. While this book is open, changed projects are backed up automatically. Each ZIP includes manuscript, deleted items, research, files, snapshots and pending drafts.</p>' +
        (backup.directory ? '<p class="project-backup-detail"><strong>' + esc(backup.directory.name) + '</strong><span>Last completed backup: ' + (backup.lastBackupAt ? esc(new Date(backup.lastBackupAt).toLocaleString()) : 'Not yet completed') + '</span></p>' : '') +
        (backup.error ? '<p class="project-save-error" role="alert">' + esc(backup.error) + '</p>' : '') +
        '<div class="project-view-toolbar">' + (backup.supported ? '<button type="button" data-project-action="backup-folder">' + (backup.directory ? 'Change backup folder' : 'Choose backup folder') + '</button>' : '<p class="project-hint">Automatic folder access is available in desktop Chrome and Edge on HTTPS or localhost. Use project ZIP downloads in this browser.</p>') +
        (backup.directory ? '<button type="button" data-project-action="backup-reconnect">Reconnect folder</button>' + (backup.enabled ? '<button type="button" data-project-action="backup-now">Back up now</button><button type="button" data-project-action="backup-disable">Pause backups</button>' : '') : '') + '<button type="button" data-project-action="backup">Download project ZIP</button></div>' +
        formCard('backup-settings', '<label>Backup interval<select name="intervalMinutes">' + [1, 5, 15, 30, 60].map(/** Complete map. */ n => '<option value="' + n + '"' + (n === (backup.intervalMinutes || 5) ? ' selected' : '') + '>' + n + ' minutes</option>').join('') + '</select></label><label>Backups to keep<select name="retention">' + [3, 10, 20, 30].map(/** Complete map. */ n => '<option' + (n === (backup.retention || 10) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>') +
        '<p class="project-hint">Backups run only while this book is open and folder access is granted. Clearing browser data removes local projects and the folder connection; completed files in your chosen folder remain. Restore a ZIP through Compile → Restore a project archive.</p></section>' +
        '<section class="project-protection-section"><h2>Recover interrupted writing</h2><p class="project-hint">Review drafts from interrupted or conflicting saves. Recovery creates a separate scene and keeps the accepted manuscript unchanged. A draft from another open tab may still be saving.</p>' + (recoveryRows || '<p class="project-hint">No interrupted drafts need attention.</p>') + recoveryPreview + (reviewed.length ? '<details class="project-reviewed-drafts"><summary>Reviewed drafts (' + reviewed.length + ')</summary>' + reviewed.map(/** Complete reviewed.map; run esc and toLocaleString. */ d => '<article class="project-protection-row"><div><strong>' + esc(d.label) + '</strong><small>' + esc(new Date(d.at).toLocaleString()) + '</small></div><div><button type="button" data-project-recovery-preview="snapshots|' + esc(d.id) + '">Preview</button><button type="button" data-project-recover="snapshots|' + esc(d.id) + '">Recover another copy</button></div></article>').join('') + '</details>' : '') + '</section>' +
        '<section class="project-protection-section"><h2>Deleted manuscript items</h2><p class="project-hint">Deleted branches keep their text and child items. Restore them here. Mark as Cut instead if you want a branch to stay in the outline but outside the export.</p>' + (p.trash || []).map(/** Complete map; run esc and toLocaleString. */ t => '<article class="project-protection-row"><div><strong>' + esc(t.label) + '</strong><small>' + t.nodes.length + ' item(s) · ' + esc(new Date(t.at).toLocaleString()) + '</small></div><button type="button" data-project-undelete="' + esc(t.id) + '">Restore branch</button></article>').join('') + (!(p.trash || []).length ? '<p class="project-hint">No deleted manuscript items.</p>' : '') + '</section>' +
        '<section class="project-protection-section"><h2>Structural undo & redo</h2><p class="project-hint">The last 30 structure operations are kept on this device across reloads. Undo for a split or merge stops if the affected text has newer edits. Text undo remains separate in the editor.</p><div class="project-view-toolbar"><button type="button" data-project-action="undo-structure"' + (!undo ? ' disabled' : '') + '>Undo' + (undo ? ': ' + esc(undo.label) : '') + '</button><button type="button" data-project-action="redo-structure"' + (!redo ? ' disabled' : '') + '>Redo' + (redo ? ': ' + esc(redo.label) : '') + '</button></div></section>';
    }
    /** Set mode. */
    function setMode(next) {
      mode = next; document.body.dataset.projectView = next;
      panel.hidden = next === 'write';
      bar.querySelectorAll('[data-project-mode]').forEach(/** Apply b.setAttribute and b.removeAttribute to this entry. */ b => { if (b.dataset.projectMode === next) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      if (next !== 'write') act(/** Complete act. */ async function () {});
    }
    /** Compute form card. */
    function formCard(id, contents) { return '<form class="project-form-card" data-project-form="' + id + '">' + contents + '<button class="book-primary">Save</button></form>'; }
    /** Compute compile options. Returns an object. */
    function compileOptions(form) {
      const values = new FormData(form), options = Object.fromEntries(values);
      options.pageNumbers = values.has('pageNumbers'); options.runningHeader = values.has('runningHeader');
      return { ...options, ...WriterPublishing.settings(options) };
    }
    /** Compute production fields. */
    function productionFields(p) {
      const c = { ...WriterPublishing.DEFAULTS, preset: 'paperback', format: 'pdf', ...(p.compileSettings || {}) };
      const number = /** Compute number. Returns the transformed text. */ (key, label) => field(key, label, c[key], 'number').replace('type="number"', 'type="number" step="0.1"');
      return '<label>Destination<select name="preset"><option value="paperback"' + (c.preset !== 'submission' ? ' selected' : '') + '>Print book interior</option><option value="submission"' + (c.preset === 'submission' ? ' selected' : '') + '>Agent submission · Letter, 12 pt, double-spaced</option></select></label><label>Format<select name="format">' + [['pdf','PDF'],['docx','DOCX'],['epub','EPUB 3'],['epub2','EPUB 2'],['text','Plain text'],['markdown','Markdown'],['rtf','RTF']].map(/** Complete map. */ ([value, label]) => '<option value="' + value + '"' + (c.format === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label>' +
        '<label>Book size<select name="trim">' + [['6x9','6 × 9 in'],['5.5x8.5','5.5 × 8.5 in'],['5x8','5 × 8 in'],['a5','A5'],['a4','A4'],['letter','US Letter'],['custom','Custom size']].map(/** Complete map. */ ([value,label]) => '<option value="' + value + '"' + (c.trim === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label>' +
        '<p class="project-hint">Liberation Serif is bundled and embedded in PDF and EPUB. In book interiors, opening pages use Roman numerals; the main text starts at 1. Title, copyright and cover pages have no printed number. Submission uses continuous Arabic numbering.</p>' +
        '<details><summary>Page layout & typography</summary><div class="project-print-fields">' + number('widthMm','Custom width · mm') + number('heightMm','Custom height · mm') + number('insideMm','Inside margin · mm') + number('outsideMm','Outside margin · mm') + number('gutterMm','Extra binding gutter · mm') + number('topMm','Top margin · mm') + number('bottomMm','Bottom margin · mm') + number('fontSize','Body text · pt') + number('lineHeight','Line spacing') + number('indentMm','First-line indent · mm') + '</div><label class="project-check"><input type="checkbox" name="pageNumbers"' + (c.pageNumbers ? ' checked' : '') + '>Page numbers</label><label class="project-check"><input type="checkbox" name="runningHeader"' + (c.runningHeader ? ' checked' : '') + '>Author and book title in running headers</label><p class="project-hint">Inside margins switch sides on facing pages. Custom dimensions apply only to Custom size. Submission fixes its page size and typography. EPUB adapts to the reader’s screen.</p></details>';
    }
    /** Filter values. Returns an object containing query, kind, status, label, pov, include. */
    function filterValues(form) {
      const values = new FormData(form); return { query: String(values.get('query') || '').trim(), kind: String(values.get('kind') || ''), status: String(values.get('status') || ''), label: String(values.get('label') || '').trim(), pov: String(values.get('pov') || '').trim(), include: String(values.get('include') || 'all'), unwritten: values.has('unwritten') };
    }
    /** Save bible. */
    async function saveBible(values, patch = {}) {
      const previous = api.project().bible.find(/** Match e.id to bible id. */ e => e.id === bibleId) || {};
      const entry = { ...P().clone(previous), id: bibleId || P().uid('entry'), name: String(values.get('name') || '').trim(), type: String(values.get('type') || 'Character'), description: values.get('description'), fields: { ...(previous.fields || {}) }, sceneIds: values.getAll('sceneIds'), ...patch };
      if (!entry.name) throw Error('Give this story bible entry a name.');
      for (const [key, value] of values) if (key.startsWith('field-')) entry.fields[key.slice(6)] = value;
      if (typeof patch.image === 'string') { delete entry.image; if (patch.image) { await api.referenceImage(entry, patch.image); bibleId = entry.id; return; } entry.imageAttachmentId = ''; }
      await change(/** Complete change; reuse next. */ next => { next.bible = next.bible.filter(/** Exclude matching e.id and entry.id. */ e => e.id !== entry.id).concat(entry); return next; }); bibleId = entry.id;
    }
    /** Compute scan writing. */
    async function scanWriting() {
      await api.flush(); const p = api.project(), included = WriterPlanning.included(p); writingHits = []; writingState.scanned = 0; writingState.limited = false;
      const nodes = writingState.scope === 'scene' ? p.nodes.filter(/** Match n.id to api.active id. */ n => n.id === api.activeId()) : P().ordered(p).filter(/** Check membership in included. */ n => included.has(n.id));
      for (const node of nodes) {
        if (writingHits.length >= 200) { writingState.limited = true; break; }
        const scene = await P().get('scenes', node.id); if (!scene) continue;
        const result = await WriterWriting.scan(scene.doc, p, { spelling: writingState.spelling, style: writingState.style, limit: 200 - writingHits.length }); writingState.scanned++;
        writingHits.push(...result.hits.map(/** Build a result with sceneId, sceneTitle. */ hit => ({ ...hit, sceneId: node.id, sceneTitle: node.title }))); writingState.limited ||= result.limited;
      }
    }
    /** Compute writing report. */
    function writingReport() {
      return '<section class="author-writing-report"><h2>Writing & proofreading</h2><p class="project-hint">Local checks flag possible issues in prose blocks; they do not determine authorial intent. English-specific checks use a US vocabulary. Code and link spans are skipped.</p><div class="project-view-toolbar"><label>Scope<select id="author-scan-scope"><option value="scene"' + (writingState.scope === 'scene' ? ' selected' : '') + '>Current item</option><option value="book"' + (writingState.scope === 'book' ? ' selected' : '') + '>Included manuscript</option></select></label><label class="project-check"><input id="author-scan-spelling" type="checkbox"' + (writingState.spelling ? ' checked' : '') + '>English spelling</label><label class="project-check"><input id="author-scan-style" type="checkbox"' + (writingState.style ? ' checked' : '') + '>Style suggestions</label><button type="button" data-project-action="writing-report">Run writing checks</button><button type="button" data-project-action="punctuation-preview">Preview smart punctuation</button><button type="button" data-project-action="writing-tools">Dictionary & writing controls</button></div>' +
        (writingState.scanned ? '<p class="project-hint">Checked ' + writingState.scanned + ' item(s). ' + writingHits.length + ' suggestions shown.' + (writingState.limited ? ' The 200-suggestion limit was reached; fix or ignore issues and rerun.' : '') + '</p>' : '') +
        writingHits.map(/** Complete writingHits.map; run esc. */ (hit,index) => '<article class="author-review-row"><div><small>' + esc(hit.rule) + ' · ' + esc(hit.sceneTitle) + '</small><strong>' + esc(hit.message) + '</strong><p>' + esc(hit.context) + '</p></div><div class="author-review-actions"><button type="button" data-author-go="' + index + '">Go to passage</button>' + (hit.replacement != null || hit.word ? '<label>Correction<input data-author-replacement="' + index + '" value="' + esc(hit.replacement ?? hit.suggestions?.[0] ?? hit.text) + '" maxlength="500"></label>' + (hit.suggestions?.length ? '<small>Suggestions: ' + hit.suggestions.map(esc).join(', ') + '</small>' : '') + '<button type="button" data-author-fix="' + index + '">Apply correction</button>' : '') + (hit.word ? '<button type="button" data-author-dictionary="' + index + '">Add “' + esc(hit.word) + '” to dictionary</button>' : '') + '<button type="button" data-author-ignore="' + index + '">Ignore for this report</button></div></article>').join('') + '</section>';
    }
    /** Compute consistency view. */
    function consistencyView() {
      const p = api.project();
      return '<section><h2>Reference consistency</h2><p class="project-hint">Checks names, aliases, scene links, relationships, POV references and timeline metadata. Mention matches can be ambiguous. These checks do not verify plot facts or rewrite prose.</p><button type="button" data-project-action="run-consistency">Run consistency checks</button>' +
        (consistencyReport ? '<p class="project-hint">' + consistencyReport.issues.length + ' possible issues · ' + consistencyReport.scanned + ' manuscript item(s) checked.' + (consistencyReport.limited ? ' Results or reference names were capped at 200.' : '') + (consistencyReport.revision !== p.revision ? ' References changed; rerun for current results.' : '') + '</p>' + consistencyReport.issues.map(/** Complete consistencyReport.issues.map; run esc. */ (issue,index) => '<article class="author-consistency-row"><p>' + esc(issue.message) + '</p><div>' + (issue.entryId ? '<button type="button" data-project-bible="' + esc(issue.entryId) + '">Open reference</button>' : '') + (issue.sceneId ? '<button type="button" data-project-select="' + esc(issue.sceneId) + '">Open item</button>' : '') + (issue.kind === 'appearance' ? '<button type="button" data-author-link-appearance="' + index + '">Link appearance</button>' : '') + '</div></article>').join('') : '') + '</section>';
    }
    /** Render view. */
    async function renderView() {
      const p = api.project();
      panel.classList.toggle('project-table-view', outlineView);
      if (mode === 'protection') { panel.innerHTML = await protectionView(); }
      else if (mode === 'plan') {
        const beats = BEATS[p.structureTemplate] || [], included = WriterPlanning.included(p), rows = P().ordered(p).filter(/** Check whether. */ n => WriterPlanning.matches(n, planningFilter, included));
        panel.innerHTML = headline('Plan the book', 'Review structure, reference links and story chronology without changing the prose.') +
          '<div class="project-view-toolbar"><label>Structure overlay<select id="project-beats"><option value="">No overlay</option>' + Object.keys(BEATS).map(/** Complete Object.keys.map; run esc. */ name => '<option' + (name === p.structureTemplate ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select></label>' + [['outline','Outline'],['cards','Board'],['timeline','Timeline'],['consistency','Consistency']].map(/** Complete map. */ ([action,title]) => '<button type="button" data-project-action="' + action + '" aria-pressed="' + (planView === (action === 'cards' ? 'board' : action)) + '">' + title + '</button>').join('') + '</div>' + WriterAuthorUI.filters(p, planningFilter, activeCollection) +
          (planView === 'timeline' ? WriterAuthorUI.timeline(p, planningFilter, timelineOrder, timelineEdit) : planView === 'consistency' ? consistencyView() :
          (beats.length ? '<div class="project-beats">' + beats.map(/** Complete beats.map; run esc. */ beat => '<span><strong>' + esc(beat) + '</strong> ' + p.nodes.filter(/** Match n.beat to beat. */ n => n.beat === beat).length + '</span>').join('') + '</div>' : '') +
          '<div class="project-cards">' + rows.map(/** Complete rows.map; run esc. */ n => '<article class="project-card"><span class="book-eyebrow">' + esc(n.kind) + ' · ' + esc(n.status) + '</span><h2><button type="button" data-project-select="' + esc(n.id) + '">' + esc(n.title) + '</button></h2><p>' + esc(n.synopsis || 'Add a synopsis in item details.') + '</p><footer>' + n.words + ' words' + (n.target ? ' / ' + n.target : '') + ' · ' + esc(n.pov || 'No POV') + '</footer>' + (beats.length ? '<label>Story beat<select data-project-beat="' + esc(n.id) + '"><option value="">Unassigned</option>' + beats.map(/** Complete beats.map; run esc. */ beat => '<option' + (n.beat === beat ? ' selected' : '') + '>' + esc(beat) + '</option>').join('') + '</select></label>' : '') + '</article>').join('') + '</div>');
      } else if (mode === 'bible') {
        const entry = p.bible.find(/** Match e.id to bible id. */ e => e.id === bibleId) || { type: 'Character', name: '', sceneIds: [], fields: {} };
        panel.innerHTML = headline('Story Bible', 'People, places and rules that belong to this book. Link them to the scenes where they appear.') +
          '<div class="project-two-column"><div><button type="button" data-project-action="new-bible">＋ New entry</button>' + p.bible.map(/** Complete p.bible.map; run esc. */ e => '<button type="button" class="project-record" data-project-bible="' + esc(e.id) + '"><small>' + esc(e.type) + '</small><strong>' + esc(e.name) + '</strong></button>').join('') + '</div>' +
          '<div>' + formCard('bible', '<h2>' + (entry.id ? 'Edit entry' : 'New entry') + '</h2>' + field('name', 'Name', entry.name) + field('type', 'Entry type', entry.type) + '<p class="project-hint">Character, Location, Object, Organization, or your own type.</p>' + area('description', 'Description / reference notes', entry.description) +
          '<details><summary>Character & world details</summary>' + ['Aliases', 'Role', 'Age', 'Appearance', 'Personality', 'Motivation', 'Goal', 'Conflict', 'Flaw', 'Backstory', 'Relationships', 'Arc notes', 'Voice', 'Geography', 'History', 'Rules', 'Owner'].map(/** Compute area. */ name => area('field-' + name, name, entry.fields?.[name])).join('') + '</details>' +
          '<label>Appears in<select name="sceneIds" multiple size="6">' + sceneOptions(entry.sceneIds) + '</select></label>' + (entry.id ? '<button type="button" data-project-action="delete-bible">Delete entry</button>' : '')) + WriterAuthorUI.bible(p, entry, await WriterPlanning.imageSource(p, entry)) + '</div></div>';
      } else if (mode === 'research') {
        const note = p.notes.find(/** Match n.id to note id. */ n => n.id === noteId) || {};
        const attachments = await P().all('attachments', p.id);
        panel.innerHTML = headline('Research & notes', 'Keep references out of the manuscript. Capture a source URL and your own clipping text.') +
          '<div class="project-two-column"><div><button type="button" data-project-action="new-note">＋ New note</button>' + p.notes.map(/** Complete p.notes.map; run esc. */ n => '<button type="button" class="project-record" data-project-note="' + esc(n.id) + '"><strong>' + esc(n.title) + '</strong><small>' + esc(n.tags || '') + '</small></button>').join('') +
          '<h2>Attachments</h2><label class="project-upload">Attach reference files<input id="project-attachment" type="file" multiple></label>' + attachments.map(/** Complete attachments.map; run esc. */ a => '<button type="button" class="project-record" data-project-attachment="' + esc(a.id) + '"><strong>' + esc(a.name) + '</strong><small>' + Math.ceil(a.bytes / 1024) + ' KB</small></button>').join('') + '</div>' +
          formCard('note', field('title', 'Note title', note.title) + field('url', 'Source URL', note.url, 'url') + field('tags', 'Tags', note.tags) + area('text', 'Research / captured text', note.text) + '<label>Linked manuscript items<select name="sceneIds" multiple size="6">' + sceneOptions(note.sceneIds) + '</select></label>' + (note.id ? '<button type="button" data-project-action="delete-note">Delete note</button>' : '')) + '</div>';
      } else if (mode === 'progress') {
        const total = p.nodes.reduce(/** Accumulate the next render view result. */ (s, n) => s + (n.words || 0), 0), today = new Date().toLocaleDateString('en-CA'), daily = p.activity[today] || 0;
        const days = p.deadline ? Math.max(1, Math.ceil((new Date(p.deadline + 'T23:59:59') - Date.now()) / 86400000)) : 0;
        const session = Math.max(0, Object.values(p.activity).reduce(/** Combine s and n. */ (s, n) => s + n, 0) - sessionStart);
        const percent = p.target > 0 ? Math.min(100, Math.round(total / p.target * 1000) / 10) : 0;
        const activity = Object.entries(p.activity).sort(/** Compute locale compare. */ (a, b) => b[0].localeCompare(a[0])).slice(0, 60);
        const stat = /** Compute stat. */ (label, value, detail) => '<div class="project-metric"><dt>' + label + '</dt><dd>' + value + '</dd><span>' + detail + '</span></div>';
        panel.innerHTML = headline('Writing progress', 'A clear view of your manuscript, daily output and writing goals.') +
          '<dl class="project-metrics" aria-label="Writing statistics">' +
          stat('Manuscript', total.toLocaleString(), 'of ' + Number(p.target).toLocaleString() + ' words') +
          stat('Today', daily.toLocaleString(), 'of ' + Number(p.dailyGoal).toLocaleString() + ' words') +
          stat('This session', session.toLocaleString(), 'of ' + Number(p.sessionGoal).toLocaleString() + ' words') +
          stat('Daily pace to finish', days ? Math.ceil(Math.max(0, p.target - total) / days).toLocaleString() : '—', p.deadline ? 'words / day · ' + esc(p.deadline) : 'Set a deadline below') + '</dl>' +
          '<section class="project-completion" aria-label="Manuscript completion"><div><span>Manuscript completion</span><strong>' + percent + '%</strong></div><progress max="100" value="' + percent + '" aria-label="Manuscript completion">' + percent + '%</progress></section>' +
          '<div class="project-progress-layout"><section class="project-activity"><div class="project-section-heading"><h2>Writing activity</h2><button type="button" data-project-action="csv">Export CSV</button></div><p class="project-hint">Words added each day. Deletions do not reduce recorded activity.</p>' +
          '<div class="project-history-bars">' + (activity.length ? '<div class="project-history-labels"><span>Date</span><span>Daily output</span><span>Words</span></div>' + activity.map(/** Complete activity.map; run esc and count.toLocaleString. */ ([date, count]) => '<div><time datetime="' + esc(date) + '">' + esc(date) + '</time><meter aria-label="Words written on ' + esc(date) + '" min="0" max="' + Math.max(p.dailyGoal, count, 1) + '" value="' + count + '"></meter><strong>' + count.toLocaleString() + '</strong></div>').join('') : '<div class="project-empty-state"><strong>Your writing history starts here</strong><p>Write in any chapter or scene to record your first day of progress.</p></div>') + '</div></section>' +
          '<section class="project-goals"><div class="project-section-heading"><h2>Writing goals</h2></div><p class="project-hint">Set a sustainable pace for your book.</p>' + formCard('goals', field('target', 'Manuscript target · words', p.target, 'number') + field('dailyGoal', 'Daily goal · words', p.dailyGoal, 'number') + field('sessionGoal', 'Session goal · words', p.sessionGoal, 'number') + field('deadline', 'Target completion date', p.deadline, 'date')) + '</section></div>';
      } else if (mode === 'revision') {
        const versions = (await P().all('snapshots', p.id)).filter(/** Match s.node id to api.active id. */ s => s.nodeId === api.activeId()).sort(/** Compare b.at with a.at. */ (a, b) => b.at - a.at);
        panel.innerHTML = headline('Revision desk', 'Snapshots belong to the selected manuscript item. Reports flag patterns; they never rewrite your prose.') +
          '<div class="project-view-toolbar"><button type="button" data-project-action="snapshot">Save snapshot</button><button type="button" data-project-action="crutch">Find crutch words</button><button type="button" data-project-action="comment">Add comment</button><button type="button" data-project-action="track" aria-pressed="' + (!!api.doc().trackChanges?.enabled) + '">Suggestion mode: ' + (api.doc().trackChanges?.enabled ? 'On' : 'Off') + '</button></div>' +
          '<div class="project-two-column"><div><h2>' + esc(current()?.title || 'Current item') + '</h2>' + versions.map(/** Complete versions.map; run esc and toLocaleString. */ s => '<article class="project-version"><strong>' + esc(s.label) + '</strong><small>' + new Date(s.at).toLocaleString() + '</small><button type="button" data-project-compare="' + esc(s.id) + '">Compare</button><button type="button" data-project-restore="' + esc(s.id) + '">Restore</button></article>').join('') + '</div><div>' + (report || '<p class="project-hint">Choose a report or compare a snapshot.</p>') + compare + '</div></div>';
        panel.innerHTML += writingReport();
        panel.innerHTML += '<section class="project-comments"><h2>Comments on this item</h2>' + (api.doc().bookComments || []).map(/** Complete map; run esc and map. */ c => '<article class="project-version"><span class="book-eyebrow">' + (c.resolved ? 'Resolved' : 'Open') + '</span>' + (c.quote ? '<blockquote>' + esc(c.quote) + '</blockquote>' : '') + '<p>' + esc(c.content) + '</p>' + (c.replies || []).map(/** Complete map; run esc. */ r => '<p class="project-comment-reply">↳ ' + esc(r.content) + '</p>').join('') + '<button type="button" data-project-reply="' + esc(c.id) + '">Reply</button><button type="button" data-project-resolve="' + esc(c.id) + '">' + (c.resolved ? 'Reopen' : 'Resolve') + '</button></article>').join('') + '</section>';
        panel.innerHTML += '<h2>Find & replace</h2>' + formCard('replace', field('query', 'Find') + field('replacement', 'Replace with') + '<label>Scope<select name="scope"><option value="scene">Current item</option><option value="chapter">Current chapter / branch</option><option value="book">Whole manuscript</option></select></label><label class="project-check"><input type="checkbox" name="regex">Regular expression</label><label class="project-check"><input type="checkbox" name="caseSensitive">Case sensitive</label><p class="project-hint">Snapshots of changed scenes are kept. Changes are committed together; a failed pattern changes nothing.</p>');
      } else if (mode === 'compile') {
        panel.innerHTML = '<div class="project-import-entry"><button type="button" data-project-action="import-book">Import a manuscript</button></div>' + headline('Compile your book', 'Assemble included items in tree order. Cut branches and unchecked items stay in the project, outside the export.') +
          '<label class="project-upload">Cover artwork (PNG or JPEG)<input id="project-cover" type="file" accept="image/png,image/jpeg"></label><form data-project-form="compile" class="project-form-card">' + productionFields(p) + field('separator', 'Scene separator', p.separator) + '<div class="project-view-toolbar"><button type="button" data-project-action="publishing-check">Check book</button><button class="book-primary">Compile & download</button></div>' + publishingReport + '</form><h2>Included manuscript</h2><div class="project-compile-list">' + P().ordered(p).map(/** Complete P.ordered.map; run esc. */ n => '<label class="project-check"><input type="checkbox" data-project-include="' + esc(n.id) + '"' + (n.include ? ' checked' : '') + '><span>' + esc(n.title) + '</span><small>' + esc(n.kind) + ' · ' + esc(n.status) + '</small></label>').join('') + '</div><div class="project-backup-callout"><h2>Take your entire project with you</h2><p>Manuscript, research, story bible, files, settings and snapshots in a portable ZIP. This is separate from a reader-facing export.</p><button type="button" data-project-action="backup">Download project ZIP</button><label class="project-upload">Restore a project archive<input id="project-import" type="file" accept=".zip,.json"></label></div>';
      }
    }
    /** Compute dialog. Returns el. */
    function dialog(title, contents, submit) {
      const el = document.createElement('dialog'); el.className = 'project-dialog';
      el.innerHTML = '<form method="dialog"><button class="book-dialog-close" aria-label="Close">×</button></form><h1>' + esc(title) + '</h1>' + contents;
      document.body.appendChild(el); el.addEventListener('close', /** Handle close for el; run el.remove. */ () => el.remove());
      if (submit) el.querySelector('form[data-project-form]').addEventListener('submit', /** Handle submit for el.querySelector; run event.preventDefault and act. */ event => { event.preventDefault(); act(/** Complete act; run submit and FormData. */ async () => { await submit(new FormData(event.target)); el.close(); }); });
      el.showModal(); return el;
    }
    /** Compute action. */
    async function action(name) {
      const p = api.project(), item = current();
      if (name === 'protection') { mode = 'protection'; document.body.dataset.projectView = mode; panel.hidden = false; bar.querySelectorAll('[data-project-mode]').forEach(/** Apply b.removeAttribute to this entry. */ b => b.removeAttribute('aria-current')); }
      else if (name === 'undo-structure' || name === 'redo-structure') { await api.history(name === 'undo-structure' ? 'undo' : 'redo'); }
      else if (name === 'writing-tools') WriterAuthorUI.preferences({ ...api, writingView: /** Compute writing view. Returns the result of setMode. */ () => setMode('write') });
      else if (name === 'writing-report') { writingState.scope = panel.querySelector('#author-scan-scope').value; writingState.spelling = panel.querySelector('#author-scan-spelling').checked; writingState.style = panel.querySelector('#author-scan-style').checked; await scanWriting(); }
      else if (name === 'punctuation-preview') { await api.flush(); const expectedDoc = P().clone(api.doc()), proposed = WriterWriting.smartCopy(expectedDoc); if (!proposed.count) await MoreDialog.alert('No straight quotes, double hyphens or three-dot ellipses need conversion in this prose.'); else if (await MoreDialog.confirm('Convert ' + proposed.count + ' punctuation mark(s) in the current item? An original snapshot is kept. Showing up to 10 changed passages; conversion applies to the whole current item.\n\n' + expectedDoc.content.filter(/** Complete expectedDoc.content.filter. */ b => typeof b.text === 'string').flatMap(/** Complete expectedDoc.content.filter.flatMap; transform the collection into result values. */ b => WriterWriting.replacements(b).map(/** Complete WriterWriting.replacements.map. */ edit => 'BEFORE: ' + b.text.slice(Math.max(0,edit.from - 55),Math.min(b.text.length,edit.to + 55)) + '\nAFTER: ' + b.text.slice(Math.max(0,edit.from - 55),edit.from) + edit.replacement + b.text.slice(edit.to,Math.min(b.text.length,edit.to + 55)))).slice(0,10).join('\n\n'))) { await api.correctWriting(api.activeId(), { smart: true, expectedDoc }); writingHits = []; } }
      else if (name === 'timeline' || name === 'consistency') { planView = name; }
      else if (name === 'run-consistency') { await api.flush(); consistencyReport = await WriterPlanning.consistency(api.project()); }
      else if (name === 'schedule-current') timelineEdit = api.activeId();
      else if (name === 'cancel-schedule') timelineEdit = '';
      else if (name === 'clear-collection') { planningFilter = {}; filter = ''; activeCollection = ''; }
      else if (name === 'save-collection') { const form = panel.querySelector('form[data-project-form=planning-filter]'); if (form) planningFilter = filterValues(form); const name = await MoreDialog.prompt('Saved view name', 'My manuscript view'); if (name?.trim()) { const saved = { id: P().uid('collection'), name: name.trim().slice(0, 100), filter: P().clone(planningFilter) }; await change(/** Complete change; reuse next. */ next => { next.collections = (next.collections || []).concat(saved); return next; }); activeCollection = saved.id; filter = planningFilter.query || ''; } }
      else if (name === 'delete-collection') { await change(/** Complete change; reuse next. */ next => { next.collections = (next.collections || []).filter(/** Exclude matching c.id and active collection. */ c => c.id !== activeCollection); return next; }); activeCollection = ''; planningFilter = {}; filter = ''; }
      else if (name === 'remove-bible-image') { await saveBible(new FormData(panel.querySelector('form[data-project-form=bible]')), { image: '' }); }
      else if (name === 'import-book') WriterBookImport.open(api);
      else if (name === 'publishing-check') {
        const options = compileOptions(panel.querySelector('form[data-project-form=compile]'));
        await change(/** Complete change; reuse next. */ next => { next.compileSettings = options; next.separator = options.separator; return next; });
        const report = await api.preflight(options);
        publishingReport = '<section class="project-publishing-report" role="status"><h2>' + (report.errors.length ? 'Resolve before publishing' : 'Book checks passed') + '</h2>' + (report.errors.length || report.warnings.length ? '<ul>' + [...report.errors, ...report.warnings].map(/** Complete map; run esc. */ message => '<li>' + esc(message) + '</li>').join('') + '</ul>' : '<p>No issues found in these checks.</p>') + '<p class="project-hint">These checks do not replace EPUBCheck or a printer’s proof review.</p></section>';
      }
      else if (name === 'retry-save') await api.retrySave();
      else if (name === 'backup-folder') await api.protection().enable();
      else if (name === 'backup-reconnect') await api.protection().reconnect();
      else if (name === 'backup-now') await api.protection().run(true);
      else if (name === 'backup-disable') await api.protection().disable();
      else if (name === 'help') {
        const topics = [
          ['Manuscript protection', 'Open Protection for deleted branches, interrupted drafts, structural undo and redo, and optional automatic folder ZIP backups. Folder backups need desktop Chrome/Edge and a folder you explicitly choose; they run only while this book is open. Completed ZIP files survive clearing browser data. Restore them from Compile.'],
          ['Import a book', 'Projects → Import a book accepts DOCX, Markdown, TXT, RTF, or a ZIP of a complete Scrivener project. Review structure and conversion notes before creating the new book. The original file and an import report are kept in Research. More project ZIP backups are restored separately in Compile.'],
          ['Start a book', 'Projects opens recent books or creates a new one. Existing cloud Writer files can be copied into a local book project with Book project. Your source document stays unchanged.'],
          ['Organize', 'Add Parts, Chapters, Scenes, or front/back matter. A scene is an independent rich-text document. Drag an item before another, or hold Alt while dropping to place it inside. Item details also includes keyboard-accessible Move controls.'],
          ['Write and revise', 'Click an item to write. The selected document is journaled in IndexedDB after changes. Ctrl/Cmd+S saves, Ctrl/Cmd+Z undoes text edits. Use snapshots before major revisions. Cut marks a branch out of the compiled book without deleting its draft.'],
          ['Split and merge', 'Put the cursor in a scene paragraph, then choose Item details → Split at cursor. Merge next scene joins two adjacent sibling scenes. Snapshots of the originals are kept.'],
          ['Plan', 'Cards hold synopses, status, POV and word targets. Optional story-structure overlays assign beats without inserting story text. Table view gives a compact outline.'],
          ['Reference material', 'Story Bible entries can be characters, places, objects, groups or your own types. Research stores notes, source links, captured text and attachments. Linked references appear in item details.'],
          ['Compile', 'Compile assembles included nodes in tree order. Cut branches are excluded. Choose a destination and DOCX, PDF, EPUB, RTF, Markdown or plain text. EPUB needs embedded image data. Printer-specific validation and font licensing remain your responsibility.'],
          ['Backups and privacy', 'Local projects stay in this browser profile. Clearing site storage deletes them. Download a Project ZIP regularly; restore makes a new project copy with new IDs. Cloud documents and local projects are distinct. AI is optional and requires consent before sending a passage. Provider retention policies apply.'],
          ['Keyboard shortcuts', 'Ctrl/Cmd+K: global search. Ctrl/Cmd+Alt+1–7: switch workspace. Ctrl/Cmd+S: save. Ctrl/Cmd+Z: undo current scene text. Tab reaches every control; manuscript items also support arrow-key navigation.'],
        ];
        const help = dialog('Your book workspace', '<input id="project-help-search" type="search" placeholder="Search help…" aria-label="Search help">' + topics.map(/** Complete topics.map; run esc. */ ([title, text]) => '<article class="project-help-topic"><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p></article>').join(''));
        help.querySelector('input').addEventListener('input', /** Handle input for help.querySelector; run help.querySelectorAll. */ event => help.querySelectorAll('article').forEach(/** Update article.hidden from help.querySelectorAll. */ article => { article.hidden = !article.textContent.toLowerCase().includes(event.target.value.toLowerCase()); }));
      } else if (name === 'projects') {
        const projects = (await P().all('projects')).sort(/** Compare b.updated at with a.updated at. */ (a, b) => b.updatedAt - a.updatedAt);
        const el = dialog('Your books', '<button type="button" id="project-new">＋ New book project</button><button type="button" id="project-import-book">Import a book</button><button type="button" id="project-clone">Duplicate this book</button><button type="button" id="project-sample">Open sample book</button>' + projects.map(/** Complete projects.map; run esc and toLocaleDateString. */ b => '<button type="button" class="project-record" data-project-open="' + esc(b.id) + '"><strong>' + esc(b.title) + '</strong><small>' + new Date(b.updatedAt).toLocaleDateString() + ' · ' + b.nodes.length + ' manuscript items</small></button>').join(''));
        el.addEventListener('click', /** Handle click for el; run act. */ event => act(/** Complete act; run event.target.closest and api.flush. May navigate the current page. */ async () => {
          const open = event.target.closest('[data-project-open]'); if (open) { await api.flush(); location.hash = 'project=' + open.dataset.projectOpen; location.reload(); }
          if (event.target.id === 'project-import-book') { el.close(); WriterBookImport.open(api); }
          if (event.target.id === 'project-new') { const title = await MoreDialog.prompt('Book title', 'Untitled book'); if (title) { const created = await P().create(title); await api.flush(); location.hash = 'project=' + created.id; location.reload(); } }
          if (event.target.id === 'project-sample') { await api.flush(); const created = await P().sample(); location.hash = 'project=' + created.id; location.reload(); }
          if (event.target.id === 'project-clone') { await api.flush(); const bundle = await P().archive(api.project()); bundle.project.title += ' — copy'; const created = await P().restore(bundle); location.hash = 'project=' + created.id; location.reload(); }
        }));
      } else if (name === 'settings') {
        dialog('Book settings', formCard('settings', ['title', 'subtitle', 'author', 'series', 'seriesNumber', 'genre', 'audience', 'language', 'isbn'].map(/** Compute field. */ k => field(k, { seriesNumber: 'Series number', audience: 'Target audience', isbn: 'ISBN (optional)' }[k] || k[0].toUpperCase() + k.slice(1), p[k])).join('') + '<label>Workspace theme<select name="theme">' + ['warm', 'light', 'dark', 'contrast'].map(/** Complete map. */ t => '<option' + (t === p.theme ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' + field('autosaveSeconds', 'Save indicator interval (seconds)', p.autosaveSeconds, 'number') + field('customStatuses', 'Additional statuses (comma separated)', (p.customStatuses || []).join(', ')) + '<label class="project-check"><input type="checkbox" name="aiAssistOptIn"' + (p.aiAssistOptIn ? ' checked' : '') + '>Allow optional AI assistance for this project</label>'), /** Complete dialog; run change and api.renameProject. */ async form => {
          await change(/** Complete change; reuse next. */ next => { for (const [key, value] of form) next[key] = key === 'autosaveSeconds' ? Math.max(5, Math.min(300, Number(value) || 30)) : key === 'customStatuses' ? String(value).split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean).slice(0, 20) : String(value).slice(0, 300); next.aiAssistOptIn = form.has('aiAssistOptIn'); next.title = next.title.trim() || 'Untitled book'; return next; });
          api.renameProject(); document.body.dataset.bookTheme = api.project().theme;
        });
      } else if (name === 'collapse') { if (collapsed.size) collapsed.clear(); else p.nodes.forEach(/** Apply collapsed.add to this entry. */ n => collapsed.add(n.id)); }
      else if (name === 'rename' && item) { const title = await MoreDialog.prompt('Item title', item.title); if (title?.trim()) await change(/** Complete change; reuse next. */ next => { next.nodes.find(/** Match n.id to item.id. */ n => n.id === item.id).title = title.trim().slice(0, 160); return next; }); }
      else if (name === 'cut' && item) { if (await MoreDialog.confirm('Mark “' + item.title + '” and its branch as Cut? It stays recoverable in this project and is excluded from compile.')) await change(/** Complete change; reuse next. */ next => { next.nodes.find(/** Match n.id to item.id. */ n => n.id === item.id).status = 'Cut'; return next; }); }
      else if (name === 'delete' && item) { if (await MoreDialog.confirm('Move “' + item.title + '” and its children to Deleted manuscript items? You can restore them from Protection.')) await api.remove(item.id); }
      else if (name === 'move' && item) { dialog('Move manuscript item', formCard('move', '<label>Parent<select name="parentId"><option value="">Book root</option>' + P().ordered(p).filter(/** Exclude p.descendants.has. */ n => !P().descendants(p, item.id).has(n.id)).map(/** Complete P.ordered.filter.map; run esc. */ n => '<option value="' + esc(n.id) + '"' + (item.parentId === n.id ? ' selected' : '') + '>' + esc(n.title) + '</option>').join('') + '</select></label>'), /** Complete dialog; compute change. */ async form => change(/** Complete change; move the supplied value. */ next => P().move(next, item.id, form.get('parentId') || null))); }
      else if ((name === 'up' || name === 'down') && item) { const siblings = p.nodes.filter(/** Match n.parent id to item.parent id. */ n => n.parentId === item.parentId), index = siblings.findIndex(/** Match n.id to item.id. */ n => n.id === item.id); if ((name === 'up' && index > 0) || (name === 'down' && index < siblings.length - 1)) { const before = name === 'up' ? siblings[index - 1].id : siblings[index + 2]?.id; await change(/** Complete change; move the supplied value. */ next => P().move(next, item.id, item.parentId, before)); } }
      else if (name === 'duplicate' && item) { await api.duplicate(item.id); }
      else if (name === 'split') { const range = splitRange; const title = await MoreDialog.prompt('New scene title', 'Next scene'); if (title) await api.split(title, range); }
      else if (name === 'merge') { if (await MoreDialog.confirm('Merge this scene with the next sibling scene? Snapshots of both scenes will be kept.')) await api.merge(); }
      else if (name === 'new-bible') bibleId = '';
      else if (name === 'new-note') noteId = '';
      else if (name === 'delete-bible' && await MoreDialog.confirm('Delete this story bible entry?')) { await change(/** Complete change; reuse next. */ next => { next.bible = next.bible.filter(/** Exclude matching e.id and bible id. */ e => e.id !== bibleId); return next; }); bibleId = ''; }
      else if (name === 'delete-note' && await MoreDialog.confirm('Delete this research note?')) { await change(/** Complete change; reuse next. */ next => { next.notes = next.notes.filter(/** Exclude matching e.id and note id. */ e => e.id !== noteId); return next; }); noteId = ''; }
      else if (name === 'snapshot') { const label = await MoreDialog.prompt('Snapshot name', 'Before revision'); if (label) await api.snapshot(label); }
      else if (name === 'comment') {
        const content = await MoreDialog.prompt('Comment on the selected passage or this item', '');
        if (content?.trim()) {
          const doc = P().clone(api.doc()), range = commentRange && commentRange.sceneId === api.activeId() ? commentRange : null;
          const block = doc.content.find(/** Match b.id to range.id. */ b => b.id === range?.id) || doc.content[0];
          const comment = { id: P().uid('comment'), content: content.trim(), node_id: block.id, pin_x: range?.from, pin_y: range?.to, quote: range ? String(block.text || '').slice(range.from, range.to) : '', resolved: false, replies: [], created_at: new Date().toISOString(), author: { name: p.author || 'Author' } };
          doc.bookComments = (doc.bookComments || []).concat(comment); api.replaceDoc(doc); await api.flush();
        }
      }
      else if (name === 'comments') api.openPanel('comments');
      else if (name === 'track') api.track();
      else if (name === 'backup') { const bundle = await api.backupBundle(); WriterExport.download(WriterExport.zipStore([{ name: 'project.json', data: JSON.stringify(bundle) }]), p.title + '.morebook.zip', 'application/zip'); }
      else if (name === 'csv') { const csv = 'date,words\n' + Object.entries(p.activity).map(/** Complete Object.entries.map. */ ([date, count]) => date + ',' + count).join('\n'); WriterExport.download(csv, 'writing-history.csv', 'text/csv'); }
      else if (name === 'crutch') {
        await api.flush(); const docs = await P().all('scenes', p.id), terms = ['just', 'really', 'very', 'she saw', 'he felt'];
        report = '<h2>Crutch-word report</h2>' + terms.map(/** Complete terms.map; run docs.reduce and esc. */ term => { const count = docs.reduce(/** Combine sum and length. */ (sum, s) => sum + ((s.text || '').match(new RegExp('\\b' + term + '\\b', 'gi')) || []).length, 0); return '<p><strong>' + esc(term) + '</strong> · ' + count + ' occurrences</p>'; }).join('');
      } else if (name === 'outline') { outlineView = true; planView = 'outline'; panel.classList.add('project-table-view'); }
      else if (name === 'cards') { outlineView = false; planView = 'board'; panel.classList.remove('project-table-view'); }
    }
    /** Compute submit. */
    async function submit(event) {
      const form = event.target.closest('form[data-project-form]'); if (!form) return;
      event.preventDefault(); const values = new FormData(form), type = form.dataset.projectForm;
      await act(/** Complete act; run change and saveBible. */ async () => {
        if (type === 'node') await change(/** Complete change; reuse next. */ next => { const n = next.nodes.find(/** Match n.id to api.active id. */ n => n.id === api.activeId()); if (!n) return next; for (const [k, value] of values) n[k] = k === 'target' ? Math.max(0, Number(value) || 0) : String(value).slice(0, 20000); n.include = values.has('include'); return next; });
        else if (type === 'goals') await change(/** Complete change; reuse next. */ next => { for (const [k, value] of values) next[k] = k === 'deadline' ? value : Math.max(0, Number(value) || 0); return next; });
        else if (type === 'bible') { await saveBible(values);
        } else if (type === 'bible-relation') {
          const targetId = String(values.get('targetId') || ''), type = String(values.get('relationship') || '').trim();
          if (!targetId || targetId === bibleId || !api.project().bible.some(/** Match e.id to target id. */ e => e.id === targetId) || !type || type.length > 80) throw Error('Choose another reference and a relationship of up to 80 characters.');
          const previous = api.project().bible.find(/** Match e.id to bible id. */ e => e.id === bibleId), relations = (previous.relations || []).filter(/** Exclude. */ r => !(r.targetId === targetId && String(r.type || '').toLowerCase() === type.toLowerCase())).concat({ targetId, type });
          await saveBible(new FormData(panel.querySelector('form[data-project-form=bible]')), { relations });
        } else if (type === 'timeline') {
          const id = String(values.get('id')), order = String(values.get('timelineOrder') || '').trim(); if (order && !Number.isFinite(Number(order))) throw Error('Use a numeric manual position, or leave it blank.');
          await change(/** Complete change; reuse next. */ next => { const node = next.nodes.find(/** Match n.id to id. */ n => n.id === id); if (!node) throw Error('This item is no longer in the manuscript.'); node.date = String(values.get('date') || '').slice(0, 100); node.endDate = String(values.get('endDate') || '').slice(0, 100); node.timelineOrder = order === '' ? '' : Number(order); node.timelineNote = String(values.get('timelineNote') || '').slice(0, 20000); return next; }); timelineEdit = '';
        } else if (type === 'planning-filter') { planningFilter = filterValues(form); filter = planningFilter.query || ''; activeCollection = '';
        } else if (type === 'note') {
          const entry = { id: noteId || P().uid('note'), title: String(values.get('title') || 'Untitled note'), text: values.get('text'), url: values.get('url'), tags: values.get('tags'), sceneIds: values.getAll('sceneIds') };
          await change(/** Complete change; reuse next. */ next => { next.notes = next.notes.filter(/** Exclude matching e.id and entry.id. */ e => e.id !== entry.id).concat(entry); return next; }); noteId = entry.id;
        } else if (type === 'backup-settings') { await api.protection().settings(values.get('intervalMinutes'), values.get('retention'));
        } else if (type === 'compile') { const options = compileOptions(form); await change(/** Complete change; reuse next. */ next => { next.separator = String(values.get('separator') || ''); next.compileSettings = options; return next; }); await api.compile(options.format, options); }
        else if (type === 'replace') {
          let ids;
          if (values.get('scope') === 'scene') ids = [api.activeId()];
          if (values.get('scope') === 'chapter') { let n = current(); while (n?.parentId && n.kind !== 'chapter') n = api.project().nodes.find(/** Match row.id to n.parent id. */ row => row.id === n.parentId); ids = [...P().descendants(api.project(), n?.id || api.activeId())]; }
          if (!await MoreDialog.confirm('Apply find & replace to ' + (ids ? ids.length + ' manuscript item(s)' : 'the whole manuscript') + '? Snapshots of every changed scene will be kept.')) return;
          const count = await api.replace(String(values.get('query')), String(values.get('replacement')), { ids, regex: values.has('regex'), caseSensitive: values.has('caseSensitive') });
          report = '<h2>Find & replace complete</h2><p>' + count + ' replacements saved.</p>';
        }
      });
    }
    /** Compute click. */
    async function click(event) {
      const target = event.target.closest('button'); if (!target) return;
      if (target.dataset.projectMode) { setMode(target.dataset.projectMode); return; }
      if (target.dataset.projectCollapse) { const id = target.dataset.projectCollapse; if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id); await refresh(); return; }
      if (!['projectSelect', 'projectAction', 'projectBible', 'projectNote', 'projectAttachment', 'projectCompare', 'projectRestore', 'projectReply', 'projectResolve', 'projectRecoveryPreview', 'projectRecover', 'projectDismiss', 'projectUndelete', 'authorGo', 'authorFix', 'authorDictionary', 'authorIgnore', 'authorTimelineEdit', 'authorRemoveRelation', 'authorLinkAppearance'].some(/** Select target.dataset.key. */ key => target.dataset[key])) return;
      await act(/** Complete act; run api.select and bar.querySelectorAll. */ async () => {
        if (target.dataset.projectSelect) { await api.select(target.dataset.projectSelect); mode = 'write'; document.body.dataset.projectView = 'write'; panel.hidden = true; bar.querySelectorAll('[data-project-mode]').forEach(/** Apply b.setAttribute and b.removeAttribute to this entry. */ b => { if (b.dataset.projectMode === 'write') b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
        else if (target.dataset.authorGo != null) { const hit = writingHits[Number(target.dataset.authorGo)]; if (hit) { await api.select(hit.sceneId); setMode('write'); pendingFocus = hit; } }
        else if (target.dataset.authorFix != null) { const index = Number(target.dataset.authorFix), hit = writingHits[index], replacement = panel.querySelector('[data-author-replacement="' + index + '"]').value; if (replacement === hit.text) throw Error('Enter a different correction, add the word to the dictionary, or choose Ignore.'); await api.correctWriting(hit.sceneId, { hit, replacement }); writingHits = writingHits.filter(/** Exclude matching h.scene id and hit.scene id or exclude matching h.block id and hit.block id. */ h => h.sceneId !== hit.sceneId || h.blockId !== hit.blockId); }
        else if (target.dataset.authorDictionary != null) { const hit = writingHits[Number(target.dataset.authorDictionary)]; await change(/** Complete change; reuse next. */ next => { const writing = WriterWriting.preferences(next); next.writing = { ...writing, dictionary: WriterWriting.dictionary(writing.dictionary.join('\n') + '\n' + hit.word) }; return next; }); writingHits = writingHits.filter(/** Exclude h.rule against spelling or exclude matching writer writing.normalize and writer writing.normalize. */ h => h.rule !== 'spelling' || WriterWriting.normalize(h.word) !== WriterWriting.normalize(hit.word)); }
        else if (target.dataset.authorIgnore != null) writingHits.splice(Number(target.dataset.authorIgnore), 1);
        else if (target.dataset.authorTimelineEdit) timelineEdit = target.dataset.authorTimelineEdit;
        else if (target.dataset.authorRemoveRelation != null) { const previous = api.project().bible.find(/** Match e.id to bible id. */ e => e.id === bibleId); await saveBible(new FormData(panel.querySelector('form[data-project-form=bible]')), { relations: (previous.relations || []).filter(/** Exclude matching index and number. */ (r,index) => index !== Number(target.dataset.authorRemoveRelation)) }); }
        else if (target.dataset.authorLinkAppearance != null) { const issue = consistencyReport.issues[Number(target.dataset.authorLinkAppearance)]; await change(/** Complete change; reuse next. */ next => { const entry = next.bible.find(/** Match e.id to issue.entry id. */ e => e.id === issue.entryId); if (!entry || !next.nodes.some(/** Match n.id to issue.scene id. */ n => n.id === issue.sceneId)) throw Error('The reference changed. Run the check again.'); entry.sceneIds = [...new Set((entry.sceneIds || []).concat(issue.sceneId))]; return next; }); }
        else if (target.dataset.projectAction) await action(target.dataset.projectAction);
        else if (target.dataset.projectUndelete) await api.restoreDeleted(target.dataset.projectUndelete);
        else if (target.dataset.projectRecover || target.dataset.projectRecoveryPreview || target.dataset.projectDismiss) {
          const [store, id] = (target.dataset.projectRecover || target.dataset.projectRecoveryPreview || target.dataset.projectDismiss).split('|');
          const source = await P().get(store, id); if (!source || source.projectId !== api.project().id) throw Error('This draft is no longer waiting for recovery.');
          if (target.dataset.projectRecover) { await api.recover(store, id); recoveryPreview = ''; }
          else if (target.dataset.projectDismiss) { if (await MoreDialog.confirm('Dismiss this recovery notice? The writing will remain as a revision snapshot.')) { await P().dismissRecovery(api.project().id, store, id); recoveryPreview = ''; } }
          else recoveryPreview = '<details class="project-recovery-preview" open><summary>' + esc(source.label || 'Draft preview') + '</summary><pre>' + esc(P().text(source.doc).slice(0, 50000)) + '</pre></details>';
        }
        else if (target.dataset.projectBible) { bibleId = target.dataset.projectBible; mode = 'bible'; panel.hidden = false; document.body.dataset.projectView = mode; }
        else if (target.dataset.projectNote) { noteId = target.dataset.projectNote; mode = 'research'; panel.hidden = false; document.body.dataset.projectView = mode; }
        else if (target.dataset.projectAttachment) { const file = await P().get('attachments', target.dataset.projectAttachment); if (file) { const url = URL.createObjectURL(file.blob); const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ () => URL.revokeObjectURL(url), 30000); } }
        else if (target.dataset.projectResolve || target.dataset.projectReply) {
          const doc = P().clone(api.doc()), id = target.dataset.projectResolve || target.dataset.projectReply, comment = (doc.bookComments || []).find(/** Match c.id to id. */ c => c.id === id);
          if (!comment) return;
          if (target.dataset.projectResolve) comment.resolved = !comment.resolved;
          else { const content = await MoreDialog.prompt('Reply', ''); if (!content?.trim()) return; comment.replies = (comment.replies || []).concat({ id: P().uid('reply'), content: content.trim(), at: Date.now() }); }
          api.replaceDoc(doc); await api.flush();
        }
        else if (target.dataset.projectCompare) {
          const snap = await P().get('snapshots', target.dataset.projectCompare);
          const before = P().text(snap.doc).split('\n'), after = P().text(api.doc()).split('\n');
          compare = '<h2>Snapshot comparison</h2><div class="project-diff"><section><h3>' + esc(snap.label) + '</h3>' + before.map(/** Complete before.map; run esc. */ line => '<p class="' + (after.includes(line) ? '' : 'diff-removed') + '">' + esc(line || ' ') + '</p>').join('') + '</section><section><h3>Current draft</h3>' + after.map(/** Complete after.map; run esc. */ line => '<p class="' + (before.includes(line) ? '' : 'diff-added') + '">' + esc(line || ' ') + '</p>').join('') + '</section></div>';
        } else if (target.dataset.projectRestore) { const snap = await P().get('snapshots', target.dataset.projectRestore); if (await MoreDialog.confirm('Restore this snapshot? A snapshot of the current draft will be saved first.')) { await api.snapshot('Before restore'); api.replaceDoc(P().clone(snap.doc)); await api.flush(); } }
      });
    }
    for (const root of [host, panel, bar, crumb]) { root.addEventListener('click', click); root.addEventListener('submit', submit); }
    host.addEventListener('pointerdown', /** Handle pointerdown for host; run event.target.closest and api.selection. */ event => { if (event.target.closest('[data-project-action=split]')) splitRange = api.selection(); });
    for (const root of [host, bar, panel]) root.addEventListener('pointerdown', /** Handle pointerdown for root; run api.selection and api.activeId. */ () => { const range = api.selection(); if (range) commentRange = { id: range.id, from: range.from, to: range.to, sceneId: api.activeId() }; });
    host.querySelector('#project-filter').addEventListener('input', /** Handle input for host.querySelector; run event.target.value.toLowerCase and refresh. */ event => { filter = event.target.value.toLowerCase(); planningFilter.query = filter; activeCollection = ''; refresh(); });
    host.querySelector('#project-collection').addEventListener('change', /** Handle change for host.querySelector; run act. */ event => act(/** Complete act; run P.clone and P. */ async () => { activeCollection = event.target.value; planningFilter = P().clone(api.project().collections?.find(/** Match c.id to active collection. */ c => c.id === activeCollection)?.filter || {}); filter = planningFilter.query || ''; }));
    host.querySelector('#project-add').addEventListener('change', /** Handle change for host.querySelector; run act. */ event => act(/** Complete act; run MoreDialog.prompt and kind.toUpperCase. */ async () => {
      const [kind, defaultTitle] = event.target.value.split('|'); event.target.value = ''; if (!kind) return;
      const title = defaultTitle || await MoreDialog.prompt(kind[0].toUpperCase() + kind.slice(1) + ' title', kind === 'scene' ? 'New scene' : kind === 'chapter' ? 'New chapter' : kind === 'part' ? 'New part' : 'New page');
      if (!title) return;
      const selected = current(), parentId = kind === 'scene' ? selected && selected.kind === 'chapter' ? selected.id : selected?.parentId : kind === 'chapter' && selected?.kind === 'part' ? selected.id : null;
      planningFilter = {}; filter = ''; activeCollection = '';
      await api.add(kind, title, parentId || null); setMode('write');
    }));
    panel.addEventListener('change', /** Handle change for panel; run includes and act. */ event => {
      if (!['project-beats', 'project-attachment', 'project-import', 'project-cover', 'author-bible-image', 'author-timeline-order'].includes(event.target.id) && !event.target.dataset.projectBeat && !event.target.dataset.projectInclude) return;
      act(/** Complete act; run FormData and panel.querySelector. May navigate the current page. */ async () => {
      if (event.target.id === 'author-timeline-order') timelineOrder = event.target.value;
      if (event.target.id === 'author-bible-image' && event.target.files[0]) { const values = new FormData(panel.querySelector('form[data-project-form=bible]')); const image = await WriterPlanning.image(event.target.files[0]); await saveBible(values, { image }); }
      if (event.target.id === 'project-beats') await change(/** Complete change; reuse next. */ next => { next.structureTemplate = event.target.value; return next; });
      if (event.target.dataset.projectBeat) await change(/** Complete change; reuse next. */ next => { next.nodes.find(/** Match n.id to event.target.dataset.project beat. */ n => n.id === event.target.dataset.projectBeat).beat = event.target.value; return next; });
      if (event.target.dataset.projectInclude) await change(/** Complete change; reuse next. */ next => { next.nodes.find(/** Match n.id to event.target.dataset.project include. */ n => n.id === event.target.dataset.projectInclude).include = event.target.checked; return next; });
      if (event.target.id === 'project-cover' && event.target.files[0]) {
        const file = event.target.files[0];
        const src = await new Promise(/** Connect completion and rejection for the mount promise. */ (resolve, reject) => { const reader = new FileReader(); reader.onload = /** Compute reader.onload. Returns the result of resolve. */ () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
        const image = new Image(); image.src = src; await image.decode();
        await api.cover(file, src, image.naturalWidth / image.naturalHeight);
      }
      if (event.target.id === 'project-attachment') for (const file of event.target.files) await api.attach(file);
      if (event.target.id === 'project-import' && event.target.files[0]) { const file = event.target.files[0]; if (file.size > 150 * 1024 * 1024) throw Error('Keep project archives under 150 MB.'); const restored = await P().restore(P().readArchive(await file.arrayBuffer())); await api.flush(); location.hash = 'project=' + restored.id; location.reload(); }
      });
    });
    let queryTimer, generation = 0;
    bar.querySelector('#project-search').addEventListener('input', /** Handle input for bar.querySelector; run clearTimeout and setTimeout. */ event => {
      clearTimeout(queryTimer); const query = event.target.value, mine = ++generation;
      queryTimer = setTimeout(/** Defer api.flush and P.search until this scheduled callback. */ async () => {
        try { await api.flush(); let hits = await P().search(api.project(), query); const scope = bar.querySelector('#project-search-type').value; if (scope !== 'all') hits = hits.filter(/** Match hit.type to scope. */ hit => hit.type === scope); if (mine !== generation) return; if (!query.trim()) { setMode('write'); return; } mode = 'search'; document.body.dataset.projectView = mode; panel.hidden = false;
          panel.innerHTML = headline('Search your book', hits.length + ' results for “' + esc(query) + '”') + hits.map(/** Complete hits.map; run esc. */ hit => '<article class="project-search-result"><span class="book-eyebrow">' + esc(hit.type) + '</span><button type="button" ' + (hit.type === 'manuscript' ? 'data-project-select' : hit.type === 'bible' ? 'data-project-bible' : hit.type === 'attachment' ? 'data-project-attachment' : 'data-project-note') + '="' + esc(hit.id) + '">' + esc(hit.title) + '</button><p>' + esc(hit.excerpt) + '</p></article>').join('');
        } catch (error) { await MoreDialog.alert(error.message); }
      }, 200);
    });
    bar.querySelector('#project-search-type').addEventListener('change', /** Handle change for bar.querySelector; run bar.querySelector.dispatchEvent and bar.querySelector. */ () => bar.querySelector('#project-search').dispatchEvent(new Event('input')));
    let dragged = '';
    host.addEventListener('dragstart', /** Handle dragstart for host; run event.target.closest and event.dataTransfer.setData. */ event => { const row = event.target.closest('[data-project-node]'); if (row) { dragged = row.dataset.projectNode; event.dataTransfer.setData('text/plain', dragged); } });
    host.addEventListener('dragover', /** Handle dragover for host; run event.target.closest and event.preventDefault. */ event => { if (event.target.closest('[data-project-node]')) event.preventDefault(); });
    host.addEventListener('drop', /** Handle drop for host; run event.target.closest and event.preventDefault. */ event => { const row = event.target.closest('[data-project-node]'); if (!row || !dragged) return; event.preventDefault(); const id = dragged; dragged = ''; act(/** Complete act; run api.project.nodes.find and api.project. */ async () => { const target = api.project().nodes.find(/** Match n.id to row.dataset.project node. */ n => n.id === row.dataset.projectNode); if (!target || id === target.id) return; await change(/** Complete change; move the supplied value. */ next => P().move(next, id, event.altKey ? target.id : target.parentId, event.altKey ? null : target.id)); }); });
    host.addEventListener('keydown', /** Handle keydown for host; run event.target.closest and includes. */ event => {
      const button = event.target.closest('[data-project-select]'); if (!button || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault(); const buttons = [...host.querySelectorAll('[data-project-select]')], index = buttons.indexOf(button);
      buttons[Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))].focus();
    });
    document.addEventListener('keydown', /** Handle keydown for document; run event.key.toLowerCase and event.preventDefault. */ event => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() === 'k') { event.preventDefault(); event.stopImmediatePropagation(); bar.querySelector('input').focus(); }
      else if (event.altKey && /^[1-7]$/.test(event.key)) { event.preventDefault(); event.stopImmediatePropagation(); setMode(MODES[Number(event.key) - 1][0]); }
    }, true);
    document.body.classList.add('book-project-open'); document.body.dataset.projectView = mode; document.body.dataset.bookTheme = api.project().theme;
    refresh();
    return { refresh, setMode, protectionChanged };
  }
  return { mount, BEATS };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterProjectUI = WriterProjectUI;
