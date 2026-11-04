/* Local-first book projects. Manuscript nodes live in separate IndexedDB records. */
const WriterProject = (/** Initialize the project module in its private scope. */ () => {
  'use strict';
  const STATUS = ['Draft', 'Revised', 'Final', 'Needs Work', 'Cut'];
  const KINDS = ['part', 'chapter', 'scene', 'front', 'back'];
  const clone = /** Clone value. Returns the parsed JSON value. */ value => JSON.parse(JSON.stringify(value));
  const uid = /** Compute uid. */ prefix => prefix + '-' + (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  let database;
  /** Open the supplied value. Returns database. */
  function open() {
    if (!database) database = new Promise(/** Connect completion and rejection for the open promise. */ (resolve, reject) => {
      const request = indexedDB.open('more_books_v1', 2);
      request.onupgradeneeded = /** Compute request.onupgradeneeded. Accesses database state. */ () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
        for (const name of ['scenes', 'snapshots', 'attachments', 'operations', 'drafts']) {
          if (db.objectStoreNames.contains(name)) continue;
          const store = db.createObjectStore(name, { keyPath: 'id' });
          store.createIndex('projectId', 'projectId');
        }
        if (!db.objectStoreNames.contains('protection')) db.createObjectStore('protection', { keyPath: 'id' });
      };
      let blocked = false;
      request.onblocked = /** Compute request.onblocked. */ () => { blocked = true; database = null; reject(Error('Close other Writer tabs and reopen this book to finish the storage upgrade. Your books have been kept.')); };
      request.onsuccess = /** Compute request.onsuccess. */ () => { if (blocked) { request.result.close(); return; } request.result.onversionchange = /** Compute request.result.onversionchange. */ () => { request.result.close(); database = null; }; resolve(request.result); };
      request.onerror = /** Compute request.onerror. */ () => { database = null; reject(request.error); };
    });
    return database;
  }
  /** Compute req. Returns a new Promise value. */
  function req(request) { return new Promise(/** Connect completion and rejection for the req promise. */ (resolve, reject) => { request.onsuccess = /** Compute request.onsuccess. Returns the result of resolve. */ () => resolve(request.result); request.onerror = /** Compute request.onerror. Returns the result of reject. */ () => reject(request.error); }); }
  /** Compute transaction. Returns result. Accesses database state. */
  async function transaction(names, mode, action) {
    const db = await open(), tx = db.transaction(names, mode);
    const done = new Promise(/** Connect completion and rejection for the transaction promise. */ (resolve, reject) => { tx.oncomplete = resolve; tx.onerror = tx.onabort = /** Compute tx.onabort. Returns the result of reject. */ () => reject(tx.error || Error('Local save interrupted')); });
    const stores = Object.fromEntries(names.map(/** Build a result tuple. */ name => [name, tx.objectStore(name)]));
    let result;
    try { result = await action(stores); } catch (error) { try { tx.abort(); } catch (_) {} await done.catch(/** Ignore this rejected optional operation. */ () => {}); throw error; }
    await done; return result;
  }
  const get = /** Read store and id. Returns the result of transaction. */ (store, id) => transaction([store], 'readonly', /** Complete transaction; compute req. */ stores => req(stores[store].get(id)));
  const all = /** Compute all. Returns the result of transaction. */ (store, projectId) => transaction([store], 'readonly', /** Complete transaction; compute req. */ stores => req(projectId ? stores[store].index('projectId').getAll(projectId) : stores[store].getAll()));
  /** Compute text. Returns the result of map.join. */
  function text(doc) { return (doc.content || []).map(/** Select block.text or compute join or build the formatted text. */ block => typeof block.text === 'string' ? block.text : block.type === 'table' ? block.rows.map(/** Compute join. */ row => row.map(/** Select cell.text or build the formatted text. */ cell => cell.text || '').join(' ')).join('\n') : '').join('\n'); }
  const words = /** Compute words. Returns length from text.trim.split.filter. */ doc => text(doc).trim().split(/\s+/u).filter(Boolean).length;
  /** Compute document for. Returns doc. */
  function documentFor(title) {
    const doc = WriterModel.ensureDoc({ product: 'writer', schemaVersion: 1, content: [WriterModel.emptyParagraph()], meta: { title, locale: 'en' } });
    doc.styles.forEach(/** Update style.fontFamily, style.fontSize, style.lineHeight from doc.styles. */ style => { style.fontFamily = 'Georgia, serif'; if (style.id === 'normal') { style.fontSize = 12; style.lineHeight = 1.6; } });
    return doc;
  }
  /** Compute node. Returns an object containing id, kind, title, parentId, status, label. */
  function node(kind, title, parentId = null) {
    if (!KINDS.includes(kind)) throw Error('Unknown manuscript item');
    return { id: uid('node'), kind, title: String(title || 'Untitled').slice(0, 160), parentId, status: 'Draft', label: '', synopsis: '', target: 0, include: true, words: 0, revision: 0, pov: '', date: '' };
  }
  /** Compute ordered. Returns output. */
  function ordered(project, parentId = null, depth = 0, output = [], seen = new Set()) {
    const children = new Map();
    for (const item of project.nodes) { const key = item.parentId || null; if (!children.has(key)) children.set(key, []); children.get(key).push(item); }
    const stack = (children.get(parentId) || []).map(/** Build a result with item, depth. */ item => ({ item, depth })).reverse();
    while (stack.length) {
      const row = stack.pop(), item = row.item;
      if (seen.has(item.id)) throw Error('Cyclic manuscript structure');
      seen.add(item.id); output.push({ ...item, depth: row.depth });
      const next = children.get(item.id) || [];
      for (let i = next.length - 1; i >= 0; i--) stack.push({ item: next[i], depth: row.depth + 1 });
    }
    return output;
  }
  /** Compute descendants. Returns result. */
  function descendants(project, id) {
    const result = new Set([id]);
    const children = new Map();
    for (const n of project.nodes) { if (!children.has(n.parentId)) children.set(n.parentId, []); children.get(n.parentId).push(n.id); }
    const queue = [id];
    while (queue.length) for (const child of children.get(queue.pop()) || []) if (!result.has(child)) { result.add(child); queue.push(child); }
    return result;
  }
  /** Move project and id and parent id and before id. Returns next. */
  function move(project, id, parentId, beforeId) {
    const next = clone(project), item = next.nodes.find(/** Match n.id to id. */ n => n.id === id);
    if (!item || (parentId && !next.nodes.some(/** Match n.id to parent id. */ n => n.id === parentId))) throw Error('Manuscript destination not found');
    if (descendants(next, id).has(parentId)) throw Error('An item cannot be moved inside itself');
    next.nodes = next.nodes.filter(/** Exclude matching n.id and id. */ n => n.id !== id); item.parentId = parentId || null;
    const before = next.nodes.findIndex(/** Match n.id to before id and match n.parent id to item.parent id. */ n => n.id === beforeId && n.parentId === item.parentId);
    next.nodes.splice(before < 0 ? next.nodes.length : before, 0, item);
    return next;
  }
  /** Compute structure. Returns an object containing nodes, trash. */
  function structure(project) { return { nodes: clone(project.nodes), trash: clone(project.trash || []) }; }
  /** Compute structure key. Returns serialized JSON. */
  function structureKey(value) {
    const clean = clone(value);
    for (const n of [...clean.nodes, ...clean.trash.flatMap(/** Complete clean.trash.flatMap; select t.nodes. */ t => t.nodes)]) { delete n.words; delete n.revision; delete n.depth; }
    return JSON.stringify(clean);
  }
  /** Record operation. */
  async function recordOperation(stores, before, after, label, documentsBefore = [], documentsAfter = []) {
    if (structureKey(structure(before)) === structureKey(structure(after)) && !documentsAfter.length) return;
    for (const id of after.historyRedo || []) await req(stores.operations.delete(id));
    const operation = { id: uid('operation'), projectId: after.id, label, at: Date.now(), before: structure(before), after: structure(after), documentsBefore, documentsAfter };
    await req(stores.operations.add(operation));
    after.historyUndo = [...(after.historyUndo || []), operation.id]; after.historyRedo = [];
    for (const id of after.historyUndo.splice(0, Math.max(0, after.historyUndo.length - 30))) await req(stores.operations.delete(id));
  }
  /** Compute history. Returns the result of transaction. */
  async function history(project, direction) {
    if (!['undo', 'redo'].includes(direction)) throw Error('Choose undo or redo.');
    return transaction(['projects', 'scenes', 'operations', 'snapshots'], 'readwrite', /** Complete transaction; build a result with project, label, id. */ async stores => {
      const current = await req(stores.projects.get(project.id));
      if (!current || current.revision !== project.revision) throw Error('This book changed in another tab. Reopen it before using structural undo.');
      const from = direction === 'undo' ? 'historyUndo' : 'historyRedo', to = direction === 'undo' ? 'historyRedo' : 'historyUndo';
      const id = (current[from] || []).at(-1), op = id && await req(stores.operations.get(id));
      if (!op) throw Error('No structural changes to ' + direction + '.');
      const expected = direction === 'undo' ? op.after : op.before, target = direction === 'undo' ? op.before : op.after;
      if (structureKey(structure(current)) !== structureKey(expected)) throw Error('The manuscript structure has newer changes. Restore the required items from Protection instead.');
      const expectedDocs = direction === 'undo' ? op.documentsAfter : op.documentsBefore;
      for (const record of expectedDocs) {
        const latest = await req(stores.scenes.get(record.id));
        if (!latest || JSON.stringify(latest.doc) !== JSON.stringify(record.doc)) throw Error('A scene has newer writing. Structural ' + direction + ' was stopped to protect it. Save a copy of that writing before reverting this operation.');
      }
      const nextDocs = direction === 'undo' ? op.documentsBefore : op.documentsAfter;
      const records = new Map();
      for (const item of [...current.nodes, ...target.nodes]) if (!records.has(item.id)) records.set(item.id, await req(stores.scenes.get(item.id)));
      // Even a newly created scene removed by undo remains recoverable as a snapshot.
      for (const previous of expectedDocs) {
        const latest = records.get(previous.id) || await req(stores.scenes.get(previous.id));
        if (latest) await req(stores.snapshots.add({ id: uid('snapshot'), projectId: current.id, nodeId: latest.id, doc: latest.doc, label: 'Before structural ' + direction + ' — ' + op.label, kind: target.nodes.some(/** Match n.id to latest.id. */ n => n.id === latest.id) ? 'manual' : 'recovery', at: Date.now() }));
      }
      for (const record of nextDocs) {
        const latest = records.get(record.id) || await req(stores.scenes.get(record.id));
        const restored = { ...record, projectId: current.id, revision: (latest?.revision || 0) + 1, updatedAt: Date.now() };
        await req(stores.scenes.put(restored)); records.set(record.id, restored);
      }
      current.nodes = clone(target.nodes).map(/** Build a result with words, revision. */ n => {
        const record = records.get(n.id); if (!record) throw Error('A manuscript record is missing. Restore a project backup.');
        return { ...n, words: words(record.doc), revision: record.revision };
      });
      current.trash = clone(target.trash); current[from].pop(); current[to] = [...(current[to] || []), id];
      current.revision++; current.updatedAt = Date.now(); await req(stores.projects.put(current));
      return { project: current, label: op.label, id: nextDocs.find(/** Compute some. */ d => current.nodes.some(/** Match n.id to d.id. */ n => n.id === d.id))?.id || current.nodes[0]?.id };
    });
  }
  /** Remove project and id. Returns the result of update. */
  async function remove(project, id) {
    return update(project, /** Complete update; reuse next. */ next => {
      const root = next.nodes.find(/** Match n.id to id. */ n => n.id === id); if (!root) throw Error('Manuscript item not found.');
      const ids = descendants(next, id); if (ids.size === next.nodes.length) throw Error('Keep at least one manuscript item. Add an empty chapter before deleting this branch.');
      const siblings = next.nodes.filter(/** Match n.parent id to root.parent id. */ n => n.parentId === root.parentId), index = siblings.findIndex(/** Match n.id to id. */ n => n.id === id);
      next.trash = [...(next.trash || []), { id: uid('deleted'), rootId: id, label: root.title, at: Date.now(), nodes: next.nodes.filter(/** Check membership in ids. */ n => ids.has(n.id)), beforeId: siblings[index + 1]?.id || null }];
      next.nodes = next.nodes.filter(/** Exclude ids.has. */ n => !ids.has(n.id)); return next;
    }, 'Delete manuscript branch');
  }
  /** Restore deleted. Returns the result of update. */
  async function restoreDeleted(project, id) {
    return update(project, /** Complete update; reuse next. */ next => {
      const entry = (next.trash || []).find(/** Match t.id to id. */ t => t.id === id); if (!entry) throw Error('Deleted branch not found.');
      const branch = clone(entry.nodes), root = branch.find(/** Match n.id to entry.root id. */ n => n.id === entry.rootId);
      if (branch.some(/** Compute some. */ n => next.nodes.some(/** Match existing.id to n.id. */ existing => existing.id === n.id))) throw Error('This branch is already in the manuscript.');
      if (!next.nodes.some(/** Match n.id to root.parent id. */ n => n.id === root.parentId)) root.parentId = null;
      const before = next.nodes.findIndex(/** Match n.id to entry.before id and match n.parent id to root.parent id. */ n => n.id === entry.beforeId && n.parentId === root.parentId);
      next.nodes.splice(before < 0 ? next.nodes.length : before, 0, ...branch);
      next.trash = next.trash.filter(/** Exclude matching t.id and id. */ t => t.id !== id); return next;
    }, 'Restore deleted branch');
  }
  /** Compute stage draft. Returns id from record. */
  async function stageDraft(projectId, nodeId, doc, baseRevision, recoveryId) {
    const record = { id: recoveryId || uid('draft'), projectId, nodeId, doc: clone(doc), baseRevision, at: Date.now(), label: doc.meta?.title || 'Interrupted draft' };
    await transaction(['drafts'], 'readwrite', /** Complete transaction; compute req. */ stores => req(stores.drafts.put(record))); return record.id;
  }
  /** Compute recover. Returns the result of transaction. */
  async function recover(project, store, id) {
    if (!['drafts', 'snapshots'].includes(store)) throw Error('Unknown recovery source.');
    return transaction(['projects', 'scenes', 'snapshots', 'drafts', 'operations'], 'readwrite', /** Complete transaction; build a result with project, id. */ async stores => {
      const current = await req(stores.projects.get(project.id)), source = await req(stores[store].get(id));
      if (!current || current.revision !== project.revision) throw Error('This book changed. Reopen it before recovering writing.');
      if (!source || source.projectId !== current.id || !source.doc) throw Error('This draft is no longer waiting for recovery.');
      const before = clone(current), old = [...current.nodes, ...(current.trash || []).flatMap(/** Complete flatMap; select t.nodes. */ t => t.nodes)].find(/** Match n.id to source.node id. */ n => n.id === source.nodeId);
      const item = node('scene', 'Recovered — ' + (old?.title || source.label || 'draft')); item.words = words(source.doc); current.nodes.push(item);
      const scene = { id: item.id, projectId: current.id, doc: clone(source.doc), text: text(source.doc), revision: 0 };
      await req(stores.scenes.add(scene));
      if (store === 'drafts') await req(stores.drafts.delete(id));
      else { source.recoveredAt = Date.now(); await req(stores.snapshots.put(source)); }
      await recordOperation(stores, before, current, 'Recover draft as new scene', [], [scene]);
      current.revision++; current.updatedAt = Date.now(); await req(stores.projects.put(current)); return { project: current, id: item.id };
    });
  }
  /** Dismiss recovery. Returns the result of transaction. */
  async function dismissRecovery(projectId, store, id) {
    if (!['drafts', 'snapshots'].includes(store)) throw Error('Unknown recovery source.');
    return transaction(['drafts', 'snapshots'], 'readwrite', /** Complete transaction; run req and Error. */ async stores => {
      const source = await req(stores[store].get(id)); if (!source || source.projectId !== projectId) throw Error('Recovery draft not found.');
      // Dismissing never erases the prose: it becomes an ordinary revision snapshot.
      source.id = store === 'drafts' ? uid('snapshot') : source.id; source.kind = 'manual'; source.label = 'Dismissed recovery — ' + source.label; source.recoveredAt = Date.now();
      await req(stores.snapshots.put(source)); if (store === 'drafts') await req(stores.drafts.delete(id));
    });
  }
  /** Compute blank project. Returns an object containing id, version, title, author, subtitle, series. */
  function blankProject(title) {
    return { id: uid('book'), version: 1, title: title || 'Untitled book', author: '', subtitle: '', series: '', seriesNumber: '', genre: '', audience: '', language: 'en', isbn: '', target: 80000, dailyGoal: 500, sessionGoal: 250, deadline: '', autosaveSeconds: 30, separator: '* * *', theme: 'warm', updatedAt: Date.now(), revision: 0, nodes: [], bible: [], notes: [], activity: {}, navigation: [], structureTemplate: '', customStatuses: [], collections: [] };
  }
  /** Create title and source. Returns project. */
  async function create(title, source) {
    const project = blankProject(title);
    const scenes = [];
    if (source) {
      const sections = WriterBook.parts(source);
      if (sections.length && sections[0].start > 0) sections.unshift({ start: 0, end: sections[0].start, title: 'Opening pages', group: 'front' });
      if (!sections.length) sections.push({ start: 0, end: source.content.length, title: 'Chapter 1', group: 'body' });
      for (const section of sections) {
        const item = node(section.group === 'front' ? 'front' : section.group === 'back' ? 'back' : 'chapter', section.title);
        const doc = clone(source); doc.content = source.content.slice(section.start, section.end).map(clone);
        while (doc.content.length && doc.content[doc.content.length - 1].type === 'pageBreak') doc.content.pop();
        if (!doc.content.length) doc.content.push(WriterModel.emptyParagraph());
        item.words = words(doc); project.nodes.push(item); scenes.push({ id: item.id, projectId: project.id, doc, revision: 0, text: text(doc) });
      }
      Object.assign(project, (source.meta && source.meta.book) ? { author: source.meta.book.author || '', target: source.meta.book.targetWords || 80000 } : {});
    } else {
      const chapter = node('chapter', 'Chapter 1'), scene = node('scene', 'Scene 1', chapter.id);
      project.nodes.push(chapter, scene);
      for (const item of project.nodes) scenes.push({ id: item.id, projectId: project.id, doc: documentFor(item.title), revision: 0, text: '' });
    }
    await transaction(['projects', 'scenes'], 'readwrite', /** Complete transaction; run req and stores.projects.add. */ async stores => {
      await req(stores.projects.add(project));
      for (const scene of scenes) await req(stores.scenes.add(scene));
    });
    return project;
  }
  /** Import book. Returns project. */
  async function importBook(prepared) {
    if (!prepared || !Array.isArray(prepared.items) || !prepared.items.length || prepared.items.length > 10000) throw Error('The import has no supported manuscript structure.');
    const project = blankProject(String(prepared.title || 'Imported book').slice(0, 160));
    project.author = String(prepared.author || '').slice(0, 300); project.language = String(prepared.language || 'en').slice(0, 40);
    const keys = new Set(prepared.items.map(/** Select i.key. */ i => i.key));
    if (keys.size !== prepared.items.length || prepared.items.some(/** Exclude kinds.includes or exclude i.key or select i.parent key and exclude keys.has or exclude i.doc or exclude array.is array. */ i => !KINDS.includes(i.kind) || !i.key || i.parentKey && !keys.has(i.parentKey) || !i.doc || !Array.isArray(i.doc.content))) throw Error('Invalid imported manuscript structure.');
    const mapping = new Map(prepared.items.map(/** Build a result tuple. */ i => [i.key, uid('node')])), records = [];
    for (const item of prepared.items) {
      const n = node(item.kind, item.title, mapping.get(item.parentKey) || null); n.id = mapping.get(item.key);
      Object.assign(n, { preserveTitle: !!item.preserveTitle, synopsis: String(item.synopsis || ''), label: String(item.label || ''), status: String(item.status || 'Draft'), include: item.include !== false });
      const doc = WriterModel.ensureDoc(clone(item.doc)); if (!doc.content.length) doc.content.push(WriterModel.emptyParagraph()); doc.meta.title = project.title;
      n.words = words(doc); project.nodes.push(n); records.push({ id: n.id, projectId: project.id, doc, text: text(doc), revision: 0 });
    }
    if (ordered(project).length !== project.nodes.length) throw Error('The imported manuscript has a circular or unreachable branch.');
    project.customStatuses = [...new Set(project.nodes.map(/** Select n.status. */ n => n.status).filter(/** Exclude status.includes. */ s => !STATUS.includes(s)))];
    project.notes = (prepared.notes || []).map(/** Build a result with id, title, text, tags, sceneIds. */ note => ({ id: uid('note'), title: String(note.title || 'Imported note'), text: String(note.text || ''), tags: 'imported', sceneIds: (note.sceneKeys || []).map(/** Read the supplied value. */ key => mapping.get(key)).filter(Boolean) }));
    const warnings = (prepared.warnings || []).map(String);
    project.importInfo = { format: String(prepared.format || ''), sourceName: prepared.sourceFile?.name || '', importedAt: Date.now(), options: clone(prepared.options || {}), warnings };
    project.notes.unshift({ id: uid('note'), title: 'Import report', text: 'Source: ' + project.importInfo.sourceName + '\nFormat: ' + project.importInfo.format + '\n\n' + (warnings.join('\n') || 'No conversion warnings.') + '\n\nThe original uploaded file is kept as a research attachment. Import creates a new book and does not alter other projects.', tags: 'import-report', sceneIds: [] });
    const attachments = [...(prepared.attachments || [])];
    if (prepared.sourceFile) attachments.unshift({ name: prepared.sourceFile.name, blob: prepared.sourceFile, kind: 'import-source' });
    if (attachments.some(/** Exclude. */ a => !(a.blob instanceof Blob))) throw Error('An imported attachment is incomplete.');
    await transaction(['projects', 'scenes', 'snapshots', 'attachments'], 'readwrite', /** Complete transaction; run req and stores.projects.add. */ async stores => {
      await req(stores.projects.add(project));
      for (const record of records) {
        await req(stores.scenes.add(record));
        await req(stores.snapshots.add({ id: uid('snapshot'), projectId: project.id, nodeId: record.id, doc: record.doc, label: 'Imported original', kind: 'manual', at: Date.now() }));
      }
      for (const a of attachments) await req(stores.attachments.add({ id: uid('attachment'), projectId: project.id, name: String(a.name || 'Imported file'), type: a.blob.type || 'application/octet-stream', bytes: a.blob.size, blob: a.blob, kind: a.kind || 'imported', at: Date.now() }));
    });
    return project;
  }
  /** Compute sample. Returns project. */
  async function sample() {
    let project = await create('Sample book — A Lantern in the Snow');
    const chapter = project.nodes[0], scene = project.nodes[1];
    const doc = documentFor(scene.title);
    doc.content = ['Mara reached the old signal tower before the snow covered its steps. In the window above her, a lantern burned where no one had lived for twenty years.',
      '“Someone is waiting,” she said. The keeper beside her shook his head, but he did not look up.',
      'This sample scene is independent. Try a revision, save a snapshot, then open the next scene. Your real books are not changed by editing this sample.'].map(/** Build a result with text. */ text => ({ ...WriterModel.emptyParagraph(), text }));
    project = (await saveScene(project.id, scene.id, doc, 0, 'Original sample')).project;
    const second = await add(project, 'scene', 'Inside the tower', chapter.id); project = second.project;
    const next = documentFor('Inside the tower'); next.content[0].text = 'The door opened without a sound. Mara found a map on the table and a second lantern, still warm. She had drawn that map herself, before she was old enough to write her name.';
    project = (await saveScene(project.id, second.id, next, 0)).project;
    project = await update(project, /** Complete update; reuse p. */ p => {
      p.author = 'More sample project'; p.target = 5000; p.dailyGoal = 200; p.structureTemplate = 'Three act';
      p.nodes.find(/** Match n.id to chapter.id. */ n => n.id === chapter.id).title = 'The signal';
      Object.assign(p.nodes.find(/** Match n.id to scene.id. */ n => n.id === scene.id), { title: 'At the window', synopsis: 'Mara sees a light in the abandoned tower.', pov: 'Mara', beat: 'Setup', target: 500, label: 'Mystery' });
      p.bible = [{ id: uid('entry'), type: 'Character', name: 'Mara', description: 'A mapmaker returning to her childhood town.', fields: { Goal: 'Discover who lit the lantern.', Conflict: 'The keeper wants the tower left alone.', Voice: 'Direct, observant, reluctant to ask for help.' }, sceneIds: [scene.id, second.id] }];
      p.notes = [{ id: uid('note'), title: 'How to use this project', text: 'Manuscript: switch scenes and try Item details. Plan: assign beats and write synopses. Story Bible: inspect Mara and her scene links. Revision: compare the original snapshot. Compile: exclude an item, export a reader copy, then download a complete Project ZIP.', tags: 'tutorial', sceneIds: [scene.id] }];
      return p;
    });
    return project;
  }
  /** Update project and mutate and input. Returns the result of transaction. */
  async function update(project, mutate, label = 'Change manuscript structure') {
    return transaction(['projects', 'operations'], 'readwrite', /** Complete transaction; reuse next. */ async stores => {
      const current = await req(stores.projects.get(project.id));
      if (!current || current.revision !== project.revision) throw Error('This book changed in another tab. Reopen it before editing the structure.');
      const next = mutate(clone(current)) || current;
      await recordOperation(stores, current, next, label);
      next.revision++; next.updatedAt = Date.now(); await req(stores.projects.put(next)); return next;
    });
  }
  /** Add project and kind and title and parent id. Returns the result of transaction. */
  async function add(project, kind, title, parentId) {
    const item = node(kind, title, parentId);
    if (parentId && !project.nodes.some(/** Match n.id to parent id. */ n => n.id === parentId)) throw Error('Parent item not found');
    return transaction(['projects', 'scenes', 'operations'], 'readwrite', /** Complete transaction; build a result with project, id. */ async stores => {
      const current = await req(stores.projects.get(project.id));
      const beforeProject = current && clone(current);
      if (!current || current.revision !== project.revision) throw Error('Book changed in another tab. Reopen it.');
      current.nodes.push(item); current.revision++; current.updatedAt = Date.now();
      const doc = documentFor(title);
      if (kind === 'front' && /^title page$/i.test(title)) doc.content = [WriterModel.headingBlock(1, current.title), { ...WriterModel.emptyParagraph(), text: current.author || 'Author name' }];
      if (kind === 'front' && /^copyright$/i.test(title)) doc.content[0].text = '© ' + new Date().getFullYear() + ' ' + (current.author || 'Author name') + '. All rights reserved.';
      if (kind === 'front' && /^(table of )?contents$/i.test(title)) doc.content = [{ id: uid('toc'), type: 'toc', title: 'Contents', entries: [], maxLevel: 3, bookContents: true }];
      item.words = words(doc);
      await req(stores.scenes.add({ id: item.id, projectId: project.id, doc, revision: 0, text: text(doc) }));
      await recordOperation(stores, beforeProject, current, 'Add manuscript item', [], [await req(stores.scenes.get(item.id))]);
      await req(stores.projects.put(current)); return { project: current, id: item.id };
    });
  }
  /** Save scene. Returns the result of transaction. */
  async function saveScene(projectId, id, doc, expectedRevision, snapshotLabel, draftId, blockedDraftId) {
    return transaction(['projects', 'scenes', 'snapshots', 'drafts'], 'readwrite', /** Complete transaction; build a result with project, scene. */ async stores => {
      if (draftId) { const draft = await req(stores.drafts.get(draftId)); if (!draft || draft.projectId !== projectId || draft.nodeId !== id) throw Error('Draft journal mismatch.'); }
      const previous = await req(stores.scenes.get(id)), project = await req(stores.projects.get(projectId));
      if (!previous || !project || previous.projectId !== projectId) throw Error('Scene not found');
      if (previous.revision !== expectedRevision || !project.nodes.some(/** Match n.id to id. */ n => n.id === id)) {
        await req(stores.snapshots.put({ id: uid('recovery'), projectId, nodeId: id, label: 'Conflicting local draft', at: Date.now(), doc, kind: 'recovery' }));
        if (draftId) await req(stores.drafts.delete(draftId));
        return { conflict: true, project, scene: previous };
      }
      const at = Date.now(), count = words(doc), item = project.nodes.find(/** Match n.id to id. */ n => n.id === id);
      if (!item) throw Error('Scene was removed in another tab');
      const key = new Date().toLocaleDateString('en-CA');
      project.activity[key] = (project.activity[key] || 0) + Math.max(0, count - (item.words || 0));
      item.words = count; item.revision = previous.revision + 1;
      project.updatedAt = at; project.revision++;
      if (snapshotLabel || !previous.backupAt || at - previous.backupAt > 3600000) {
        await req(stores.snapshots.put({ id: uid('snapshot'), projectId, nodeId: id, label: snapshotLabel || 'Automatic hourly snapshot', at, doc: snapshotLabel ? doc : previous.doc, kind: snapshotLabel ? 'manual' : 'automatic' }));
        previous.backupAt = at;
        const snapshots = await req(stores.snapshots.index('projectId').getAll(projectId));
        const rotating = snapshots.filter(/** Match s.node id to id and check s.kind against automatic. */ s => s.nodeId === id && s.kind === 'automatic').sort(/** Compare b.at with a.at. */ (a, b) => b.at - a.at);
        for (const old of rotating.slice(24)) await req(stores.snapshots.delete(old.id));
      }
      const scene = { ...previous, doc, text: text(doc), revision: item.revision, updatedAt: at };
      await req(stores.scenes.put(scene)); await req(stores.projects.put(project));
      if (draftId) await req(stores.drafts.delete(draftId));
      if (blockedDraftId) { const blocked = await req(stores.drafts.get(blockedDraftId)); if (blocked?.projectId === projectId && blocked.nodeId === id && JSON.stringify(blocked.doc) === JSON.stringify(doc)) await req(stores.drafts.delete(blockedDraftId)); }
      return { project, scene };
    });
  }
  /** Split project and id and range and title. Returns the result of transaction. */
  async function split(project, id, range, title) {
    return transaction(['projects', 'scenes', 'snapshots', 'operations'], 'readwrite', /** Complete transaction; build a result with project, id. */ async stores => {
      const current = await req(stores.projects.get(project.id)), original = await req(stores.scenes.get(id));
      const beforeProject = current && clone(current);
      const item = current?.nodes.find(/** Match n.id to id. */ n => n.id === id);
      if (!current || current.revision !== project.revision || !original || !item || item.kind !== 'scene') throw Error('Choose a scene and reopen it if it changed in another tab.');
      if (current.nodes.some(/** Match n.parent id to id. */ n => n.parentId === id)) throw Error('Split a leaf scene, not a scene containing other items.');
      const before = clone(original.doc), index = before.content.findIndex(/** Match b.id to range.id. */ b => b.id === range?.id);
      if (index < 0 || typeof before.content[index].text !== 'string' || !range.collapsed) throw Error('Place the cursor inside a scene paragraph before splitting.');
      const right = WriterModel.splitTextBlock(before.content[index], range.from);
      const after = clone(original.doc); after.content = [right, ...before.content.slice(index + 1)]; before.content = before.content.slice(0, index + 1);
      const beforeIds = new Set(before.content.map(/** Select b.id. */ b => b.id)), afterIds = new Set(after.content.map(/** Select b.id. */ b => b.id));
      before.bookComments = []; after.bookComments = [];
      for (const comment of original.doc.bookComments || []) {
        if (comment.node_id === range.id && Number(comment.pin_y) > range.from) {
          const moved = clone(comment); moved.id = uid('comment'); moved.node_id = right.id;
          moved.pin_x = Math.max(0, Number(comment.pin_x) - range.from); moved.pin_y = Number(comment.pin_y) - range.from;
          after.bookComments.push(moved);
        }
        if (beforeIds.has(comment.node_id) && (comment.node_id !== range.id || !Number.isFinite(Number(comment.pin_x)) || Number(comment.pin_x) < range.from)) {
          const kept = clone(comment); if (kept.node_id === range.id && Number.isFinite(Number(kept.pin_y))) kept.pin_y = Math.min(kept.pin_y, range.from);
          before.bookComments.push(kept);
        } else if (afterIds.has(comment.node_id)) after.bookComments.push(clone(comment));
      }
      const next = node('scene', title || 'New scene', item.parentId);
      current.nodes.splice(current.nodes.findIndex(/** Match n.id to id. */ n => n.id === id) + 1, 0, next);
      item.words = words(before); item.revision = original.revision + 1; next.words = words(after);
      current.updatedAt = Date.now(); current.revision++;
      await req(stores.snapshots.add({ id: uid('snapshot'), projectId: project.id, nodeId: id, label: 'Before scene split', kind: 'manual', at: Date.now(), doc: original.doc }));
      await req(stores.scenes.put({ ...original, doc: before, text: text(before), revision: item.revision }));
      await req(stores.scenes.add({ id: next.id, projectId: project.id, doc: after, text: text(after), revision: 0 }));
      const afterRecords = [await req(stores.scenes.get(id)), await req(stores.scenes.get(next.id))];
      await recordOperation(stores, beforeProject, current, 'Split scene', [original], afterRecords);
      await req(stores.projects.put(current)); return { project: current, id: next.id };
    });
  }
  /** Duplicate project and id. Returns the result of transaction. */
  async function duplicate(project, id) {
    return transaction(['projects', 'scenes', 'operations'], 'readwrite', /** Complete transaction; build a result with project, id. */ async stores => {
      const current = await req(stores.projects.get(project.id));
      const beforeProject = current && clone(current);
      if (!current || current.revision !== project.revision) throw Error('Book changed in another tab. Reopen it before duplicating.');
      const branchIds = descendants(current, id), branch = ordered(current).filter(/** Check membership in branch ids. */ n => branchIds.has(n.id));
      if (!branch.length) throw Error('Manuscript item not found');
      const mapping = new Map(branch.map(/** Build a result tuple. */ n => [n.id, uid('node')])), copies = [];
      for (const item of branch) {
        const record = await req(stores.scenes.get(item.id)); if (!record) throw Error('A manuscript item is missing');
        const next = clone(item); delete next.depth;
        next.id = mapping.get(item.id); next.parentId = mapping.get(item.parentId) || item.parentId; next.revision = 0;
        if (item.id === id) next.title += ' — copy';
        copies.push(next);
        await req(stores.scenes.add({ ...record, id: next.id, doc: clone(record.doc), revision: 0, projectId: current.id }));
      }
      current.nodes.splice(current.nodes.findIndex(/** Match n.id to id. */ n => n.id === id) + 1, 0, ...copies);
      for (const entry of [...current.bible, ...current.notes]) if (entry.sceneIds) entry.sceneIds = [...new Set(entry.sceneIds.concat(entry.sceneIds.map(/** Read the supplied value. */ key => mapping.get(key)).filter(Boolean)))];
      await recordOperation(stores, beforeProject, current, 'Duplicate manuscript branch', [], await Promise.all(copies.map(/** Compute req. */ n => req(stores.scenes.get(n.id)))));
      current.revision++; current.updatedAt = Date.now(); await req(stores.projects.put(current)); return { project: current, id: mapping.get(id) };
    });
  }
  /** Replace project and query and replacement and input. Returns the result of transaction. */
  async function replace(project, query, replacement, options = {}) {
    if (!String(query)) throw Error('Enter text to find');
    const ids = options.ids ? new Set(options.ids) : new Set(project.nodes.map(/** Select n.id. */ n => n.id));
    const changed = [], worker = new Worker('/js/writer/project-replace-worker.js');
    let count = 0;
    try {
      for (const item of project.nodes.filter(/** Check membership in ids. */ n => ids.has(n.id))) {
        const previous = await get('scenes', item.id);
        if (!previous) throw Error('A manuscript item is missing');
        const result = await new Promise(/** Connect completion and rejection for the replace promise. */ (resolve, reject) => {
          const timer = setTimeout(/** Defer reject and Error until this scheduled callback. */ () => reject(Error('The search pattern took too long. No scenes were changed.')), 2000);
          worker.onmessage = /** Compute worker.onmessage. */ event => { clearTimeout(timer); event.data.error ? reject(Error(event.data.error)) : resolve(event.data); };
          worker.onerror = /** Compute worker.onerror. */ () => { clearTimeout(timer); reject(Error('Could not run the search worker. No scenes were changed.')); };
          worker.postMessage({ doc: previous.doc, query, replacement, regex: !!options.regex, caseSensitive: !!options.caseSensitive });
        });
        if (result.count) { changed.push({ previous, doc: result.doc }); count += result.count; }
      }
    } finally { worker.terminate(); }
    if (!changed.length) return { project, count: 0 };
    return transaction(['projects', 'scenes', 'snapshots'], 'readwrite', /** Complete transaction; build a result with project, count. */ async stores => {
      const current = await req(stores.projects.get(project.id));
      if (!current || current.revision !== project.revision) throw Error('The book changed during search. No replacements were saved. Try again.');
      for (const item of changed) {
        const record = await req(stores.scenes.get(item.previous.id));
        if (!record || record.revision !== item.previous.revision) throw Error('A scene changed during search. No replacements were saved.');
        await req(stores.snapshots.add({ id: uid('snapshot'), projectId: project.id, nodeId: record.id, doc: record.doc, at: Date.now(), label: 'Before project find & replace', kind: 'manual' }));
        record.doc = item.doc; record.text = text(item.doc); record.revision++;
        const node = current.nodes.find(/** Match n.id to record.id. */ n => n.id === record.id); node.revision = record.revision; node.words = words(item.doc);
        await req(stores.scenes.put(record));
      }
      current.revision++; current.updatedAt = Date.now(); await req(stores.projects.put(current));
      return { project: current, count };
    });
  }
  /** Merge project and id. Returns the result of transaction. */
  async function merge(project, id) {
    return transaction(['projects', 'scenes', 'snapshots', 'operations'], 'readwrite', /** Complete transaction; build a result with project, id. */ async stores => {
      const current = await req(stores.projects.get(project.id)), item = current?.nodes.find(/** Match n.id to id. */ n => n.id === id);
      const beforeProject = current && clone(current);
      if (!current || current.revision !== project.revision || !item || item.kind !== 'scene') throw Error('Choose a scene and reopen it if the structure changed.');
      const siblings = current.nodes.filter(/** Match n.parent id to item.parent id. */ n => n.parentId === item.parentId), other = siblings[siblings.findIndex(/** Match n.id to id. */ n => n.id === id) + 1];
      if (!other || other.kind !== 'scene' || current.nodes.some(/** Match n.parent id to other.id or match n.parent id to id. */ n => n.parentId === other.id || n.parentId === id)) throw Error('Merge requires two adjacent leaf scenes under the same parent.');
      const first = await req(stores.scenes.get(id)), second = await req(stores.scenes.get(other.id));
      if (!first || !second) throw Error('A scene is missing. Restore a project backup.');
      for (const style of second.doc.styles || []) {
        const same = (first.doc.styles || []).find(/** Match s.id to style.id. */ s => s.id === style.id);
        if (same && JSON.stringify(same) !== JSON.stringify(style)) throw Error('These scenes use different paragraph style definitions. Match their styles before merging.');
      }
      for (const record of [first, second]) await req(stores.snapshots.add({ id: uid('snapshot'), projectId: project.id, nodeId: id, label: record.id === id ? 'Before merge — current scene' : 'Before merge — next scene', kind: 'manual', at: Date.now(), doc: record.doc }));
      const doc = clone(first.doc), existing = new Set(doc.content.map(/** Select b.id. */ b => b.id));
      const remapped = new Map();
      doc.content.push(...clone(second.doc.content).map(/** Reuse b. */ b => { if (existing.has(b.id)) { const old = b.id; b.id = uid('blk'); remapped.set(old, b.id); } return b; }));
      doc.bookComments = (doc.bookComments || []).concat((second.doc.bookComments || []).map(/** Build a result with id, node_id. */ comment => ({ ...clone(comment), id: uid('comment'), node_id: remapped.get(comment.node_id) || comment.node_id })));
      for (const key of ['footnotes', 'fields', 'objects', 'styles']) {
        doc[key] = doc[key] || [];
        for (const value of second.doc[key] || []) {
          const same = doc[key].find(/** Select v.id and match v.id to value.id. */ v => v.id && v.id === value.id);
          if (same && JSON.stringify(same) !== JSON.stringify(value)) throw Error('This merge has conflicting ' + key + '. The original scenes have been kept.');
          if (!same) doc[key].push(clone(value));
        }
      }
      item.words = words(doc); item.revision = first.revision + 1;
      current.nodes = current.nodes.filter(/** Exclude matching n.id and other.id. */ n => n.id !== other.id); current.revision++; current.updatedAt = Date.now();
      await req(stores.scenes.put({ ...first, doc, text: text(doc), revision: item.revision }));
      await recordOperation(stores, beforeProject, current, 'Merge scenes', [first, second], [await req(stores.scenes.get(id)), second]);
      await req(stores.projects.put(current)); return { project: current, id };
    });
  }
  /** Compute reference image. Returns the result of transaction. */
  async function referenceImage(project, entry, source) {
    const match = /^data:(image\/(?:png|jpeg));base64,([a-z\d+/=]+)$/i.exec(source || '');
    if (!match || source.length > 1800000 || !entry?.id || !String(entry.name || '').trim()) throw Error('Choose a supported reference image for a saved Story Bible entry.');
    const bytes = Uint8Array.from(atob(match[2]), /** Complete Uint8Array.from; compute char code at. */ c => c.charCodeAt(0)), imageId = uid('attachment');
    return transaction(['projects', 'attachments'], 'readwrite', /** Complete transaction; reuse current. */ async stores => {
      const current = await req(stores.projects.get(project.id)); if (!current || current.revision !== project.revision) throw Error('The book changed. Reopen the entry before changing its image.');
      if (!current.bible.some(/** Match e.id to entry.id. */ e => e.id === entry.id)) throw Error('Save the Story Bible entry before adding an image.');
      const next = clone(entry); delete next.image; next.imageAttachmentId = imageId;
      await req(stores.attachments.add({ id: imageId, projectId: current.id, kind: 'reference-image', name: String(entry.name).slice(0,100) + ' reference.' + (match[1] === 'image/png' ? 'png' : 'jpg'), type: match[1], bytes: bytes.length, blob: new Blob([bytes], { type: match[1] }), at: Date.now() }));
      current.bible = current.bible.filter(/** Exclude matching e.id and next.id. */ e => e.id !== next.id).concat(next); current.revision++; current.updatedAt = Date.now(); await req(stores.projects.put(current)); return current;
    });
  }
  /** Compute correct writing. Returns the result of transaction. */
  async function correctWriting(project, sceneId, change) {
    return transaction(['projects', 'scenes', 'snapshots'], 'readwrite', /** Complete transaction; build a result with project, scene, count. */ async stores => {
      const current = await req(stores.projects.get(project.id)), record = await req(stores.scenes.get(sceneId));
      if (!current || current.revision !== project.revision || !record || record.projectId !== current.id || !current.nodes.some(/** Match n.id to scene id. */ n => n.id === sceneId)) throw Error('This manuscript changed. Reopen it and run the report again.');
      if (record.doc.trackChanges?.enabled) throw Error('Turn off suggestion mode before applying a direct correction. The report itself does not change your writing.');
      let doc = clone(record.doc), count = 1;
      if (change.smart) {
        if (JSON.stringify(record.doc) !== JSON.stringify(change.expectedDoc)) throw Error('The scene changed after the punctuation preview. Preview it again.');
        const result = WriterWriting.smartCopy(doc); doc = result.doc; count = result.count;
      } else {
        const hit = change.hit, block = doc.content.find(/** Match b.id to hit.block id. */ b => b.id === hit.blockId);
        if (!block || block.text !== hit.expectedText || block.text.slice(hit.from, hit.to) !== hit.text || !Number.isInteger(hit.from) || !Number.isInteger(hit.to) || hit.from < 0 || hit.to > block.text.length) throw Error('This passage has changed. Run the writing report again before applying a correction.');
        if (typeof change.replacement !== 'string' || change.replacement.length > 500) throw Error('Choose a correction of up to 500 characters.');
        if (hit.text === change.replacement) return { project: current, scene: record, count: 0 };
        WriterWriting.replace(doc, block, hit.from, hit.to, change.replacement);
      }
      if (!count) return { project: current, scene: record, count: 0 };
      await req(stores.snapshots.add({ id: uid('snapshot'), projectId: current.id, nodeId: sceneId, doc: record.doc, at: Date.now(), kind: 'manual', label: change.smart ? 'Before smart punctuation' : 'Before writing correction' }));
      const node = current.nodes.find(/** Match n.id to scene id. */ n => n.id === sceneId), nextWords = words(doc), key = new Date().toLocaleDateString('en-CA');
      current.activity[key] = (current.activity[key] || 0) + Math.max(0, nextWords - (node.words || 0)); node.words = nextWords; node.revision = record.revision + 1;
      record.doc = doc; record.text = text(doc); record.revision++; record.updatedAt = Date.now(); current.revision++; current.updatedAt = Date.now();
      await req(stores.scenes.put(record)); await req(stores.projects.put(current)); return { project: current, scene: record, count };
    });
  }
  /** Compute compile. Returns result. */
  async function compile(project, options = {}) {
    const documents = [], excluded = new Set();
    const collected = { styles: [], footnotes: [], objects: [], fields: [], sources: [] };
    let firstSetup = null;
    for (const n of project.nodes) if (!n.include || n.status === 'Cut') for (const id of descendants(project, n.id)) excluded.add(id);
    let chapter = 0, previousKind = '';
    for (const n of ordered(project)) {
      if (excluded.has(n.id) || (options.ids && !options.ids.includes(n.id))) continue;
      const scene = await get('scenes', n.id); if (!scene) throw Error('Missing manuscript item: ' + n.title);
      if (!firstSetup) firstSetup = clone(scene.doc.pageSetup);
      const body = clone(scene.doc.content || []);
      if (n.kind === 'scene' && previousKind === 'front' && documents.length) documents.push(WriterModel.pageBreakBlock());
      if (n.kind === 'chapter') chapter++;
      // Empty containers contribute headings, never a duplicated manuscript.
      if (n.kind !== 'scene') {
        let title = n.title;
        if (n.kind === 'chapter' && !n.preserveTitle) { const label = n.title.replace(/^Chapter\s+\d+\s*[:—-]?\s*/i, ''); title = 'Chapter ' + chapter + (label ? ': ' + label : ''); }
        if ((!body.length || body[0].type !== 'heading') && !n.cover && !(n.kind === 'front' && body[0]?.type === 'toc')) body.unshift(WriterModel.headingBlock(Math.min(3, n.depth + 1), title));
        else if (n.kind === 'chapter' || n.kind === 'part') body[0].text = title;
        if (n.kind === 'front') body.filter(/** Check b.type against heading. */ b => b.type === 'heading').forEach(/** Update b.bookCompileGroup from body.filter. */ b => { b.bookCompileGroup = 'front'; });
        if (documents.length) documents.push(WriterModel.pageBreakBlock());
      } else if (previousKind === 'scene' && (project.separator || '').trim()) documents.push({ ...WriterModel.emptyParagraph(), text: project.separator, align: 'center', bookSceneBreak: true, bookGroup: 'body' });
      const ids = new Map();
      for (const value of [...body, ...(scene.doc.styles || []), ...(scene.doc.footnotes || []), ...(scene.doc.objects || []), ...(scene.doc.fields || []), ...(scene.doc.citations?.sources || [])]) if (value.id) ids.set(value.id, n.id + '-' + value.id);
      /** Compute remap. */
      function remap(value) {
        if (!value || typeof value !== 'object') return;
        for (const key of Object.keys(value)) {
          if (typeof value[key] === 'string' && (key === 'id' || /Id$|_id$/.test(key)) && ids.has(value[key])) value[key] = ids.get(value[key]);
          else if (typeof value[key] === 'object') remap(value[key]);
        }
      }
      const group = n.kind === 'front' ? 'front' : n.kind === 'back' ? 'back' : 'body';
      body.forEach(/** Update b.bookGroup, b.bookNoFolio, b.bookItemId from body. */ b => { b.bookGroup = group; b.bookNoFolio = n.cover || n.kind === 'front' && /^(title page|copyright)$/i.test(n.title); b.bookItemId = n.id; });
      body.forEach(remap);
      for (const key of ['styles', 'footnotes', 'objects', 'fields']) for (const value of scene.doc[key] || []) { const next = clone(value); remap(next); collected[key].push(next); }
      for (const source of scene.doc.citations?.sources || []) { const next = clone(source); remap(next); collected.sources.push(next); }
      documents.push(...body); previousKind = n.kind;
    }
    const result = documentFor(project.title); result.content = documents.length ? documents : [WriterModel.emptyParagraph()];
    if (firstSetup) result.pageSetup = firstSetup;
    result.styles.push(...collected.styles); result.footnotes = collected.footnotes; result.objects = collected.objects; result.fields = collected.fields; result.citations.sources = collected.sources;
    result.meta = { title: project.title, locale: project.language, book: { author: project.author, isbn: project.isbn, projectCompile: true } };
    for (const block of result.content) if (block.type === 'toc' && block.bookContents) block.entries = result.content.filter(/** Check b.type against heading and exclude b.book compile group against front. */ b => b.type === 'heading' && b.bookCompileGroup !== 'front').map(/** Build a result with headingId, text, level. */ b => ({ headingId: b.id, text: b.text, level: b.level || 1 }));
    if (options.preset === 'submission') {
      result.pageSetup = { size: 'letter', width: 816, height: 1056, orientation: 'portrait', margins: { top: 96, right: 96, bottom: 96, left: 96 }, columns: 1, background: '#ffffff' };
      result.styles.forEach(/** Update s.fontFamily, s.fontSize, s.lineHeight from result.styles. */ s => { s.fontFamily = 'Times New Roman, serif'; s.fontSize = 12; s.lineHeight = 2; s.spaceAfter = 0; s.color = '#000000'; });
      result.content.forEach(/** Update b.fontFamily, b.fontSize, b.color from result.content. */ b => { if (typeof b.text === 'string') { b.fontFamily = 'Times New Roman, serif'; b.fontSize = 12; b.color = '#000000'; } });
      result.sections[0].header = { enabled: true, content: [{ ...WriterModel.emptyParagraph(), text: [project.author, project.title].filter(Boolean).join(' / ') }], right: '', bookPageNumbers: true };
      result.sections[0].footer.pageNumbers = false;
      result.sections[0].footer.enabled = false;
    } else if (options.preset === 'paperback' && typeof WriterPublishing === 'undefined') return WriterBook.format(result, 'trade');
    if (typeof WriterPublishing !== 'undefined') return WriterPublishing.apply(result, { ...(project.compileSettings || {}), ...options });
    return result;
  }
  /** Compute search. Returns hits. */
  async function search(project, query) {
    const term = String(query || '').trim().toLocaleLowerCase(); if (!term) return [];
    const titles = new Map(project.nodes.map(/** Build a result tuple. */ n => [n.id, n.title]));
    // Cursor processing avoids loading all rich-text scene documents into memory.
    const hits = await transaction(['scenes'], 'readonly', /** Complete transaction; create a new Promise. */ stores => new Promise(/** Connect completion and rejection for the search promise. */ (resolve, reject) => {
      const output = [], request = stores.scenes.index('projectId').openCursor(project.id);
      request.onerror = /** Compute request.onerror. Returns the result of reject. */ () => reject(request.error);
      request.onsuccess = /** Compute request.onsuccess. */ () => {
        const cursor = request.result; if (!cursor) { resolve(output); return; }
        const scene = cursor.value, title = titles.get(scene.id);
        if (title) {
          const position = (scene.text || '').toLocaleLowerCase().indexOf(term);
          if (position >= 0 || title.toLocaleLowerCase().includes(term)) output.push({ type: 'manuscript', id: scene.id, title, excerpt: (scene.text || '').slice(Math.max(0, position - 40), Math.max(140, position + 140)) });
        }
        cursor.continue();
      };
    }));
    for (const type of ['bible', 'notes']) for (const entry of project[type]) if (JSON.stringify(entry).toLocaleLowerCase().includes(term)) hits.push({ type, id: entry.id, title: entry.name || entry.title, excerpt: entry.description || entry.text || '' });
    for (const entry of await all('attachments', project.id)) if (entry.name.toLocaleLowerCase().includes(term)) hits.push({ type: 'attachment', id: entry.id, title: entry.name, excerpt: entry.type || 'Reference file' });
    return hits;
  }
  /** Compute archive. Returns bundle. */
  async function archive(project) {
    const bundle = await transaction(['projects', 'scenes', 'snapshots', 'attachments', 'drafts'], 'readonly', /** Complete transaction; build a result with format, version, exportedAt, project, scenes, snapshots. */ async stores => {
      const current = await req(stores.projects.get(project.id)); if (!current) throw Error('Project not found');
      return { format: 'more-book-project', version: 1, exportedAt: new Date().toISOString(), project: current,
        scenes: await req(stores.scenes.index('projectId').getAll(project.id)), snapshots: await req(stores.snapshots.index('projectId').getAll(project.id)), attachments: await req(stores.attachments.index('projectId').getAll(project.id)), drafts: await req(stores.drafts.index('projectId').getAll(project.id)) };
    });
    const attachments = bundle.attachments;
    for (const item of attachments) {
      const bytes = new Uint8Array(await item.blob.arrayBuffer());
      let binary = ''; for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      item.data = btoa(binary); delete item.blob;
    }
    return bundle;
  }
  /** Restore bundle. Returns project. */
  async function restore(bundle) {
    if (!bundle || bundle.format !== 'more-book-project' || bundle.version !== 1 || !bundle.project || !Array.isArray(bundle.project.nodes) || !Array.isArray(bundle.scenes)) throw Error('Not a supported More book archive');
    const project = clone(bundle.project), id = uid('book');
    if (!Array.isArray(project.bible) || !Array.isArray(project.notes) || !project.activity || typeof project.activity !== 'object') throw Error('Project metadata is incomplete');
    const nodeIds = new Set(project.nodes.map(/** Select n.id. */ n => n.id));
    if (nodeIds.size !== project.nodes.length || project.nodes.some(/** Select n.parent id and exclude node ids.has. */ n => n.parentId && !nodeIds.has(n.parentId)) || ordered(project).length !== project.nodes.length) throw Error('Invalid manuscript structure');
    if (project.nodes.some(/** Exclude bundle.scenes.some. */ n => !bundle.scenes.some(/** Match s.id to n.id and select s.doc and check whether array. */ s => s.id === n.id && s.doc && Array.isArray(s.doc.content)))) throw Error('Archive has missing scenes');
    const deletedNodes = (project.trash || []).flatMap(/** Complete flatMap; select t.nodes or build a result tuple. */ t => t.nodes || []);
    if (deletedNodes.some(/** Check membership in node ids or exclude bundle.scenes.some. */ n => nodeIds.has(n.id) || !bundle.scenes.some(/** Match s.id to n.id and select s.doc and check whether array. */ s => s.id === n.id && s.doc && Array.isArray(s.doc.content)))) throw Error('Invalid deleted manuscript items');
    const mapping = new Map([...project.nodes, ...deletedNodes, ...bundle.scenes].map(/** Build a result tuple. */ n => [n.id, uid('node')]));
    const attachmentIds = new Map((bundle.attachments || []).map(/** Build a result tuple. */ a => [a.id, uid('attachment')]));
    if (project.cover) project.cover = attachmentIds.get(project.cover) || '';
    for (const entry of project.trash || []) { entry.id = uid('deleted'); entry.rootId = mapping.get(entry.rootId); entry.beforeId = mapping.get(entry.beforeId) || null; }
    [...project.nodes, ...deletedNodes].forEach(/** Update n.id, n.parentId from the current entry. */ n => { n.id = mapping.get(n.id); n.parentId = mapping.get(n.parentId) || null; });
    project.historyUndo = []; project.historyRedo = [];
    project.id = id; project.revision = 0; project.updatedAt = Date.now(); project.aiAssistOptIn = false;
    for (const entry of project.bible || []) if (entry.imageAttachmentId) entry.imageAttachmentId = attachmentIds.get(entry.imageAttachmentId) || '';
    for (const entry of [...(project.bible || []), ...(project.notes || [])]) if (entry.sceneIds) entry.sceneIds = entry.sceneIds.map(/** Read the supplied value. */ key => mapping.get(key)).filter(Boolean);
    await transaction(['projects', 'scenes', 'snapshots', 'attachments', 'drafts'], 'readwrite', /** Complete transaction; run req and stores.projects.add. */ async stores => {
      await req(stores.projects.add(project));
      for (const scene of bundle.scenes.filter(/** Check membership in mapping. */ s => mapping.has(s.id))) await req(stores.scenes.add({ ...scene, id: mapping.get(scene.id), projectId: id }));
      for (const snap of bundle.snapshots || []) await req(stores.snapshots.add({ ...snap, id: uid('snapshot'), nodeId: mapping.get(snap.nodeId) || uid('node'), projectId: id }));
      for (const draft of bundle.drafts || []) await req(stores.drafts.add({ ...draft, id: uid('draft'), nodeId: mapping.get(draft.nodeId) || uid('node'), projectId: id }));
      for (const attachment of bundle.attachments || []) {
        const bytes = Uint8Array.from(atob(attachment.data || ''), /** Complete Uint8Array.from; compute char code at. */ c => c.charCodeAt(0));
        await req(stores.attachments.add({ ...attachment, id: attachmentIds.get(attachment.id), projectId: id, blob: new Blob([bytes], { type: attachment.type }) }));
      }
    });
    return project;
  }
  /** Attach project id and file. Returns record. */
  async function attach(projectId, file) {
    if (file.size > 20 * 1024 * 1024) throw Error('Keep each reference file under 20 MB.');
    const record = { id: uid('attachment'), projectId, name: file.name, type: file.type, bytes: file.size, blob: file, at: Date.now() };
    await transaction(['attachments', 'projects'], 'readwrite', /** Complete transaction; run req and Error. */ async stores => {
      const project = await req(stores.projects.get(projectId)); if (!project) throw Error('Project not found.');
      await req(stores.attachments.add(record)); project.revision++; project.updatedAt = Date.now(); await req(stores.projects.put(project));
    }); return record;
  }
  /** Compute cover. Returns the result of transaction. */
  async function cover(project, file, src, aspect) {
    if (file.size > 3 * 1024 * 1024 || !/^image\/(png|jpeg)$/.test(file.type)) throw Error('Choose a PNG or JPEG cover under 3 MB.');
    return transaction(['projects', 'scenes', 'attachments', 'snapshots'], 'readwrite', /** Complete transaction; build a result with project, id. */ async stores => {
      const current = await req(stores.projects.get(project.id));
      if (!current || current.revision !== project.revision) throw Error('The project changed. Reopen it before changing the cover.');
      let item = current.nodes.find(/** Check n.kind against front and select n.cover. */ n => n.kind === 'front' && n.cover);
      const record = item ? await req(stores.scenes.get(item.id)) : null;
      if (!item) { item = node('front', 'Cover'); item.cover = true; current.nodes.unshift(item); }
      const doc = record ? clone(record.doc) : WriterBook.format(documentFor('Cover'), 'trade');
      if (record) await req(stores.snapshots.add({ id: uid('snapshot'), projectId: project.id, nodeId: item.id, doc: record.doc, label: 'Before cover replacement', kind: 'manual', at: Date.now() }));
      doc.content = doc.content.filter(/** Exclude b.book cover and exclude. */ b => !b.bookCover && !(b.type === 'paragraph' && !b.text));
      const width = Math.min(456, 640 * aspect), figure = WriterModel.figureBlock(src, { width, height: width / aspect, alt: current.title + ' cover' }); figure.bookCover = true;
      doc.content.unshift(figure); item.revision = (record?.revision || 0) + 1; item.words = words(doc);
      const attachment = { id: uid('attachment'), projectId: project.id, name: file.name, type: file.type, bytes: file.size, blob: file, at: Date.now() };
      await req(stores.attachments.add(attachment)); current.cover = attachment.id;
      current.revision++; current.updatedAt = Date.now();
      await req(stores.scenes.put({ id: item.id, projectId: project.id, doc, text: text(doc), revision: item.revision }));
      await req(stores.projects.put(current)); return { project: current, id: item.id };
    });
  }
  /** Read archive. Returns the parsed JSON value. */
  function readArchive(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes[0] === 123) return JSON.parse(new TextDecoder().decode(bytes));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 0;
    while (offset + 30 <= bytes.length && view.getUint32(offset, true) === 0x04034b50) {
      const method = view.getUint16(offset + 8, true), size = view.getUint32(offset + 18, true), length = view.getUint16(offset + 26, true), extra = view.getUint16(offset + 28, true);
      const start = offset + 30 + length + extra;
      if (start + size > bytes.length) throw Error('Truncated project archive');
      const name = new TextDecoder().decode(bytes.subarray(offset + 30, offset + 30 + length));
      if (name === 'project.json') {
        if (method !== 0) throw Error('Open a More-created project archive');
        const payload = bytes.subarray(start, start + size);
        if (WriterExport.crc32(payload) !== view.getUint32(offset + 14, true)) throw Error('Project archive checksum failed. Restore an intact backup.');
        return JSON.parse(new TextDecoder().decode(payload));
      }
      offset = start + size;
    }
    throw Error('Open a More book project ZIP or JSON archive');
  }
  return { STATUS, KINDS, uid, clone, node, ordered, descendants, move, history, remove, restoreDeleted, stageDraft, recover, dismissRecovery, create, importBook, sample, update, add, saveScene, split, merge, duplicate, replace, referenceImage, correctWriting, compile, search, archive, restore, attach, cover, readArchive, get, all, text, words, documentFor, transaction };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterProject = WriterProject;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterProject;
