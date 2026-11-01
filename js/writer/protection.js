/* Folder backups are independent from browser site data. No cloud service is used. */
const WriterProtection = (() => {
  'use strict';
  const P = () => WriterProject;
  const defaults = id => ({ id, enabled: false, intervalMinutes: 5, retention: 10, files: [], lastBackupAt: 0, lastRevision: -1, error: '', generation: 0 });
  const load = async id => ({ ...defaults(id), ...(await P().get('protection', id) || {}) });
  const save = config => P().transaction(['protection'], 'readwrite', stores => new Promise((resolve, reject) => {
    const request = stores.protection.put(config); request.onsuccess = resolve; request.onerror = () => reject(request.error);
  }));
  async function commitStatus(id, generation, patch) {
    return P().transaction(['protection'], 'readwrite', async stores => {
      const current = await new Promise((resolve, reject) => { const r = stores.protection.get(id); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      if (!current || (current.generation || 0) !== generation) return false;
      Object.assign(current, patch);
      await new Promise((resolve, reject) => { const r = stores.protection.put(current); r.onsuccess = resolve; r.onerror = () => reject(r.error); }); return true;
    });
  }
  const permission = directory => directory.queryPermission ? directory.queryPermission({ mode: 'readwrite' }) : Promise.resolve('granted');
  function zip(bundle) { return WriterExport.zipStore([{ name: 'project.json', data: JSON.stringify(bundle) }]); }
  // A new file is fully closed before any older backup is rotated out.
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
  function start(project, flush, changed = () => {}, emergencyDraft = () => null) {
    let busy = false, stopped = false, idle = Promise.resolve(), finish;
    const id = project().id;
    async function status() {
      const config = await load(id);
      return { ...config, supported: typeof window.showDirectoryPicker === 'function', permission: config.directory ? await permission(config.directory).catch(() => 'denied') : 'prompt' };
    }
    async function run(force = false) {
      if (stopped) return;
      if (busy) { await idle; if (force) return run(true); return; }
      let generation;
      busy = true; idle = new Promise(resolve => { finish = resolve; });
      try {
        const execute = async () => {
          const config = await load(id); generation = config.generation || 0;
          if (!config.enabled || !config.directory) return;
          if (await permission(config.directory) !== 'granted') { config.error = 'Folder access needs to be reconnected. Automatic backups are paused.'; await commitStatus(id, generation, { error: config.error }); changed(); return; }
          if (!force && (Date.now() - config.lastBackupAt < config.intervalMinutes * 60000)) return;
          let saveError; try { await flush(); } catch (error) { saveError = error; }
          const bundle = await P().archive(project());
          if (saveError) { const draft = emergencyDraft(); if (draft) bundle.drafts.push(draft); }
          const draftStamp = (bundle.drafts || []).map(d => d.id + ':' + d.at).sort().join('|') + ':' + (bundle.snapshots || []).filter(s => s.kind === 'recovery').map(s => s.id).sort().join('|');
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
        if (navigator.locks) await navigator.locks.request('more-book-backup:' + id, { ifAvailable: true }, lock => lock ? execute() : undefined);
        else await execute();
      } catch (error) {
        const config = await load(id); config.error = 'Backup failed: ' + (error.message || 'The folder may be unavailable.'); if (generation !== undefined) await commitStatus(id, generation, { error: config.error }); changed();
        if (force) throw error;
      } finally { busy = false; finish(); }
    }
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
    async function reconnect() {
      const config = await load(id); if (!config.directory) return enable();
      if (config.directory.requestPermission && await config.directory.requestPermission({ mode: 'readwrite' }) !== 'granted') throw Error('Folder permission was not granted. Existing backups have been kept.');
      config.enabled = true; config.error = ''; config.generation = (config.generation || 0) + 1; await save(config); await run(true);
    }
    async function settings(intervalMinutes, retention) {
      const config = await load(id); config.intervalMinutes = Math.max(1, Math.min(60, Number(intervalMinutes) || 5)); config.retention = Math.max(2, Math.min(30, Number(retention) || 10)); config.generation = (config.generation || 0) + 1; await save(config); changed();
    }
    async function disable() { const config = await load(id); config.enabled = false; config.error = ''; config.generation = (config.generation || 0) + 1; await save(config); changed(); }
    const timer = setInterval(() => run().catch(() => {}), 30000);
    const startup = setTimeout(() => run().catch(() => {}), 1000);
    return { status, run, enable, reconnect, settings, disable, stop() { stopped = true; clearInterval(timer); clearTimeout(startup); } };
  }
  return { start, load, writeArchive, zip };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterProtection = WriterProtection;
