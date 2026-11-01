/**
 * local-store.js — IndexedDB key/value helpers for large local autosaves.
 * localStorage stays optional backup for small payloads / unload flush.
 */
const LocalStore = (() => {
  const DB_NAME = 'more_local_v1';
  const DB_VER = 1;
  const STORE = 'kv';

  let _dbPromise = null;

  function _open() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('idb open failed'));
    });
  }

  function _db() {
    if (!_dbPromise) {
      _dbPromise = _open().catch((err) => {
        _dbPromise = null;
        throw err;
      });
    }
    return _dbPromise;
  }

  /** Open IndexedDB ahead of unload so a hard refresh can commit the put. */
  function warm() {
    return _db().then(() => true).catch(() => false);
  }

  async function set(key, value) {
    const db = await _db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('idb put failed'));
      tx.onabort = () => reject(tx.error || new Error('idb put aborted'));
    });
  }

  async function get(key) {
    const db = await _db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('idb get failed'));
    });
  }

  async function del(key) {
    const db = await _db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('idb delete failed'));
    });
  }

  return { set, get, del, warm };
})();

if (typeof globalThis !== 'undefined') globalThis.LocalStore = LocalStore;
