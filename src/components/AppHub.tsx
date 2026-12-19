import { useState, type FormEvent } from "react";
import {
  BookOpenCheck,
  Bot,
  BriefcaseBusiness,
  Code2,
  FileText,
  FolderPlus,
  GraduationCap,
  Layers,
  Mail,
  Pin,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { CATEGORIES } from "@/data/catalog";
import { normalizeUrl } from "@/lib/storage";
import type { AppDef, CategoryId, CustomApp } from "@/lib/types";
import {
  appsForCategory,
  filterApps,
  showPinnedStrip,
  type AppFilterId,
} from "@/lib/appFilter";
import { useApp } from "@/store/AppProvider";
import { AppTile } from "@/components/AppTile";
import { EmptyState, Modal } from "@/components/ui";

const CATEGORY_ICONS: Record<CategoryId, ReactNode> = {
  dev: <Code2 size={13} />,
  "ai-chat": <Bot size={13} />,
  "ai-image": <Sparkles size={13} />,
  pdf: <FileText size={13} />,
  learning: <GraduationCap size={13} />,
  career: <BriefcaseBusiness size={13} />,
  email: <Mail size={13} />,
  exam: <BookOpenCheck size={13} />,
  google: <Layers size={13} />,
  custom: <FolderPlus size={13} />,
};

export function AppHub({ onOpenApp }: { onOpenApp: (app: AppDef) => void }) {
  const {
    apps,
    favorites,
    pinned,
    toggleFavorite,
    togglePinned,
    customApps,
    addCustomApp,
    updateCustomApp,
    deleteCustomApp,
    notify,
  } = useApp();
  const [filter, setFilter] = useState<AppFilterId>("all");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CustomApp | null>(null);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const term = query.trim().toLowerCase();

  const filtered = filterApps(apps, { filter, term, pinned, favorites });

  const pinnedApps = apps.filter((app) => pinned.includes(app.id));
  const favoriteApps = apps.filter((app) => favorites.includes(app.id));

  const openForm = (app?: CustomApp) => {
    setEditing(app ?? null);
    setName(app?.name ?? "");
    setUrl(app?.url ?? "");
    setError("");
    setConfirmDelete(false);
    setFormOpen(true);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Give your app a name so you can recognise it.");
      return;
    }
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setError("Enter a valid web address, for example https://example.com");
      return;
    }
    if (editing) {
      updateCustomApp(editing.id, { name: name.trim(), url: normalized });
    } else {
      addCustomApp({ name: name.trim(), url: normalized });
      notify("Custom app added", "success");
    }
    setFormOpen(false);
  };

  const sections = CATEGORIES.filter((category) => {
    if (filter === "all" || filter === "favorites" || filter === "pinned") {
      return true;
    }
    return category.id === filter;
  }).filter((category) =>
    filtered.some((app) => app.categories.includes(category.id))
  );

  return (
    <section className="workspace" aria-label="App Hub">
      <header className="workspace__head">
        <div>
          <span className="eyebrow">Your essentials, organised</span>
          <h1 className="workspace__title">App Hub</h1>
          <p className="workspace__sub">
            {apps.length} apps across the things you do every day. Star the
            essentials, pin what should stay on top.
          </p>
        </div>
        <div className="row" style={{ gap: 7 }}>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => openForm()}
          >
            <Plus size={14} />
            Add app
          </button>
        </div>
      </header>

      <div className="workspace__body">
        <div
          className="row"
          style={{ gap: 8, marginBottom: 14, flexWrap: "wrap" }}
        >
          <div style={{ position: "relative", flex: "1 1 240px" }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--faint)",
                pointerEvents: "none",
              }}
            />
            <input
              id="andrewtab-app-search"
              className="input"
              style={{ paddingLeft: 33, width: "100%" }}
              placeholder="Search apps by name or category"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search apps"
            />
            {query ? (
              <button
                type="button"
                className="app-action"
                style={{ position: "absolute", right: 7, top: 9 }}
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            ) : null}
          </div>
          <div className="row" style={{ gap: 5 }}>
            <span className="pill-label">
              <Star size={9} />
              {favorites.length}
            </span>
            <span className="pill-label">
              <Pin size={9} />
              {pinned.length}
            </span>
          </div>
        </div>

        <div className="category-rail no-scrollbar" aria-label="Filter by category">
          <button
            type="button"
            className="category-pill"
            data-active={filter === "all"}
            onClick={() => setFilter("all")}
          >
            <Layers size={13} />
            All apps
            <span className="category-pill__count">{apps.length}</span>
          </button>
          <button
            type="button"
            className="category-pill"
            data-active={filter === "favorites"}
            onClick={() => setFilter("favorites")}
          >
            <Star size={13} />
            Favourites
            <span className="category-pill__count">{favoriteApps.length}</span>
          </button>
          <button
            type="button"
            className="category-pill"
            data-active={filter === "pinned"}
            onClick={() => setFilter("pinned")}
          >
            <Pin size={13} />
            Pinned
            <span className="category-pill__count">{pinnedApps.length}</span>
          </button>
          <span
            style={{
              width: 1,
              background: "var(--stroke)",
              margin: "5px 4px",
              flex: "0 0 1px",
            }}
          />
          {CATEGORIES.map((category) => {
            const count = apps.filter((app) =>
              app.categories.includes(category.id)
            ).length;
            if (category.id === "custom" && count === 0) {
              return (
                <button
                  key={category.id}
                  type="button"
                  className="category-pill"
                  onClick={() => setFilter(category.id)}
                  data-active={filter === category.id}
                >
                  {CATEGORY_ICONS[category.id]}
                  My apps
                </button>
              );
            }
            return (
              <button
                key={category.id}
                type="button"
                className="category-pill"
                data-active={filter === category.id}
                onClick={() => setFilter(category.id)}
              >
                {CATEGORY_ICONS[category.id]}
                {category.name}
                <span className="category-pill__count">{count}</span>
              </button>
            );
          })}
        </div>

        {filter === "all" && !term && pinnedApps.length ? (
          <div className="apps-section">
            <div className="apps-section__head">
              <h2 className="apps-section__title">
                <Pin size={13} style={{ color: "var(--accent)" }} />
                Pinned to top
              </h2>
              <span className="apps-section__count">{pinnedApps.length}</span>
            </div>
            <div className="apps-grid">
              {pinnedApps.map((app) => (
                <AppTile
                  key={`pinned-${app.id}`}
                  app={app}
                  favorite={favorites.includes(app.id)}
                  pinned
                  onOpen={() => onOpenApp(app)}
                  onFavorite={() => toggleFavorite(app.id)}
                  onPin={() => togglePinned(app.id)}
                  onEdit={
                    app.isCustom
                      ? () => openForm(app as CustomApp)
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        ) : null}

        {sections.map((category) => {
          // While the "Pinned to top" strip is visible, pinned apps are kept out
          // of the category grids so no app is listed twice.
          const stripVisible = showPinnedStrip(filter, term, pinnedApps.length);
          const categoryApps = appsForCategory(filtered, category.id, {
            showStrip: stripVisible,
            pinned,
          });
          if (filter === "all" && category.id === "custom" && !categoryApps.length)
            return null;
          if (!categoryApps.length) return null;
          return (
            <div
              className="apps-section"
              key={category.id}
              id={`category-${category.id}`}
            >
              <div className="apps-section__head">
                <h2 className="apps-section__title">
                  <span style={{ color: "var(--accent)", display: "flex" }}>
                    {CATEGORY_ICONS[category.id]}
                  </span>
                  {category.name}
                </h2>
                <span className="apps-section__count">
                  {categoryApps.length} apps
                </span>
              </div>
              <div className="apps-grid">
                {categoryApps.map((app) => (
                  <AppTile
                    key={`${category.id}-${app.id}`}
                    app={app}
                    favorite={favorites.includes(app.id)}
                    pinned={pinned.includes(app.id)}
                    onOpen={() => onOpenApp(app)}
                    onFavorite={() => toggleFavorite(app.id)}
                    onPin={() => togglePinned(app.id)}
                    onEdit={
                      app.isCustom
                        ? () => {
                            setFilter("custom");
                            openForm(app as CustomApp);
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          );
        })}

        {!filtered.length ? (
          <EmptyState
            icon={<Search size={22} />}
            title={term ? "No apps match that search" : "Nothing here yet"}
            detail={
              term
                ? "Try a shorter search, or add the site as a custom app."
                : filter === "favorites"
                  ? "Star an app from the grid to keep it close."
                  : filter === "pinned"
                    ? "Hover over an app and pin it to keep it on top."
                    : "Add your own app to bring everything into one place."
            }
            action={
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onClick={() => openForm()}
              >
                <Plus size={12} /> Add a custom app
              </button>
            }
          />
        ) : null}

        {filter === "custom" && customApps.length ? (
          <p
            style={{
              marginTop: 22,
              fontSize: 10.5,
              color: "var(--faint)",
              textAlign: "center",
            }}
          >
            Custom apps are stored only on this device. Edit or remove them any
            time from the pencil button.
          </p>
        ) : null}
      </div>

      {formOpen ? (
        <Modal
          title={editing ? "Edit custom app" : "Add a custom app"}
          subtitle={
            editing
              ? "Update the name or address. Custom apps stay local to this browser."
              : "Bring any site into your App Hub. It will live under My apps."
          }
          onClose={() => setFormOpen(false)}
        >
          <form onSubmit={submit}>
            <label className="field-label" htmlFor="custom-app-name">
              App name
            </label>
            <input
              id="custom-app-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Company portal"
              autoFocus
              maxLength={42}
            />
            <label
              className="field-label"
              htmlFor="custom-app-url"
              style={{ marginTop: 14 }}
            >
              Web address
            </label>
            <input
              id="custom-app-url"
              className="input"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com"
              inputMode="url"
              spellCheck={false}
            />
            {error ? (
              <p
                style={{
                  color: "var(--danger)",
                  fontSize: 11,
                  margin: "9px 0 0",
                }}
                role="alert"
              >
                {error}
              </p>
            ) : null}
            <div className="modal__actions" style={{ justifyContent: "space-between" }}>
              {editing ? (
                confirmDelete ? (
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => {
                      deleteCustomApp(editing.id);
                      setFormOpen(false);
                    }}
                  >
                    Confirm delete
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                )
              ) : (
                <span />
              )}
              <div className="row" style={{ gap: 7 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary">
                  {editing ? "Save changes" : "Add app"}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}
