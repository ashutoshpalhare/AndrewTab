import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { Pencil, Plus, Search, X } from "lucide-react";
import { computePopupPosition, type PopupPosition } from "@/lib/containers";
import type { AppContainer, AppDef } from "@/lib/types";
import { SiteIcon } from "@/components/ui";
import { ContainerIconGlyph } from "@/components/ContainerIcon";

interface FolderPopupProps {
  container: AppContainer;
  apps: AppDef[];
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onOpenApp: (app: AppDef) => void;
  onManage: () => void;
}

const POPUP_WIDTH = 440;
const ESTIMATED_HEIGHT = 400;

export function FolderPopup({
  container,
  apps,
  anchorEl,
  onClose,
  onOpenApp,
  onManage,
}: FolderPopupProps) {
  const [search, setSearch] = useState("");
  const [closing, setClosing] = useState(false);
  const [position, setPosition] = useState<PopupPosition | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const lastLaunchRef = useRef<{ url: string; at: number }>({ url: "", at: 0 });
  const closeTimerRef = useRef<number | null>(null);

  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onClose();
    }, 150);
  }, [closing, onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const updatePosition = useCallback(() => {
    const rect = anchorEl?.getBoundingClientRect();
    const fallbackRect = {
      left: window.innerWidth / 2 - 48,
      right: window.innerWidth / 2 + 48,
      top: window.innerHeight / 2,
      bottom: window.innerHeight / 2 + 80,
      width: 96,
      height: 80,
    };
    const next = computePopupPosition(
      rect ?? fallbackRect,
      POPUP_WIDTH,
      ESTIMATED_HEIGHT,
      window.innerWidth,
      window.innerHeight,
      16
    );
    setPosition(next);
  }, [anchorEl]);

  useLayoutEffect(() => {
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [updatePosition]);

  useEffect(() => {
    const timer = window.setTimeout(() => searchRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        requestClose();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (popupRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      requestClose();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [anchorEl, requestClose]);

  const folderApps = useMemo(() => {
    const byId = new Map(apps.map((app) => [app.id, app]));
    return container.appIds
      .map((id) => byId.get(id))
      .filter((app): app is AppDef => Boolean(app));
  }, [apps, container.appIds]);

  const filteredApps = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return folderApps;
    return folderApps.filter(
      (app) =>
        app.name.toLowerCase().includes(needle) ||
        app.url.toLowerCase().includes(needle)
    );
  }, [folderApps, search]);

  const handleLaunch = (event: MouseEvent<HTMLAnchorElement>, app: AppDef) => {
    // Let the browser handle modified clicks so users can open links in
    // background tabs, new windows, or the current tab as expected.
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    const now = Date.now();
    if (
      lastLaunchRef.current.url === app.url &&
      now - lastLaunchRef.current.at < 450
    ) {
      return;
    }
    lastLaunchRef.current = { url: app.url, at: now };
    onOpenApp(app);
  };

  return (
    <div className="folder-popup-backdrop" data-closing={closing}>
      <div
        ref={popupRef}
        className="folder-popup"
        data-closing={closing}
        data-placement={position?.placement ?? "above"}
        role="dialog"
        aria-modal="false"
        aria-label={`${container.name} folder`}
        style={
          position
            ? {
                left: position.left,
                top: position.top,
                maxHeight: position.maxHeight,
                width: `min(${POPUP_WIDTH}px, calc(100vw - 32px))`,
                transformOrigin: `${position.originX}px ${
                  position.placement === "above" ? "100%" : "0%"
                }`,
              }
            : { visibility: "hidden" }
        }
      >
        <div className="folder-popup__head">
          <div className="folder-popup__identity">
            <span
              className="folder-popup__icon"
              style={{
                background: `color-mix(in srgb, ${container.color} 18%, transparent)`,
                color: container.color,
                borderColor: `color-mix(in srgb, ${container.color} 30%, transparent)`,
              }}
            >
              <ContainerIconGlyph icon={container.icon} size={17} />
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 className="folder-popup__title">{container.name}</h2>
              <span className="folder-popup__meta">
                {folderApps.length} {folderApps.length === 1 ? "app" : "apps"}
              </span>
            </div>
          </div>
          <div className="row" style={{ gap: 5 }}>
            <button
              type="button"
              className="folder-popup__icon-btn"
              onClick={onManage}
              title={`Manage apps in ${container.name}`}
              aria-label={`Manage apps in ${container.name}`}
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              className="folder-popup__icon-btn"
              onClick={requestClose}
              title="Close folder"
              aria-label="Close folder"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="folder-popup__search">
          <Search
            size={13}
            style={{ color: "var(--faint)", flex: "0 0 auto" }}
            aria-hidden="true"
          />
          <input
            ref={searchRef}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search in ${container.name}`}
            aria-label={`Search apps in ${container.name}`}
            spellCheck={false}
          />
          {search ? (
            <button
              type="button"
              className="app-action"
              onClick={() => setSearch("")}
              aria-label="Clear folder search"
            >
              <X size={12} />
            </button>
          ) : null}
        </div>

        <div className="folder-popup__body thin-scroll">
          {filteredApps.length ? (
            <div className="folder-popup__grid">
              {filteredApps.map((app) => (
                <a
                  key={app.id}
                  href={app.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="folder-app-item"
                  onClick={(event) => handleLaunch(event, app)}
                  title={`Open ${app.name} in a new tab`}
                >
                  <SiteIcon app={app} size={42} />
                  <span className="folder-app-item__name">{app.name}</span>
                </a>
              ))}
            </div>
          ) : (
            <div className="folder-popup__empty">
              <p>
                {search
                  ? "No apps match that search."
                  : "This folder has no apps yet."}
              </p>
              <button
                type="button"
                className="btn btn--sm btn--soft"
                onClick={onManage}
              >
                <Plus size={12} /> Add apps
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
