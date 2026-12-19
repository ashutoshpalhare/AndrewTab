import type { MouseEvent } from "react";
import { Pencil, Pin, Star } from "lucide-react";
import type { AppDef } from "@/lib/types";
import { SiteIcon } from "@/components/ui";

interface AppTileProps {
  app: AppDef;
  favorite: boolean;
  pinned: boolean;
  onOpen: () => void;
  onFavorite: () => void;
  onPin: () => void;
  onEdit?: () => void;
}

/**
 * A single app card. The anchor is the accessible, keyboard-friendly way to
 * open an app, but the click is intercepted so exactly one tab is opened
 * (through `onOpen`, which also records the visit). This avoids the historical
 * "double tab" bug where both the anchor and `window.open` fired.
 */
export function AppTile({
  app,
  favorite,
  pinned,
  onOpen,
  onFavorite,
  onPin,
  onEdit,
}: AppTileProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // Preserve native browser behaviour for Cmd/Ctrl/Shift/Alt-click.
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    // A plain click is routed through onOpen so the visit is recorded once.
    event.preventDefault();
    onOpen();
  };

  return (
    <div className="app-card-wrap" style={{ position: "relative" }}>
      <a
        href={app.url}
        className="app-card"
        data-favorite={favorite}
        onClick={handleClick}
        target="_blank"
        rel="noreferrer noopener"
        title={`Open ${app.name} in a new tab`}
      >
        <SiteIcon app={app} />
        <span className="app-card__text">
          <span className="app-card__name">{app.name}</span>
          <span className="app-card__desc">
            {app.description ?? "Your saved shortcut"}
          </span>
        </span>
        {favorite ? (
          <Star size={10} className="app-card__star" fill="currentColor" />
        ) : null}
      </a>
      <div className="app-card__actions">
        <button
          type="button"
          className="app-action"
          data-on={favorite}
          aria-label={
            favorite
              ? `Remove ${app.name} from favourites`
              : `Add ${app.name} to favourites`
          }
          title={favorite ? "Remove from favourites" : "Add to favourites"}
          onClick={onFavorite}
        >
          <Star size={11} fill={favorite ? "currentColor" : "none"} />
        </button>
        <button
          type="button"
          className="app-action"
          data-on={pinned}
          aria-label={pinned ? `Unpin ${app.name}` : `Pin ${app.name} to top`}
          title={pinned ? "Unpin from top" : "Pin to top"}
          onClick={onPin}
        >
          <Pin size={11} fill={pinned ? "currentColor" : "none"} />
        </button>
        {onEdit ? (
          <button
            type="button"
            className="app-action"
            aria-label={`Edit ${app.name}`}
            title="Edit custom app"
            onClick={onEdit}
          >
            <Pencil size={11} />
          </button>
        ) : null}
      </div>
    </div>
  );
}


