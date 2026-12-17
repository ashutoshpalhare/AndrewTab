export type ThemeMode = "light" | "dark" | "system";
export type CategoryId =
  | "dev"
  | "ai-chat"
  | "ai-image"
  | "pdf"
  | "learning"
  | "career"
  | "email"
  | "exam"
  | "google"
  | "custom";

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  tint: string;
}

export interface AppDef {
  id: string;
  name: string;
  url: string;
  categories: CategoryId[];
  description?: string;
  isCustom?: boolean;
  /** Optional custom image URL or "emoji:<char>" override for the app icon. */
  iconUrl?: string;
}

export interface CustomApp extends AppDef {
  isCustom: true;
  createdAt: number;
}

export interface AppOverride {
  name?: string;
  url?: string;
  iconUrl?: string;
}

export type ContainerIconId =
  | "sparkles"
  | "globe"
  | "message"
  | "code"
  | "wrench"
  | "briefcase"
  | "folder"
  | "bot"
  | "layers"
  | "book"
  | "mail"
  | "compass"
  | "music"
  | "star"
  | "zap"
  | "graduation";

export interface AppContainer {
  id: string;
  name: string;
  icon: ContainerIconId;
  color: string;
  appIds: string[];
  hidden?: boolean;
  isDefault?: boolean;
}

export interface Settings {
  name: string;
  theme: ThemeMode;
  accent: string;
  accentName: string;
  engine: SearchEngineId;
  clock24: boolean;
  showSeconds: boolean;
  showGreeting: boolean;
  showDate: boolean;
  showShortcuts: boolean;
  shortcuts: string[];
  showDock: boolean;
  sidebarExpanded: boolean;
  /** Derive the accent colour from the active wallpaper. */
  dynamicColor: boolean;
}

export type SearchEngineId =
  | "google"
  | "bing"
  | "duckduckgo"
  | "brave"
  | "ecosia"
  | "perplexity";

export interface SearchEngine {
  id: SearchEngineId;
  name: string;
  home: string;
  search: string;
}

export type WallpaperKind = "default" | "url" | "upload" | "unsplash";

export interface Wallpaper {
  id: string;
  name: string;
  kind: WallpaperKind;
  url: string;
  storageKey?: string;
  author?: string;
  credit?: string;
  link?: string;
  addedAt: number;
}

export type WallpaperFit = "cover" | "contain" | "center";

export interface WallpaperState {
  active: Wallpaper;
  saved: Wallpaper[];
  fit: WallpaperFit;
  blur: number;
  overlay: number;
  rotation: number;
}

export interface RecentEntry {
  id: string;
  name: string;
  url: string;
  at: number;
}

export interface HistoryEntry {
  id: string;
  name: string;
  url: string;
  at: number;
}

export interface BookmarkEntry {
  id: string;
  name: string;
  url: string;
  at: number;
}

export type Priority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
  due: string;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  days: string[];
  createdAt: number;
}

export interface Goal {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  createdAt: number;
}

export interface WeatherPlace {
  name: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: "default" | "success" | "error";
}

export type ViewId = "home" | "apps" | "wallpaper" | "settings";
export type DockPanelId =
  | "recent"
  | "history"
  | "bookmarks"
  | "todo"
  | "notes"
  | "utilities";
export type UtilityId = "weather" | "timer" | "tasks" | "habits" | "goals";
