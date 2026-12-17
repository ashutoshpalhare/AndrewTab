import type { AppContainer, AppDef, ContainerIconId } from "@/lib/types";

export const CONTAINER_ICON_OPTIONS: { id: ContainerIconId; label: string }[] = [
  { id: "sparkles", label: "Sparkles" },
  { id: "bot", label: "Assistant" },
  { id: "globe", label: "Globe" },
  { id: "message", label: "Social" },
  { id: "code", label: "Code" },
  { id: "wrench", label: "Utilities" },
  { id: "briefcase", label: "Career" },
  { id: "folder", label: "Folder" },
  { id: "layers", label: "Layers" },
  { id: "book", label: "Reading" },
  { id: "mail", label: "Mail" },
  { id: "compass", label: "Explore" },
  { id: "music", label: "Media" },
  { id: "star", label: "Star" },
  { id: "zap", label: "Quick" },
  { id: "graduation", label: "Learning" },
];

export const CONTAINER_COLORS: { name: string; hex: string }[] = [
  { name: "Iris", hex: "#79658F" },
  { name: "Ocean", hex: "#52749C" },
  { name: "Rose", hex: "#9C5A6A" },
  { name: "Sage", hex: "#5D7C68" },
  { name: "Slate", hex: "#5A7488" },
  { name: "Honey", hex: "#9E7835" },
  { name: "Clay", hex: "#A4674F" },
  { name: "Graphite", hex: "#6A6D6B" },
];

export const DEFAULT_CONTAINERS: AppContainer[] = [
  {
    id: "ai-tools",
    name: "AI Tools",
    icon: "bot",
    color: "#79658F",
    isDefault: true,
    appIds: [
      "chatgpt",
      "claude",
      "gemini",
      "perplexity",
      "copilot",
      "deepseek",
      "grok",
      "lechat",
      "midjourney",
      "firefly",
      "ideogram",
      "leonardo",
    ],
  },
  {
    id: "google-apps",
    name: "Google Apps",
    icon: "globe",
    color: "#52749C",
    isDefault: true,
    appIds: [
      "gsearch",
      "gmail",
      "gdrive",
      "gdocs",
      "gsheets",
      "gslides",
      "gcalendar",
      "gkeep",
      "gmeet",
      "gphotos",
      "gmaps",
      "gtranslate",
      "youtube",
      "classroom",
    ],
  },
  {
    id: "social-media",
    name: "Social Media",
    icon: "message",
    color: "#9C5A6A",
    isDefault: true,
    appIds: [
      "whatsapp",
      "telegram",
      "instagram",
      "x",
      "reddit",
      "discord",
      "youtube",
      "linkedin",
    ],
  },
  {
    id: "dev-coding",
    name: "Dev & Coding",
    icon: "code",
    color: "#5D7C68",
    isDefault: true,
    appIds: [
      "github",
      "gitlab",
      "vscode",
      "stackoverflow",
      "mdn",
      "codepen",
      "vercel",
      "npm",
      "replit",
      "devdocs",
      "leetcode",
      "hackerrank",
    ],
  },
  {
    id: "utilities",
    name: "Utilities & Tools",
    icon: "wrench",
    color: "#5A7488",
    isDefault: true,
    appIds: [
      "ilovepdf",
      "smallpdf",
      "pdf24",
      "cloudconvert",
      "tinypng",
      "removebg",
      "squoosh",
      "wetransfer",
      "canva",
      "notion",
    ],
  },
  {
    id: "career",
    name: "Career",
    icon: "briefcase",
    color: "#9E7835",
    isDefault: true,
    appIds: [
      "linkedin",
      "naukri",
      "indeed",
      "internshala",
      "wellfound",
      "resumeio",
      "overleaf",
      "canva",
      "notion",
      "gdocs",
    ],
  },
];

export function cloneDefaultContainers(): AppContainer[] {
  return DEFAULT_CONTAINERS.map((container) => ({
    ...container,
    appIds: [...container.appIds],
  }));
}

export function reorderList<T>(
  list: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list;
  }
  const next = list.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function addAppToContainerList(
  containers: AppContainer[],
  containerId: string,
  appId: string
): AppContainer[] {
  return containers.map((container) => {
    if (container.id !== containerId) return container;
    if (container.appIds.includes(appId)) return container;
    return { ...container, appIds: [...container.appIds, appId] };
  });
}

export function removeAppFromContainerList(
  containers: AppContainer[],
  containerId: string,
  appId: string
): AppContainer[] {
  return containers.map((container) => {
    if (container.id !== containerId) return container;
    return {
      ...container,
      appIds: container.appIds.filter((id) => id !== appId),
    };
  });
}

export function reorderContainerAppsList(
  containers: AppContainer[],
  containerId: string,
  fromIndex: number,
  toIndex: number
): AppContainer[] {
  return containers.map((container) => {
    if (container.id !== containerId) return container;
    const nextIds = reorderList(container.appIds, fromIndex, toIndex);
    if (nextIds === container.appIds) return container;
    return { ...container, appIds: nextIds };
  });
}

/**
 * Migrate any legacy flat Home Page shortcuts into the folder structure without
 * duplicating apps that are already covered by a default folder.
 */
export function migrateLegacyShortcuts(
  baseContainers: AppContainer[],
  legacyShortcuts: string[],
  allApps: AppDef[]
): AppContainer[] {
  if (!legacyShortcuts.length) return baseContainers;
  const appById = new Map(allApps.map((app) => [app.id, app]));
  const presentIds = new Set(
    baseContainers.flatMap((container) => container.appIds)
  );
  const missing = legacyShortcuts.filter(
    (id) => appById.has(id) && !presentIds.has(id)
  );
  if (!missing.length) return baseContainers;

  const categoryToContainer: Record<string, string> = {
    "ai-chat": "ai-tools",
    "ai-image": "ai-tools",
    google: "google-apps",
    dev: "dev-coding",
    pdf: "utilities",
    career: "career",
  };

  let result = baseContainers.map((container) => ({
    ...container,
    appIds: [...container.appIds],
  }));

  missing.forEach((appId) => {
    const app = appById.get(appId);
    const preferredId = app?.categories
      .map((cat) => categoryToContainer[cat])
      .find((targetId) =>
        result.some((container) => container.id === targetId)
      );
    const targetId = preferredId ?? result[0]?.id;
    if (targetId) {
      result = addAppToContainerList(result, targetId, appId);
    }
  });

  return result;
}

/**
 * Describe how deleting a folder impacts its apps so confirmation messages can
 * reassure users that apps are never removed from the App Hub or other folders.
 */
export function computeContainerDeleteImpact(
  containers: AppContainer[],
  containerId: string
): { totalApps: number; sharedApps: number; exclusiveApps: number } {
  const target = containers.find((item) => item.id === containerId);
  if (!target) {
    return { totalApps: 0, sharedApps: 0, exclusiveApps: 0 };
  }
  const otherAppIds = new Set(
    containers
      .filter((item) => item.id !== containerId)
      .flatMap((item) => item.appIds)
  );
  const uniqueIds = Array.from(new Set(target.appIds));
  const sharedApps = uniqueIds.filter((id) => otherAppIds.has(id)).length;
  return {
    totalApps: uniqueIds.length,
    sharedApps,
    exclusiveApps: uniqueIds.length - sharedApps,
  };
}

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface PopupPosition {
  left: number;
  top: number;
  maxHeight: number;
  placement: "above" | "below";
  originX: number;
}

/**
 * Position a floating folder popup relative to its trigger button while
 * guaranteeing the card stays completely inside the viewport with breathing room.
 */
export function computePopupPosition(
  anchor: RectLike,
  popupWidth: number,
  estimatedHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  margin = 16
): PopupPosition {
  const gap = 12;
  const clampedWidth = Math.min(popupWidth, Math.max(240, viewportWidth - margin * 2));
  const anchorCenterX = anchor.left + anchor.width / 2;
  const desiredLeft = anchorCenterX - clampedWidth / 2;
  const maxLeft = Math.max(margin, viewportWidth - clampedWidth - margin);
  const left = Math.min(Math.max(margin, desiredLeft), maxLeft);
  const originX = Math.max(24, Math.min(clampedWidth - 24, anchorCenterX - left));

  const spaceAbove = anchor.top - margin - gap;
  const spaceBelow = viewportHeight - anchor.bottom - margin - gap;

  const preferAbove =
    spaceAbove >= Math.min(estimatedHeight, 320) || spaceAbove >= spaceBelow;

  if (preferAbove) {
    const maxHeight = Math.max(200, Math.min(estimatedHeight, spaceAbove));
    const top = Math.max(margin, anchor.top - gap - maxHeight);
    return {
      left: Math.round(left),
      top: Math.round(top),
      maxHeight: Math.round(maxHeight),
      placement: "above",
      originX: Math.round(originX),
    };
  }

  const maxHeight = Math.max(200, Math.min(estimatedHeight, spaceBelow));
  const maxTop = Math.max(margin, viewportHeight - margin - maxHeight);
  const top = Math.min(anchor.bottom + gap, maxTop);
  return {
    left: Math.round(left),
    top: Math.round(top),
    maxHeight: Math.round(maxHeight),
    placement: "below",
    originX: Math.round(originX),
  };
}

/**
 * Normalise a user-entered icon value: accepts "emoji:<glyph>", direct
 * http(s) image URL, or empty string to revert to the default favicon.
 */
export function parseIconOverride(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("emoji:")) {
    const glyph = trimmed.slice(6).trim();
    return glyph ? `emoji:${glyph.slice(0, 4)}` : "";
  }
  return trimmed;
}
