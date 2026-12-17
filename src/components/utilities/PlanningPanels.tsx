import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Flame,
  Minus,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { todayKey } from "@/lib/storage";
import type { Habit, Priority } from "@/lib/types";
import { EmptyState, ReadCheck } from "@/components/ui";

const PRIORITY_COLOR: Record<Priority, string> = {
  high: "#b05b4d",
  medium: "#b18a3f",
  low: "#6e8c78",
};

function dueLabel(due: string): string {
  const today = todayKey();
  if (due === today) return "Today";
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (due === todayKey(tomorrow)) return "Tomorrow";
  const date = new Date(`${due}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "No date";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function TasksPanel() {
  const { todos, addTodo, updateTodo, deleteTodo } = useApp();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(todayKey());
  const [priority, setPriority] = useState<Priority>("medium");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    addTodo(title, due, priority);
    setTitle("");
  };

  const open = todos.filter((todo) => !todo.done);
  const completed = todos.filter((todo) => todo.done);

  return (
    <div>
      <form
        onSubmit={submit}
        style={{ display: "flex", flexDirection: "column", gap: 6 }}
      >
        <div className="todo-compose">
          <input
            className="input"
            placeholder="Add a task for the day"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-label="New task"
            maxLength={100}
          />
          <button type="submit" className="btn btn--primary btn--icon" aria-label="Add task">
            <Plus size={15} />
          </button>
        </div>
        <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
          <input
            type="date"
            className="input"
            style={{ height: 30, width: 124, fontSize: 10 }}
            value={due}
            onChange={(event) => setDue(event.target.value)}
            aria-label="Due date"
          />
          {(["high", "medium", "low"] as Priority[]).map((option) => (
            <button
              key={option}
              type="button"
              className="chip"
              style={{ height: 27, padding: "0 8px", fontSize: 9.5 }}
              data-active={priority === option}
              onClick={() => setPriority(option)}
            >
              <span
                className="priority-dot"
                style={{ background: PRIORITY_COLOR[option] }}
              />
              {option}
            </button>
          ))}
        </div>
      </form>

      <div style={{ marginTop: 12 }}>
        {open.length ? (
          <div className="todo-list">
            {open
              .slice()
              .sort((a, b) => a.due.localeCompare(b.due))
              .map((todo) => (
                <div className="todo-item" key={todo.id}>
                  <button
                    type="button"
                    className="todo-check"
                    data-done={false}
                    aria-label={`Complete ${todo.title}`}
                    onClick={() => updateTodo(todo.id, { done: true })}
                  />
                  <span
                    className="priority-dot"
                    style={{ background: PRIORITY_COLOR[todo.priority] }}
                  />
                  <span className="todo-title">{todo.title}</span>
                  <span className="todo-due">{dueLabel(todo.due)}</span>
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
            icon={<Check size={20} />}
            title="A clear day"
            detail="Nothing waiting. Add a task when something deserves your attention."
          />
        )}
      </div>

      {completed.length ? (
        <div style={{ marginTop: 12 }}>
          <p className="field-label" style={{ marginBottom: 6 }}>
            Done · {completed.length}
          </p>
          <div className="todo-list">
            {completed.slice(0, 6).map((todo) => (
              <div className="todo-item" key={todo.id}>
                <button
                  type="button"
                  className="todo-check"
                  data-done
                  aria-label={`Reopen ${todo.title}`}
                  onClick={() => updateTodo(todo.id, { done: false })}
                >
                  <ReadCheck done />
                </button>
                <span className="todo-title" data-done="true">
                  {todo.title}
                </span>
                <button
                  type="button"
                  className="todo-delete"
                  style={{ opacity: 1 }}
                  onClick={() => deleteTodo(todo.id)}
                  aria-label={`Delete ${todo.title}`}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

const EMOJIS = ["🌿", "💧", "📖", "🏃", "🧘", "✍️", "🌙", "☀️"];

function habitStreak(habit: Habit): number {
  const done = new Set(habit.days);
  const cursor = new Date();
  if (!done.has(todayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (done.has(todayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function HabitsPanel() {
  const { habits, addHabit, toggleHabitDay, deleteHabit } = useApp();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const days = useMemo(() => {
    const list: Date[] = [];
    for (let index = 6; index >= 0; index -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - index);
      list.push(date);
    }
    return list;
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    addHabit(name, emoji);
    setName("");
  };

  return (
    <div>
      <form onSubmit={submit} style={{ display: "flex", gap: 5, marginBottom: 11 }}>
        <select
          className="input"
          style={{ width: 52, padding: "0 4px", textAlign: "center" }}
          value={emoji}
          onChange={(event) => setEmoji(event.target.value)}
          aria-label="Habit icon"
        >
          {EMOJIS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <input
          className="input"
          placeholder="A small habit worth keeping"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-label="New habit"
          maxLength={60}
        />
        <button type="submit" className="btn btn--primary btn--icon" aria-label="Add habit">
          <Plus size={15} />
        </button>
      </form>
      {habits.length ? (
        <div className="habit-list">
          {habits.map((habit) => {
            const streak = habitStreak(habit);
            return (
              <div className="habit-row" key={habit.id}>
                <span style={{ fontSize: 15 }} aria-hidden="true">
                  {habit.emoji}
                </span>
                <span className="habit-row__name" title={habit.name}>
                  {habit.name}
                </span>
                <span className="habit-streak" title={`${streak} day streak`}>
                  <Flame size={9} /> {streak}
                </span>
                <div className="habit-days">
                  {days.map((date) => {
                    const key = todayKey(date);
                    const done = habit.days.includes(key);
                    const isToday = key === todayKey();
                    return (
                      <button
                        key={key}
                        type="button"
                        className="habit-day"
                        data-done={done}
                        style={
                          isToday
                            ? { boxShadow: "inset 0 0 0 1px var(--accent)" }
                            : undefined
                        }
                        onClick={() => toggleHabitDay(habit.id, key)}
                        aria-label={`${done ? "Unmark" : "Mark"} ${habit.name} on ${date.toLocaleDateString()}`}
                        aria-pressed={done}
                      >
                        {date.toLocaleDateString(undefined, { weekday: "narrow" })}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="todo-delete"
                  style={{ opacity: 1 }}
                  onClick={() => deleteHabit(habit.id)}
                  aria-label={`Delete ${habit.name}`}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Flame size={20} />}
          title="Start a tiny ritual"
          detail="Mark the last seven days for anything you want to keep doing."
        />
      )}
    </div>
  );
}

export function GoalsPanel() {
  const { goals, addGoal, updateGoalProgress, deleteGoal } = useApp();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("10");
  const [unit, setUnit] = useState("sessions");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const numeric = Number(target);
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    addGoal(title, Math.round(numeric), unit);
    setTitle("");
    setTarget("10");
  };

  return (
    <div>
      <form
        onSubmit={submit}
        style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 11 }}
      >
        <div className="row" style={{ gap: 5 }}>
          <input
            className="input"
            placeholder="A goal you are moving toward"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            aria-label="New goal"
          />
          <button type="submit" className="btn btn--primary btn--icon" aria-label="Add goal">
            <Plus size={15} />
          </button>
        </div>
        <div className="row" style={{ gap: 5 }}>
          <input
            className="input"
            type="number"
            min={1}
            max={99999}
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            aria-label="Goal target"
            style={{ width: 92 }}
          />
          <input
            className="input"
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
            placeholder="unit"
            maxLength={18}
            aria-label="Goal unit"
          />
        </div>
      </form>
      {goals.length ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {goals.map((goal) => {
            const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
            const step = Math.max(1, Math.round(goal.target / 20));
            return (
              <div className="goal-card" key={goal.id}>
                <div className="goal-card__head">
                  <div>
                    <p className="goal-card__title">{goal.title}</p>
                    <p className="goal-card__meta">
                      {goal.current} of {goal.target} {goal.unit} · {pct}%
                    </p>
                  </div>
                  <button
                    type="button"
                    className="todo-delete"
                    style={{ opacity: 1 }}
                    onClick={() => deleteGoal(goal.id)}
                    aria-label={`Delete ${goal.title}`}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="goal-card__actions">
                  <div className="goal-steps">
                    <button
                      type="button"
                      className="btn btn--sm btn--icon"
                      style={{ width: 26, minHeight: 26 }}
                      onClick={() => updateGoalProgress(goal.id, goal.current - step)}
                      aria-label={`Decrease ${goal.title}`}
                    >
                      <Minus size={11} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--sm btn--icon"
                      style={{ width: 26, minHeight: 26 }}
                      onClick={() => updateGoalProgress(goal.id, goal.current + step)}
                      aria-label={`Increase ${goal.title}`}
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                  <span className="pill-label">+{step}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Target size={20} />}
          title="Give a goal a number"
          detail="Small, countable goals are easier to move. Add one and step it forward."
        />
      )}
    </div>
  );
}
