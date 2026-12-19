import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { normalizeUrl } from "@/lib/storage";
import { parseIconOverride } from "@/lib/containers";
import type { AppContainer, AppDef } from "@/lib/types";
import { EmptyState, Modal, SiteIcon, hostOf } from "@/components/ui";
import { ContainerIconGlyph } from "@/components/ContainerIcon";

const QUICK_EMOJIS = [
  "🚀",
  "⚡",
  "🤖",
  "🌐",
  "💬",
  "💻",
  "🛠️",
  "💼",
  "📚",
  "🎨",
  "📧",
  "🔥",
];

type TabId = "current" | "add";

export function FolderManageModal({
  container,
  onClose,
}: {
  container: AppContainer;
  onClose: () => void;
}) {
  const {
    apps,
    appOverrides,
    addCustomApp,
    updateCustomApp,
    setAppOverride,
    clearAppOverride,
    addAppToContainer,
    removeAppFromContainer,
    reorderContainerApps,
    notify,
  } = useApp();

  const [tab, setTab] = useState<TabId>("current");
  const [search, setSearch] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  // Inline editor for an existing app inside the folder
  const [editingApp, setEditingApp] = useState<AppDef | null>(null);
  const [editName, setEditName] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editIcon, setEditIcon] = useState("");
  const [editError, setEditError] = useState("");

  // Custom app creator inside the "Add apps" tab
  const [customName, setCustomName] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [customIcon, setCustomIcon] = useState("");
  const [customError, setCustomError] = useState("");

  const appById = useMemo(() => new Map(apps.map((a) => [a.id, a])), [apps]);

  const folderApps = useMemo(
    () =>
      container.appIds
        .map((id) => appById.get(id))
        .filter((app): app is AppDef => Boolean(app)),
    [appById, container.appIds]
  );

  const filteredFolderApps = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return folderApps.map((app, index) => ({ app, index }));
    return folderApps
      .map((app, index) => ({ app, index }))
      .filter(
        ({ app }) =>
          app.name.toLowerCase().includes(needle) ||
          app.url.toLowerCase().includes(needle)
      );
  }, [folderApps, search]);

  const availableApps = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return apps.filter((app) => {
      if (!needle) return true;
      return (
        app.name.toLowerCase().includes(needle) ||
        app.url.toLowerCase().includes(needle) ||
        (app.description ?? "").toLowerCase().includes(needle)
      );
    });
  }, [apps, search]);

  const startEdit = (app: AppDef) => {
    setEditingApp(app);
    setEditName(app.name);
    setEditUrl(app.url);
    setEditIcon(app.iconUrl ?? "");
    setEditError("");
  };

  const saveEdit = (event: FormEvent) => {
    event.preventDefault();
    if (!editingApp) return;
    const trimmedName = editName.trim();
    if (!trimmedName) {
      setEditError("Please enter a name for the app.");
      return;
    }
    const normalized = normalizeUrl(editUrl);
    if (!normalized) {
      setEditError("Enter a valid URL (e.g. https://example.com).");
      return;
    }
    const parsedIcon = parseIconOverride(editIcon);
    if (parsedIcon && !parsedIcon.startsWith("emoji:")) {
      const validIcon = normalizeUrl(parsedIcon);
      if (!validIcon) {
        setEditError(
          "Icon URL must be a valid http(s) link, or use emoji:🚀, or leave blank."
        );
        return;
      }
      if (editingApp.isCustom) {
        updateCustomApp(editingApp.id, {
          name: trimmedName,
          url: normalized,
          iconUrl: validIcon,
        });
      } else {
        setAppOverride(editingApp.id, {
          name: trimmedName,
          url: normalized,
          iconUrl: validIcon,
        });
      }
    } else if (editingApp.isCustom) {
      updateCustomApp(editingApp.id, {
        name: trimmedName,
        url: normalized,
        iconUrl: parsedIcon || undefined,
      });
    } else {
      setAppOverride(editingApp.id, {
        name: trimmedName,
        url: normalized,
        iconUrl: parsedIcon || undefined,
      });
    }
    setEditingApp(null);
  };

  const handleCreateCustom = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) {
      setCustomError("Enter a name for the custom app.");
      return;
    }
    const normalized = normalizeUrl(customUrl);
    if (!normalized) {
      setCustomError("Enter a valid web address (e.g. https://example.com).");
      return;
    }
    const parsedIcon = parseIconOverride(customIcon);
    if (parsedIcon && !parsedIcon.startsWith("emoji:") && !normalizeUrl(parsedIcon)) {
      setCustomError("Icon URL must be a valid http(s) link or emoji.");
      return;
    }
    const created = addCustomApp({
      name: trimmedName,
      url: normalized,
      iconUrl: parsedIcon || undefined,
    });
    addAppToContainer(container.id, created.id);
    setCustomName("");
    setCustomUrl("");
    setCustomIcon("");
    setCustomError("");
    notify(`Added “${created.name}” to ${container.name}`, "success");
  };

  const canDrag = search.trim() === "";

  const handleDrop = (targetIndex: number) => {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      reorderContainerApps(container.id, dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDropIndex(null);
  };

  return (
    <Modal
      title={`Manage ${container.name}`}
      subtitle="Add, edit, remove or reorder apps inside this folder. Changes save automatically."
      onClose={onClose}
      wide
    >
      <div className="manage-folder-head">
        <div
          className="folder-chip-badge"
          style={{
            background: `color-mix(in srgb, ${container.color} 18%, transparent)`,
            color: container.color,
            borderColor: `color-mix(in srgb, ${container.color} 28%, transparent)`,
          }}
        >
          <ContainerIconGlyph icon={container.icon} size={15} />
          <span>{folderApps.length} apps</span>
        </div>

        <div className="segmented">
          <button
            type="button"
            data-active={tab === "current"}
            onClick={() => {
              setTab("current");
              setEditingApp(null);
            }}
          >
            In folder ({folderApps.length})
          </button>
          <button
            type="button"
            data-active={tab === "add"}
            onClick={() => {
              setTab("add");
              setEditingApp(null);
            }}
          >
            <Plus size={12} /> Add apps
          </button>
        </div>
      </div>

      {editingApp ? (
        <form className="app-editor-card" onSubmit={saveEdit}>
          <div className="row-between" style={{ marginBottom: 10 }}>
            <div className="row" style={{ gap: 9 }}>
              <SiteIcon
                app={{
                  name: editName || editingApp.name,
                  url: normalizeUrl(editUrl) ?? editingApp.url,
                  iconUrl: parseIconOverride(editIcon) || undefined,
                }}
                size={34}
              />
              <div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 680 }}>
                  Edit app
                </p>
                <p style={{ margin: 0, fontSize: 9.5, color: "var(--muted)" }}>
                  Customize name, URL, or icon locally
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn--sm btn--icon"
              onClick={() => setEditingApp(null)}
              aria-label="Cancel app edit"
            >
              <X size={13} />
            </button>
          </div>

          <div className="app-editor-grid">
            <div>
              <label className="field-label" htmlFor="edit-app-name">
                Name
              </label>
              <input
                id="edit-app-name"
                className="input"
                value={editName}
                onChange={(event) => {
                  setEditName(event.target.value);
                  setEditError("");
                }}
                maxLength={44}
                autoFocus
              />
            </div>
            <div>
              <label className="field-label" htmlFor="edit-app-url">
                URL
              </label>
              <input
                id="edit-app-url"
                className="input"
                value={editUrl}
                onChange={(event) => {
                  setEditUrl(event.target.value);
                  setEditError("");
                }}
                spellCheck={false}
              />
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <label className="field-label" htmlFor="edit-app-icon">
              Icon override (optional URL or emoji:🚀)
            </label>
            <div className="row" style={{ gap: 6 }}>
              <input
                id="edit-app-icon"
                className="input"
                value={editIcon}
                onChange={(event) => {
                  setEditIcon(event.target.value);
                  setEditError("");
                }}
                placeholder="Leave blank for automatic site icon"
                spellCheck={false}
              />
              {editIcon ? (
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => setEditIcon("")}
                >
                  Clear
                </button>
              ) : null}
            </div>
            <div className="emoji-picker-row">
              {QUICK_EMOJIS.map((emoji) => {
                const value = `emoji:${emoji}`;
                return (
                  <button
                    key={emoji}
                    type="button"
                    className="emoji-chip"
                    data-active={editIcon === value}
                    onClick={() => setEditIcon(value)}
                    title={`Use ${emoji} icon`}
                    aria-label={`Use ${emoji} icon`}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>
          </div>

          {editError ? (
            <p className="inline-error" role="alert">
              {editError}
            </p>
          ) : null}

          <div
            className="row-between"
            style={{ marginTop: 12, gap: 8, flexWrap: "wrap" }}
          >
            {!editingApp.isCustom && appOverrides[editingApp.id] ? (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  clearAppOverride(editingApp.id);
                  setEditingApp(null);
                }}
              >
                <RotateCcw size={11} /> Reset default
              </button>
            ) : (
              <span />
            )}
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => setEditingApp(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--sm btn--primary">
                <Check size={12} /> Save app
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <div style={{ position: "relative", margin: "12px 0 10px" }}>
        <Search
          size={13}
          style={{
            position: "absolute",
            left: 11,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--faint)",
            pointerEvents: "none",
          }}
        />
        <input
          className="input"
          style={{ paddingLeft: 32 }}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={
            tab === "current"
              ? "Search apps in this folder"
              : "Search all available apps"
          }
          aria-label="Search apps"
        />
        {search ? (
          <button
            type="button"
            className="app-action"
            style={{ position: "absolute", right: 8, top: 9 }}
            onClick={() => setSearch("")}
            aria-label="Clear search"
          >
            <X size={12} />
          </button>
        ) : null}
      </div>

      {tab === "current" ? (
        <div className="manage-list thin-scroll">
          {filteredFolderApps.length ? (
            filteredFolderApps.map(({ app, index }) => (
              <div
                key={app.id}
                className="manage-row"
                data-dragging={dragIndex === index}
                data-drop-target={dropIndex === index && dragIndex !== index}
                draggable={canDrag}
                onDragStart={() => {
                  if (!canDrag) return;
                  setDragIndex(index);
                }}
                onDragOver={(event) => {
                  if (!canDrag || dragIndex === null) return;
                  event.preventDefault();
                  setDropIndex(index);
                }}
                onDragLeave={() => {
                  if (dropIndex === index) setDropIndex(null);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDrop(index);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
              >
                <span
                  className="drag-handle"
                  title={
                    canDrag ? "Drag to reorder" : "Clear search to drag reorder"
                  }
                  style={{ opacity: canDrag ? 0.7 : 0.25 }}
                >
                  <GripVertical size={14} />
                </span>
                <SiteIcon app={app} size={32} />
                <div className="manage-row__text">
                  <strong>{app.name}</strong>
                  <span>{hostOf(app.url)}</span>
                </div>
                <div className="manage-row__actions">
                  <button
                    type="button"
                    className="app-action"
                    disabled={index === 0 || !canDrag}
                    onClick={() =>
                      reorderContainerApps(container.id, index, index - 1)
                    }
                    title="Move up"
                    aria-label={`Move ${app.name} up`}
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    className="app-action"
                    disabled={index === folderApps.length - 1 || !canDrag}
                    onClick={() =>
                      reorderContainerApps(container.id, index, index + 1)
                    }
                    title="Move down"
                    aria-label={`Move ${app.name} down`}
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="app-action"
                    onClick={() => startEdit(app)}
                    title={`Edit ${app.name}`}
                    aria-label={`Edit ${app.name}`}
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    type="button"
                    className="app-action app-action--danger"
                    onClick={() => removeAppFromContainer(container.id, app.id)}
                    title={`Remove ${app.name} from ${container.name}`}
                    aria-label={`Remove ${app.name} from ${container.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              icon={<Search size={18} />}
              title={search ? "No matching apps" : "This folder is empty"}
              detail={
                search
                  ? "Try a different keyword or clear the search."
                  : "Switch to Add apps to include existing or custom apps."
              }
              action={
                !search ? (
                  <button
                    type="button"
                    className="btn btn--sm btn--primary"
                    onClick={() => setTab("add")}
                  >
                    <Plus size={12} /> Add apps
                  </button>
                ) : undefined
              }
            />
          )}
        </div>
      ) : (
        <>
          <form className="app-editor-card" onSubmit={handleCreateCustom}>
            <p className="field-label" style={{ marginBottom: 8 }}>
              Quick add custom app to {container.name}
            </p>
            <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
              <input
                className="input"
                style={{ flex: "1 1 130px" }}
                value={customName}
                onChange={(event) => {
                  setCustomName(event.target.value);
                  setCustomError("");
                }}
                placeholder="App name"
                aria-label="Custom app name"
                maxLength={42}
              />
              <input
                className="input"
                style={{ flex: "2 1 180px" }}
                value={customUrl}
                onChange={(event) => {
                  setCustomUrl(event.target.value);
                  setCustomError("");
                }}
                placeholder="https://example.com"
                aria-label="Custom app URL"
                spellCheck={false}
              />
              <input
                className="input"
                style={{ flex: "1 1 110px" }}
                value={customIcon}
                onChange={(event) => {
                  setCustomIcon(event.target.value);
                  setCustomError("");
                }}
                placeholder="emoji:🚀 (opt)"
                aria-label="Custom icon (optional)"
                spellCheck={false}
              />
              <button
                type="submit"
                className="btn btn--primary"
                aria-label="Create and add custom app"
              >
                <Plus size={13} /> Add
              </button>
            </div>
            {customError ? (
              <p className="inline-error" role="alert">
                {customError}
              </p>
            ) : null}
          </form>

          <div className="manage-add-grid thin-scroll">
            {availableApps.map((app) => {
              const included = container.appIds.includes(app.id);
              return (
                <button
                  key={app.id}
                  type="button"
                  className="manage-add-tile"
                  data-added={included}
                  onClick={() => {
                    if (included) {
                      removeAppFromContainer(container.id, app.id);
                    } else {
                      addAppToContainer(container.id, app.id);
                    }
                  }}
                >
                  <SiteIcon app={app} size={30} />
                  <span className="manage-add-tile__text">
                    <strong>{app.name}</strong>
                    <span>{included ? "Added · tap to remove" : hostOf(app.url)}</span>
                  </span>
                  <span className="manage-add-tile__mark">
                    {included ? <Check size={12} /> : <Plus size={12} />}
                  </span>
                </button>
              );
            })}
            {!availableApps.length ? (
              <div style={{ gridColumn: "1 / -1" }}>
                <EmptyState
                  icon={<Search size={18} />}
                  title="No matching apps"
                  detail="Use the form above to add it as a custom app."
                />
              </div>
            ) : null}
          </div>
        </>
      )}

      <div className="modal__actions">
        <span
          style={{
            marginRight: "auto",
            fontSize: 10,
            color: "var(--faint)",
          }}
        >
          Tip: drag rows to reorder · edits save automatically
        </span>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  );
}
