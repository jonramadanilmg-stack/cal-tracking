import type { LocalPendingMealBackup } from './pendingMealHelpers';

const DB_NAME = 'tramonto_offline_meal_queue_v1';
const STORE_NAME = 'pending_meals';
const FALLBACK_STORAGE_KEY = 'tramonto_offline_pending_meals_v1';

function openQueueDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLocalStorageFallback(uid: string): LocalPendingMealBackup[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalPendingMealBackup =>
        Boolean(item && typeof item === 'object' && (item as LocalPendingMealBackup).userId === uid)
    );
  } catch {
    return [];
  }
}

function writeLocalStorageFallback(uid: string, listForUser: LocalPendingMealBackup[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as LocalPendingMealBackup[]) : [];
    const others = Array.isArray(existing)
      ? existing.filter((item) => item && item.userId !== uid)
      : [];
    const merged = [...others, ...listForUser.slice(-15)];
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota fallback errors silently
  }
}

export async function getLocalPendingMeals(uid: string): Promise<LocalPendingMealBackup[]> {
  const db = await openQueueDb();
  if (!db) {
    return readLocalStorageFallback(uid);
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as LocalPendingMealBackup[]) : [];
        resolve(rows.filter((r) => r && r.userId === uid));
      };
      req.onerror = () => resolve(readLocalStorageFallback(uid));
    } catch {
      resolve(readLocalStorageFallback(uid));
    }
  });
}

export async function saveLocalPendingMeal(
  uid: string,
  record: LocalPendingMealBackup
): Promise<void> {
  const db = await openQueueDb();
  if (!db) {
    const existing = readLocalStorageFallback(uid).filter((r) => r.id !== record.id);
    writeLocalStorageFallback(uid, [...existing, record]);
    return;
  }
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        const existing = readLocalStorageFallback(uid).filter((r) => r.id !== record.id);
        writeLocalStorageFallback(uid, [...existing, record]);
        resolve();
      };
    } catch {
      resolve();
    }
  });
}

export async function removeLocalPendingMeal(uid: string, jobId: string): Promise<void> {
  const db = await openQueueDb();
  if (!db) {
    const existing = readLocalStorageFallback(uid).filter((r) => r.id !== jobId);
    writeLocalStorageFallback(uid, existing);
    return;
  }
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(jobId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
