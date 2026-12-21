import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  allLocal,
  clearAppData,
  formatTimeAgo,
  makeId,
  normalizeUrl,
  restoreTimerState,
  todayKey,
  validateBackupPayload,
  writeBackupData,
  writeLocal,
} from "./storage";

const KEY = (name: string) => `andrewtab:${name}`;

describe("normalizeUrl", () => {
  it("prepends https:// to bare hosts", () => {
    expect(normalizeUrl("github.com")).toBe("https://github.com/");
    expect(normalizeUrl("example.com/path?q=1")).toBe(
      "https://example.com/path?q=1"
    );
  });

  it("keeps valid absolute http(s) URLs", () => {
    expect(normalizeUrl("https://docs.example.com/a")).toBe(
      "https://docs.example.com/a"
    );
    expect(normalizeUrl("http://192.168.1.10:3000/x")).toBe(
      "http://192.168.1.10:3000/x"
    );
  });

  it("rejects empty, unsafe protocols and hostless values", () => {
    expect(normalizeUrl("   ")).toBeNull();
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("ftp://files.example.com")).toBeNull();
    expect(normalizeUrl("not a url")).toBeNull();
    // Single-label hosts (e.g. bare "localhost") are not valid app addresses.
    expect(normalizeUrl("localhost:3000")).toBeNull();
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeUrl("  https://example.com  ")).toBe(
      "https://example.com/"
    );
  });
});

describe("formatTimeAgo", () => {
  it("formats relative timestamps", () => {
    expect(formatTimeAgo(Date.now())).toBe("Just now");
    expect(formatTimeAgo(Date.now() - 5 * 60_000)).toBe("5m ago");
    expect(formatTimeAgo(Date.now() - 3 * 3_600_000)).toBe("3h ago");
    expect(formatTimeAgo(Date.now() - 2 * 86_400_000)).toBe("2d ago");
  });
});

describe("todayKey", () => {
  it("returns a local YYYY-MM-DD string", () => {
    const key = todayKey(new Date(2026, 0, 5, 23, 30));
    expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(key.endsWith("-01-05")).toBe(true);
  });
});

describe("makeId", () => {
  it("produces unique, prefixed identifiers", () => {
    const a = makeId("app");
    const b = makeId("app");
    expect(a).toMatch(/^app_/);
    expect(a).not.toBe(b);
  });
});

describe("backup handling", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("excludes the Unsplash key from exports", () => {
    writeLocal("settings", { name: "Mr. AP" });
    writeLocal("unsplashKey", "super-secret-key");
    const exported = allLocal();
    expect(exported.settings).toEqual({ name: "Mr. AP" });
    expect(exported).not.toHaveProperty("unsplashKey");
    // The key itself must remain in local storage (JSON-encoded) — only the
    // exported backup is filtered.
    expect(window.localStorage.getItem(KEY("unsplashKey"))).toBe(
      JSON.stringify("super-secret-key")
    );
  });

  it("accepts only supported versioned backup payloads", () => {
    const validSettings = {
      name: "Restored", theme: "dark", accent: "#6F8F74", accentName: "Sage",
      engine: "google", clock24: false, showSeconds: false, showGreeting: true,
      showDate: true, showShortcuts: true, shortcuts: [], showDock: true,
      sidebarExpanded: false, dynamicColor: false,
    };
    const valid = {
      product: "AndrewTab",
      version: 1,
      data: {
        settings: validSettings,
        containers: [],
        timerState: { duration: 1500, remaining: 1500, running: false, endsAt: 0, mode: "focus", sessions: 0, date: "2026-12-21" },
      },
      uploads: { wallpaperBlob_upload_123: "data:image/png;base64,aGVsbG8=" },
    };
    expect(validateBackupPayload(valid)).toEqual({
      data: valid.data,
      uploads: valid.uploads,
    });
    expect(validateBackupPayload({ ...valid, version: 2 })).toBeNull();
    expect(validateBackupPayload({ ...valid, data: { ...valid.data, timerState: { duration: 1500, remaining: 1500, running: false, endsAt: 0, mode: "unknown", sessions: 0, date: "2026-12-21" } } })).toBeNull();
    expect(validateBackupPayload({ ...valid, data: { ...valid.data, bookmarks: [{ id: "b1", name: "bad", url: "javascript:alert(1)", at: 1 }] } })).toBeNull();
    expect(validateBackupPayload({ ...valid, data: { ...valid.data, customApps: [{ id: "x", name: "bad", url: "javascript:alert(1)", categories: ["custom"], isCustom: true, createdAt: 1 }] } })).toBeNull();
    expect(validateBackupPayload({ ...valid, data: { ...valid.data, settings: { ...validSettings, engine: "javascript" } } })).toBeNull();
    expect(validateBackupPayload({ ...valid, data: [] })).toBeNull();
    expect(
      validateBackupPayload({ ...valid, data: { settings: {}, arbitrary: "value" } })
    ).toBeNull();
    expect(
      validateBackupPayload({
        ...valid,
        uploads: { wallpaperBlob_bad: "data:text/html;base64,PHNjcmlwdD4=" },
      })
    ).toBeNull();
    expect(validateBackupPayload({ ...valid, uploads: [] })).toBeNull();
  });

  it("ignores the Unsplash key when restoring a backup", () => {
    writeBackupData({
      settings: { name: "Restored" },
      unsplashKey: "should-not-be-written",
    });
    expect(window.localStorage.getItem(KEY("unsplashKey"))).toBeNull();
    expect(allLocal().settings).toEqual({ name: "Restored" });
  });
});

describe("timer restoration", () => {
  it("completes an expired focus session when the panel reopens", () => {
    const now = new Date(2026, 11, 21, 12).getTime();
    const date = todayKey(new Date(now));
    const restored = restoreTimerState({ duration: 1500, remaining: 0, running: true, endsAt: now - 1000, mode: "focus", sessions: 2, date }, now);
    expect(restored.completedMode).toBe("focus");
    expect(restored.state).toMatchObject({ mode: "break", duration: 300, remaining: 300, running: false, endsAt: 0, sessions: 3, date });
  });

  it("does not increment focus sessions when a break expires", () => {
    const now = new Date(2026, 11, 21, 12).getTime();
    const date = todayKey(new Date(now));
    const restored = restoreTimerState({ duration: 300, remaining: 0, running: true, endsAt: now - 1000, mode: "break", sessions: 3, date }, now);
    expect(restored.completedMode).toBe("break");
    expect(restored.state).toMatchObject({ mode: "focus", duration: 1500, remaining: 1500, running: false, sessions: 3 });
  });
});
describe("clearAppData", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
    delete window.chrome;
  });

  it("waits for Chrome storage cleanup and preserves unrelated keys", async () => {
    const removed: string[][] = [];
    window.localStorage.setItem(KEY("settings"), JSON.stringify({ theme: "dark" }));
    window.localStorage.setItem("unrelated", "keep");

    window.chrome = {
      storage: {
        local: {
          get: (_keys, callback) => {
            callback({
              "andrewtab:settings": { theme: "dark" },
              "andrewtab:notes": [],
              unrelated: true,
            });
          },
          set: () => undefined,
          remove: (keys, callback) => {
            removed.push(Array.isArray(keys) ? keys : [keys]);
            callback?.();
          },
        },
      },
    };

    await clearAppData();

    expect(window.localStorage.getItem(KEY("settings"))).toBeNull();
    expect(window.localStorage.getItem("unrelated")).toBe("keep");
    expect(removed).toEqual([["andrewtab:settings", "andrewtab:notes"]]);
  });
});
