import { useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  GripVertical,
  LayoutList,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import {
  CONTAINER_COLORS,
  CONTAINER_ICON_OPTIONS,
  computeContainerDeleteImpact,
} from "@/lib/containers";
import type { AppContainer, ContainerIconId } from "@/lib/types";
import { Modal } from "@/components/ui";
import { ContainerIconGlyph } from "@/components/ContainerIcon";
import { FolderManageModal } from "@/components/FolderManageModal";

export function ContainersSection() {
  const {
    apps,
    containers,
    createContainer,
    updateContainer,
    deleteContainer,
    reorderContainers,
    toggleContainerHidden,
    restoreDefaultContainers,
    notify,
  } = useApp();

  // Create new folder form
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState<ContainerIconId>("folder");
  const [newColor, setNewColor] = useState(CONTAINER_COLORS[0].hex);
  const [createError, setCreateError] = useState("");

  // Edit folder metadata modal
  const [editingMeta, setEditingMeta] = useState<AppContainer | null>(null);
  const [editName, setEditName] = useState("");
  const [editIcon, setEditIcon] = useState<ContainerIconId>("folder");
  const [editColor, setEditColor] = useState(CONTAINER_COLORS[0].hex);
  const [editError, setEditError] = useState("");

  // Manage apps inside a folder
  const [managingId, setManagingId] = useState<string | null>(null);

  // Safe delete / restore confirmation modals
  const [deleteTarget, setDeleteTarget] = useState<AppContainer | null>(null);
  const [restoreConfirm, setRestoreConfirm] = useState(false);

  // Drag & drop reorder
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const managingFolder =
    containers.find((item) => item.id === managingId) ?? null;

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setCreateError("Give your folder a name.");
      return;
    }
    createContainer({ name: trimmed, icon: newIcon, color: newColor });
    setNewName("");
    setCreateError("");
  };

  const openEditMeta = (container: AppContainer) => {
    setEditingMeta(container);
    setEditName(container.name);
    setEditIcon(container.icon);
    setEditColor(container.color);
    setEditError("");
  };

  const saveEditMeta = (event: FormEvent) => {
    event.preventDefault();
    if (!editingMeta) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError("Folder name cannot be empty.");
      return;
    }
    updateContainer(editingMeta.id, {
      name: trimmed,
      icon: editIcon,
      color: editColor,
    });
    notify(`Updated “${trimmed}”`, "success");
    setEditingMeta(null);
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      reorderContainers(dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDropIndex(null);
  };

  const deleteImpact = deleteTarget
    ? computeContainerDeleteImpact(containers, deleteTarget.id)
    : null;

  return (
    <>
      <form className="card" onSubmit={handleCreate}>
        <p className="section-title" style={{ marginBottom: 12 }}>
          <FolderPlus size={13} /> Create new folder
        </p>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <input
            className="input"
            style={{ flex: "1 1 200px" }}
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value);
              setCreateError("");
            }}
            placeholder="e.g. Reading, Finance, Design"
            aria-label="New folder name"
            maxLength={28}
          />
          <button type="submit" className="btn btn--primary">
            <FolderPlus size={13} /> Create folder
          </button>
        </div>

        <div className="container-picker-grid">
          <div>
            <p className="field-label" style={{ marginTop: 12 }}>
              Icon
            </p>
            <div className="icon-choice-grid">
              {CONTAINER_ICON_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="icon-choice-btn"
                  data-active={newIcon === option.id}
                  onClick={() => setNewIcon(option.id)}
                  title={option.label}
                  aria-label={`Choose ${option.label} icon`}
                  style={
                    newIcon === option.id
                      ? { color: newColor, borderColor: newColor }
                      : undefined
                  }
                >
                  <ContainerIconGlyph icon={option.id} size={15} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="field-label" style={{ marginTop: 12 }}>
              Color
            </p>
            <div className="accent-grid">
              {CONTAINER_COLORS.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  className="accent-dot"
                  style={{ background: swatch.hex }}
                  data-active={
                    newColor.toLowerCase() === swatch.hex.toLowerCase()
                  }
                  onClick={() => setNewColor(swatch.hex)}
                  title={swatch.name}
                  aria-label={`Choose ${swatch.name} color`}
                />
              ))}
            </div>
          </div>
        </div>

        {createError ? (
          <p className="inline-error" role="alert">
            {createError}
          </p>
        ) : null}
      </form>

      <div className="card">
        <div className="row-between" style={{ marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <div>
            <p className="settings-row__title">Home page folders</p>
            <p className="settings-row__desc">
              Drag rows to reorder how folders appear below the Search Bar.
            </p>
          </div>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setRestoreConfirm(true)}
          >
            <RotateCcw size={11} /> Restore defaults
          </button>
        </div>

        <div className="container-list">
          {containers.map((container, index) => {
            const appCount = container.appIds.filter((id) =>
              apps.some((app) => app.id === id)
            ).length;
            return (
              <div
                key={container.id}
                className="container-row"
                data-hidden={Boolean(container.hidden)}
                data-dragging={dragIndex === index}
                data-drop-target={dropIndex === index && dragIndex !== index}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(event) => {
                  if (dragIndex === null) return;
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
                <span className="drag-handle" title="Drag to reorder">
                  <GripVertical size={14} />
                </span>
                <span
                  className="container-row__icon"
                  style={{
                    color: container.color,
                    background: `color-mix(in srgb, ${container.color} 16%, transparent)`,
                    borderColor: `color-mix(in srgb, ${container.color} 28%, transparent)`,
                  }}
                >
                  <ContainerIconGlyph icon={container.icon} size={16} />
                </span>
                <div className="container-row__text">
                  <div className="row" style={{ gap: 6 }}>
                    <strong>{container.name}</strong>
                    {container.isDefault ? (
                      <span className="container-badge">Default</span>
                    ) : (
                      <span className="container-badge container-badge--accent">
                        Custom
                      </span>
                    )}
                    {container.hidden ? (
                      <span className="container-badge">Hidden</span>
                    ) : null}
                  </div>
                  <span>
                    {appCount} {appCount === 1 ? "app" : "apps"}
                  </span>
                </div>

                <div className="container-row__actions">
                  <button
                    type="button"
                    className="app-action"
                    disabled={index === 0}
                    onClick={() => reorderContainers(index, index - 1)}
                    title="Move up"
                    aria-label={`Move ${container.name} up`}
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    className="app-action"
                    disabled={index === containers.length - 1}
                    onClick={() => reorderContainers(index, index + 1)}
                    title="Move down"
                    aria-label={`Move ${container.name} down`}
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm"
                    style={{ minHeight: 28, padding: "0 8px", fontSize: 10 }}
                    onClick={() => setManagingId(container.id)}
                    title={`Manage apps in ${container.name}`}
                  >
                    <LayoutList size={11} /> Apps
                  </button>
                  <button
                    type="button"
                    className="app-action"
                    onClick={() => toggleContainerHidden(container.id)}
                    title={
                      container.hidden
                        ? `Show ${container.name} on Home Page`
                        : `Hide ${container.name} from Home Page`
                    }
                    aria-label={
                      container.hidden
                        ? `Show ${container.name}`
                        : `Hide ${container.name}`
                    }
                  >
                    {container.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button
                    type="button"
                    className="app-action"
                    onClick={() => openEditMeta(container)}
                    title={`Edit ${container.name}`}
                    aria-label={`Edit ${container.name}`}
                  >
                    <Pencil size={12} />
                  </button>
                  {!container.isDefault ? (
                    <button
                      type="button"
                      className="app-action app-action--danger"
                      onClick={() => setDeleteTarget(container)}
                      title={`Delete ${container.name}`}
                      aria-label={`Delete ${container.name}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
        <p className="settings-row__desc" style={{ marginTop: 12 }}>
          Default folders can be hidden or customized, and reset at any time.
          Apps can belong to multiple folders safely.
        </p>
      </div>

      {editingMeta ? (
        <Modal
          title={`Edit ${editingMeta.name}`}
          subtitle="Rename this folder, or change its icon and accent tint."
          onClose={() => setEditingMeta(null)}
        >
          <form onSubmit={saveEditMeta}>
            <label className="field-label" htmlFor="edit-folder-name">
              Folder name
            </label>
            <input
              id="edit-folder-name"
              className="input"
              value={editName}
              onChange={(event) => {
                setEditName(event.target.value);
                setEditError("");
              }}
              maxLength={28}
              autoFocus
            />

            <p className="field-label" style={{ marginTop: 14 }}>
              Icon
            </p>
            <div className="icon-choice-grid">
              {CONTAINER_ICON_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="icon-choice-btn"
                  data-active={editIcon === option.id}
                  onClick={() => setEditIcon(option.id)}
                  title={option.label}
                  aria-label={`Choose ${option.label} icon`}
                  style={
                    editIcon === option.id
                      ? { color: editColor, borderColor: editColor }
                      : undefined
                  }
                >
                  <ContainerIconGlyph icon={option.id} size={15} />
                </button>
              ))}
            </div>

            <p className="field-label" style={{ marginTop: 14 }}>
              Color
            </p>
            <div className="accent-grid">
              {CONTAINER_COLORS.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  className="accent-dot"
                  style={{ background: swatch.hex }}
                  data-active={
                    editColor.toLowerCase() === swatch.hex.toLowerCase()
                  }
                  onClick={() => setEditColor(swatch.hex)}
                  title={swatch.name}
                  aria-label={`Choose ${swatch.name} color`}
                />
              ))}
            </div>

            {editError ? (
              <p className="inline-error" role="alert">
                {editError}
              </p>
            ) : null}

            <div className="modal__actions">
              <button
                type="button"
                className="btn"
                onClick={() => setEditingMeta(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                <Check size={13} /> Save changes
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {managingFolder ? (
        <FolderManageModal
          container={managingFolder}
          onClose={() => setManagingId(null)}
        />
      ) : null}

      {deleteTarget && deleteImpact ? (
        <Modal
          title={`Delete “${deleteTarget.name}”?`}
          subtitle="Deleting a folder only removes the container from your Home Page."
          onClose={() => setDeleteTarget(null)}
        >
          <p className="settings-row__desc" style={{ margin: 0, lineHeight: 1.65 }}>
            {deleteImpact.totalApps === 0
              ? "This folder is empty."
              : `This folder contains ${deleteImpact.totalApps} ${
                  deleteImpact.totalApps === 1 ? "app" : "apps"
                }: ${deleteImpact.sharedApps} also in other folders and ${
                  deleteImpact.exclusiveApps
                } only in this folder. None of your apps will be deleted from the App Hub.`}
          </p>
          <div className="modal__actions">
            <button
              type="button"
              className="btn"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => {
                deleteContainer(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              <Trash2 size={12} /> Delete folder
            </button>
          </div>
        </Modal>
      ) : null}

      {restoreConfirm ? (
        <Modal
          title="Restore default folders?"
          subtitle="This replaces your current folder layout and custom folders with the six default folders. Your custom apps and overrides stay safe in the App Hub."
          onClose={() => setRestoreConfirm(false)}
        >
          <div className="modal__actions">
            <button
              type="button"
              className="btn"
              onClick={() => setRestoreConfirm(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                restoreDefaultContainers();
                setRestoreConfirm(false);
              }}
            >
              <RotateCcw size={12} /> Restore defaults
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
