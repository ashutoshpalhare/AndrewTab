# AndrewTab

**A calmer, more personal new tab for Chrome.**

AndrewTab turns the browser's new-tab page into a focused workspace: a quiet home screen, a searchable app hub, personal wallpapers, and lightweight everyday tools. It is built with React, TypeScript and Vite, with a local-first approach and a Material You–inspired interface.

Created by **Ashutosh Palhare** · [GitHub](https://github.com/ashutoshpalhare)

---

## Contents

- [Features](#features)
- [Screens and workspace](#screens-and-workspace)
- [Getting started](#getting-started)
- [Build and install the Chrome extension](#build-and-install-the-chrome-extension)
- [Optional integrations](#optional-integrations)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Data, storage and privacy](#data-storage-and-privacy)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Available scripts](#available-scripts)
- [Development notes](#development-notes)
- [Acknowledgements](#acknowledgements)

## Features

### Personal home screen
- Personalised greeting, live clock and date.
- Search-or-URL field with a configurable search engine.
- Six configurable quick shortcuts.
- Custom wallpaper with adjustable appearance.
- A focused layout that keeps the most-used actions close at hand.

### App Hub
- Curated shortcuts across development, AI, image generation, utilities, learning, careers, email, education and Google services.
- Search and category filtering.
- Favourites and pinned apps.
- Custom apps with add, edit and delete controls.
- Organise apps into custom containers and reorder them.

### Wallpaper Studio
- Choose from included wallpapers, search Unsplash with your own API key, upload an image, or use an image URL.
- Preview wallpapers before applying them.
- Adjust image framing, blur and overlay.
- Save a wallpaper collection, shuffle wallpapers and enable timed rotation.

### Dock and everyday tools
- Quick access to Recent, History, Bookmarks, To-do and Notes.
- Weather with a configurable city.
- Pomodoro timer.
- Task, habit and goal tracking.

### Focus and personalisation
- Focus mode hides the app interface and keeps the clock and date visible. Press `Esc` to exit.
- Light, dark and system themes.
- Custom accent colour and optional wallpaper-derived dynamic colour.
- Clock format, home-screen density, shortcuts, dock and sidebar settings.
- JSON data export, restore and reset controls.

## Screens and workspace

AndrewTab is organised around a few focused areas:

| Area | What it does |
| --- | --- |
| Home | Greeting, clock, search, shortcuts and wallpaper |
| App Hub | Search, browse, pin and organise apps |
| Wallpaper Studio | Choose and customise backgrounds |
| Dock | Open personal tools and recent activity |
| Settings | Profile, appearance, behaviour and data management |
| Focus mode | A distraction-reduced clock and date view |

## Getting started

### Requirements

- Node.js 20 or newer
- npm

### Run the development server

```bash
git clone https://github.com/ashutoshpalhare/AndrewTab.git
cd AndrewTab
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

## Build and install the Chrome extension

AndrewTab uses Chrome's Manifest V3 `chrome_url_overrides.newtab` feature. The Vite production build is bundled into a single HTML entry point, with the extension manifest and static assets copied into the output directory.

1. Install dependencies and build the project:

   ```bash
   npm install
   npm run build
   ```

2. Open `chrome://extensions` in Chrome or a Chromium-based browser.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the generated `dist/` directory.
6. Open a new tab to use AndrewTab.

After making code changes, run `npm run build` again and use the extension's **Reload** control on the extensions page.

### Extension permissions

The extension requests the following browser permission and remote-host access:

| Permission / host | Purpose |
| --- | --- |
| `storage` | Mirror application preferences to Chrome local storage |
| `api.open-meteo.com` | Retrieve weather data |
| `geocoding-api.open-meteo.com` | Find a city for the weather setting |
| `api.unsplash.com` | Search for wallpapers when an Unsplash key is configured |

Weather and Unsplash features are optional. The core interface does not require an account or application backend.

## Optional integrations

### Unsplash wallpaper search

Unsplash search requires your own Access Key.

1. Create an application in the [Unsplash Developer portal](https://unsplash.com/developers).
2. Copy its Access Key.
3. In AndrewTab, open **Wallpaper Studio → Unsplash**.
4. Enter the key and save it.
5. Search for an image, preview it and choose **Set wallpaper**.

The key is stored in the browser and is deliberately excluded from exported backups. Requests to Unsplash are made directly by the browser. Follow the [Unsplash API guidelines](https://unsplash.com/documentation), including any applicable attribution requirements.

### Weather

Weather uses the keyless [Open-Meteo API](https://open-meteo.com/). You can change the city from the Weather panel in the dock. Weather requests are made when the feature is used.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + K` / `⌘ + K` | Return to Home and focus the search field |
| `/` | Focus the search field when you are not typing in another control |
| `Esc` | Close an open panel or modal, or exit Focus mode |

The search field uses the selected search engine for ordinary queries and opens URL-like input directly.

## Data, storage and privacy

AndrewTab is designed to keep personal workspace data in the browser.

- No account, registration or application backend is required.
- Preferences and workspace data are stored in browser `localStorage`.
- When running as an extension, supported data is also mirrored to `chrome.storage.local`.
- Uploaded wallpaper images are stored in IndexedDB.
- Export creates a JSON backup of supported preferences and uploaded wallpapers.
- Restore imports a backup and replaces the corresponding stored data.
- The Unsplash Access Key is excluded from backup exports and ignored during restore.
- Reset clears AndrewTab's stored application data and uploaded wallpaper data.

### Network requests

Some features use external services when you use them:

- **Open-Meteo** for weather and city lookup.
- **Unsplash** for wallpaper search when you provide an Access Key.
- **Google's favicon service** for app icons; a local monogram is used when an icon is unavailable.

Opening an app or using web search naturally navigates to the selected external website. Uploaded wallpapers are stored locally by AndrewTab.

## Tech stack

- **UI:** React 19, TypeScript
- **Build:** Vite, `vite-plugin-singlefile`
- **Styling:** Tailwind CSS 4 and project CSS design tokens
- **Icons:** Lucide React
- **Fonts:** Manrope and Newsreader via Fontsource
- **Testing:** Vitest and jsdom
- **Browser platform:** Chrome Extension Manifest V3, Chrome Storage API and IndexedDB

## Project structure

```text
public/
  manifest.json          Chrome Extension Manifest V3
  brand/                 Brand assets
  icons/                 Extension icons
  wallpapers/            Included wallpapers

src/
  App.tsx                Application shell and view routing
  index.css              Design tokens and global styles
  components/
    HomeScreen.tsx       Home screen
    AppHub.tsx           App catalogue and filters
    AppTile.tsx          App shortcut tile
    WallpaperStudio.tsx  Wallpaper selection and customisation
    SettingsScreen.tsx   Settings interface
    Sidebar.tsx           Main navigation
    Dock.tsx              Dock and panel routing
    dock/                 Dock panels
    utilities/            Weather, timer and planning tools
    settings/             Reusable settings controls
  data/
    catalog.ts            Apps, categories, search engines and accents
    wallpapers.ts         Default wallpaper data
  lib/
    types.ts              Shared TypeScript types
    storage.ts            Browser storage and backup helpers
    appFilter.ts          App Hub filtering logic
    containers.ts         App container helpers
    color.ts              Wallpaper colour extraction
  store/
    AppProvider.tsx       Shared application state and actions
```

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Apply supported ESLint auto-fixes |
| `npm test` | Run the Vitest test suite once |
| `npm run test:watch` | Run Vitest in watch mode |

### Tests

The current unit tests cover important regression-prone behaviour, including:

- URL normalisation and validation.
- Backup export and restore handling for the Unsplash key.
- Relative timestamps, local date keys and identifier generation.
- App Hub filtering, favourites, pinned items and duplicate prevention.

Run the checks locally before submitting changes:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Development notes

- Keep personal data and uploaded wallpapers local; do not introduce a backend or cloud sync without an explicit product decision.
- Keep optional integrations optional. Core navigation and workspace features should remain usable if an external service is unavailable.
- Never include private API keys in source control or exported backup files.
- Preserve the Manifest V3 new-tab override and verify the unpacked extension after production builds.

## Acknowledgements

Built with [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/), [Lucide](https://lucide.dev/) and [Fontsource](https://fontsource.org/).

Weather data and geocoding are provided by [Open-Meteo](https://open-meteo.com/). Optional wallpaper search is powered by the [Unsplash API](https://unsplash.com/documentation).

---

© 2026 Ashutosh Palhare · AndrewTab
