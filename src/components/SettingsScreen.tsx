import { useRef, useState, type ChangeEvent } from "react";
import {
  ArrowRight,
  Check,
  Clock3,
  Database,
  Download,
  ExternalLink,
  FolderKanban,
  Home,
  Image as ImageIcon,
  Info,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Settings2,
  Shuffle,
  SlidersHorizontal,
  Sun,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { ACCENTS, SEARCH_ENGINES } from "@/data/catalog";
import { useApp } from "@/store/AppProvider";
import type { ThemeMode, WallpaperFit } from "@/lib/types";
import { Modal, Toggle } from "@/components/ui";
import { SettingRow } from "@/components/settings/controls";
import { ContainersSection } from "@/components/settings/ContainersSection";

const SECTIONS = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "home", label: "Home page", icon: Home },
  { id: "containers", label: "Manage Containers", icon: FolderKanban },
  { id: "search", label: "Search & clock", icon: Search },
  { id: "wallpaper", label: "Wallpaper", icon: ImageIcon },
  { id: "layout", label: "Dock & sidebar", icon: SlidersHorizontal },
  { id: "data", label: "Data & backups", icon: Database },
  { id: "about", label: "About", icon: Info },
] as const;

const THEMES: {
  id: ThemeMode;
  label: string;
  icon: typeof Sun;
  preview: string[];
}[] = [
  { id: "light", label: "Light", icon: Sun, preview: ["#f2eee3", "#fbf8f0", "#406a4b"] },
  { id: "dark", label: "Dark", icon: Moon, preview: ["#19231d", "#26322a", "#c9ddc8"] },
  { id: "system", label: "System", icon: Monitor, preview: ["#e9e5da", "#26322a", "#6f8f74"] },
];

export function SettingsScreen({
  section,
  onSectionChange,
  onOpenWallpaper,
  onBackHome,
}: {
  section: string;
  onSectionChange: (section: string) => void;
  onOpenWallpaper: () => void;
  onBackHome: () => void;
}) {
  const {
    settings,
    updateSettings,
    containers,
    customApps,
    notes,
    todos,
    bookmarks,
    habits,
    goals,
    wallpaper,
    activeUrl,
    updateWallpaperPrefs,
    shuffleWallpaper,
    exportBackup,
    importBackup,
    resetEverything,
    notify,
  } = useApp();
  const [resetOpen, setResetOpen] = useState(false);
  const [dataBusy, setDataBusy] = useState(false);
  const restoreInput = useRef<HTMLInputElement>(null);
  const active = SECTIONS.find((item) => item.id === section) ?? SECTIONS[0];

  const handleExport = async () => {
    setDataBusy(true);
    try {
      const payload = await exportBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.download = `andrewtab-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(href);
      notify("Backup downloaded", "success");
    } catch {
      notify("Could not create the backup", "error");
    } finally {
      setDataBusy(false);
    }
  };

  const handleRestore = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 105 * 1024 * 1024) {
      notify("That backup is larger than the 105 MB restore limit", "error");
      return;
    }
    setDataBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const restored = await importBackup(parsed);
      if (!restored) {
        notify("That file is not an AndrewTab backup", "error");
        return;
      }
      notify("Backup restored — reloading", "success");
      window.setTimeout(() => window.location.reload(), 650);
    } catch {
      notify("The backup file could not be read", "error");
    } finally {
      setDataBusy(false);
    }
  };

  return (
    <section className="workspace" aria-label="Settings">
      <header className="workspace__head">
        <div>
          <span className="eyebrow">Tuned to you</span>
          <h1 className="workspace__title">Settings</h1>
          <p className="workspace__sub">
            Every change is saved automatically on this device. No account, no
            cloud.
          </p>
        </div>
        <button type="button" className="btn" onClick={onBackHome}>
          <X size={14} />
          Close settings
        </button>
      </header>

      <div className="workspace__body" style={{ paddingBottom: 96 }}>
        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings sections">
            {SECTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-active={section === item.id}
                  onClick={() => onSectionChange(item.id)}
                >
                  <Icon size={14} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="settings-panels">
            <div className="settings-section__head">
              <h2 className="settings-section__title">{active.label}</h2>
              <p className="settings-section__desc">
                {section === "profile" && "This is how AndrewTab greets you."}
                {section === "appearance" &&
                  "A calmer palette for every part of your new tab."}
                {section === "home" &&
                  "Keep the home page minimal. Turn off anything you do not need."}
                {section === "containers" &&
                  "Create, organize, hide, or reorder the category folders on your Home Page."}
                {section === "search" &&
                  "Choose where searches go and how the clock reads."}
                {section === "wallpaper" &&
                  "Adjust the backdrop that anchors your new tab."}
                {section === "layout" &&
                  "Decide how much interface you want around you."}
                {section === "data" &&
                  "Your data belongs to you. Move it or clear it whenever you like."}
                {section === "about" &&
                  "A small, local-first product made with care."}
              </p>
            </div>

            {section === "profile" ? (
              <>
                <div className="card">
                  <div className="row" style={{ gap: 14 }}>
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 17,
                        background:
                          "linear-gradient(145deg, #f7f0e1, #d9cdb4)",
                        color: "#445244",
                        display: "grid",
                        placeItems: "center",
                        fontFamily: "var(--font-serif)",
                        fontSize: 22,
                        border: "1px solid var(--stroke)",
                      }}
                    >
                      {(settings.name || "AP")
                        .replace(/[^\p{L}\p{N} ]/gu, "")
                        .split(" ")
                        .filter(Boolean)
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase() || "AP"}
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="field-label" htmlFor="profile-name">
                        Your name
                      </label>
                      <input
                        id="profile-name"
                        className="input"
                        value={settings.name}
                        maxLength={36}
                        placeholder="Mr. AP"
                        onChange={(event) =>
                          updateSettings({ name: event.target.value })
                        }
                      />
                    </div>
                  </div>
                  <p className="settings-row__desc" style={{ marginTop: 12 }}>
                    Used only for the greeting on your home page. Leave it
                    empty for a simpler welcome.
                  </p>
                </div>
                <div className="card">
                  <p className="section-title" style={{ marginBottom: 10 }}>
                    <Clock3 size={13} /> A quiet note
                  </p>
                  <p className="settings-row__desc" style={{ margin: 0, lineHeight: 1.7 }}>
                    AndrewTab has no sign-in, no analytics and no server. Your
                    name, wallpaper and notes live exclusively in this browser
                    profile. You can export a copy from Data &amp; backups at any
                    time.
                  </p>
                </div>
              </>
            ) : null}

            {section === "appearance" ? (
              <div className="card">
                <p className="field-label">Theme</p>
                <div className="theme-cards">
                  {THEMES.map((theme) => {
                    const Icon = theme.icon;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        className="theme-card"
                        data-active={settings.theme === theme.id}
                        onClick={() => updateSettings({ theme: theme.id })}
                        aria-pressed={settings.theme === theme.id}
                      >
                        <span
                          className="theme-swatch"
                          style={{ background: theme.preview[0] }}
                        >
                          <span
                            style={{
                              left: 8,
                              right: 8,
                              top: 7,
                              height: 8,
                              background: theme.preview[1],
                            }}
                          />
                          <span
                            style={{
                              left: 8,
                              right: 8,
                              top: 20,
                              height: 18,
                              background: theme.preview[2],
                              opacity: 0.85,
                            }}
                          />
                          <span
                            style={{
                              left: 8,
                              right: 8,
                              bottom: 6,
                              height: 5,
                              background: theme.preview[1],
                              opacity: 0.7,
                            }}
                          />
                        </span>
                        <span className="theme-card__label">
                          <Icon size={11} />
                          {theme.label}
                          {settings.theme === theme.id ? (
                            <Check size={11} style={{ marginLeft: "auto", color: "var(--accent)" }} />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div
                  style={{
                    height: 1,
                    background: "var(--stroke)",
                    margin: "18px 0 15px",
                  }}
                />
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div>
                    <p className="field-label" style={{ margin: 0 }}>
                      Accent colour
                    </p>
                    <p style={{ margin: "4px 0 0", fontSize: 10.5, color: "var(--muted)" }}>
                      {settings.accentName} · used for focus, selection and
                      favourites
                    </p>
                  </div>
                  <label
                    className="color-picker"
                    title="Choose a custom accent"
                    style={{ position: "relative" }}
                  >
                    <input
                      type="color"
                      value={settings.accent}
                      onChange={(event) =>
                        updateSettings({
                          accent: event.target.value,
                          accentName: "Custom",
                        })
                      }
                      aria-label="Choose a custom accent colour"
                      style={{
                        position: "absolute",
                        inset: 0,
                        opacity: 0,
                        cursor: "pointer",
                        width: "100%",
                        height: "100%",
                      }}
                    />
                    <span
                      style={{
                        display: "block",
                        width: "100%",
                        height: "100%",
                        borderRadius: 7,
                        background: settings.accent,
                      }}
                    />
                  </label>
                </div>
                <div className="accent-grid" style={{ marginTop: 12 }}>
                  {ACCENTS.map((accent) => (
                    <button
                      key={accent.hex}
                      type="button"
                      className="accent-dot"
                      aria-label={`${accent.name} accent`}
                      title={accent.name}
                      style={{ background: accent.hex }}
                      data-active={
                        settings.accent.toLowerCase() === accent.hex.toLowerCase()
                      }
                      onClick={() =>
                        updateSettings({
                          accent: accent.hex,
                          accentName: accent.name,
                        })
                      }
                    />
                  ))}
                </div>
                <div className="settings-row" style={{ marginTop: 14 }}>
                  <div>
                    <p className="settings-row__title">Dynamic colour</p>
                    <p className="settings-row__desc">
                      Sample your wallpaper and derive the accent from it.
                      {settings.dynamicColor
                        ? " Extraction follows the active wallpaper automatically."
                        : " Turn on to let the wallpaper pick the accent for you."}
                    </p>
                  </div>
                  <Toggle
                    checked={settings.dynamicColor}
                    onChange={(checked) =>
                      updateSettings({ dynamicColor: checked })
                    }
                    label="Derive accent colour from wallpaper"
                  />
                </div>
                <div
                  style={{
                    marginTop: 16,
                    padding: 12,
                    borderRadius: 13,
                    background: "var(--field)",
                    border: "1px solid var(--stroke)",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      background: "var(--accent)",
                      display: "grid",
                      placeItems: "center",
                      color: "#fffdf7",
                    }}
                  >
                    <Check size={14} />
                  </span>
                  <div>
                    <p style={{ margin: 0, fontSize: 11.5, fontWeight: 650 }}>
                      Live preview
                    </p>
                    <p style={{ margin: 0, fontSize: 10, color: "var(--muted)" }}>
                      Accent updates across AndrewTab instantly.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {section === "home" ? (
              <>
                <div className="card">
                  <SettingRow
                    title="Personal greeting"
                    desc="Show a time-aware hello with your name."
                  >
                    <Toggle
                      checked={settings.showGreeting}
                      onChange={(checked) =>
                        updateSettings({ showGreeting: checked })
                      }
                      label="Show greeting"
                    />
                  </SettingRow>
                  <SettingRow
                    title="Date line"
                    desc="Keep the full date beneath the clock."
                  >
                    <Toggle
                      checked={settings.showDate}
                      onChange={(checked) => updateSettings({ showDate: checked })}
                      label="Show date"
                    />
                  </SettingRow>
                  <SettingRow
                    title="Category folders"
                    desc="A calm row of organized app folders beneath the Search Bar."
                  >
                    <Toggle
                      checked={settings.showShortcuts}
                      onChange={(checked) =>
                        updateSettings({ showShortcuts: checked })
                      }
                      label="Show category folders"
                    />
                  </SettingRow>
                </div>
                <div className="card">
                  <div className="row-between" style={{ gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <p className="settings-row__title">Manage Containers</p>
                      <p className="settings-row__desc">
                        {containers.filter((c) => !c.hidden).length} visible of{" "}
                        {containers.length} folders. Create, rename, hide, or
                        reorder folders and their apps.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn--sm btn--primary"
                      onClick={() => onSectionChange("containers")}
                    >
                      <FolderKanban size={12} /> Open manager
                    </button>
                  </div>
                </div>
              </>
            ) : null}

            {section === "containers" ? <ContainersSection /> : null}

            {section === "search" ? (
              <>
                <div className="card">
                  <label className="field-label" htmlFor="search-engine">
                    Default search engine
                  </label>
                  <select
                    id="search-engine"
                    className="input"
                    value={settings.engine}
                    onChange={(event) =>
                      updateSettings({
                        engine: event.target.value as typeof settings.engine,
                      })
                    }
                  >
                    {SEARCH_ENGINES.map((engine) => (
                      <option value={engine.id} key={engine.id}>
                        {engine.name}
                      </option>
                    ))}
                  </select>
                  <p className="settings-row__desc" style={{ marginTop: 8 }}>
                    Typing a web address still opens the site directly.
                  </p>
                </div>
                <div className="card">
                  <SettingRow
                    title="24-hour clock"
                    desc="Use 13:00 instead of 1:00 PM."
                  >
                    <Toggle
                      checked={settings.clock24}
                      onChange={(checked) =>
                        updateSettings({ clock24: checked })
                      }
                      label="Use 24-hour time"
                    />
                  </SettingRow>
                  <SettingRow
                    title="Show seconds"
                    desc="A small running counter beside the time."
                  >
                    <Toggle
                      checked={settings.showSeconds}
                      onChange={(checked) =>
                        updateSettings({ showSeconds: checked })
                      }
                      label="Show seconds"
                    />
                  </SettingRow>
                </div>
              </>
            ) : null}

            {section === "wallpaper" ? (
              <>
                <div className="card">
                  <div className="row" style={{ gap: 14, alignItems: "flex-start" }}>
                    <div
                      style={{
                        width: 148,
                        aspectRatio: "16 / 10",
                        borderRadius: 14,
                        border: "1px solid var(--stroke)",
                        backgroundImage: activeUrl ? `url("${activeUrl}")` : undefined,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        backgroundColor: "#314236",
                        flex: "0 0 auto",
                      }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span className="pill-label">Active wallpaper</span>
                      <p
                        className="display"
                        style={{ fontSize: 20, margin: "7px 0 2px" }}
                      >
                        {wallpaper.active.name}
                      </p>
                      <p style={{ margin: 0, fontSize: 10, color: "var(--faint)" }}>
                        {wallpaper.active.credit ?? "From your collection"}
                      </p>
                      <div className="row" style={{ gap: 5, marginTop: 11, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn--sm btn--primary"
                          onClick={onOpenWallpaper}
                        >
                          Open studio <ArrowRight size={11} />
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={shuffleWallpaper}
                        >
                          <Shuffle size={11} /> Shuffle
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="card">
                  <p className="field-label">Framing</p>
                  <div className="segmented">
                    {(
                      [
                        { id: "cover", label: "Cover" },
                        { id: "contain", label: "Contain" },
                        { id: "center", label: "Center" },
                      ] as { id: WallpaperFit; label: string }[]
                    ).map((fit) => (
                      <button
                        key={fit.id}
                        type="button"
                        data-active={wallpaper.fit === fit.id}
                        onClick={() => updateWallpaperPrefs({ fit: fit.id })}
                      >
                        {fit.label}
                      </button>
                    ))}
                  </div>
                  <div className="slider-row" style={{ marginTop: 16 }}>
                    <div className="slider-row__head">
                      <span>Soft blur</span>
                      <span className="slider-row__value">{wallpaper.blur}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      value={wallpaper.blur}
                      onChange={(event) =>
                        updateWallpaperPrefs({ blur: Number(event.target.value) })
                      }
                      aria-label="Blur wallpaper"
                    />
                  </div>
                  <div className="slider-row">
                    <div className="slider-row__head">
                      <span>Dark overlay</span>
                      <span className="slider-row__value">
                        {wallpaper.overlay}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={wallpaper.overlay}
                      onChange={(event) =>
                        updateWallpaperPrefs({
                          overlay: Number(event.target.value),
                        })
                      }
                      aria-label="Darken wallpaper"
                    />
                  </div>
                  <div className="settings-row" style={{ marginTop: 10 }}>
                    <div>
                      <p className="settings-row__title">Auto rotation</p>
                      <p className="settings-row__desc">
                        Cycle through saved wallpapers quietly in the background.
                      </p>
                    </div>
                    <select
                      className="input"
                      style={{ width: 108, height: 34, fontSize: 10.5 }}
                      value={wallpaper.rotation}
                      onChange={(event) =>
                        updateWallpaperPrefs({
                          rotation: Number(event.target.value),
                        })
                      }
                      aria-label="Wallpaper rotation"
                    >
                      <option value={0}>Off</option>
                      <option value={15}>15 min</option>
                      <option value={60}>1 hour</option>
                      <option value={1440}>1 day</option>
                    </select>
                  </div>
                </div>
              </>
            ) : null}

            {section === "layout" ? (
              <>
                <div className="card">
                  <SettingRow
                    title="Show the dock"
                    desc="Recent, history, bookmarks and your local tools."
                  >
                    <Toggle
                      checked={settings.showDock}
                      onChange={(checked) =>
                        updateSettings({ showDock: checked })
                      }
                      label="Show dock"
                    />
                  </SettingRow>
                  <SettingRow
                    title="Pin sidebar open"
                    desc="Keep navigation labels visible for this session. Always starts collapsed after restart."
                  >
                    <Toggle
                      checked={settings.sidebarExpanded}
                      onChange={(checked) =>
                        updateSettings({ sidebarExpanded: checked })
                      }
                      label="Keep sidebar expanded"
                    />
                  </SettingRow>
                </div>
                <div className="card">
                  <p className="section-title" style={{ marginBottom: 10 }}>
                    <Settings2 size={13} /> Keyboard
                  </p>
                  <div className="kbd-list">
                    <div className="kbd-row">
                      <span>Focus search from anywhere</span>
                      <span className="row" style={{ gap: 3 }}>
                        <span className="kbd">⌘</span>
                        <span className="kbd">K</span>
                      </span>
                    </div>
                    <div className="kbd-row">
                      <span>Close a panel or exit focus mode</span>
                      <span className="kbd">Esc</span>
                    </div>
                    <div className="kbd-row">
                      <span>Open search with a slash</span>
                      <span className="kbd">/</span>
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            {section === "data" ? (
              <>
                <div
                  className="card"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 0,
                    padding: 0,
                  }}
                >
                  {[
                    { label: "Saved apps", value: customApps.length },
                    { label: "Notes", value: notes.length },
                    { label: "Tasks", value: todos.length },
                    { label: "Bookmarks", value: bookmarks.length },
                    { label: "Habits", value: habits.length },
                    { label: "Goals", value: goals.length },
                  ].map((stat, index) => (
                    <div
                      key={stat.label}
                      style={{
                        padding: "14px 16px",
                        borderBottom: index < 3 ? "1px solid var(--stroke)" : "none",
                        borderRight: index % 3 !== 2 ? "1px solid var(--stroke)" : "none",
                      }}
                    >
                      <p
                        style={{
                          margin: 0,
                          fontSize: 21,
                          fontWeight: 330,
                          letterSpacing: "-0.04em",
                        }}
                      >
                        {stat.value}
                      </p>
                      <p
                        style={{
                          margin: "2px 0 0",
                          fontSize: 9.5,
                          color: "var(--faint)",
                          fontWeight: 650,
                        }}
                      >
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="card">
                  <div className="settings-row">
                    <div>
                      <p className="settings-row__title">Export a backup</p>
                      <p className="settings-row__desc">
                        Settings, shortcuts, notes, tasks and uploaded wallpapers
                        in one JSON file.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => void handleExport()}
                      disabled={dataBusy}
                    >
                      <Download size={12} /> Export
                    </button>
                  </div>
                  <div className="settings-row">
                    <div>
                      <p className="settings-row__title">Restore a backup</p>
                      <p className="settings-row__desc">
                        Import an AndrewTab backup. This replaces your current
                        local data.
                      </p>
                    </div>
                    <input
                      ref={restoreInput}
                      type="file"
                      accept="application/json,.json"
                      style={{ display: "none" }}
                      onChange={(event) => void handleRestore(event)}
                    />
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => restoreInput.current?.click()}
                      disabled={dataBusy}
                    >
                      <Upload size={12} /> Restore
                    </button>
                  </div>
                  <div className="settings-row">
                    <div>
                      <p className="settings-row__title">Reset AndrewTab</p>
                      <p className="settings-row__desc">
                        Clear every preference, note and uploaded image. This
                        cannot be undone.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn--sm btn--danger"
                      onClick={() => setResetOpen(true)}
                    >
                      <RotateCcw size={12} /> Reset
                    </button>
                  </div>
                </div>
                <p className="settings-row__desc" style={{ paddingLeft: 2 }}>
                  AndrewTab stores preferences in Chrome local storage and
                  wallpapers in IndexedDB. Nothing is transmitted to a server.
                </p>
              </>
            ) : null}

            {section === "about" ? (
              <>
                <div className="card">
                  <div className="row" style={{ gap: 12 }}>
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 14,
                        background: "var(--accent)",
                        color: "#fffdf6",
                        display: "grid",
                        placeItems: "center",
                        fontFamily: "var(--font-serif)",
                        fontSize: 24,
                      }}
                    >
                      A
                    </div>
                    <div>
                      <p
                        className="display"
                        style={{ fontSize: 25, margin: 0 }}
                      >
                        AndrewTab
                      </p>
                      <p style={{ margin: "2px 0 0", fontSize: 10.5, color: "var(--muted)" }}>
                        A calmer, more personal new tab · v1.0.0
                      </p>
                    </div>
                    <span className="pill-label" style={{ marginLeft: "auto" }}>
                      Local-first
                    </span>
                  </div>
                  <p
                    className="settings-row__desc"
                    style={{ marginTop: 14, lineHeight: 1.75, fontSize: 11.5 }}
                  >
                    AndrewTab is a minimal start page built around the things you
                    return to every day. It keeps the home screen quiet while the
                    tools you need stay one dock click away. No login, no cloud
                    account, no forced sync.
                  </p>
                </div>
                <div className="developer-card">
                  <div className="developer-avatar">AP</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700 }}>
                      Ashutosh Palhare
                    </p>
                    <p style={{ margin: "3px 0 0", fontSize: 10.5, color: "var(--muted)" }}>
                      Developer &amp; designer of AndrewTab
                    </p>
                    <a
                      href="https://github.com/ashutoshpalhare"
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: 10.5, marginTop: 7, display: "inline-flex", alignItems: "center", gap: 5 }}
                    >
                      <ExternalLink size={12} /> github.com/ashutoshpalhare
                    </a>
                  </div>
                </div>
                <div className="card">
                  <p className="section-title" style={{ marginBottom: 10 }}>
                    Privacy
                  </p>
                  <p style={{ margin: 0, fontSize: 10.5, color: "var(--muted)", lineHeight: 1.7 }}>
                    No analytics, no advertising, no remote account. The only
                    optional network services are the Unsplash API you configure
                    yourself and Open-Meteo for the weather tool. Uploaded
                    wallpaper images never leave your browser.
                  </p>
                  <p style={{ margin: "12px 0 0", fontSize: 10, color: "var(--faint)", display: "flex", alignItems: "center", gap: 5 }}>
                    <ExternalLink size={11} /> Open source inspired by Material
                    You, originally designed for AndrewTab.
                  </p>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {resetOpen ? (
        <Modal
          title="Reset AndrewTab?"
          subtitle="This removes your settings, favourites, notes, tasks, bookmarks, habits, goals and uploaded wallpapers from this browser."
          onClose={() => setResetOpen(false)}
        >
          <div className="modal__actions">
            <button
              type="button"
              className="btn"
              onClick={() => setResetOpen(false)}
            >
              Keep my data
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => void resetEverything()}
            >
              <RotateCcw size={12} /> Reset everything
            </button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}
