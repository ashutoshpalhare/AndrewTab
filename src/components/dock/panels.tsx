import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  Clock3,
  ExternalLink,
  History as HistoryIcon,
  ListTodo,
  NotebookPen,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { formatTimeAgo, normalizeUrl, todayKey } from "@/lib/storage";
import type { Note, Priority } from "@/lib/types";
import { EmptyState, ReadCheck, SiteIcon, hostOf } from "@/components/ui";

export function RecentPanel({
  onOpen,
  onBrowse,
}: {
  onOpen: (name: string, url: string) => void;
  onBrowse: () => void;
}) {
  const { recent } = useApp();
  if (!recent.length) {
    return (
      <EmptyState
        icon={<Clock3 size={21} />}
        title="Nothing recent yet"
        detail="Sites you launch from AndrewTab will appear here. Nothing from your full browser history is read."
        action={
          <button type="button" className="btn btn--soft btn--sm" onClick={onBrowse}>
            Browse the App Hub <ArrowRight size={11} />
          </button>
        }
      />
    );
  }
  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: 4,
        }}
      >
        {recent.map((entry) => (
          <button
            type="button"
            className="app-card"
            key={entry.id}
            onClick={() => onOpen(entry.name, entry.url)}
          >
            <SiteIcon app={entry} size={36} />
            <span className="app-card__text">
              <span className="app-card__name">{entry.name}</span>
              <span className="app-card__desc">{formatTimeAgo(entry.at)}</span>
            </span>
            <ExternalLink size={11} style={{ color: "var(--faint)" }} />
          </button>
        ))}
      </div>
      <p style={{ fontSize: 9.5, color: "var(--faint)", margin: "12px 0 0", textAlign: "center" }}>
        Recent activity is private to this device.
      </p>
    </div>
  );
}

export function HistoryPanel({ onOpen }: { onOpen: (name: string, url: string) => void }) {
  const { history, clearHistory } = useApp();
  const [query, setQuery] = useState("");
  const filtered = history.filter((entry) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      entry.name.toLowerCase().includes(term) ||
      entry.url.toLowerCase().includes(term)
    );
  });
  return (
    <div>
      <div className="row" style={{ gap: 6, marginBottom: 10 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search
            size={13}
            style={{ position: "absolute", left: 11, top: 13, color: "var(--faint)" }}
          />
          <input
            className="input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your AndrewTab history"
            aria-label="Search history"
            style={{ paddingLeft: 31 }}
          />
        </div>
        <button
          type="button"
          className="btn btn--sm"
          onClick={clearHistory}
          disabled={!history.length}
          title="Clear history"
        >
          <Trash2 size={11} /> Clear
        </button>
      </div>
      {filtered.length ? (
        <div>
          {filtered.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="todo-item"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => onOpen(entry.name, entry.url)}
            >
              <SiteIcon app={entry} size={27} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    display: "block",
                    fontSize: 11.5,
                    fontWeight: 620,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {entry.name}
                </span>
                <span
                  style={{
                    display: "block",
                    fontSize: 9.5,
                    color: "var(--faint)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {hostOf(entry.url)}
                </span>
              </span>
              <span className="todo-due">{formatTimeAgo(entry.at)}</span>
              <ExternalLink size={10} style={{ color: "var(--faint)" }} />
            </button>
          ))}
          <p style={{ fontSize: 9.5, color: "var(--faint)", margin: "12px 0 0", textAlign: "center" }}>
            This is AndrewTab activity, not your browser-wide history.
          </p>
        </div>
      ) : (
        <EmptyState
          icon={<HistoryIcon size={21} />}
          title={history.length ? "Nothing matches" : "A clean slate"}
          detail={
            history.length
              ? "Try another word or clear the search."
              : "Apps opened from AndrewTab are logged here so you can find your way back. It never leaves this browser."
          }
        />
      )}
    </div>
  );
}

export function BookmarksPanel({
  onOpen,
}: {
  onOpen: (name: string, url: string) => void;
}) {
  const { bookmarks, addBookmark, deleteBookmark, notify } = useApp();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setError("Enter a valid address, e.g. https://example.com");
      return;
    }
    addBookmark(name.trim() || hostOf(normalized), normalized);
    setName("");
    setUrl("");
    setError("");
    notify("Bookmark saved", "success");
  };

  return (
    <div>
      <form onSubmit={submit} style={{ marginBottom: 13 }}>
        <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
          <input
            className="input"
            style={{ flex: "1 1 140px" }}
            placeholder="Name (optional)"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label="Bookmark name"
            maxLength={44}
          />
          <input
            className="input"
            style={{ flex: "2 1 200px" }}
            placeholder="https://example.com"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setError("");
            }}
            aria-label="Bookmark URL"
            spellCheck={false}
          />
          <button type="submit" className="btn btn--primary btn--icon" aria-label="Add bookmark">
            <Plus size={15} />
          </button>
        </div>
        {error ? (
          <p style={{ color: "var(--danger)", fontSize: 9.5, margin: "6px 0 0" }}>{error}</p>
        ) : null}
      </form>
      {bookmarks.length ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {bookmarks.map((bookmark) => (
            <div className="todo-item" key={bookmark.id}>
              <SiteIcon app={{ name: bookmark.name, url: bookmark.url }} size={28} />
              <button
                type="button"
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: "transparent",
                  border: 0,
                  padding: 0,
                  textAlign: "left",
                }}
                onClick={() => onOpen(bookmark.name, bookmark.url)}
              >
                <span
                  style={{
                    display: "block",
                    fontSize: 11.5,
                    fontWeight: 620,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {bookmark.name}
                </span>
                <span
                  style={{
                    display: "block",
                    fontSize: 9.5,
                    color: "var(--faint)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {hostOf(bookmark.url)}
                </span>
              </button>
              <button
                type="button"
                className="todo-delete"
                style={{ opacity: 1 }}
                onClick={() => deleteBookmark(bookmark.id)}
                aria-label={`Delete bookmark ${bookmark.name}`}
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Bookmark size={21} />}
          title="Keep a good link"
          detail="Save the pages you want to come back to. Bookmarks stay entirely local."
        />
      )}
    </div>
  );
}

export function TodoPanel({ onOpenPlanner }: { onOpenPlanner: () => void }) {
  const { todos, addTodo, updateTodo, deleteTodo } = useApp();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    addTodo(title, todayKey(), priority);
    setTitle("");
  };

  const open = todos.filter((todo) => !todo.done);
  const done = todos.filter((todo) => todo.done);

  return (
    <div>
      <form className="todo-compose" onSubmit={submit}>
        <input
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add something for today"
          aria-label="Quick task"
          maxLength={100}
        />
        <button
          type="button"
          className="btn btn--sm btn--icon"
          style={{ width: 40, minHeight: 40 }}
          onClick={() =>
            setPriority((current) =>
              current === "high"
                ? "medium"
                : current === "medium"
                  ? "low"
                  : "high"
            )
          }
          title={`Priority: ${priority}`}
          aria-label={`Priority ${priority}; click to change`}
        >
          <span
            className="priority-dot"
            style={{
              width: 8,
              height: 8,
              background:
                priority === "high"
                  ? "#b05b4d"
                  : priority === "medium"
                    ? "#b18a3f"
                    : "#6e8c78",
            }}
          />
        </button>
        <button type="submit" className="btn btn--primary btn--icon" style={{ minHeight: 40 }} aria-label="Add task">
          <Plus size={15} />
        </button>
      </form>
      {open.length ? (
        <div className="todo-list">
          {open.slice(0, 7).map((todo) => (
            <div className="todo-item" key={todo.id}>
              <button
                type="button"
                className="todo-check"
                data-done={false}
                onClick={() => updateTodo(todo.id, { done: true })}
                aria-label={`Complete ${todo.title}`}
              />
              <span
                className="priority-dot"
                style={{
                  background:
                    todo.priority === "high"
                      ? "#b05b4d"
                      : todo.priority === "medium"
                        ? "#b18a3f"
                        : "#6e8c78",
                }}
              />
              <span className="todo-title">{todo.title}</span>
              <span className="todo-due">
                {todo.due === todayKey()
                  ? "Today"
                  : new Date(`${todo.due}T12:00:00`).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
              </span>
              <button
                type="button"
                className="todo-delete"
                onClick={() => deleteTodo(todo.id)}
                aria-label={`Delete ${todo.title}`}
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ListTodo size={21} />}
          title="Today is open"
          detail="Add a small task. You can plan due dates and priorities in the full planner."
        />
      )}
      {done.length && !open.length ? (
        <div className="todo-item" style={{ marginTop: 9 }}>
          <span className="todo-check" data-done="true">
            <ReadCheck done />
          </span>
          <span className="todo-title" data-done="true">
            {done.length} {done.length === 1 ? "task" : "tasks"} completed
          </span>
          <button
            type="button"
            className="btn btn--sm btn--soft"
            onClick={() => done.slice(0, 3).forEach((todo) => updateTodo(todo.id, { done: false }))}
          >
            Reopen
          </button>
        </div>
      ) : null}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="btn btn--sm" onClick={onOpenPlanner}>
          Open tasks planner <ArrowRight size={11} />
        </button>
      </div>
    </div>
  );
}

export function NotesPanel() {
  const { notes, addNote, updateNote, deleteNote, notify } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [query, setQuery] = useState("");

  const startEditing = (note: Note) => {
    setEditingId(note.id);
    setDraftTitle(note.title);
    setDraftBody(note.body);
  };

  const startNew = () => {
    const note = addNote();
    startEditing(note);
  };

  const save = () => {
    if (!editingId) return;
    updateNote(editingId, {
      title: draftTitle.trim() || "Untitled note",
      body: draftBody,
    });
    setEditingId(null);
    notify("Note saved", "success");
  };

  if (editingId) {
    const note = notes.find((item) => item.id === editingId);
    if (!note) {
      setEditingId(null);
      return null;
    }
    return (
      <div>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setEditingId(null)}
          >
            <ChevronLeft size={11} /> All notes
          </button>
          <span style={{ fontSize: 9, color: "var(--faint)" }}>
            Edited {formatTimeAgo(note.updatedAt)}
          </span>
        </div>
        <input
          className="input"
          value={draftTitle}
          onChange={(event) => setDraftTitle(event.target.value)}
          placeholder="Note title"
          aria-label="Note title"
          autoFocus
          maxLength={80}
          style={{ fontWeight: 650 }}
        />
        <textarea
          className="input"
          value={draftBody}
          onChange={(event) => setDraftBody(event.target.value)}
          placeholder="Write it down before it slips away…"
          aria-label="Note body"
          rows={8}
          style={{ marginTop: 6, minHeight: 160 }}
        />
        <div className="row-between" style={{ marginTop: 9 }}>
          <button
            type="button"
            className="btn btn--sm btn--danger"
            onClick={() => {
              deleteNote(note.id);
              setEditingId(null);
            }}
          >
            <Trash2 size={11} /> Delete
          </button>
          <button type="button" className="btn btn--sm btn--primary" onClick={save}>
            <Check size={12} /> Save note
          </button>
        </div>
      </div>
    );
  }

  const filtered = notes.filter((note) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      note.title.toLowerCase().includes(term) ||
      note.body.toLowerCase().includes(term)
    );
  });

  return (
    <div>
      <div className="row" style={{ gap: 6, marginBottom: 11 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search
            size={13}
            style={{ position: "absolute", left: 11, top: 13, color: "var(--faint)" }}
          />
          <input
            className="input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes"
            aria-label="Search notes"
            style={{ paddingLeft: 31 }}
          />
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={startNew}>
          <Plus size={12} /> New note
        </button>
      </div>
      {filtered.length ? (
        <div className="notes-grid">
          {filtered.map((note) => (
            <button
              type="button"
              className="note-card"
              key={note.id}
              onClick={() => startEditing(note)}
            >
              <strong>{note.title || "Untitled note"}</strong>
              <p>{note.body || "Empty note — open to start writing."}</p>
              <time>{formatTimeAgo(note.updatedAt)}</time>
              <span
                role="button"
                tabIndex={0}
                className="note-delete"
                aria-label={`Delete ${note.title}`}
                onClick={(event) => {
                  event.stopPropagation();
                  deleteNote(note.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.stopPropagation();
                    deleteNote(note.id);
                  }
                }}
              >
                <X size={11} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<NotebookPen size={21} />}
          title={notes.length ? "No matching notes" : "A blank page, if you need one"}
          detail={
            notes.length
              ? "Try a different word."
              : "Notes are quick and local. They never leave this browser profile."
          }
          action={
            <button type="button" className="btn btn--sm btn--soft" onClick={startNew}>
              <Plus size={11} /> Write a note
            </button>
          }
        />
      )}
    </div>
  );
}
