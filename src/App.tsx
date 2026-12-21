import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Info, X } from "lucide-react";
import { AppProvider, useApp } from "@/store/AppProvider";
import { HomeScreen } from "@/components/HomeScreen";
import { Sidebar } from "@/components/Sidebar";
import { AppHub } from "@/components/AppHub";
import { WallpaperStudio } from "@/components/WallpaperStudio";
import { SettingsScreen } from "@/components/SettingsScreen";
import { Dock } from "@/components/Dock";
import { Time, formatDate, useNow } from "@/components/ui";
import type { AppDef, ViewId } from "@/lib/types";

function WallpaperCanvas() {
  const { wallpaper, activeUrl } = useApp();
  const fit =
    wallpaper.fit === "cover"
      ? "cover"
      : wallpaper.fit === "contain"
        ? "contain"
        : "auto";
  const overlay = Math.min(0.82, 0.16 + (wallpaper.overlay / 100) * 0.7);
  return (
    <>
      <div
        className="wallpaper-layer"
        style={{
          backgroundImage: activeUrl ? `url("${activeUrl}")` : undefined,
          backgroundSize: fit,
          backgroundColor: "#2a3a30",
          filter: wallpaper.blur > 0 ? `blur(${wallpaper.blur}px)` : undefined,
          transform: wallpaper.blur > 0 ? "scale(1.035)" : undefined,
        }}
        aria-hidden="true"
      />
      <div
        className="wallpaper-tint"
        style={{
          background: `linear-gradient(100deg, rgba(9, 16, 12, ${overlay + 0.06}) 0%, rgba(9, 16, 12, ${overlay * 0.7}) 52%, rgba(9, 16, 12, ${overlay + 0.02}) 100%), linear-gradient(180deg, rgba(9, 16, 12, 0.02) 30%, rgba(9, 16, 12, ${overlay * 0.45}) 100%)`,
        }}
        aria-hidden="true"
      />
      <div className="wallpaper-grain" aria-hidden="true" />
    </>
  );
}

function FocusMode({ onExit }: { onExit: () => void }) {
  const { settings } = useApp();
  const now = useNow();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  return (
    <div className="focus-mode" role="dialog" aria-modal="true" aria-label="Focus mode">
      <Time now={now} settings={settings} />
      <div className="focus-date">{formatDate(now)}</div>
      <p className="focus-hint">
        <span className="kbd">Esc</span> to return
      </p>
    </div>
  );
}

function Toasts() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className="toast" key={toast.id}>
          <span
            style={{
              color:
                toast.tone === "error"
                  ? "var(--danger)"
                  : toast.tone === "success"
                    ? "var(--accent)"
                    : "var(--muted)",
              marginTop: 1,
              display: "flex",
            }}
          >
            {toast.tone === "error" ? (
              <AlertCircle size={13} />
            ) : toast.tone === "success" ? (
              <Check size={13} />
            ) : (
              <Info size={13} />
            )}
          </span>
          <span style={{ flex: 1 }}>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            style={{
              border: 0,
              background: "transparent",
              color: "var(--faint)",
              display: "grid",
              placeItems: "center",
              padding: 0,
            }}
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}

function AppShell() {
  const { settings, recordVisit } = useApp();
  const [view, setView] = useState<ViewId>("home");
  const [settingsSection, setSettingsSection] = useState("profile");
  const [focus, setFocus] = useState(false);

  const navigate = (next: ViewId, section?: string) => {
    if (section) setSettingsSection(section);
    setView(next);
  };

  const lastLaunchRef = useRef<{ url: string; at: number }>({ url: "", at: 0 });

  const openApp = (app: AppDef) => {
    const now = Date.now();
    if (
      lastLaunchRef.current.url === app.url &&
      now - lastLaunchRef.current.at < 450
    ) {
      return;
    }
    lastLaunchRef.current = { url: app.url, at: now };
    recordVisit(app);
    window.open(app.url, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    const focusSearch = () => {
      window.setTimeout(() => {
        const input = document.getElementById(
          "andrewtab-search"
        ) as HTMLInputElement | null;
        input?.focus();
      }, 70);
    };

    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setFocus(false);
        setView("home");
        focusSearch();
        return;
      }

      if (
        event.key === "/" &&
        !typing &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        event.preventDefault();
        setFocus(false);
        setView("home");
        focusSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="shell"
      data-sidebar={settings.sidebarExpanded ? "open" : "closed"}
      data-view={view}
    >
      <WallpaperCanvas />
      {focus ? (
        <FocusMode onExit={() => setFocus(false)} />
      ) : (
        <>
          <Sidebar view={view} onNavigate={navigate} onFocus={() => setFocus(true)} />
          {view === "home" ? (
            <HomeScreen
              onNavigate={navigate}
              onOpenApp={openApp}
              onFocus={() => setFocus(true)}
            />
          ) : null}
          {view === "apps" ? <AppHub onOpenApp={openApp} /> : null}
          {view === "wallpaper" ? <WallpaperStudio /> : null}
          {view === "settings" ? (
            <SettingsScreen
              section={settingsSection}
              onSectionChange={setSettingsSection}
              onOpenWallpaper={() => navigate("wallpaper")}
              onBackHome={() => navigate("home")}
            />
          ) : null}
          <Dock view={view} onNavigate={navigate} />
          <Toasts />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
