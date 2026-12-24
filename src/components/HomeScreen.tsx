import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  CircleHelp,
  Maximize2,
  Monitor,
  Moon,
  Palette,
  Search,
  Sun,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { SEARCH_ENGINES, getEngine } from "@/data/catalog";
import { normalizeUrl } from "@/lib/storage";
import type { AppContainer, AppDef, ThemeMode, ViewId } from "@/lib/types";
import { Time, formatDate, greet, useNow } from "@/components/ui";
import { ContainerIconGlyph } from "@/components/ContainerIcon";
import { FolderPopup } from "@/components/FolderPopup";
import { FolderManageModal } from "@/components/FolderManageModal";

interface HomeProps {
  onNavigate: (view: ViewId, section?: string) => void;
  onOpenApp: (app: AppDef) => void;
  onFocus: () => void;
}

const THEME_OPTIONS: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

function QuickPreferences({ onClose }: { onClose: () => void }) {
  const { settings, updateSettings } = useApp();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [onClose]);

  return (
    <div className="popover-anchor" ref={ref}>
      <div className="quick-menu" role="dialog" aria-label="Quick appearance">
        <p className="quick-menu__label" style={{ padding: "4px 4px 7px" }}>
          Appearance
        </p>
        <div className="segmented" style={{ width: "100%" }}>
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                type="button"
                style={{ flex: 1, justifyContent: "center" }}
                data-active={settings.theme === option.id}
                onClick={() => {
                  updateSettings({ theme: option.id });
                  onClose();
                }}
              >
                <Icon size={12} />
                {option.label}
              </button>
            );
          })}
        </div>
        <p
          className="quick-menu__label"
          style={{ padding: "12px 4px 7px" }}
        >
          Accent colour
        </p>
        <div className="accent-grid" style={{ padding: "0 2px" }}>
          {[
            "#6F8F74",
            "#7566A8",
            "#3F7189",
            "#A4674F",
            "#9C5A6A",
            "#A17D3A",
            "#5478A5",
            "#6A6D6B",
          ].map((hex) => (
            <button
              key={hex}
              type="button"
              className="accent-dot"
              aria-label={`Set accent ${hex}`}
              style={{ background: hex, width: 24, height: 24 }}
              data-active={settings.accent.toLowerCase() === hex.toLowerCase()}
              onClick={() => updateSettings({ accent: hex, accentName: "Custom" })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeScreen({ onNavigate, onOpenApp, onFocus }: HomeProps) {
  const { settings, updateSettings, apps, containers } = useApp();
  const now = useNow();
  const [query, setQuery] = useState("");
  const [engineOpen, setEngineOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [managingFolderId, setManagingFolderId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const engineRef = useRef<HTMLDivElement>(null);
  const engine = getEngine(settings.engine);

  useEffect(() => {
    const focusSearch = () => inputRef.current?.focus();
    window.addEventListener("andrewtab:focus-search", focusSearch);
    return () =>
      window.removeEventListener("andrewtab:focus-search", focusSearch);
  }, []);

  useEffect(() => {
    const handler = (event: PointerEvent) => {
      if (engineRef.current && !engineRef.current.contains(event.target as Node)) {
        setEngineOpen(false);
      }
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, []);

  const visibleContainers = containers.filter((container) => !container.hidden);
  const activeFolder: AppContainer | null =
    visibleContainers.find((item) => item.id === activeFolderId) ?? null;
  const managingFolder: AppContainer | null =
    containers.find((item) => item.id === managingFolderId) ?? null;

  const toggleFolder = (
    containerId: string,
    element: HTMLButtonElement
  ) => {
    if (activeFolderId === containerId) {
      setActiveFolderId(null);
      setAnchorEl(null);
    } else {
      setActiveFolderId(containerId);
      setAnchorEl(element);
    }
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    if (!value) {
      inputRef.current?.focus();
      return;
    }
    const looksLikeUrl =
      !/\s/.test(value) &&
      (/^https?:\/\//i.test(value) ||
        /^www\./i.test(value) ||
        /^[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(value));
    if (looksLikeUrl) {
      const url = normalizeUrl(value);
      if (url) {
        window.location.href = url;
        return;
      }
    }
    window.location.href = engine.search + encodeURIComponent(value);
  };

  const initials = settings.name
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <div className="top-rail" aria-label="Quick actions">
        <button
          type="button"
          className="glass-icon-btn"
          aria-label="Change appearance"
          title="Appearance"
          data-active={quickOpen}
          onClick={() => setQuickOpen((open) => !open)}
        >
          <Palette size={16} />
        </button>
        <button
          type="button"
          className="glass-icon-btn"
          aria-label="About AndrewTab"
          title="About AndrewTab"
          onClick={() => onNavigate("settings", "about")}
        >
          <CircleHelp size={16} />
        </button>
        <button
          type="button"
          className="glass-icon-btn"
          aria-label="Enter focus mode"
          title="Focus mode"
          onClick={onFocus}
        >
          <Maximize2 size={15} />
        </button>
        <button
          type="button"
          className="avatar-btn"
          aria-label="Open profile settings"
          title={`${settings.name} — settings`}
          onClick={() => onNavigate("settings", "profile")}
        >
          {initials || "AP"}
        </button>
      </div>

      {quickOpen ? <QuickPreferences onClose={() => setQuickOpen(false)} /> : null}

      <main className="home">
        <div className="home-inner">
          {settings.showGreeting ? (
            <div className="greeting">
              {greet(now)},&nbsp;
              <strong>{settings.name.trim() || "friend"}</strong>
            </div>
          ) : null}

          <Time now={now} settings={settings} />

          {settings.showDate ? (
            <div className="date-line">
              <span>{formatDate(now)}</span>
              <span className="date-dot" />
              <span>{settings.clock24 ? "24-hour" : "Local time"}</span>
            </div>
          ) : null}

          <form
            className="searchbar"
            data-engine-open={engineOpen}
            onSubmit={submitSearch}
            role="search"
          >
            <Search size={17} strokeWidth={2} style={{ opacity: 0.76 }} />
            <input
              id="andrewtab-search"
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${engine.name} or type a URL`}
              aria-label="Search the web or enter a URL"
              autoComplete="off"
              spellCheck={false}
            />
            <span className="search-kbd" aria-hidden="true">
              ⌘ K
            </span>
            <div ref={engineRef} style={{ position: "relative" }}>
              <button
                type="button"
                className="search-engine-btn"
                onClick={() => setEngineOpen((open) => !open)}
                aria-expanded={engineOpen}
                aria-label="Choose search engine"
                title="Choose search engine"
              >
                <span
                  style={{
                    width: 15,
                    height: 15,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: 4,
                    background: "rgba(255,255,255,0.16)",
                    fontSize: 8,
                    fontWeight: 800,
                    color: "var(--home-ink)",
                  }}
                >
                  {engine.name[0]}
                </span>
                <span>{engine.name}</span>
              </button>
              {engineOpen ? (
                <div className="engine-menu" role="menu">
                  {SEARCH_ENGINES.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitem"
                      data-active={option.id === settings.engine}
                      onClick={() => {
                        updateSettings({ engine: option.id });
                        setEngineOpen(false);
                      }}
                    >
                      <span>{option.name}</span>
                      {option.id === settings.engine ? <Check size={13} /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </form>

          {settings.showShortcuts && visibleContainers.length ? (
            <div
              className="folder-grid"
              aria-label="Category folders"
              data-count={Math.min(visibleContainers.length, 6)}
            >
              {visibleContainers.map((container) => {
                const isOpen = activeFolderId === container.id;
                const count = container.appIds.filter((id) =>
                  apps.some((app) => app.id === id)
                ).length;
                return (
                  <button
                    type="button"
                    key={container.id}
                    className="folder-card"
                    data-open={isOpen}
                    aria-haspopup="dialog"
                    aria-expanded={isOpen}
                    onClick={(event) =>
                      toggleFolder(container.id, event.currentTarget)
                    }
                    title={`${container.name} · ${count} apps`}
                  >
                    <span
                      className="folder-card__tile"
                      style={{
                        color: container.color,
                        borderColor: `color-mix(in srgb, ${container.color} 34%, rgba(255,252,244,0.34))`,
                        background: `linear-gradient(155deg, color-mix(in srgb, ${container.color} 26%, rgba(252,249,240,0.22)), color-mix(in srgb, ${container.color} 12%, rgba(20,30,24,0.32)))`,
                      }}
                    >
                      <span
                        className="folder-card__tab"
                        aria-hidden="true"
                        style={{
                          background: `color-mix(in srgb, ${container.color} 68%, #ffffff 20%)`,
                        }}
                      />
                      <ContainerIconGlyph icon={container.icon} size={22} />
                    </span>
                    <span className="folder-card__label">{container.name}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </main>

      {activeFolder ? (
        <FolderPopup
          key={activeFolder.id}
          container={activeFolder}
          apps={apps}
          anchorEl={anchorEl}
          onClose={() => {
            const closingId = activeFolder.id;
            setActiveFolderId((current) =>
              current === closingId ? null : current
            );
            setAnchorEl((current) =>
              current === anchorEl ? null : current
            );
          }}
          onOpenApp={onOpenApp}
          onManage={() => {
            setManagingFolderId(activeFolder.id);
            setActiveFolderId(null);
            setAnchorEl(null);
          }}
        />
      ) : null}

      {managingFolder ? (
        <FolderManageModal
          container={managingFolder}
          onClose={() => setManagingFolderId(null)}
        />
      ) : null}
    </>
  );
}
