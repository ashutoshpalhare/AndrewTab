import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CalendarCheck,
  ChevronLeft,
  Clock3,
  CloudSun,
  Flame,
  History as HistoryIcon,
  ListTodo,
  NotebookPen,
  Search,
  Target,
  Timer,
  Wrench,
  X,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import type {
  DockPanelId,
  UtilityId,
  ViewId,
} from "@/lib/types";


import {
  GoalsPanel,
  HabitsPanel,
  TasksPanel,
  TimerPanel,
  WeatherPanel,
} from "@/components/utilities";
import { NotesPanel, TodoPanel } from "./dock/panels";
import {
  BrowserBookmarksPanel,
  BrowserHistoryPanel,
  BrowserRecentPanel,
} from "./dock/BrowserPanels";


const DOCK_ITEMS: {
  id: DockPanelId;
  label: string;
  icon: typeof Clock3;
}[] = [
  { id: "recent", label: "Recent", icon: Clock3 },
  { id: "history", label: "History", icon: HistoryIcon },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
  { id: "todo", label: "To-do", icon: ListTodo },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "utilities", label: "Other utilities", icon: Wrench },
];

const PANEL_META: Record<DockPanelId, { title: string; subtitle: string }> = {
  recent: {
    title: "Recent",
    subtitle: "Your latest browser visits and AndrewTab launches",
  },
  history: {
    title: "History",
    subtitle: "Search and revisit your Chrome browsing history",
  },
  bookmarks: {
    title: "Bookmarks",
    subtitle: "Your Chrome bookmarks, folders and saved links",
  },
  todo: {
    title: "To-do",
    subtitle: "What deserves your attention today",
  },
  notes: {
    title: "Notes",
    subtitle: "Quick thoughts, stored only here",
  },
  utilities: {
    title: "Other utilities",
    subtitle: "Optional tools, kept out of your way",
  },
};

const UTILITIES: {
  id: UtilityId;
  title: string;
  desc: string;
  icon: typeof Clock3;
}[] = [
  {
    id: "weather",
    title: "Weather",
    desc: "Current conditions and a short forecast",
    icon: CloudSun,
  },
  {
    id: "timer",
    title: "Timer & Pomodoro",
    desc: "A focus session with a gentle break",
    icon: Timer,
  },
  {
    id: "tasks",
    title: "Tasks planner",
    desc: "Plan the day, with priorities",
    icon: CalendarCheck,
  },
  {
    id: "habits",
    title: "Habits",
    desc: "Keep a seven-day rhythm",
    icon: Flame,
  },
  {
    id: "goals",
    title: "Goals",
    desc: "Turn intention into progress",
    icon: Target,
  },
];

const UTILITY_TITLES: Record<UtilityId, { title: string; subtitle: string }> = {
  weather: { title: "Weather", subtitle: "A local look at the sky" },
  timer: { title: "Focus timer", subtitle: "One focused block at a time" },
  tasks: { title: "Tasks planner", subtitle: "A quiet place for what matters" },
  habits: { title: "Habits", subtitle: "Small things, done often" },
  goals: { title: "Goals", subtitle: "Move something forward" },
};

export function Dock({
  view,
  onNavigate,
}: {
  view: ViewId;
  onNavigate: (view: ViewId) => void;
}) {
  const { settings, recordVisit } = useApp();
  const [panel, setPanel] = useState<DockPanelId | null>(null);
  const [utility, setUtility] = useState<UtilityId | null>(null);

  useEffect(() => {
    setPanel(null);
    setUtility(null);
  }, [view]);

  useEffect(() => {
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (utility) setUtility(null);
        else setPanel(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, utility]);

  useEffect(() => {
    if (!settings.showDock) {
      setPanel(null);
      setUtility(null);
    }
  }, [settings.showDock]);

  if (!settings.showDock) return null;

  const openPanel = (id: DockPanelId) => {
    if (panel === id) {
      setPanel(null);
      setUtility(null);
      return;
    }
    setPanel(id);
    setUtility(null);
  };

  const openUrl = (name: string, url: string) => {
    recordVisit({ name, url });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const title = utility
    ? UTILITY_TITLES[utility].title
    : panel
      ? PANEL_META[panel].title
      : "";
  const subtitle = utility
    ? UTILITY_TITLES[utility].subtitle
    : panel
      ? PANEL_META[panel].subtitle
      : "";

  return (
    <>
      {panel ? (
        <button
          type="button"
          className="dock-scrim"
          aria-label="Close dock panel"
          onClick={() => {
            setPanel(null);
            setUtility(null);
          }}
        />
      ) : null}

      {panel ? (
        <section
          className="dock-panel"
          data-size={
            panel === "history" || panel === "notes"
              ? "wide"
              : panel === "todo" || panel === "utilities" || panel === "bookmarks"
                ? "tall"
                : undefined
          }
          aria-label={title}
          key={panel}
        >
          <header className="dock-panel__head">
            <div style={{ display: "flex", gap: 10, minWidth: 0 }}>
              {utility ? (
                <button
                  type="button"
                  className="dock-close"
                  onClick={() => setUtility(null)}
                  aria-label="Back to utilities"
                  style={{ marginTop: 3 }}
                >
                  <ChevronLeft size={15} />
                </button>
              ) : null}
              <div style={{ minWidth: 0 }}>
                <span className="eyebrow">
                  {utility ? "Utility" : "AndrewTab"}
                </span>
                <h2 className="dock-panel__title">{title}</h2>
                <p
                  style={{
                    margin: "3px 0 0",
                    fontSize: 10,
                    color: "var(--faint)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="dock-close"
              onClick={() => {
                setPanel(null);
                setUtility(null);
              }}
              aria-label="Close panel"
            >
              <X size={15} />
            </button>
          </header>

          <div className="dock-panel__body thin-scroll">
            {panel === "recent" ? (
              <BrowserRecentPanel
                onOpen={openUrl}
                onBrowse={() => {
                  setPanel(null);
                  onNavigate("apps");
                }}
              />
            ) : null}
            {panel === "history" ? (
              <BrowserHistoryPanel onOpen={openUrl} />
            ) : null}
            {panel === "bookmarks" ? <BrowserBookmarksPanel onOpen={openUrl} /> : null}
            {panel === "todo" ? (
              <TodoPanel
                onOpenPlanner={() => {
                  setPanel("utilities");
                  setUtility("tasks");
                }}
              />
            ) : null}
            {panel === "notes" ? <NotesPanel /> : null}
            {panel === "utilities" && !utility ? (
              <div className="utilities-grid">
                {UTILITIES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      className="utility-tile"
                      onClick={() => setUtility(item.id)}
                    >
                      <span className="utility-tile__icon">
                        <Icon size={16} />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <strong>{item.title}</strong>
                        <span>{item.desc}</span>
                      </span>
                      <ArrowRight
                        size={12}
                        style={{ marginLeft: "auto", color: "var(--faint)" }}
                      />
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="utility-tile"
                  onClick={() => {
                    setPanel(null);
                    onNavigate("wallpaper");
                  }}
                >
                  <span className="utility-tile__icon">
                    <Search size={16} />
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <strong>Wallpaper studio</strong>
                    <span>Change the mood of your new tab</span>
                  </span>
                  <ArrowRight
                    size={12}
                    style={{ marginLeft: "auto", color: "var(--faint)" }}
                  />
                </button>
              </div>
            ) : null}
            {panel === "utilities" && utility === "weather" ? (
              <WeatherPanel />
            ) : null}
            {panel === "utilities" && utility === "timer" ? (
              <TimerPanel />
            ) : null}
            {panel === "utilities" && utility === "tasks" ? <TasksPanel /> : null}
            {panel === "utilities" && utility === "habits" ? (
              <HabitsPanel />
            ) : null}
            {panel === "utilities" && utility === "goals" ? <GoalsPanel /> : null}
          </div>
        </section>
      ) : null}

      <div className="dock-wrap">
        <div className="dock" role="toolbar" aria-label="Dock">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className="dock__item"
                data-active={panel === item.id}
                onClick={() => openPanel(item.id)}
                aria-label={item.label}
                aria-expanded={panel === item.id}
                title={item.label}
              >
                <Icon size={17} strokeWidth={panel === item.id ? 2.2 : 1.8} />
                <span
                  className="dock__label"
                  style={
                    item.id === "utilities"
                      ? { whiteSpace: "normal", lineHeight: 1.05 }
                      : undefined
                  }
                >
                  {item.label}
                </span>
                <span className="dock__dot" />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
