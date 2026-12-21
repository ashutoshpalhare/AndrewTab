import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { AppDef, Settings, Wallpaper } from "@/lib/types";

export const BRAND_ICON = new URL("brand/andrewtab-icon.png", document.baseURI).href;

export function BrandMark({ size = 42 }: { size?: number }) {
  return (
    <span
      className="brand-mark"
      style={{ width: size, height: size, flexBasis: size }}
    >
      <img src={BRAND_ICON} alt="AndrewTab" />
    </span>
  );
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function faviconUrl(url: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
    hostOf(url)
  )}&sz=128`;
}

const GLYPH_TINTS = [
  "#5f7f68",
  "#79658f",
  "#9a6b5a",
  "#5a7488",
  "#88713e",
  "#6e6b8c",
];

export function Monogram({
  name,
  size = 22,
}: {
  name: string;
  size?: number;
}) {
  const letter = name.trim().charAt(0).toUpperCase() || "A";
  const tint = GLYPH_TINTS[letter.charCodeAt(0) % GLYPH_TINTS.length];
  return (
    <span
      aria-hidden="true"
      style={{
        color: tint,
        fontSize: size * 0.62,
        fontWeight: 760,
        display: "grid",
        placeItems: "center",
        width: "100%",
        height: "100%",
        background: `color-mix(in srgb, ${tint} 13%, transparent)`,
      }}
    >
      {letter}
    </span>
  );
}

export function SiteIcon({
  app,
  size = 40,
  square = false,
}: {
  app: Pick<AppDef, "name" | "url" | "iconUrl">;
  size?: number;
  square?: boolean;
}) {
  const custom = app.iconUrl?.trim() ?? "";
  const isEmoji = custom.startsWith("emoji:");
  const imgSrc = !isEmoji && custom ? custom : faviconUrl(app.url);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [imgSrc]);
  return (
    <span
      className="app-card__icon"
      style={{
        width: size,
        height: size,
        flexBasis: size,
        borderRadius: square ? size * 0.28 : size * 0.32,
      }}
    >
      {isEmoji ? (
        <span
          aria-hidden="true"
          style={{ fontSize: size * 0.52, lineHeight: 1 }}
        >
          {custom.slice(6).trim() || app.name.charAt(0)}
        </span>
      ) : failed ? (
        <Monogram name={app.name} size={size} />
      ) : (
        <img
          src={imgSrc}
          alt=""
          width={size * 0.56}
          height={size * 0.56}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export function ShortcutIcon({
  app,
  size = 48,
}: {
  app: Pick<AppDef, "name" | "url">;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [app.url]);
  return (
    <span
      className="shortcut__tile"
      style={{ width: size, height: size, borderRadius: size * 0.3 }}
    >
      {failed ? (
        <Monogram name={app.name} size={size * 0.62} />
      ) : (
        <img
          src={faviconUrl(app.url)}
          alt=""
          width={size * 0.5}
          height={size * 0.5}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export function WallpaperThumb({
  wallpaper,
  src,
  active,
  onSelect,
  onRemove,
  label,
}: {
  wallpaper?: Wallpaper;
  src: string;
  active?: boolean;
  onSelect: () => void;
  onRemove?: () => void;
  label?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const name = wallpaper?.name ?? label ?? "Wallpaper";
  return (
    <div className="saved-thumb" data-active={active || false}>
      <button
        type="button"
        className="saved-thumb__select"
        onClick={onSelect}
        title={failed ? `${name} (image unavailable)` : name}
        aria-label={`Select wallpaper ${name}`}
      >
        {src && !failed ? (
          <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <span
            aria-hidden="true"
            style={{
              display: "grid",
              placeItems: "center",
              width: "100%",
              height: "100%",
              background: "linear-gradient(135deg, color-mix(in srgb, var(--accent) 32%, transparent), color-mix(in srgb, var(--ink) 22%, transparent))",
              color: "var(--ink)",
              fontSize: 15,
            }}
          >
            {name.trim().charAt(0).toUpperCase() || "A"}
          </span>
        )}
        <span className="saved-thumb__label">{name}</span>
      </button>
      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove ${name} wallpaper`}
          title={`Remove ${name}`}
          className="saved-thumb__remove"
          onClick={onRemove}
        >
          <X size={11} />
        </button>
      ) : null}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="switch"
      data-on={checked}
      onClick={() => onChange(!checked)}
    />
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusable = () => Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])") ?? []
    ).filter((element) => element.getAttribute("aria-hidden") !== "true");
    (getFocusable()[0] ?? dialogRef.current)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (!focusable.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previousFocus?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`modal ${wide ? "modal--wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <div className="row-between" style={{ alignItems: "flex-start" }}>
          <div>
            <h2 className="modal__title">{title}</h2>
            {subtitle ? <p className="modal__sub">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            className="dock-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={15} />
          </button>
        </div>
        <div style={{ marginTop: 18 }}>{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  detail,
  action,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span style={{ color: "var(--accent)" }}>{icon}</span>
      <strong>{title}</strong>
      <p>{detail}</p>
      {action}
    </div>
  );
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), interval);
    return () => window.clearInterval(timer);
  }, [interval]);
  return now;
}

export function greet(now: Date): string {
  const hour = now.getHours();
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

export function Time({
  now,
  settings,
}: {
  now: Date;
  settings: Pick<Settings, "clock24" | "showSeconds">;
}) {
  const hours = settings.clock24
    ? now.getHours()
    : now.getHours() % 12 || 12;
  const hh = settings.clock24 ? String(hours).padStart(2, "0") : String(hours);
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const suffix = now.getHours() >= 12 ? "PM" : "AM";
  return (
    <div className="clock" aria-live="off">
      <span>
        {hh}:{mm}
      </span>
      {settings.showSeconds ? <span className="clock__seconds">:{ss}</span> : null}
      {!settings.clock24 ? <span className="clock__suffix">{suffix}</span> : null}
    </div>
  );
}

export function formatDate(now: Date): string {
  return now.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function ReadCheck({ done }: { done: boolean }) {
  return done ? <Check size={12} strokeWidth={3} /> : null;
}
