import { useEffect, useRef, useState } from "react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { readLocal, restoreTimerState, todayKey, writeLocal, type PersistedTimerState } from "@/lib/storage";

const TIMER_KEY = "timerState";
type TimerMode = PersistedTimerState["mode"];

const TIMER_DEFAULT: PersistedTimerState = {
  duration: 25 * 60,
  remaining: 25 * 60,
  running: false,
  endsAt: 0,
  mode: "focus",
  sessions: 0,
  date: todayKey(),
};

/** Plays a short completion chime when audio is permitted. */
function playChime() {
  try {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return;
    const context = new AudioCtor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 660;
    oscillator.connect(gain);
    gain.connect(context.destination);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.55);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.6);
  } catch {
    // Audio is a nice-to-have and may be blocked.
  }
}

export function TimerPanel() {
  const { notify } = useApp();
  const [restored] = useState(() =>
    restoreTimerState(readLocal<PersistedTimerState>(TIMER_KEY, TIMER_DEFAULT))
  );
  const [state, setState] = useState<PersistedTimerState>(restored.state);
  const finished = useRef(false);
  const [doneNote, setDoneNote] = useState(() =>
    restored.completedMode === "focus"
      ? "Focus complete — a short break is ready."
      : restored.completedMode === "break"
        ? "Break complete. Ready when you are."
        : ""
  );

  useEffect(() => {
    writeLocal(TIMER_KEY, state);
  }, [state]);

  useEffect(() => {
    if (restored.completedMode === "focus") {
      notify("Focus session completed while the panel was closed.", "success");
    } else if (restored.completedMode === "break") {
      notify("Break finished while the panel was closed.", "success");
    }
  }, [notify, restored.completedMode]);

  useEffect(() => {
    if (!state.running) return;
    const tick = () => {
      setState((current) => {
        if (!current.running) return current;
        const remaining = Math.max(
          0,
          Math.round((current.endsAt - Date.now()) / 1000)
        );
        if (remaining <= 0 && !finished.current) {
          finished.current = true;
          const completedFocus = current.mode === "focus";
          playChime();
          if (completedFocus) {
            notify("Focus session complete. Take five.", "success");
            setDoneNote("Focus complete — a short break is ready.");
          } else {
            notify("Break finished. Ready for another focus block?", "success");
            setDoneNote("Break complete. Ready when you are.");
          }
          finished.current = false;
          const nextDuration = completedFocus ? 5 * 60 : 25 * 60;
          return {
            ...current,
            mode: completedFocus ? "break" : "focus",
            duration: nextDuration,
            remaining: nextDuration,
            running: false,
            endsAt: 0,
            sessions: current.sessions + (completedFocus ? 1 : 0),
          };
        }
        return { ...current, remaining };
      });
    };
    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [notify, state.running]);

  const chooseMode = (mode: TimerMode) => {
    const duration = mode === "focus" ? 25 * 60 : 5 * 60;
    setDoneNote("");
    setState((current) => ({
      ...current,
      mode,
      duration,
      remaining: duration,
      running: false,
      endsAt: 0,
    }));
  };

  const setPreset = (minutes: number) => {
    finished.current = false;
    setDoneNote("");
    setState((current) => ({
      ...current,
      duration: minutes * 60,
      remaining: minutes * 60,
      running: false,
      endsAt: 0,
    }));
  };

  const toggle = () => {
    setDoneNote("");
    setState((current) => {
      if (current.running) {
        return {
          ...current,
          running: false,
          remaining: Math.max(
            0,
            Math.round((current.endsAt - Date.now()) / 1000)
          ),
          endsAt: 0,
        };
      }
      const remaining = current.remaining <= 0 ? current.duration : current.remaining;
      return {
        ...current,
        running: true,
        endsAt: Date.now() + remaining * 1000,
        remaining,
      };
    });
  };

  const reset = () => {
    finished.current = false;
    setDoneNote("");
    setState((current) => ({
      ...current,
      remaining: current.duration,
      running: false,
      endsAt: 0,
    }));
  };

  const progress =
    state.duration > 0
      ? Math.min(1, Math.max(0, 1 - state.remaining / state.duration))
      : 0;
  const circumference = 2 * Math.PI * 72;
  const minutes = Math.floor(state.remaining / 60);
  const seconds = state.remaining % 60;
  const presets = state.mode === "focus" ? [25, 50] : [5, 10];

  return (
    <div className="timer-wrap">
      <div className="segmented" style={{ width: "100%" }}>
        <button
          type="button"
          style={{ flex: 1, justifyContent: "center" }}
          data-active={state.mode === "focus"}
          onClick={() => chooseMode("focus")}
        >
          Focus
        </button>
        <button
          type="button"
          style={{ flex: 1, justifyContent: "center" }}
          data-active={state.mode === "break"}
          onClick={() => chooseMode("break")}
        >
          Break
        </button>
      </div>
      <div className="timer-ring">
        <svg width="166" height="166" viewBox="0 0 166 166" aria-hidden="true">
          <circle
            cx="83"
            cy="83"
            r="72"
            fill="none"
            stroke="var(--stroke)"
            strokeWidth="4"
          />
          <circle
            cx="83"
            cy="83"
            r="72"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            style={{ transition: "stroke-dashoffset 400ms linear" }}
          />
        </svg>
        <div className="timer-ring__inner">
          <span className="timer-display">
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </span>
          <span className="timer-mode">
            {state.mode === "focus" ? "Deep focus" : "Short break"}
          </span>
        </div>
      </div>
      <div className="timer-actions">
        <button
          type="button"
          className="btn btn--sm btn--icon"
          onClick={reset}
          aria-label="Reset timer"
          title="Reset timer"
        >
          <RotateCcw size={12} />
        </button>
        <button type="button" className="btn btn--primary" onClick={toggle}>
          {state.running ? <Pause size={13} /> : <Play size={13} />}
          {state.running ? "Pause" : "Start"}
        </button>
        <div className="timer-durations">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              className="chip"
              style={{ height: 32, padding: "0 8px", fontSize: 10 }}
              data-active={state.duration === preset * 60}
              onClick={() => setPreset(preset)}
            >
              {preset}m
            </button>
          ))}
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 9.5, color: "var(--faint)" }}>
        {state.sessions} focus {state.sessions === 1 ? "session" : "sessions"} today
      </p>
      {doneNote ? (
        <p
          style={{
            margin: 0,
            fontSize: 10,
            color: "var(--accent)",
            display: "flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <Check size={11} /> {doneNote}
        </p>
      ) : null}
      <p style={{ margin: 0, fontSize: 9, color: "var(--faint)", textAlign: "center" }}>
        The timer tracks its end time while this panel is closed. Completion is handled when you reopen it.
      </p>
    </div>
  );
}
