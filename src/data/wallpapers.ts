import type { Wallpaper, WallpaperState } from "@/lib/types";

const asset = (file: string) => new URL(`wallpapers/${file}`, document.baseURI).href;

export const DEFAULT_WALLPAPERS: Wallpaper[] = [
  {
    id: "morning-valley",
    name: "Morning Valley",
    kind: "default",
    url: asset("morning-valley.jpg"),
    credit: "Included with AndrewTab",
    addedAt: 1,
  },
  {
    id: "misty-lake",
    name: "Misty Lake",
    kind: "default",
    url: asset("misty-lake.jpg"),
    credit: "Included with AndrewTab",
    addedAt: 2,
  },
  {
    id: "desert-dusk",
    name: "Desert Dusk",
    kind: "default",
    url: asset("desert-dusk.jpg"),
    credit: "Included with AndrewTab",
    addedAt: 3,
  },
];

export const INITIAL_WALLPAPER_STATE: WallpaperState = {
  active: DEFAULT_WALLPAPERS[0],
  saved: DEFAULT_WALLPAPERS,
  fit: "cover",
  blur: 0,
  overlay: 38,
  rotation: 0,
};
