const PREFIX = "andrewtab:";
const DB_NAME = "andrewtab-local";
const DB_STORE = "wallpapers";

/**
 * Keys that must never leave the browser inside an exported backup.
 * The Unsplash access key is a private credential, so it is deliberately
 * excluded from both `allLocal()` (used for exports) and restore writes.
 */
export const BACKUP_EXCLUDED_KEYS = ["unsplashKey"] as const;

const BACKUP_DATA_KEYS = new Set([
  "settings",
  "customApps",
  "appOverrides",
  "containers",
  "favorites",
  "pinned",
  "recent",
  "history",
  "bookmarks",
  "todos",
  "notes",
  "habits",
  "goals",
  "wallpaper",
  "weatherPlace",
]);

export interface ValidatedBackup {
  data: Record<string, unknown>;
  uploads: Record<string, string>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** Validate the complete v1 backup before any persisted data is changed. */
export function validateBackupPayload(payload: unknown): ValidatedBackup | null {
  if (!isPlainRecord(payload)) return null;
  if (payload.product !== "AndrewTab" || payload.version !== 1) return null;
  if (!isPlainRecord(payload.data) || !isPlainRecord(payload.uploads)) return null;

  const data = payload.data;
  if (Object.keys(data).some((key) => !BACKUP_DATA_KEYS.has(key))) return null;

  const uploads = payload.uploads;
  const safeUploads: Record<string, string> = {};
  for (const [key, value] of Object.entries(uploads)) {
    if (!/^wallpaperBlob_[a-z0-9_]+$/i.test(key)) return null;
    if (
      typeof value !== "string" ||
      !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
    ) {
      return null;
    }
    safeUploads[key] = value;
  }

  return { data, uploads: safeUploads };
}

declare global {
  interface Window {
    chrome?: {
      storage?: {
        local?: {
          get: (
            keys: string[] | string | null,
            callback: (items: Record<string, unknown>) => void
          ) => void;
          set: (items: Record<string, unknown>, callback?: () => void) => void;
          remove: (keys: string[] | string, callback?: () => void) => void;
        };
      };
    };
  }
}

const chromeStore = () => {
  if (typeof window === "undefined") return undefined;
  return window.chrome?.storage?.local;
};

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function hasLocal(key: string): boolean {
  try {
    return window.localStorage.getItem(PREFIX + key) !== null;
  } catch {
    return false;
  }
}

export function writeLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage can be full or disabled; the app remains usable in memory.
  }
  const store = chromeStore();
  if (store) {
    try {
      store.set({ [PREFIX + key]: value });
    } catch {
      // Chrome storage is a mirror; localStorage is the primary store.
    }
  }
}

export function readChrome<T>(key: string): Promise<T | undefined> {
  const store = chromeStore();
  if (!store) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    try {
      store.get([PREFIX + key], (items) => {
        resolve(items[PREFIX + key] as T | undefined);
      });
    } catch {
      resolve(undefined);
    }
  });
}

export function allLocal(): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(PREFIX)) continue;
      const name = key.slice(PREFIX.length);
      if ((BACKUP_EXCLUDED_KEYS as readonly string[]).includes(name)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      try {
        data[name] = JSON.parse(raw);
      } catch {
        data[name] = raw;
      }
    }
  } catch {
    // no-op
  }
  return data;
}

export function writeBackupData(data: Record<string, unknown>): void {
  Object.entries(data).forEach(([key, value]) => {
    if ((BACKUP_EXCLUDED_KEYS as readonly string[]).includes(key)) return;
    writeLocal(key, value);
  });
}

export async function clearAppData(): Promise<void> {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // no-op
  }

  const store = chromeStore();
  if (!store) return;

  // Chrome storage is asynchronous. Wait for removal to finish before a
  // caller reloads the extension, otherwise the callback can be interrupted.
  await new Promise<void>((resolve) => {
    try {
      store.get(null, (items) => {
        const keys = Object.keys(items).filter((key) => key.startsWith(PREFIX));
        if (!keys.length) {
          resolve();
          return;
        }
        try {
          store.remove(keys, resolve);
        } catch {
          resolve();
        }
      });
    } catch {
      resolve();
    }
  });
}

/* ------------------------------- IndexedDB -------------------------------- */

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveWallpaperBlob(key: string, dataUrl: string) {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Wallpaper save aborted"));
    });
  } finally {
    db.close();
  }
}
export async function getWallpaperBlob(key: string): Promise<string | undefined> {
  let db: IDBDatabase | undefined;
  try {
    db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db!.transaction(DB_STORE, "readonly");
      const request = tx.objectStore(DB_STORE).get(key);
      request.onsuccess = () => resolve(request.result as string | undefined);
      request.onerror = () => reject(request.error);
      tx.onabort = () => reject(tx.error ?? new Error("Wallpaper read aborted"));
    });
  } catch {
    return undefined;
  } finally {
    db?.close();
  }
}
export async function deleteWallpaperBlob(key: string): Promise<void> {
  let db: IDBDatabase | undefined;
  try {
    db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Wallpaper delete aborted"));
    });
  } catch {
    // no-op
  } finally {
    db?.close();
  }
}
export async function allWallpaperBlobs(): Promise<Record<string, string>> {
  let db: IDBDatabase | undefined;
  try {
    db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db!.transaction(DB_STORE, "readonly");
      const request = tx.objectStore(DB_STORE).getAllKeys();
      const valuesRequest = tx.objectStore(DB_STORE).getAll();
      tx.oncomplete = () => {
        const keys = (request.result ?? []) as string[];
        const values = (valuesRequest.result ?? []) as string[];
        const result: Record<string, string> = {};
        keys.forEach((key, index) => {
          result[key] = values[index];
        });
        resolve(result);
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Wallpaper read aborted"));
    });
  } catch {
    return {};
  } finally {
    db?.close();
  }
}
export async function clearWallpaperBlobs(): Promise<void> {
  let db: IDBDatabase | undefined;
  try {
    db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Wallpaper clear aborted"));
    });
  } catch {
    // no-op
  } finally {
    db?.close();
  }
}
/* -------------------------------- Helpers --------------------------------- */

export const makeId = (prefix = "id") =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function normalizeUrl(value: string): string | null {
  const input = value.trim();
  if (!input) return null;
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(input)
    ? input
    : `https://${input}`;
  try {
    const url = new URL(candidate);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function formatTimeAgo(at: number): string {
  const diff = Date.now() - at;
  const minute = 60_000;
  const hour = 60 * minute;
  if (diff < minute) return "Just now";
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < 24 * hour) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 7 * 24 * hour) return `${Math.floor(diff / (24 * hour))}d ago`;
  return new Date(at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function todayKey(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}
