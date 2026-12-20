import type { CaptureManifest } from './plan';

/**
 * Optagelser, der endnu ikke er uploadet, gemmes på telefonen (IndexedDB), så en afbrudt upload
 * kan fortsætte, også hvis siden er lukket imens. Slettes, når uploaden er færdig.
 */
export interface StoredCapture {
  id: string;
  manifest: CaptureManifest;
  blobs: Record<string, Blob>;
  tourId: string | null;
  address: string | null;
  dept: string | null;
  savedAt: number;
}

const DB = 'polyplan-captures';
const STORE = 'captures';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB findes ikke')); return; }
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error ?? req.error);
      tx.onabort = () => reject(tx.error ?? new Error('Afbrudt'));
    });
  } finally {
    db.close();
  }
}

export const saveCapture = (c: StoredCapture) => run('readwrite', s => s.put(c)).then(() => undefined);
export const listCaptures = () => run<StoredCapture[]>('readonly', s => s.getAll() as IDBRequest<StoredCapture[]>).catch(() => [] as StoredCapture[]);
export const deleteCapture = (id: string) => run('readwrite', s => s.delete(id)).then(() => undefined).catch(() => undefined);
