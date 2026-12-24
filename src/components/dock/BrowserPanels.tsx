import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Folder,
  History,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { formatTimeAgo, normalizeUrl } from "@/lib/storage";
import { EmptyState, SiteIcon, hostOf } from "@/components/ui";

interface ChromeHistoryItem {
  id: string;
  url?: string;
  title?: string;
  lastVisitTime?: number;
  visitCount?: number;
}

interface ChromeBookmarkNode {
  id: string;
  title: string;
  url?: string;
  children?: ChromeBookmarkNode[];
}

interface ChromeApi {
  history?: {
    search: (query: { text: string; startTime?: number; maxResults: number }, callback: (items: ChromeHistoryItem[]) => void) => void;
    deleteAll: (callback: () => void) => void;
  };
  bookmarks?: {
    getTree: (callback: (nodes: ChromeBookmarkNode[]) => void) => void;
    create: (details: { parentId?: string; title: string; url: string }, callback: (node: ChromeBookmarkNode) => void) => void;
    remove: (id: string, callback: () => void) => void;
    onCreated?: ChromeEvent;
    onRemoved?: ChromeEvent;
    onChanged?: ChromeEvent;
    onMoved?: ChromeEvent;
  };
  runtime?: { lastError?: { message?: string } };
}
interface ChromeEvent {
  addListener: (listener: (...args: unknown[]) => void) => void;
  removeListener: (listener: (...args: unknown[]) => void) => void;
}

const getChrome = () => (window as Window & { chrome?: ChromeApi }).chrome;
const isExtension = () => Boolean(getChrome()?.history && getChrome()?.bookmarks);

function useBrowserHistory(limit: number) {
  const [items, setItems] = useState<ChromeHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = () => {
    const historyApi = getChrome()?.history;
    if (!historyApi) {
      setItems([]);
      setLoading(false);
      setError("Browser history is available when AndrewTab is installed as a Chrome extension.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      historyApi.search({ text: "", startTime: Date.now() - 90 * 24 * 60 * 60 * 1000, maxResults: limit }, (results) => {
        const runtimeError = getChrome()?.runtime?.lastError;
        if (runtimeError) {
          setError(runtimeError.message || "Could not read browser history.");
          setItems([]);
        } else {
          setItems(results.filter((item) => item.url && /^https?:\/\//i.test(item.url)));
        }
        setLoading(false);
      });
    } catch {
      setError("Could not read browser history. Check the extension permissions and reload AndrewTab.");
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, [limit]);

  return { items, loading, error, refresh, setItems };
}

function historyEntry(item: ChromeHistoryItem) {
  const url = item.url ?? "";
  return {
    id: `chrome-${item.id}`,
    name: item.title?.trim() || hostOf(url),
    url,
    at: item.lastVisitTime ?? 0,
  };
}

export function BrowserRecentPanel({
  onOpen,
  onBrowse,
}: {
  onOpen: (name: string, url: string) => void;
  onBrowse: () => void;
}) {
  const { recent } = useApp();
  const { items, loading, error, refresh } = useBrowserHistory(30);
  const entries = useMemo(() => {
    const merged = [
      ...items.map(historyEntry),
      ...recent.map((item) => ({ ...item, id: `local-${item.id}` })),
    ];
    const seen = new Set<string>();
    return merged
      .sort((a, b) => b.at - a.at)
      .filter((item) => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        return true;
      })
      .slice(0, 12);
  }, [items, recent]);

  if (loading) return <div className="row" style={{ justifyContent: "center", padding: 24, color: "var(--faint)" }}><LoaderCircle size={16} /> Loading recent sites…</div>;
  if (!entries.length) {
    return <EmptyState icon={<History size={21} />} title="Nothing recent yet" detail={error || "Your recently visited browser sites will appear here."} action={<button type="button" className="btn btn--soft btn--sm" onClick={onBrowse}>Browse the App Hub</button>} />;
  }
  return (
    <div>
      {error ? <p style={{ color: "var(--faint)", fontSize: 10, margin: "0 0 8px" }}>{error}</p> : null}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
        <button type="button" className="btn btn--sm" onClick={refresh}><RefreshCw size={11} /> Refresh</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 4 }}>
        {entries.map((entry) => (
          <button type="button" className="app-card" key={entry.id} onClick={() => onOpen(entry.name, entry.url)}>
            <SiteIcon app={entry} size={36} />
            <span className="app-card__text"><span className="app-card__name">{entry.name}</span><span className="app-card__desc">{formatTimeAgo(entry.at)}</span></span>
            <ExternalLink size={11} style={{ color: "var(--faint)" }} />
          </button>
        ))}
      </div>
      <p style={{ fontSize: 9.5, color: "var(--faint)", margin: "12px 0 0", textAlign: "center" }}>Recent browser visits and AndrewTab launches, stored by Chrome on this device.</p>
    </div>
  );
}

export function BrowserHistoryPanel({ onOpen }: { onOpen: (name: string, url: string) => void }) {
  const { history: localHistory, clearHistory } = useApp();
  const { items, loading, error, refresh, setItems } = useBrowserHistory(500);
  const [query, setQuery] = useState("");
  const [showLocal, setShowLocal] = useState(false);
  const term = query.trim().toLowerCase();
  const filtered = items.map(historyEntry).filter((entry) => !term || entry.name.toLowerCase().includes(term) || entry.url.toLowerCase().includes(term));
  const localFiltered = localHistory.filter((entry) => !term || entry.name.toLowerCase().includes(term) || entry.url.toLowerCase().includes(term));

  const clearBrowserHistory = () => {
    if (!window.confirm("Clear your entire Chrome browsing history for this browser profile? This affects Chrome itself, not just AndrewTab.")) return;
    const historyApi = getChrome()?.history;
    if (!historyApi) return;
    historyApi.deleteAll(() => {
      const runtimeError = getChrome()?.runtime?.lastError;
      if (runtimeError) {
        window.alert(runtimeError.message || "Chrome could not clear browsing history.");
        return;
      }
      setItems([]);
      refresh();
    });
  };

  return (
    <div>
      <div className="row" style={{ gap: 6, marginBottom: 10 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={13} style={{ position: "absolute", left: 11, top: 13, color: "var(--faint)" }} />
          <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search browser history" aria-label="Search browser history" style={{ paddingLeft: 31 }} />
        </div>
        <button type="button" className="btn btn--sm" onClick={refresh} title="Refresh history"><RefreshCw size={11} /></button>
      </div>
      {error ? <p style={{ color: "var(--faint)", fontSize: 10 }}>{error}</p> : null}
      {loading ? <div className="row" style={{ justifyContent: "center", padding: 18, color: "var(--faint)" }}><LoaderCircle size={15} /> Reading Chrome history…</div> : null}
      {!loading && filtered.length ? (
        <div>
          {filtered.map((entry) => (
            <button key={entry.id} type="button" className="todo-item" style={{ width: "100%", textAlign: "left" }} onClick={() => onOpen(entry.name, entry.url)}>
              <SiteIcon app={entry} size={27} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 11.5, fontWeight: 620, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{entry.name}</span>
                <span style={{ display: "block", fontSize: 9.5, color: "var(--faint)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{hostOf(entry.url)}</span>
              </span>
              <span className="todo-due">{formatTimeAgo(entry.at)}</span><ExternalLink size={10} style={{ color: "var(--faint)" }} />
            </button>
          ))}
        </div>
      ) : null}
      {!loading && !filtered.length ? <EmptyState icon={<History size={21} />} title={term ? "Nothing matches" : "No browser history found"} detail={error || "Chrome history from the last 90 days will appear here."} /> : null}
      <div style={{ borderTop: "1px solid var(--line)", marginTop: 12, paddingTop: 10 }}>
        <button type="button" className="btn btn--sm" onClick={() => setShowLocal((value) => !value)}><ChevronDown size={11} /> AndrewTab activity ({localFiltered.length})</button>
        {showLocal ? (
          <div style={{ marginTop: 8 }}>
            {localFiltered.map((entry) => <button key={entry.id} type="button" className="todo-item" style={{ width: "100%", textAlign: "left" }} onClick={() => onOpen(entry.name, entry.url)}><SiteIcon app={entry} size={24} /><span style={{ flex: 1, minWidth: 0 }}>{entry.name}<span style={{ display: "block", fontSize: 9, color: "var(--faint)" }}>{hostOf(entry.url)}</span></span><span className="todo-due">{formatTimeAgo(entry.at)}</span></button>)}
            <button type="button" className="btn btn--sm" style={{ marginTop: 6 }} onClick={clearHistory} disabled={!localHistory.length}><Trash2 size={11} /> Clear AndrewTab activity</button>
          </div>
        ) : null}
      </div>
      <div className="row" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="btn btn--sm btn--danger" onClick={clearBrowserHistory} disabled={!items.length}><Trash2 size={11} /> Clear Chrome history</button>
      </div>
    </div>
  );
}

function BookmarkBranch({ node, depth, onOpen, onDelete }: { node: ChromeBookmarkNode; depth: number; onOpen: (name: string, url: string) => void; onDelete: (id: string) => void }) {
  const [expanded, setExpanded] = useState(depth < 1);
  const children = node.children ?? [];
  if (node.url) {
    return (
      <div className="todo-item" style={{ paddingLeft: 8 + depth * 14 }}>
        <SiteIcon app={{ name: node.title || hostOf(node.url), url: node.url }} size={25} />
        <button type="button" style={{ flex: 1, minWidth: 0, border: 0, padding: 0, background: "transparent", textAlign: "left" }} onClick={() => onOpen(node.title || hostOf(node.url!), node.url!)}>
          <span style={{ display: "block", fontSize: 11, fontWeight: 620, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{node.title || hostOf(node.url)}</span>
          <span style={{ display: "block", fontSize: 9, color: "var(--faint)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hostOf(node.url)}</span>
        </button>
        <button type="button" className="todo-delete" style={{ opacity: 1 }} aria-label={`Delete bookmark ${node.title}`} onClick={() => onDelete(node.id)}><Trash2 size={11} /></button>
      </div>
    );
  }
  return (
    <div>
      <button type="button" className="todo-item" style={{ width: "100%", textAlign: "left", paddingLeft: 8 + depth * 14 }} onClick={() => setExpanded((value) => !value)}>
        {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}<Folder size={14} /><strong style={{ fontSize: 10.5 }}>{node.title || "Bookmarks folder"}</strong><span className="todo-due">{children.length}</span>
      </button>
      {expanded ? children.map((child) => <BookmarkBranch key={child.id} node={child} depth={depth + 1} onOpen={onOpen} onDelete={onDelete} />) : null}
    </div>
  );
}

export function BrowserBookmarksPanel({ onOpen }: { onOpen: (name: string, url: string) => void }) {
  const { bookmarks: localBookmarks, deleteBookmark } = useApp();
  const [tree, setTree] = useState<ChromeBookmarkNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [folderId, setFolderId] = useState("");
  const [formError, setFormError] = useState("");

  const refresh = () => {
    const api = getChrome()?.bookmarks;
    if (!api) {
      setError("Chrome bookmarks are available when AndrewTab is installed as a Chrome extension.");
      setLoading(false);
      return;
    }
    setLoading(true);
    api.getTree((nodes) => {
      const runtimeError = getChrome()?.runtime?.lastError;
      if (runtimeError) setError(runtimeError.message || "Could not read Chrome bookmarks.");
      else { setTree(nodes); setError(""); }
      setLoading(false);
    });
  };

  useEffect(() => {
    refresh();
    const api = getChrome()?.bookmarks;
    const update = () => refresh();
    const events = [api?.onCreated, api?.onRemoved, api?.onChanged, api?.onMoved].filter((event): event is ChromeEvent => Boolean(event));
    events.forEach((event) => event.addListener(update));
    return () => events.forEach((event) => event.removeListener(update));
  }, []);

  const folders = useMemo(() => {
    const result: { id: string; title: string; depth: number }[] = [];
    const visit = (nodes: ChromeBookmarkNode[], depth: number) => nodes.forEach((node) => {
      if (node.children) {
        if (node.id !== "0") result.push({ id: node.id, title: node.title || "Bookmarks folder", depth });
        visit(node.children, depth + 1);
      }
    });
    visit(tree, 0);
    return result;
  }, [tree]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeUrl(url);
    if (!normalized) { setFormError("Enter a valid http or https address."); return; }
    const api = getChrome()?.bookmarks;
    if (!api) { setFormError("Chrome bookmark access is unavailable."); return; }
    api.create({ parentId: folderId || undefined, title: name.trim() || hostOf(normalized), url: normalized }, () => {
      const runtimeError = getChrome()?.runtime?.lastError;
      if (runtimeError) { setFormError(runtimeError.message || "Could not save bookmark."); return; }
      setName(""); setUrl(""); setFormError("");
      refresh();
    });
  };

  const remove = (id: string) => {
    if (!window.confirm("Remove this bookmark from Chrome?")) return;
    getChrome()?.bookmarks?.remove(id, () => refresh());
  };

  return (
    <div>
      <form onSubmit={submit} style={{ marginBottom: 12 }}>
        <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
          <input className="input" style={{ flex: "1 1 120px" }} placeholder="Bookmark name" value={name} onChange={(event) => setName(event.target.value)} aria-label="Bookmark name" maxLength={80} />
          <input className="input" style={{ flex: "2 1 180px" }} placeholder="https://example.com" value={url} onChange={(event) => { setUrl(event.target.value); setFormError(""); }} aria-label="Bookmark URL" spellCheck={false} />
          <button type="submit" className="btn btn--primary btn--icon" aria-label="Add Chrome bookmark"><Plus size={15} /></button>
        </div>
        {folders.length ? <select className="input" value={folderId} onChange={(event) => setFolderId(event.target.value)} aria-label="Bookmark folder" style={{ marginTop: 6 }}><option value="">Bookmarks bar / default</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{`${"— ".repeat(Math.min(folder.depth, 4))}${folder.title}`}</option>)}</select> : null}
        {formError ? <p style={{ color: "var(--danger)", fontSize: 9.5, margin: "6px 0 0" }}>{formError}</p> : null}
      </form>
      <div className="row-between" style={{ marginBottom: 7 }}><strong style={{ fontSize: 10.5 }}>Chrome bookmarks</strong><button type="button" className="btn btn--sm" onClick={refresh}><RefreshCw size={11} /> Refresh</button></div>
      {loading ? <div className="row" style={{ justifyContent: "center", padding: 16, color: "var(--faint)" }}><LoaderCircle size={15} /> Loading bookmarks…</div> : null}
      {error ? <p style={{ color: "var(--faint)", fontSize: 10 }}>{error}</p> : null}
      {!loading && !error ? tree.map((node) => <BookmarkBranch key={node.id} node={node} depth={0} onOpen={onOpen} onDelete={remove} />) : null}
      <div style={{ borderTop: "1px solid var(--line)", marginTop: 12, paddingTop: 10 }}>
        <strong style={{ fontSize: 10.5 }}>Saved in AndrewTab ({localBookmarks.length})</strong>
        {localBookmarks.length ? localBookmarks.map((bookmark) => (
          <div className="todo-item" key={bookmark.id}><SiteIcon app={bookmark} size={25} /><button type="button" style={{ flex: 1, minWidth: 0, border: 0, padding: 0, background: "transparent", textAlign: "left" }} onClick={() => onOpen(bookmark.name, bookmark.url)}><span style={{ display: "block", fontSize: 11 }}>{bookmark.name}</span><span style={{ display: "block", fontSize: 9, color: "var(--faint)" }}>{hostOf(bookmark.url)}</span></button><button type="button" className="todo-delete" style={{ opacity: 1 }} onClick={() => deleteBookmark(bookmark.id)} aria-label={`Delete saved bookmark ${bookmark.name}`}><Trash2 size={11} /></button></div>
        )) : <p style={{ color: "var(--faint)", fontSize: 9.5 }}>Your existing AndrewTab-saved links remain here.</p>}
      </div>
    </div>
  );
}
