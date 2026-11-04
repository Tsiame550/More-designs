/**
 * local-store.js — IndexedDB key/value helpers for large local autosaves.
 * localStorage stays optional backup for small payloads / unload flush.
 */
const LocalStore = (/** Initialize the local store module in its private scope. */ () => {
  const DB_NAME = 'more_local_v1';
  const DB_VER = 1;
  const STORE = 'kv';

  let _dbPromise = null;

  /** Open the supplied value. Returns a new Promise value. */
  function _open() {
    return new Promise(/** Connect completion and rejection for the open promise. */ (resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = /** Compute req.onupgradeneeded. Accesses database state. */ () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = /** Compute req.onsuccess. Returns the result of resolve. */ () => resolve(req.result);
      req.onerror = /** Compute req.onerror. Returns the result of reject. */ () => reject(req.error || new Error('idb open failed'));
    });
  }

  /** Compute db. Returns db promise. */
  function _db() {
    if (!_dbPromise) {
      _dbPromise = _open().catch(/** Handle a rejected db operation. */ (err) => {
        _dbPromise = null;
        throw err;
      });
    }
    return _dbPromise;
  }

  /** Open IndexedDB ahead of unload so a hard refresh can commit the put. */
  function warm() {
    return _db().then(/** Report success. */ () => true).catch(/** Handle a rejected warm operation. */ () => false);
  }

  /** Set key and value. Returns a new Promise value. */
  async function set(key, value) {
    const db = await _db();
    return new Promise(/** Connect completion and rejection for the set promise. Accesses database state. */ (resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = /** Compute tx.oncomplete. Returns the result of resolve. */ () => resolve(true);
      tx.onerror = /** Compute tx.onerror. Returns the result of reject. */ () => reject(tx.error || new Error('idb put failed'));
      tx.onabort = /** Compute tx.onabort. Returns the result of reject. */ () => reject(tx.error || new Error('idb put aborted'));
    });
  }

  /** Read key. Returns a new Promise value. */
  async function get(key) {
    const db = await _db();
    return new Promise(/** Connect completion and rejection for the get promise. Accesses database state. */ (resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = /** Compute req.onsuccess. Returns the result of resolve. */ () => resolve(req.result);
      req.onerror = /** Compute req.onerror. Returns the result of reject. */ () => reject(req.error || new Error('idb get failed'));
    });
  }

  /** Compute del. Returns a new Promise value. */
  async function del(key) {
    const db = await _db();
    return new Promise(/** Connect completion and rejection for the del promise. Accesses database state. */ (resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = /** Compute tx.oncomplete. Returns the result of resolve. */ () => resolve(true);
      tx.onerror = /** Compute tx.onerror. Returns the result of reject. */ () => reject(tx.error || new Error('idb delete failed'));
    });
  }

  return { set, get, del, warm };
})();

if (typeof globalThis !== 'undefined') globalThis.LocalStore = LocalStore;
