import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ACCENTS,
  APPS,
  DEFAULT_CITY,
  DEFAULT_SHORTCUTS,
} from "@/data/catalog";
import { DEFAULT_WALLPAPERS, INITIAL_WALLPAPER_STATE } from "@/data/wallpapers";
import {
  allLocal,
  allWallpaperBlobs,
  clearAppData,
  clearWallpaperBlobs,
  deleteWallpaperBlob,
  getWallpaperBlob,
  hasLocal,
  makeId,
  readChrome,
  readLocal,
  saveWallpaperBlob,
  writeBackupData,
  writeLocal,
} from "@/lib/storage";
import type {
  AppContainer,
  AppDef,
  AppOverride,
  BookmarkEntry,
  ContainerIconId,
  CustomApp,
  Goal,
  Habit,
  HistoryEntry,
  Note,
  RecentEntry,
  Settings,
  ToastMessage,
  Todo,
  Wallpaper,
  WallpaperState,
  WeatherPlace,
} from "@/lib/types";
import {
  addAppToContainerList,
  cloneDefaultContainers,
  migrateLegacyShortcuts,
  removeAppFromContainerList,
  reorderContainerAppsList,
  reorderList,
} from "@/lib/containers";
import { extractAccentFromImage } from "@/lib/color";

const INITIAL_SETTINGS: Settings = {
  name: "Mr. AP",
  theme: "dark",
  accent: ACCENTS[0].hex,
  accentName: ACCENTS[0].name,
  engine: "google",
  clock24: false,
  showSeconds: false,
  showGreeting: true,
  showDate: true,
  showShortcuts: true,
  shortcuts: DEFAULT_SHORTCUTS,
  showDock: true,
  sidebarExpanded: false,
  dynamicColor: false,
};

function usePersisted<T>(
  key: string,
  initial: T | (() => T),
  transform?: (value: T) => T
) {
  const resolveInitial = () =>
    typeof initial === "function" ? (initial as () => T)() : initial;
  const applyTransform = (raw: T) => (transform ? transform(raw) : raw);

  const [value, setValue] = useState<T>(() => {
    const fallback = resolveInitial();
    return applyTransform(readLocal(key, fallback));
  });
  const [ready, setReady] = useState<boolean>(() => {
    const chromeAvailable = Boolean(window.chrome?.storage?.local);
    return !chromeAvailable || hasLocal(key);
  });

  useEffect(() => {
    if (ready) return;
    let alive = true;
    readChrome<T>(key).then((stored) => {
      if (!alive) return;
      if (stored !== undefined && !hasLocal(key)) {
        setValue(applyTransform(stored));
      }
      setReady(true);
    });
    return () => {
      alive = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  useEffect(() => {
    if (ready) writeLocal(key, applyTransform(value));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, value]);

  return [value, setValue, ready] as const;
}

interface AppContextValue {
  ready: boolean;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  apps: AppDef[];
  customApps: CustomApp[];
  addCustomApp: (input: {
    name: string;
    url: string;
    iconUrl?: string;
  }) => CustomApp;
  updateCustomApp: (
    id: string,
    input: { name: string; url: string; iconUrl?: string }
  ) => void;
  deleteCustomApp: (id: string) => void;
  appOverrides: Record<string, AppOverride>;
  setAppOverride: (id: string, patch: AppOverride) => void;
  clearAppOverride: (id: string) => void;
  containers: AppContainer[];
  createContainer: (input: {
    name: string;
    icon: ContainerIconId;
    color: string;
  }) => AppContainer;
  updateContainer: (
    id: string,
    patch: Partial<Pick<AppContainer, "name" | "icon" | "color" | "hidden">>
  ) => void;
  deleteContainer: (id: string) => void;
  reorderContainers: (fromIndex: number, toIndex: number) => void;
  toggleContainerHidden: (id: string) => void;
  addAppToContainer: (containerId: string, appId: string) => void;
  removeAppFromContainer: (containerId: string, appId: string) => void;
  reorderContainerApps: (
    containerId: string,
    fromIndex: number,
    toIndex: number
  ) => void;
  restoreDefaultContainers: () => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  pinned: string[];
  togglePinned: (id: string) => void;
  recent: RecentEntry[];
  history: HistoryEntry[];
  recordVisit: (app: { name: string; url: string }) => void;
  clearHistory: () => void;
  bookmarks: BookmarkEntry[];
  addBookmark: (name: string, url: string) => void;
  updateBookmark: (id: string, name: string, url: string) => void;
  deleteBookmark: (id: string) => void;
  todos: Todo[];
  addTodo: (title: string, due: string, priority: Todo["priority"]) => void;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  deleteTodo: (id: string) => void;
  notes: Note[];
  addNote: () => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  habits: Habit[];
  addHabit: (name: string, emoji: string) => void;
  toggleHabitDay: (id: string, dateKey: string) => void;
  deleteHabit: (id: string) => void;
  goals: Goal[];
  addGoal: (title: string, target: number, unit: string) => void;
  updateGoalProgress: (id: string, value: number) => void;
  deleteGoal: (id: string) => void;
  wallpaper: WallpaperState;
  setWallpaper: (wallpaper: Wallpaper) => void;
  addWallpaper: (wallpaper: Wallpaper) => void;
  removeWallpaper: (id: string) => void;
  updateWallpaperPrefs: (
    patch: Partial<Pick<WallpaperState, "fit" | "blur" | "overlay" | "rotation">>
  ) => void;
  shuffleWallpaper: () => void;
  resolveWallpaper: (wallpaper: Wallpaper | null | undefined) => string;
  uploadWallpaper: (dataUrl: string, name: string) => Promise<Wallpaper>;
  activeUrl: string;
  weatherPlace: WeatherPlace;
  setWeatherPlace: (place: WeatherPlace) => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: number) => void;
  exportBackup: () => Promise<Record<string, unknown>>;
  importBackup: (payload: unknown) => Promise<boolean>;
  resetEverything: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function applyAccent(hex: string) {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  const root = document.documentElement;
  root.style.setProperty("--accent", hex);
  if (match) {
    const [r, g, b] = match.slice(1).map((part) => parseInt(part, 16));
    root.style.setProperty("--accent-rgb", `${r} ${g} ${b}`);
  }
}

const sanitizeSettings = (raw: Settings): Settings => ({
  ...INITIAL_SETTINGS,
  ...raw,
  // Sidebar must always start collapsed on load / after browser restart.
  sidebarExpanded: false,
});

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings, settingsReady] = usePersisted(
    "settings",
    INITIAL_SETTINGS,
    sanitizeSettings
  );
  // Ephemeral sidebar expansion state for the current session only.
  const [sessionSidebarExpanded, setSessionSidebarExpanded] = useState(false);
  const [customApps, setCustomApps, customReady] = usePersisted<CustomApp[]>(
    "customApps",
    []
  );
  const [appOverrides, setAppOverrides, overridesReady] = usePersisted<
    Record<string, AppOverride>
  >("appOverrides", {});
  const [containers, setContainers, containersReady] = usePersisted<
    AppContainer[]
  >("containers", () =>
    migrateLegacyShortcuts(
      cloneDefaultContainers(),
      readLocal<Settings>("settings", INITIAL_SETTINGS).shortcuts ?? [],
      [...APPS, ...readLocal<CustomApp[]>("customApps", [])]
    )
  );
  const [favorites, setFavorites, favoritesReady] = usePersisted<string[]>(
    "favorites",
    ["gmail", "github", "gemini"]
  );
  const [pinned, setPinned, pinnedReady] = usePersisted<string[]>("pinned", []);
  const [recent, setRecent, recentReady] = usePersisted<RecentEntry[]>(
    "recent",
    []
  );
  const [history, setHistory, historyReady] = usePersisted<HistoryEntry[]>(
    "history",
    []
  );
  const [bookmarks, setBookmarks, bookmarksReady] = usePersisted<
    BookmarkEntry[]
  >("bookmarks", []);
  const [todos, setTodos, todosReady] = usePersisted<Todo[]>("todos", []);
  const [notes, setNotes, notesReady] = usePersisted<Note[]>("notes", []);
  const [habits, setHabits, habitsReady] = usePersisted<Habit[]>("habits", []);
  const [goals, setGoals, goalsReady] = usePersisted<Goal[]>("goals", []);
  const [wallpaper, setWallpaperState, wallpaperReady] =
    usePersisted<WallpaperState>("wallpaper", INITIAL_WALLPAPER_STATE);
  const [weatherPlace, setWeatherPlace, weatherReady] =
    usePersisted<WeatherPlace>("weatherPlace", DEFAULT_CITY);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [uploadUrls, setUploadUrls] = useState<Record<string, string>>({});
  const [derivedAccent, setDerivedAccent] = useState<string | null>(null);
  const toastCounter = useRef(0);

  const ready =
    settingsReady &&
    customReady &&
    overridesReady &&
    containersReady &&
    favoritesReady &&
    pinnedReady &&
    recentReady &&
    historyReady &&
    bookmarksReady &&
    todosReady &&
    notesReady &&
    habitsReady &&
    goalsReady &&
    wallpaperReady &&
    weatherReady;

  useEffect(() => {
    let alive = true;
    allWallpaperBlobs().then((blobs) => {
      if (alive) setUploadUrls(blobs);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    applyAccent(settings.accent);
  }, [settings.accent]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved =
        settings.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : settings.theme;
      root.dataset.theme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", resolved === "dark" ? "#1b241f" : "#f4f1e8");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [settings.theme]);

  const notify = useCallback(
    (text: string, tone: ToastMessage["tone"] = "default") => {
      toastCounter.current += 1;
      const id = toastCounter.current;
      setToasts((current) => [...current, { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const apps = useMemo<AppDef[]>(
    () =>
      [...APPS, ...customApps].map((app) => {
        const override = appOverrides[app.id];
        if (!override) return app;
        return {
          ...app,
          name: override.name ?? app.name,
          url: override.url ?? app.url,
          iconUrl:
            override.iconUrl !== undefined ? override.iconUrl : app.iconUrl,
        };
      }),
    [appOverrides, customApps]
  );

  const resolvedSettings = useMemo<Settings>(
    () => ({ ...settings, sidebarExpanded: sessionSidebarExpanded }),
    [sessionSidebarExpanded, settings]
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      if (patch.sidebarExpanded !== undefined) {
        setSessionSidebarExpanded(patch.sidebarExpanded);
      }
      const { sidebarExpanded: _ignored, ...persistedPatch } = patch;
      if (Object.keys(persistedPatch).length > 0) {
        setSettings((current) => ({
          ...current,
          ...persistedPatch,
          sidebarExpanded: false,
        }));
      }
    },
    [setSettings]
  );

  const addCustomApp = useCallback(
    (input: { name: string; url: string; iconUrl?: string }) => {
      const app: CustomApp = {
        id: makeId("app"),
        name: input.name.trim(),
        url: input.url,
        iconUrl: input.iconUrl?.trim() || undefined,
        categories: ["custom"],
        isCustom: true,
        description: "Your shortcut",
        createdAt: Date.now(),
      };
      setCustomApps((current) => [...current, app]);
      return app;
    },
    [setCustomApps]
  );

  const updateCustomApp = useCallback(
    (id: string, input: { name: string; url: string; iconUrl?: string }) => {
      setCustomApps((current) =>
        current.map((app) =>
          app.id === id
            ? {
                ...app,
                name: input.name,
                url: input.url,
                iconUrl: input.iconUrl !== undefined ? input.iconUrl : app.iconUrl,
              }
            : app
        )
      );
      setAppOverrides((current) => {
        if (!current[id]) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
      notify("App updated", "success");
    },
    [notify, setAppOverrides, setCustomApps]
  );

  const deleteCustomApp = useCallback(
    (id: string) => {
      setCustomApps((current) => current.filter((app) => app.id !== id));
      setFavorites((current) => current.filter((item) => item !== id));
      setPinned((current) => current.filter((item) => item !== id));
      setContainers((current) =>
        current.map((container) =>
          container.appIds.includes(id)
            ? {
                ...container,
                appIds: container.appIds.filter((appId) => appId !== id),
              }
            : container
        )
      );
      setAppOverrides((current) => {
        if (!current[id]) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
      setSettings((current) => ({
        ...current,
        shortcuts: current.shortcuts.filter((item) => item !== id),
      }));
      notify("Custom app deleted");
    },
    [
      notify,
      setAppOverrides,
      setContainers,
      setCustomApps,
      setFavorites,
      setPinned,
      setSettings,
    ]
  );

  const setAppOverride = useCallback(
    (id: string, patch: AppOverride) => {
      setAppOverrides((current) => ({
        ...current,
        [id]: { ...current[id], ...patch },
      }));
      notify("App updated", "success");
    },
    [notify, setAppOverrides]
  );

  const clearAppOverride = useCallback(
    (id: string) => {
      setAppOverrides((current) => {
        if (!current[id]) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
      notify("App reset to default");
    },
    [notify, setAppOverrides]
  );

  const createContainer = useCallback(
    (input: { name: string; icon: ContainerIconId; color: string }) => {
      const container: AppContainer = {
        id: makeId("folder"),
        name: input.name.trim(),
        icon: input.icon,
        color: input.color,
        appIds: [],
        hidden: false,
        isDefault: false,
      };
      setContainers((current) => [...current, container]);
      notify(`Created “${container.name}”`, "success");
      return container;
    },
    [notify, setContainers]
  );

  const updateContainer = useCallback(
    (
      id: string,
      patch: Partial<Pick<AppContainer, "name" | "icon" | "color" | "hidden">>
    ) => {
      setContainers((current) =>
        current.map((container) =>
          container.id === id ? { ...container, ...patch } : container
        )
      );
    },
    [setContainers]
  );

  const deleteContainer = useCallback(
    (id: string) => {
      setContainers((current) =>
        current.filter((container) => container.id !== id)
      );
      notify("Folder removed");
    },
    [notify, setContainers]
  );

  const reorderContainers = useCallback(
    (fromIndex: number, toIndex: number) => {
      setContainers((current) => reorderList(current, fromIndex, toIndex));
    },
    [setContainers]
  );

  const toggleContainerHidden = useCallback(
    (id: string) => {
      setContainers((current) =>
        current.map((container) =>
          container.id === id
            ? { ...container, hidden: !container.hidden }
            : container
        )
      );
    },
    [setContainers]
  );

  const addAppToContainer = useCallback(
    (containerId: string, appId: string) => {
      setContainers((current) =>
        addAppToContainerList(current, containerId, appId)
      );
    },
    [setContainers]
  );

  const removeAppFromContainer = useCallback(
    (containerId: string, appId: string) => {
      setContainers((current) =>
        removeAppFromContainerList(current, containerId, appId)
      );
    },
    [setContainers]
  );

  const reorderContainerApps = useCallback(
    (containerId: string, fromIndex: number, toIndex: number) => {
      setContainers((current) =>
        reorderContainerAppsList(current, containerId, fromIndex, toIndex)
      );
    },
    [setContainers]
  );

  const restoreDefaultContainers = useCallback(() => {
    setContainers(cloneDefaultContainers());
    notify("Default folders restored", "success");
  }, [notify, setContainers]);

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((current) =>
        current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id]
      );
    },
    [setFavorites]
  );

  const togglePinned = useCallback(
    (id: string) => {
      setPinned((current) =>
        current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id]
      );
    },
    [setPinned]
  );

  const recordVisit = useCallback(
    (app: { name: string; url: string }) => {
      const entry = {
        id: makeId("visit"),
        name: app.name,
        url: app.url,
        at: Date.now(),
      };
      setRecent((current) =>
        [entry, ...current.filter((item) => item.url !== app.url)].slice(0, 12)
      );
      setHistory((current) =>
        [entry, ...current.filter((item) => item.url !== app.url)].slice(0, 200)
      );
    },
    [setHistory, setRecent]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    setRecent([]);
    notify("Recent activity cleared");
  }, [notify, setHistory, setRecent]);

  const addBookmark = useCallback(
    (name: string, url: string) => {
      setBookmarks((current) => [
        { id: makeId("bm"), name, url, at: Date.now() },
        ...current,
      ]);
      notify("Bookmark saved", "success");
    },
    [notify, setBookmarks]
  );

  const updateBookmark = useCallback(
    (id: string, name: string, url: string) => {
      setBookmarks((current) =>
        current.map((item) =>
          item.id === id ? { ...item, name, url } : item
        )
      );
      notify("Bookmark updated", "success");
    },
    [notify, setBookmarks]
  );

  const deleteBookmark = useCallback(
    (id: string) => {
      setBookmarks((current) => current.filter((item) => item.id !== id));
      notify("Bookmark removed");
    },
    [notify, setBookmarks]
  );

  const addTodo = useCallback(
    (title: string, due: string, priority: Todo["priority"]) => {
      setTodos((current) => [
        {
          id: makeId("todo"),
          title: title.trim(),
          done: false,
          priority,
          due,
          createdAt: Date.now(),
        },
        ...current,
      ]);
    },
    [setTodos]
  );

  const updateTodo = useCallback(
    (id: string, patch: Partial<Todo>) => {
      setTodos((current) =>
        current.map((todo) => (todo.id === id ? { ...todo, ...patch } : todo))
      );
    },
    [setTodos]
  );

  const deleteTodo = useCallback(
    (id: string) => {
      setTodos((current) => current.filter((todo) => todo.id !== id));
    },
    [setTodos]
  );

  const addNote = useCallback(() => {
    const note: Note = {
      id: makeId("note"),
      title: "Untitled note",
      body: "",
      updatedAt: Date.now(),
    };
    setNotes((current) => [note, ...current]);
    return note;
  }, [setNotes]);

  const updateNote = useCallback(
    (id: string, patch: Partial<Note>) => {
      setNotes((current) =>
        current.map((note) =>
          note.id === id
            ? { ...note, ...patch, updatedAt: Date.now() }
            : note
        )
      );
    },
    [setNotes]
  );

  const deleteNote = useCallback(
    (id: string) => {
      setNotes((current) => current.filter((note) => note.id !== id));
      notify("Note deleted");
    },
    [notify, setNotes]
  );

  const addHabit = useCallback(
    (name: string, emoji: string) => {
      setHabits((current) => [
        {
          id: makeId("habit"),
          name: name.trim(),
          emoji,
          days: [],
          createdAt: Date.now(),
        },
        ...current,
      ]);
    },
    [setHabits]
  );

  const toggleHabitDay = useCallback(
    (id: string, dateKey: string) => {
      setHabits((current) =>
        current.map((habit) => {
          if (habit.id !== id) return habit;
          const has = habit.days.includes(dateKey);
          return {
            ...habit,
            days: has
              ? habit.days.filter((day) => day !== dateKey)
              : [...habit.days, dateKey],
          };
        })
      );
    },
    [setHabits]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      setHabits((current) => current.filter((habit) => habit.id !== id));
    },
    [setHabits]
  );

  const addGoal = useCallback(
    (title: string, target: number, unit: string) => {
      setGoals((current) => [
        {
          id: makeId("goal"),
          title: title.trim(),
          target,
          current: 0,
          unit: unit.trim() || "steps",
          createdAt: Date.now(),
        },
        ...current,
      ]);
    },
    [setGoals]
  );

  const updateGoalProgress = useCallback(
    (id: string, value: number) => {
      setGoals((current) =>
        current.map((goal) =>
          goal.id === id
            ? { ...goal, current: Math.max(0, Math.min(goal.target, value)) }
            : goal
        )
      );
    },
    [setGoals]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      setGoals((current) => current.filter((goal) => goal.id !== id));
    },
    [setGoals]
  );

  const resolveWallpaper = useCallback(
    (item: Wallpaper | null | undefined) => {
      if (!item) return DEFAULT_WALLPAPERS[0].url;
      if (item.kind === "upload" && item.storageKey) {
        return uploadUrls[item.storageKey] ?? "";
      }
      return item.url;
    },
    [uploadUrls]
  );

  const setWallpaper = useCallback(
    (item: Wallpaper) => {
      setWallpaperState((current) => ({
        ...current,
        active: item,
        saved: current.saved.some((saved) => saved.id === item.id)
          ? current.saved
          : [item, ...current.saved],
      }));
      notify(`“${item.name}” is now your wallpaper`, "success");
    },
    [notify, setWallpaperState]
  );

  const addWallpaper = useCallback(
    (item: Wallpaper) => {
      setWallpaperState((current) => ({
        ...current,
        saved: current.saved.some((saved) => saved.id === item.id)
          ? current.saved
          : [item, ...current.saved],
      }));
    },
    [setWallpaperState]
  );

  const removeWallpaper = useCallback(
    (id: string) => {
      const target = wallpaper.saved.find((item) => item.id === id);
      if (!target || target.kind === "default") return;
      if (target.kind === "upload" && target.storageKey) {
        deleteWallpaperBlob(target.storageKey);
        setUploadUrls((current) => {
          const next = { ...current };
          delete next[target.storageKey as string];
          return next;
        });
      }
      setWallpaperState((current) => {
        const remaining = current.saved.filter((item) => item.id !== id);
        return {
          ...current,
          saved: remaining,
          active:
            current.active.id === id
              ? DEFAULT_WALLPAPERS[0]
              : current.active,
        };
      });
      notify("Wallpaper removed");
    },
    [notify, setWallpaperState, wallpaper.saved]
  );

  const updateWallpaperPrefs = useCallback(
    (
      patch: Partial<
        Pick<WallpaperState, "fit" | "blur" | "overlay" | "rotation">
      >
    ) => {
      setWallpaperState((current) => ({ ...current, ...patch }));
    },
    [setWallpaperState]
  );

  const shuffleWallpaper = useCallback(() => {
    setWallpaperState((current) => {
      const pool = current.saved.filter(
        (item) => item.id !== current.active.id
      );
      if (!pool.length) return current;
      const next = pool[Math.floor(Math.random() * pool.length)];
      notify(`Shuffled to “${next.name}”`, "success");
      return { ...current, active: next };
    });
  }, [notify, setWallpaperState]);

  const uploadWallpaper = useCallback(
    async (dataUrl: string, name: string) => {
      const storageKey = makeId("wallpaperBlob");
      await saveWallpaperBlob(storageKey, dataUrl);
      const item: Wallpaper = {
        id: makeId("wallpaper"),
        name: name.trim() || "My wallpaper",
        kind: "upload",
        url: "",
        storageKey,
        credit: "Uploaded by you",
        addedAt: Date.now(),
      };
      setUploadUrls((current) => ({ ...current, [storageKey]: dataUrl }));
      addWallpaper(item);
      return item;
    },
    [addWallpaper]
  );

  // Daily / interval wallpaper rotation
  useEffect(() => {
    if (!wallpaper.rotation || wallpaper.saved.length < 2) return;
    const interval = window.setInterval(
      () => {
        setWallpaperState((current) => {
          const index = current.saved.findIndex(
            (item) => item.id === current.active.id
          );
          const next = current.saved[(index + 1) % current.saved.length];
          return { ...current, active: next ?? current.active };
        });
      },
      Math.max(1, wallpaper.rotation) * 60_000
    );
    return () => window.clearInterval(interval);
  }, [setWallpaperState, wallpaper.rotation, wallpaper.saved.length]);

  const activeUrl = resolveWallpaper(wallpaper.active);

  // Material You–style dynamic accent: sample the active wallpaper and apply
  // the derived colour. Falls back to the manual accent when extraction is
  // unavailable (e.g. a cross-origin wallpaper without CORS headers).
  useEffect(() => {
    if (!settings.dynamicColor || !activeUrl) {
      setDerivedAccent(null);
      return;
    }
    let alive = true;
    extractAccentFromImage(activeUrl).then((accent) => {
      if (alive) setDerivedAccent(accent);
    });
    return () => {
      alive = false;
    };
  }, [activeUrl, settings.dynamicColor]);

  useEffect(() => {
    applyAccent(
      settings.dynamicColor && derivedAccent ? derivedAccent : settings.accent
    );
  }, [derivedAccent, settings.accent, settings.dynamicColor]);

  const exportBackup = useCallback(async () => {
    const blobs = await allWallpaperBlobs();
    return {
      product: "AndrewTab",
      version: 1,
      developer: "Ashutosh Palhare",
      exportedAt: new Date().toISOString(),
      data: allLocal(),
      uploads: blobs,
    };
  }, []);

  const importBackup = useCallback(
    async (payload: unknown) => {
      if (!payload || typeof payload !== "object") return false;
      const record = payload as Record<string, unknown>;
      if (record.product !== "AndrewTab") return false;
      const data = record.data;
      if (!data || typeof data !== "object") return false;
      writeBackupData(data as Record<string, unknown>);
      const uploads = record.uploads;
      if (uploads && typeof uploads === "object") {
        await Promise.all(
          Object.entries(uploads as Record<string, string>).map(
            async ([key, value]) => {
              if (typeof value === "string" && value.startsWith("data:")) {
                await saveWallpaperBlob(key, value);
              }
            }
          )
        );
      }
      return true;
    },
    []
  );

  const resetEverything = useCallback(async () => {
    await Promise.all([clearAppData(), clearWallpaperBlobs()]);
    window.location.reload();
  }, []);

  // Resolve a previously stored upload (first paint after async hydration)
  useEffect(() => {
    if (!wallpaper.active.storageKey) return;
    if (uploadUrls[wallpaper.active.storageKey]) return;
    let alive = true;
    getWallpaperBlob(wallpaper.active.storageKey).then((data) => {
      if (alive && data && wallpaper.active.storageKey) {
        setUploadUrls((current) => ({
          ...current,
          [wallpaper.active.storageKey as string]: data,
        }));
      }
    });
    return () => {
      alive = false;
    };
  }, [uploadUrls, wallpaper.active.storageKey]);

  const value: AppContextValue = {
    ready,
    settings: resolvedSettings,
    updateSettings,
    apps,
    customApps,
    addCustomApp,
    updateCustomApp,
    deleteCustomApp,
    appOverrides,
    setAppOverride,
    clearAppOverride,
    containers,
    createContainer,
    updateContainer,
    deleteContainer,
    reorderContainers,
    toggleContainerHidden,
    addAppToContainer,
    removeAppFromContainer,
    reorderContainerApps,
    restoreDefaultContainers,
    favorites,
    toggleFavorite,
    pinned,
    togglePinned,
    recent,
    history,
    recordVisit,
    clearHistory,
    bookmarks,
    addBookmark,
    updateBookmark,
    deleteBookmark,
    todos,
    addTodo,
    updateTodo,
    deleteTodo,
    notes,
    addNote,
    updateNote,
    deleteNote,
    habits,
    addHabit,
    toggleHabitDay,
    deleteHabit,
    goals,
    addGoal,
    updateGoalProgress,
    deleteGoal,
    wallpaper,
    setWallpaper,
    addWallpaper,
    removeWallpaper,
    updateWallpaperPrefs,
    shuffleWallpaper,
    resolveWallpaper,
    uploadWallpaper,
    activeUrl,
    weatherPlace,
    setWeatherPlace,
    toasts,
    notify,
    dismissToast,
    exportBackup,
    importBackup,
    resetEverything,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}
