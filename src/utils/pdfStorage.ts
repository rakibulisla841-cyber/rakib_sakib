import type { Voter } from '../types/voter';

/**
 * High-capacity local-only storage engine using IndexedDB v3 with:
 * - Raw Blob/File storage (zero extra ArrayBuffer copies -> supports 50MB-200MB+ PDFs)
 * - Per-file voter chunk storage (`voters_by_file`) so adding a new large file
 *   never re-serializes previously saved files
 * - Automatic DataCloneError fallback (Blob -> ArrayBuffer) for older Android WebViews
 * - Graceful in-memory fallback if IndexedDB is blocked/restricted in private mode or iframe
 * - Persistent storage request so mobile browsers don't evict uploaded files
 */

const DB_NAME = 'voter_slip_pdfs_local';
const DB_VERSION = 3;
const PDF_STORE = 'pdfs';
const META_STORE = 'meta';
const VOTERS_BY_FILE_STORE = 'voters_by_file';
const LEGACY_VOTERS_KEY = 'all_voters';

// In-memory fallbacks (used only if IndexedDB is blocked/full/unavailable)
const memoryPdfBlobs = new Map<string, Blob>();
const memoryVotersByFile = new Map<string, Voter[]>();

let cachedDbPromise: Promise<IDBDatabase | null> | null = null;
let persistRequested = false;

export interface SaveBlobResult {
  ok: boolean;
  mode: 'idb' | 'memory';
  error?: string;
}

export function requestPersistentStorage(): void {
  if (persistRequested) return;
  persistRequested = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function getEstimatedQuotaInfo(): Promise<{ usage: number; quota: number } | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
      return navigator.storage
        .estimate()
        .then((est) => ({
          usage: est.usage || 0,
          quota: est.quota || 0,
        }))
        .catch(() => null);
    }
  } catch {
    // ignore
  }
  return Promise.resolve(null);
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      if (!db) cachedDbPromise = null;
      resolve(db);
    };

    // Never hang indefinitely on blocked DB upgrades in mobile WebViews / iframes
    const timer = setTimeout(() => finish(null), 5000);

    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PDF_STORE)) {
          db.createObjectStore(PDF_STORE);
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE);
        }
        if (!db.objectStoreNames.contains(VOTERS_BY_FILE_STORE)) {
          db.createObjectStore(VOTERS_BY_FILE_STORE);
        }
      };

      req.onblocked = () => {
        clearTimeout(timer);
        finish(null);
      };

      req.onsuccess = () => {
        clearTimeout(timer);
        const db = req.result;
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // ignore
          }
          cachedDbPromise = null;
        };
        finish(db);
      };

      req.onerror = () => {
        clearTimeout(timer);
        finish(null);
      };
    } catch {
      clearTimeout(timer);
      finish(null);
    }
  });

  return cachedDbPromise;
}

function putValue(db: IDBDatabase, storeName: string, key: string, value: unknown): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

function toBlob(data: Blob | ArrayBuffer): Blob {
  if (data instanceof Blob) return data;
  return new Blob([data], { type: 'application/pdf' });
}

export async function savePdfBlob(fileId: string, data: Blob | ArrayBuffer): Promise<SaveBlobResult> {
  requestPersistentStorage();
  const blob = toBlob(data);

  // Keep memory copy only if IDB fails so large files never waste double RAM on success
  try {
    const db = await openDb();
    if (!db) {
      memoryPdfBlobs.set(fileId, blob);
      return { ok: true, mode: 'memory' };
    }

    try {
      // Primary: store Blob/File directly (most memory-efficient, supports very large files)
      await putValue(db, PDF_STORE, fileId, blob);
      memoryPdfBlobs.delete(fileId);
      return { ok: true, mode: 'idb' };
    } catch (firstErr) {
      // Compatibility fallback for older Android WebViews that throw DataCloneError on File/Blob
      const errName = firstErr instanceof Error ? firstErr.name : '';
      if (errName === 'DataCloneError' || errName === 'InvalidStateError') {
        const ab = data instanceof Blob ? await data.arrayBuffer() : data;
        await putValue(db, PDF_STORE, fileId, ab);
        memoryPdfBlobs.delete(fileId);
        return { ok: true, mode: 'idb' };
      }
      throw firstErr;
    }
  } catch (err) {
    // Graceful in-memory fallback so the user can STILL view/search/crop the uploaded PDF immediately
    memoryPdfBlobs.set(fileId, blob);
    const msg = err instanceof Error ? err.message : String(err || '');
    return { ok: true, mode: 'memory', error: msg };
  }
}

export async function loadPdfBlob(fileId: string): Promise<ArrayBuffer | null> {
  const memHit = memoryPdfBlobs.get(fileId);
  if (memHit) {
    try {
      return await memHit.arrayBuffer();
    } catch {
      return null;
    }
  }

  try {
    const db = await openDb();
    if (!db) return null;
    const res = await new Promise<Blob | ArrayBuffer | undefined>((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readonly');
      const req = tx.objectStore(PDF_STORE).get(fileId);
      req.onsuccess = () => resolve(req.result as Blob | ArrayBuffer | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!res) return null;
    if (res instanceof Blob) return await res.arrayBuffer();
    return res;
  } catch {
    return null;
  }
}

export async function deletePdfBlob(fileId: string): Promise<void> {
  memoryPdfBlobs.delete(fileId);
  memoryVotersByFile.delete(fileId);
  try {
    const db = await openDb();
    if (!db) return;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PDF_STORE, VOTERS_BY_FILE_STORE], 'readwrite');
      tx.objectStore(PDF_STORE).delete(fileId);
      tx.objectStore(VOTERS_BY_FILE_STORE).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function clearAllPdfBlobs(): Promise<void> {
  memoryPdfBlobs.clear();
  memoryVotersByFile.clear();
  try {
    const db = await openDb();
    if (!db) return;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PDF_STORE, META_STORE, VOTERS_BY_FILE_STORE], 'readwrite');
      tx.objectStore(PDF_STORE).clear();
      tx.objectStore(META_STORE).clear();
      tx.objectStore(VOTERS_BY_FILE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

/**
 * Save voters for a single file (fast O(file_size), never re-clones all other files).
 */
export async function saveFileVoters(fileId: string, voters: Voter[]): Promise<boolean> {
  memoryVotersByFile.set(fileId, voters);
  try {
    const db = await openDb();
    if (!db) return false;
    await putValue(db, VOTERS_BY_FILE_STORE, fileId, voters);
    memoryVotersByFile.delete(fileId);
    return true;
  } catch {
    return false;
  }
}

export async function deleteFileVoters(fileId: string): Promise<void> {
  memoryVotersByFile.delete(fileId);
  try {
    const db = await openDb();
    if (!db) return;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(VOTERS_BY_FILE_STORE, 'readwrite');
      tx.objectStore(VOTERS_BY_FILE_STORE).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

/**
 * Loads all voters across per-file IndexedDB entries (and migrates legacy single-key
 * `meta.all_voters` automatically if present).
 */
export async function loadAllVotersFromDb(): Promise<Voter[] | null> {
  try {
    const db = await openDb();
    if (!db) {
      if (memoryVotersByFile.size === 0) return null;
      return Array.from(memoryVotersByFile.values()).flat();
    }

    const fromPerFile = await new Promise<Voter[][]>((resolve, reject) => {
      const tx = db.transaction(VOTERS_BY_FILE_STORE, 'readonly');
      const req = tx.objectStore(VOTERS_BY_FILE_STORE).getAll();
      req.onsuccess = () => resolve((req.result as Voter[][]) || []);
      req.onerror = () => reject(req.error);
    });

    if (fromPerFile.length > 0) {
      const merged = fromPerFile.flat();
      return merged;
    }

    // One-time seamless migration from v2 single-array `meta.all_voters`
    const legacy = await new Promise<Voter[] | undefined>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).get(LEGACY_VOTERS_KEY);
      req.onsuccess = () => resolve(req.result as Voter[] | undefined);
      req.onerror = () => reject(req.error);
    });

    if (Array.isArray(legacy) && legacy.length > 0) {
      const byFile = new Map<string, Voter[]>();
      for (const v of legacy) {
        const fid = v.sourceFileId || 'legacy-file';
        const bucket = byFile.get(fid);
        if (bucket) bucket.push(v);
        else byFile.set(fid, [v]);
      }
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([VOTERS_BY_FILE_STORE, META_STORE], 'readwrite');
        const vStore = tx.objectStore(VOTERS_BY_FILE_STORE);
        byFile.forEach((list, fid) => vStore.put(list, fid));
        tx.objectStore(META_STORE).delete(LEGACY_VOTERS_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return legacy;
    }

    return null;
  } catch {
    if (memoryVotersByFile.size === 0) return null;
    return Array.from(memoryVotersByFile.values()).flat();
  }
}

export async function saveVotersToDb(voters: Voter[]): Promise<void> {
  const byFile = new Map<string, Voter[]>();
  for (const v of voters) {
    const fid = v.sourceFileId || 'manual-entries';
    const bucket = byFile.get(fid);
    if (bucket) bucket.push(v);
    else byFile.set(fid, [v]);
  }
  await Promise.all(Array.from(byFile.entries()).map(([fid, list]) => saveFileVoters(fid, list)));
}
