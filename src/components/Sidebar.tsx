import { useEffect, useRef, useState } from "react";
import {
  House,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Pin,
  PinOff,
  Settings as SettingsIcon,
  type LucideIcon,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import type { ViewId } from "@/lib/types";
import { BrandMark } from "@/components/ui";

const NAV_ITEMS: {
  id: ViewId;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: "home", label: "Home", icon: House },
  { id: "apps", label: "App Hub", icon: LayoutGrid },
  { id: "wallpaper", label: "Wallpapers", icon: ImageIcon },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export function Sidebar({
  view,
  onNavigate,
  onFocus,
}: {
  view: ViewId;
  onNavigate: (view: ViewId) => void;
  onFocus: () => void;
}) {
  const { settings, updateSettings } = useApp();
  const [hovered, setHovered] = useState(false);
  const leaveTimer = useRef<number | null>(null);

  const pinned = settings.sidebarExpanded;
  const expanded = pinned || hovered;

  useEffect(() => {
    return () => {
      if (leaveTimer.current !== null) {
        window.clearTimeout(leaveTimer.current);
      }
    };
  }, []);

  const handleEnter = () => {
    if (window.matchMedia("(max-width: 760px)").matches) return;
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
    setHovered(true);
  };

  const handleLeave = () => {
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current);
    }
    leaveTimer.current = window.setTimeout(() => {
      setHovered(false);
      leaveTimer.current = null;
    }, 150);
  };

  const togglePin = () => {
    updateSettings({ sidebarExpanded: !pinned });
  };

  return (
    <aside
      className="sidebar"
      data-expanded={expanded}
      data-pinned={pinned}
      aria-label="Main navigation"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <button
        type="button"
        className="sidebar__brand"
        onClick={() => onNavigate("home")}
        title={expanded ? "AndrewTab — Home" : "AndrewTab"}
        aria-label="AndrewTab home"
      >
        <BrandMark size={34} />
        <span className="sidebar__wordmark">
          <strong>AndrewTab</strong>
          <span>Calm launcher</span>
        </span>
      </button>

      <div className="sidebar__divider" />

      <nav className="sidebar__nav" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className="nav-item"
              data-active={active}
              onClick={() => {
                onNavigate(item.id);
                setHovered(false);
              }}
              title={item.label}
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
            >
              <Icon size={17} strokeWidth={active ? 2.15 : 1.75} />
              <span className="nav-item__label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar__divider" />

      <div className="sidebar__bottom">
        <button
          type="button"
          className="nav-item sidebar__focus-btn"
          onClick={() => {
            setHovered(false);
            onFocus();
          }}
          title="Focus mode"
          aria-label="Enter focus mode"
        >
          <Maximize2 size={16} strokeWidth={1.8} />
          <span className="nav-item__label">Focus mode</span>
        </button>

        <button
          type="button"
          className="nav-item sidebar__pin-btn"
          data-active={pinned}
          onClick={togglePin}
          aria-expanded={expanded}
          aria-pressed={pinned}
          aria-label={pinned ? "Collapse sidebar" : "Keep sidebar expanded"}
          title={pinned ? "Collapse sidebar" : "Keep sidebar expanded"}
        >
          {pinned ? (
            <PinOff size={15} strokeWidth={1.8} />
          ) : (
            <Pin size={15} strokeWidth={1.8} />
          )}
          <span className="nav-item__label">
            {pinned ? "Collapse" : "Pin open"}
          </span>
        </button>
      </div>
    </aside>
  );
}
