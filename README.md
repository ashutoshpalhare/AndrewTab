# AndrewTab

**A calmer, more personal new tab.** AndrewTab is an original, local-first Chrome new tab replacement built with React, TypeScript, Vite and Material You–inspired design. It keeps the start page quiet while useful tools stay one click away.

Created by **Ashutosh Palhare** · [github.com/ashutoshpalhare](https://github.com/ashutoshpalhare)

---

## Highlights

- **A quiet home page** — personalised greeting, large clock, date, unified search-or-URL field, six essential shortcuts and a chosen wallpaper.
- **Three wallpaper sources** — Unsplash search (your own API key), local upload (JPG/PNG/WebP) and direct image URL. Live preview, Cover/Contain/Center framing, blur and dark overlay controls, saved collection, shuffle and timed rotation.
- **App Hub** — a curated catalogue of major developer, AI, PDF, learning, career, email, exam and Google services. Search, category filters, favourites, pin-to-top and custom apps with edit/delete.
- **Compact dock** — Recent, History, Bookmarks, To-do, Notes and other optional utilities, all fully functional and contained in the viewport.
- **Quiet utilities** — live weather (defaults to Chhatrapati Sambhajinagar), a persistent Pomodoro timer, task planner, habit tracker and goal tracker.
- **Focus mode** — wallpaper, time and date only. Dock, sidebar, search, shortcuts and panels all disappear. Press `Esc` to leave.
- **Settings** — profile, light/dark/system theme, custom accent colour (or Material You–style dynamic colour sampled from the active wallpaper), search engine, clock format, home-page density, shortcuts, dock/sidebar visibility, wallpaper, JSON backup/restore, reset and About.
- **Local-first by design** — no account, no login, no analytics, no backend. Preferences live in `localStorage` (mirrored to Chrome Storage when installed as an extension); uploaded wallpapers live in IndexedDB. Backup/restore includes both.

---

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the URL printed by Vite. This is the fastest way to develop and explore.

## Quality & tests

```bash
npm run typecheck   # strict TypeScript check (tsc --noEmit)
npm run lint        # ESLint (flat config, unused-imports + react-hooks)
npm run lint:fix    # auto-fix safe lint issues (e.g. prune unused imports)
npm test            # Vitest unit tests (jsdom)
npm run test:watch  # watch mode
```

The suite currently covers the behaviours that are easiest to regress:

- `normalizeUrl` — app/URL validation (protocol safety, host requirements, trimming).
- Backup handling — the Unsplash access key is **excluded** from exports and ignored on restore.
- Relative timestamps, local date keys and identifier generation.
- App Hub filtering — category/favourites/pinned filters, free-text search, and the rule that a pinned app is never rendered twice (the "Pinned to top" strip vs. category grids).

## Production build

```bash
npm run build
npm run preview   # sanity-check the production output
```

The production app is written to `dist/` and is bundled as a single self-contained `index.html` with fonts, icons and styles inlined. The included wallpapers and app icon are copied into `dist/`.

## Install as a Chrome extension

1. Run `npm run build`.
2. Open `chrome://extensions` in Chrome (or any Chromium browser).
3. Turn on **Developer mode** (top-right).
4. Choose **Load unpacked** and select the project's **`dist/`** folder.
5. Open a new tab. AndrewTab replaces the new tab page.

The extension package includes `dist/manifest.json` (Manifest V3) with:

- `chrome_url_overrides.newtab` → `index.html`
- `permissions: ["storage"]` only
- host permissions for Open-Meteo (weather) and Unsplash (optional wallpaper search)
- local icons at 16/32/48/128 px

> To update an installed copy after changing code: `npm run build`, then press the reload button on the AndrewTab card in `chrome://extensions`.

### Notes on Chrome Storage

When AndrewTab runs inside the extension, settings are mirrored to `chrome.storage.local`; `localStorage` remains the synchronous primary store. Uploaded images always use IndexedDB, so the extension does not need unlimited-storage or broad host permissions.

## Optional API configuration

AndrewTab works fully offline for its core features. Two optional network services add extra capability:

### Unsplash wallpaper search

1. Create a free developer app at <https://unsplash.com/developers>.
2. Copy its **Access Key**.
3. In AndrewTab open **Wallpapers → Unsplash**, paste the key and press **Save**.
4. Search, preview a result and press **Set wallpaper**.

The key is stored only in this browser and requests go directly from your browser to `api.unsplash.com`. Unsplash's API terms and attribution requirements apply to photos you choose. No key is bundled with the project.

### Weather

Weather uses the free, keyless [Open-Meteo](https://open-meteo.com/) current-weather and geocoding APIs. The default city is **Chhatrapati Sambhajinagar**. Open the dock → **Other utilities → Weather → Change city** to switch to any city.

Weather and Unsplash are optional and only load on demand. If a request fails, the tool shows a clear in-context message without affecting the rest of the app.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘/Ctrl + K` or `/` | Focus the home search field |
| `Esc` | Close an open panel/modal, or leave focus mode |

Search is smart: a plain query searches with your chosen engine; a URL-like value (for example `github.com`) opens directly.

## Project structure

```
public/
  manifest.json          Manifest V3 extension manifest
  brand/                 AndrewTab mark
  icons/                 Extension icon sizes
  wallpapers/            Three included photographic wallpapers
src/
  App.tsx                Shell, wallpaper canvas, focus mode, keyboard handling
  index.css              Material-inspired design tokens and responsive styles
  components/
    HomeScreen.tsx       Greeting, clock, search, shortcuts, quick appearance
    AppHub.tsx           Catalogue orchestration, search/filter, custom apps
    AppTile.tsx          Single app card (one click = one tab)
    WallpaperStudio.tsx  Sources, preview, framing, saved collection
    SettingsScreen.tsx   Settings shell, navigation and panel wiring
    Sidebar.tsx          Expandable navigation
    Dock.tsx             Dock shell and panel routing
    ui.tsx               Shared primitives and icon loading
    dock/panels.tsx      Recent, History, Bookmarks, To-do and Notes panels
    utilities/           WeatherPanel, TimerPanel and PlanningPanels (tasks/habits/goals)
    settings/controls.tsx Reusable SettingRow used across settings panels
  data/
    catalog.ts           App catalogue, categories, search engines, accents
    wallpapers.ts        Included wallpaper defaults
  lib/
    types.ts             Shared TypeScript models
    appFilter.ts         Pure App Hub filtering + pinned-dedupe logic (tested)
    appFilter.test.ts    App Hub filter/dedupe unit tests
    color.ts             Wallpaper dominant-colour extraction for dynamic accents
    storage.ts           localStorage / Chrome storage / IndexedDB helpers
    storage.test.ts      Storage + backup unit tests
  store/
    AppProvider.tsx      Single local-first application state layer
```

## Data ownership & privacy

- No account, registration, backend or cloud sync.
- Uploaded wallpapers never leave the device and are stored in IndexedDB.
- **Settings → Data & backups → Export** downloads a JSON backup including preferences and uploaded images. **Restore** imports it; data is replaced.
- The **Unsplash access key is never included** in an export and is ignored when restoring, so a backup can be shared safely.
- **Reset everything** clears stored settings and uploaded images.
- Only Open-Meteo and Unsplash (if you supply a key) are contacted, and only when those optional tools are used. App icons are requested from Google's favicon service; if unavailable, a tinted local monogram is shown instead.

## Design notes

The visual language is an original interpretation of Material You: soft tonal surfaces, generous space, a fluid sage accent that can be changed, restrained borders, serif display headings paired with Manrope, and wallpapers treated as the room rather than decoration. Home is deliberately uncompressed; optional depth lives in the dock and App Hub.

## Acknowledgements

Built with React, TypeScript, Vite, Tailwind CSS, Lucide and locally bundled Manrope and Newsreader fonts. Weather by Open-Meteo. Wallpaper search by Unsplash (optional). Included wallpapers are original project assets.

© 2026 Ashutosh Palhare · AndrewTab
