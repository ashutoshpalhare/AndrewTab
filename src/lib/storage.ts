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
  "timerState",
]);

export interface ValidatedBackup {
  data: Record<string, unknown>;
  uploads: Record<string, string>;
}

export type TimerMode = "focus" | "break";

export interface PersistedTimerState {
  duration: number;
  remaining: number;
  running: boolean;
  endsAt: number;
  mode: TimerMode;
  sessions: number;
  date: string;
}

export function restoreTimerState(stored: PersistedTimerState, now = Date.now()): { state: PersistedTimerState; completedMode: TimerMode | null } {
  const today = todayKey(new Date(now));
  const base = { ...stored, sessions: stored.date === today ? stored.sessions : 0, date: today };
  if (!stored.running) return { state: base, completedMode: null };
  if (stored.endsAt > now) {
    return { state: { ...base, remaining: Math.max(0, Math.round((stored.endsAt - now) / 1000)) }, completedMode: null };
  }
  const completedMode = stored.mode;
  const completedFocus = completedMode === "focus";
  const nextDuration = completedFocus ? 5 * 60 : 25 * 60;
  return {
    state: { ...base, mode: completedFocus ? "break" : "focus", duration: nextDuration, remaining: nextDuration, running: false, endsAt: 0, sessions: base.sessions + (completedFocus ? 1 : 0) },
    completedMode,
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isSafeWebUrl(value: unknown): value is string {
  if (!isString(value)) return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname.includes(".")) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function isSafeIcon(value: unknown): boolean {
  return (
    value === undefined ||
    (isString(value) &&
      (value.startsWith("emoji:") || isSafeWebUrl(value)))
  );
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function validSettings(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  const engines = ["google", "bing", "duckduckgo", "brave", "ecosia", "perplexity"];
  return (
    isString(value.name) &&
    ["light", "dark", "system"].includes(String(value.theme)) &&
    isString(value.accent) &&
    /^#[a-f\d]{6}$/i.test(value.accent) &&
    isString(value.accentName) &&
    engines.includes(String(value.engine)) &&
    ["clock24", "showSeconds", "showGreeting", "showDate", "showShortcuts", "showDock", "sidebarExpanded", "dynamicColor"].every(
      (key) => typeof value[key] === "boolean"
    ) &&
    isStringArray(value.shortcuts)
  );
}

function validAppRecord(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  const categories = ["dev", "ai-chat", "ai-image", "pdf", "learning", "career", "email", "exam", "google", "custom"];
  return (
    isString(value.id) &&
    isString(value.name) &&
    isSafeWebUrl(value.url) &&
    Array.isArray(value.categories) &&
    value.categories.length > 0 &&
    value.categories.every((category) => categories.includes(String(category))) &&
    value.isCustom === true &&
    isFiniteNumber(value.createdAt) &&
    isSafeIcon(value.iconUrl)
  );
}

function validAppOverrides(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  return Object.values(value).every((override) => {
    if (!isPlainRecord(override)) return false;
    return (
      (override.name === undefined || isString(override.name)) &&
      (override.url === undefined || isSafeWebUrl(override.url)) &&
      isSafeIcon(override.iconUrl)
    );
  });
}

function validContainers(value: unknown): boolean {
  const icons = ["sparkles", "globe", "message", "code", "wrench", "briefcase", "folder", "bot", "layers", "book", "mail", "compass", "music", "star", "zap", "graduation"];
  return (
    Array.isArray(value) &&
    value.every((container) =>
      isPlainRecord(container) &&
      isString(container.id) &&
      isString(container.name) &&
      icons.includes(String(container.icon)) &&
      isString(container.color) &&
      /^#[a-f\d]{6}$/i.test(container.color) &&
      isStringArray(container.appIds) &&
      (container.hidden === undefined || typeof container.hidden === "boolean") &&
      (container.isDefault === undefined || typeof container.isDefault === "boolean")
    )
  );
}

function validActivityEntries(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every((entry) =>
      isPlainRecord(entry) &&
      isString(entry.id) &&
      isString(entry.name) &&
      isSafeWebUrl(entry.url) &&
      isFiniteNumber(entry.at)
    )
  );
}

function validWallpaper(value: unknown): boolean {
  const validItem = (item: unknown) => {
    if (!isPlainRecord(item) || !isString(item.id) || !isString(item.name) || !isString(item.kind) || !isString(item.url) || !isFiniteNumber(item.addedAt)) return false;
    if (!["default", "url", "upload", "unsplash"].includes(item.kind)) return false;
    if (["author", "credit", "link"].some((key) => item[key] !== undefined && !isString(item[key]))) return false;
    if (item.link !== undefined && !isSafeWebUrl(item.link)) return false;
    if (item.kind === "upload") {
      return /^wallpaperBlob_[a-z0-9_]+$/i.test(String(item.storageKey ?? "")) && item.url === "";
    }
    try {
      const url = new URL(item.url);
      const allowedProtocol = item.kind === "default"
        ? ["http:", "https:", "chrome-extension:"].includes(url.protocol)
        : ["http:", "https:"].includes(url.protocol);
      return allowedProtocol && (url.protocol === "chrome-extension:" || Boolean(url.hostname));
    } catch {
      return false;
    }
  };
  return (
    isPlainRecord(value) &&
    validItem(value.active) &&
    Array.isArray(value.saved) &&
    value.saved.every(validItem) &&
    ["cover", "contain", "center"].includes(String(value.fit)) &&
    isFiniteNumber(value.blur) && value.blur >= 0 && value.blur <= 24 &&
    isFiniteNumber(value.overlay) && value.overlay >= 0 && value.overlay <= 80 &&
    [0, 15, 60, 1440].includes(Number(value.rotation))
  );
}

function validDataEntry(key: string, value: unknown): boolean {
  switch (key) {
    case "settings": return validSettings(value);
    case "customApps": return Array.isArray(value) && value.every(validAppRecord);
    case "appOverrides": return validAppOverrides(value);
    case "containers": return validContainers(value);
    case "favorites":
    case "pinned": return isStringArray(value);
    case "recent":
    case "history":
    case "bookmarks": return validActivityEntries(value);
    case "todos":
      return Array.isArray(value) && value.every((item) =>
        isPlainRecord(item) && isString(item.id) && isString(item.title) &&
        typeof item.done === "boolean" && ["low", "medium", "high"].includes(String(item.priority)) &&
        isString(item.due) && isFiniteNumber(item.createdAt)
      );
    case "notes":
      return Array.isArray(value) && value.every((item) =>
        isPlainRecord(item) && isString(item.id) && isString(item.title) &&
        isString(item.body) && isFiniteNumber(item.updatedAt)
      );
    case "habits":
      return Array.isArray(value) && value.every((item) =>
        isPlainRecord(item) && isString(item.id) && isString(item.name) &&
        isString(item.emoji) && isStringArray(item.days) && isFiniteNumber(item.createdAt)
      );
    case "goals":
      return Array.isArray(value) && value.every((item) =>
        isPlainRecord(item) && isString(item.id) && isString(item.title) &&
        isFiniteNumber(item.target) && item.target > 0 &&
        isFiniteNumber(item.current) && item.current >= 0 &&
        isString(item.unit) && isFiniteNumber(item.createdAt)
      );
    case "wallpaper": return validWallpaper(value);
    case "timerState":
      return isPlainRecord(value) &&
        isFiniteNumber(value.duration) && value.duration > 0 &&
        isFiniteNumber(value.remaining) && value.remaining >= 0 && value.remaining <= value.duration &&
        typeof value.running === "boolean" &&
        isFiniteNumber(value.endsAt) &&
        ["focus", "break"].includes(String(value.mode)) &&
        isFiniteNumber(value.sessions) && value.sessions >= 0 &&
        isString(value.date) && /^\d{4}-\d{2}-\d{2}$/.test(value.date);
    case "weatherPlace":
      return isPlainRecord(value) && isString(value.name) &&
        (value.country === undefined || isString(value.country)) &&
        isFiniteNumber(value.latitude) && value.latitude >= -90 && value.latitude <= 90 &&
        isFiniteNumber(value.longitude) && value.longitude >= -180 && value.longitude <= 180;
    default: return false;
  }
}

/** Validate the complete v1 backup before any persisted data is changed. */
export function validateBackupPayload(payload: unknown): ValidatedBackup | null {
  if (!isPlainRecord(payload)) return null;
  if (payload.product !== "AndrewTab" || payload.version !== 1) return null;
  if (!isPlainRecord(payload.data) || !isPlainRecord(payload.uploads)) return null;

  const data = payload.data;
  if (
    Object.keys(data).some((key) => !BACKUP_DATA_KEYS.has(key) || !validDataEntry(key, data[key])) ||
    !Object.prototype.hasOwnProperty.call(data, "settings")
  ) return null;

  const uploads = payload.uploads;
  const safeUploads: Record<string, string> = {};
  let totalUploadBytes = 0;
  for (const [key, value] of Object.entries(uploads)) {
    if (!/^wallpaperBlob_[a-z0-9_]+$/i.test(key)) return null;
    if (
      !isString(value) ||
      !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ||
      value.length > 21 * 1024 * 1024
    ) return null;
    totalUploadBytes += value.length;
    if (totalUploadBytes > 100 * 1024 * 1024) return null;
    safeUploads[key] = value;
  }

  const wallpaper = data.wallpaper;
  if (isPlainRecord(wallpaper)) {
    const referencedKeys = [wallpaper.active, ...((wallpaper.saved as unknown[]) ?? [])]
      .filter(isPlainRecord)
      .filter((item) => item.kind === "upload")
      .map((item) => String(item.storageKey));
    if (referencedKeys.some((key) => !Object.prototype.hasOwnProperty.call(safeUploads, key))) return null;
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
