/* Folder backups are independent from browser site data. No cloud service is used. */
const WriterProtection = (/** Initialize the protection module in its private scope. */ () => {
  'use strict';
  const P = /** Compute p. Returns writer project. */ () => WriterProject;
  const defaults = /** Compute defaults. Returns an object containing id, enabled, intervalMinutes, retention, files, lastBackupAt. */ id => ({ id, enabled: false, intervalMinutes: 5, retention: 10, files: [], lastBackupAt: 0, lastRevision: -1, error: '', generation: 0 });
  const load = /** Load id. Returns an object. */ async id => ({ ...defaults(id), ...(await P().get('protection', id) || {}) });
  const save = /** Save config. Returns the result of P.transaction. */ config => P().transaction(['protection'], 'readwrite', /** Complete P.transaction; create a new Promise. */ stores => new Promise(/** Connect completion and rejection for the protection promise. */ (resolve, reject) => {
    const request = stores.protection.put(config); request.onsuccess = resolve; request.onerror = /** Compute request.onerror. Returns the result of reject. */ () => reject(request.error);
  }));
  /** Commit status. Returns the result of P.transaction. */
  async function commitStatus(id, generation, patch) {
    return P().transaction(['protection'], 'readwrite', /** Complete P.transaction; report success. */ async stores => {
      const current = await new Promise(/** Connect completion and rejection for the commit status promise. */ (resolve, reject) => { const r = stores.protection.get(id); r.onsuccess = /** Compute r.onsuccess. Returns the result of resolve. */ () => resolve(r.result); r.onerror = /** Compute r.onerror. Returns the result of reject. */ () => reject(r.error); });
      if (!current || (current.generation || 0) !== generation) return false;
      Object.assign(current, patch);
      await new Promise(/** Connect completion and rejection for the commit status promise. */ (resolve, reject) => { const r = stores.protection.put(current); r.onsuccess = resolve; r.onerror = /** Compute r.onerror. Returns the result of reject. */ () => reject(r.error); }); return true;
    });
  }
  const permission = /** Compute permission. Returns the value selected by the condition. */ directory => directory.queryPermission ? directory.queryPermission({ mode: 'readwrite' }) : Promise.resolve('granted');
  /** Compute zip. Returns the result of WriterExport.zipStore. */
  function zip(bundle) { return WriterExport.zipStore([{ name: 'project.json', data: JSON.stringify(bundle) }]); }
  // A new file is fully closed before any older backup is rotated out.
  /** Write archive. Returns an object containing name, files, obsolete. */
  async function writeArchive(directory, bundle, retained = [], retention = 10) {
    const name = 'more-' + bundle.project.id + '-' + Date.now() + '-' + P().uid('backup') + '.morebook.zip';
    let writable;
    try {
      const file = await directory.getFileHandle(name, { create: true });
      writable = await file.createWritable(); await writable.write(zip(bundle)); await writable.close();
    } catch (error) {
      if (writable) try { await writable.abort(); } catch (_) {}
      try { await directory.removeEntry(name); } catch (_) {}
      throw error;
    }
    return { name, files: [...retained, name], obsolete: [...retained, name].slice(0, -Math.max(2, retention)) };
  }
  /** Start project and flush and input and input. Returns an object containing status, run, enable, reconnect, settings, disable. */
  function start(project, flush, changed = /** Use an empty fallback when this callback has no work. */ () => {}, emergencyDraft = /** Complete the local start callback. */ () => null) {
    let busy = false, stopped = false, idle = Promise.resolve(), finish;
    const id = project().id;
    /** Compute status. Returns an object containing supported, permission. */
    async function status() {
      const config = await load(id);
      return { ...config, supported: typeof window.showDirectoryPicker === 'function', permission: config.directory ? await permission(config.directory).catch(/** Handle a rejected status operation. */ () => 'denied') : 'prompt' };
    }
    /** Compute run. Returns the result of run. Performs a network request. */
    async function run(force = false) {
      if (stopped) return;
      if (busy) { await idle; if (force) return run(true); return; }
      let generation;
      busy = true; idle = new Promise(/** Connect completion and rejection for the run promise. */ resolve => { finish = resolve; });
      try {
        const execute = /** Compute execute. */ async () => {
          const config = await load(id); generation = config.generation || 0;
          if (!config.enabled || !config.directory) return;
          if (await permission(config.directory) !== 'granted') { config.error = 'Folder access needs to be reconnected. Automatic backups are paused.'; await commitStatus(id, generation, { error: config.error }); changed(); return; }
          if (!force && (Date.now() - config.lastBackupAt < config.intervalMinutes * 60000)) return;
          let saveError; try { await flush(); } catch (error) { saveError = error; }
          const bundle = await P().archive(project());
          if (saveError) { const draft = emergencyDraft(); if (draft) bundle.drafts.push(draft); }
          const draftStamp = (bundle.drafts || []).map(/** Complete map. */ d => d.id + ':' + d.at).sort().join('|') + ':' + (bundle.snapshots || []).filter(/** Check s.kind against recovery. */ s => s.kind === 'recovery').map(/** Select s.id. */ s => s.id).sort().join('|');
          if (!force && config.lastRevision === bundle.project.revision && config.lastDraftStamp === draftStamp) return;
          const written = await writeArchive(config.directory, bundle, config.files, config.retention);
          // Persist the successful new backup before touching any old one. On failure all old backups remain.
          config.files = written.files; config.lastBackupAt = Date.now(); config.lastRevision = bundle.project.revision; config.lastDraftStamp = draftStamp; config.error = saveError ? 'A backup was written, but the main save needs attention. Review interrupted writing in Protection.' : '';
          if (!await commitStatus(id, generation, { files: config.files, lastBackupAt: config.lastBackupAt, lastRevision: config.lastRevision, lastDraftStamp: draftStamp, error: config.error })) return;
          const retained = [...config.files];
          for (const name of written.obsolete) {
            // Never rotate unknown/user files, even if browser settings were corrupted.
            if (!name.startsWith('more-' + id + '-') || !name.endsWith('.morebook.zip')) continue;
            try { await config.directory.removeEntry(name); retained.splice(retained.indexOf(name), 1); }
            catch (error) { if (error.name === 'NotFoundError') retained.splice(retained.indexOf(name), 1); else config.error = 'The latest backup is safe, but an older backup could not be removed.'; }
          }
          config.files = retained; await commitStatus(id, generation, { files: retained, error: config.error }); changed();
        };
        if (navigator.locks) await navigator.locks.request('more-book-backup:' + id, { ifAvailable: true }, /** Complete navigator.locks.request; compute execute or reuse undefined. */ lock => lock ? execute() : undefined);
        else await execute();
      } catch (error) {
        const config = await load(id); config.error = 'Backup failed: ' + (error.message || 'The folder may be unavailable.'); if (generation !== undefined) await commitStatus(id, generation, { error: config.error }); changed();
        if (force) throw error;
      } finally { busy = false; finish(); }
    }
    /** Compute enable. */
    async function enable() {
      if (typeof window.showDirectoryPicker !== 'function') throw Error('Automatic folder backups need Chrome or Edge on a desktop using HTTPS or localhost. You can still download project ZIP backups.');
      // Keep the picker directly in the user gesture; do not await a save first.
      const directory = await window.showDirectoryPicker({ id: 'more-book-backups', mode: 'readwrite' });
      const config = await load(id);
      // Rotation tracks only files created by this app in this exact folder.
      const same = config.directory && directory.isSameEntry && await directory.isSameEntry(config.directory);
      Object.assign(config, { directory, enabled: true, error: '', lastRevision: -1, lastBackupAt: 0, files: same ? config.files : [] });
      config.generation = (config.generation || 0) + 1; await save(config); await run(true); changed();
    }
    /** Compute reconnect. Returns the result of enable. */
    async function reconnect() {
      const config = await load(id); if (!config.directory) return enable();
      if (config.directory.requestPermission && await config.directory.requestPermission({ mode: 'readwrite' }) !== 'granted') throw Error('Folder permission was not granted. Existing backups have been kept.');
      config.enabled = true; config.error = ''; config.generation = (config.generation || 0) + 1; await save(config); await run(true);
    }
    /** Compute settings. */
    async function settings(intervalMinutes, retention) {
      const config = await load(id); config.intervalMinutes = Math.max(1, Math.min(60, Number(intervalMinutes) || 5)); config.retention = Math.max(2, Math.min(30, Number(retention) || 10)); config.generation = (config.generation || 0) + 1; await save(config); changed();
    }
    /** Compute disable. */
    async function disable() { const config = await load(id); config.enabled = false; config.error = ''; config.generation = (config.generation || 0) + 1; await save(config); changed(); }
    const timer = setInterval(/** Defer run.catch and run until this scheduled callback. */ () => run().catch(/** Ignore this rejected optional operation. */ () => {}), 30000);
    const startup = setTimeout(/** Defer run.catch and run until this scheduled callback. */ () => run().catch(/** Ignore this rejected optional operation. */ () => {}), 1000);
    return { status, run, enable, reconnect, settings, disable, /** Stop the supplied value. */ stop() { stopped = true; clearInterval(timer); clearTimeout(startup); } };
  }
  return { start, load, writeArchive, zip };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterProtection = WriterProtection;
