import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import bellSound from "./assets/bell.mp3";

// =====================================
// Constants
// =====================================

const MAX_DURATION = 24 * 60 * 60;
const MIN_DURATION = 1;

const COUNTDOWN_SECONDS = 3;

const PRESETS = [
  { label: "5 Min", seconds: 300 },
  { label: "10 Min", seconds: 600 },
  { label: "20 Min", seconds: 1200 },
  { label: "30 Min", seconds: 1800 },
  { label: "45 Min", seconds: 2700 },
  { label: "1 Hour", seconds: 3600 },
  { label: "2 Hours", seconds: 7200 },
];

const INTERVAL_OPTIONS = [
  { label: "Off", value: "off" },
  { label: "1 Minute", value: 60 },
  { label: "2 Minutes", value: 120 },
  { label: "5 Minutes", value: 300 },
  { label: "10 Minutes", value: 600 },
  { label: "15 Minutes", value: 900 },
  { label: "20 Minutes", value: 1200 },
  { label: "30 Minutes", value: 1800 },
  { label: "60 Minutes", value: 3600 },
  { label: "Custom", value: "custom" },
];

// =====================================
// Helper Functions
// =====================================

function clamp(value, min, max) {
  return Math.min(Math.max(Number(value) || 0, min), max);
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function secondsToTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours,
    minutes,
    seconds,
  };
}

function timeToSeconds(hours, minutes, seconds) {
  return (
    clamp(hours, 0, 24) * 3600 +
    clamp(minutes, 0, 59) * 60 +
    clamp(seconds, 0, 59)
  );
}

function formatTime(totalSeconds) {
  const { hours, minutes, seconds } =
    secondsToTime(totalSeconds);

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

// =====================================
// Component
// =====================================

export default function App() {

  // =====================================
  // Duration State
  // =====================================

  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(20);
  const [seconds, setSeconds] = useState(0);

  // =====================================
  // Timer State
  // =====================================

  const [duration, setDuration] = useState(1200);
  const [remainingTime, setRemainingTime] = useState(1200);

  const [countdown, setCountdown] = useState(null);

  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [sessionCompleted, setSessionCompleted] =
    useState(false);

  // =====================================
  // Interval Bell State
  // =====================================

  const [intervalMode, setIntervalMode] =
    useState("off");

  const [intervalHours, setIntervalHours] =
    useState(0);

  const [intervalMinutes, setIntervalMinutes] =
    useState(5);

  const [intervalSeconds, setIntervalSeconds] =
    useState(0);

  // =====================================
  // Audio
  // =====================================

  const bellRef = useRef(null);

  // =====================================
  // Timer Refs
  // =====================================

  const timerRef = useRef(null);
  const countdownRef = useRef(null);

  const endTimeRef = useRef(0);

  const pausedTimeRef = useRef(0);

  const lastIntervalBellRef = useRef(-1);

  // =====================================
  // Audio Engine
  // =====================================

  function playBell() {
    const bell = bellRef.current;

    if (!bell) return;

    bell.pause();
    bell.currentTime = 0;

    bell.play().catch(() => {});
  }

  // =====================================
  // Derived Values
  // =====================================

  const formattedTime = useMemo(() => {
    return formatTime(remainingTime);
  }, [remainingTime]);

  const customInterval = useMemo(() => {
    return timeToSeconds(
      intervalHours,
      intervalMinutes,
      intervalSeconds
    );
  }, [
    intervalHours,
    intervalMinutes,
    intervalSeconds,
  ]);

  const intervalDuration = useMemo(() => {
    if (intervalMode === "off") return 0;

    if (intervalMode === "custom") {
      return customInterval;
    }

    return Number(intervalMode);
  }, [
    intervalMode,
    customInterval,
  ]);

  const durationError = useMemo(() => {

    if (duration < MIN_DURATION) {
      return "Duration must be at least one second.";
    }

    if (duration > MAX_DURATION) {
      return "Maximum duration is 24 hours.";
    }

    return "";

  }, [duration]);

  const intervalError = useMemo(() => {

    if (intervalMode !== "custom") return "";

    if (customInterval <= 0) {
      return "Interval must be greater than zero.";
    }

    if (customInterval >= duration) {
      return "Interval must be shorter than meditation duration.";
    }

    return "";

  }, [
    customInterval,
    duration,
    intervalMode,
  ]);

  const canStart = useMemo(() => {

    return (
      !durationError &&
      !intervalError &&
      !isRunning &&
      duration >= MIN_DURATION
    );

  }, [
    duration,
    durationError,
    intervalError,
    isRunning,
  ]);

  // =====================================
  // Effects
  // =====================================

  useEffect(() => {

    const audio = new Audio(bellSound);

    audio.preload = "auto";
    audio.volume = 1;

    audio.load();

    bellRef.current = audio;

    return () => {

      audio.pause();
      audio.src = "";

    };

  }, []);

  useEffect(() => {

    if (isRunning) return;

    const total = clamp(
      timeToSeconds(hours, minutes, seconds),
      MIN_DURATION,
      MAX_DURATION
    );

    setDuration(total);
    setRemainingTime(total);

  }, [
    hours,
    minutes,
    seconds,
    isRunning,
  ]);

  useEffect(() => {

    return () => {

      clearInterval(timerRef.current);
      clearInterval(countdownRef.current);

    };

  }, []);
    useEffect(() => {
    if (!isRunning) return;

    clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      const now = Date.now();

      const secondsLeft = Math.max(
        0,
        Math.ceil((endTimeRef.current - now) / 1000)
      );

      setRemainingTime(secondsLeft);

      // =====================================
      // Interval Bell
      // =====================================

      if (intervalDuration > 0 && secondsLeft > 0) {
        const elapsed = duration - secondsLeft;

        if (
          elapsed > 0 &&
          elapsed % intervalDuration === 0 &&
          elapsed !== lastIntervalBellRef.current
        ) {
          lastIntervalBellRef.current = elapsed;
          playBell();
        }
      }

      // =====================================
      // Session Complete
      // =====================================

      if (secondsLeft <= 0) {
        clearInterval(timerRef.current);

        playBell();

        setRemainingTime(0);
        setIsRunning(false);
        setIsPaused(false);
        setSessionCompleted(true);
      }
    }, 250);

    return () => clearInterval(timerRef.current);
  }, [
    isRunning,
    duration,
    intervalDuration,
  ]);

  // =====================================
  // Event Handlers
  // =====================================

  function applyPreset(totalSeconds) {
    if (isRunning) return;

    const time = secondsToTime(totalSeconds);

    setHours(time.hours);
    setMinutes(time.minutes);
    setSeconds(time.seconds);

    setDuration(totalSeconds);
    setRemainingTime(totalSeconds);

    setSessionCompleted(false);
  }

  function updateDuration(field, value) {
    if (isRunning) return;

    const number = Number(value);

    switch (field) {
      case "hours":
        setHours(clamp(number, 0, 24));
        break;

      case "minutes":
        setMinutes(clamp(number, 0, 59));
        break;

      case "seconds":
        setSeconds(clamp(number, 0, 59));
        break;

      default:
        break;
    }
  }

  function updateInterval(field, value) {
    const number = Number(value);

    switch (field) {
      case "hours":
        setIntervalHours(clamp(number, 0, 24));
        break;

      case "minutes":
        setIntervalMinutes(clamp(number, 0, 59));
        break;

      case "seconds":
        setIntervalSeconds(clamp(number, 0, 59));
        break;

      default:
        break;
    }
  }

  function beginSession() {
    lastIntervalBellRef.current = -1;

    playBell();

    endTimeRef.current =
      Date.now() + duration * 1000;

    setRemainingTime(duration);
    setIsRunning(true);
    setIsPaused(false);
  }

  function startCountdown() {
    if (!canStart) return;

    setSessionCompleted(false);
    setCountdown(COUNTDOWN_SECONDS);

    let count = COUNTDOWN_SECONDS;

    clearInterval(countdownRef.current);

    countdownRef.current = setInterval(() => {
      count--;

      if (count > 0) {
        setCountdown(count);
        return;
      }

      clearInterval(countdownRef.current);

      setCountdown(null);

      beginSession();
    }, 1000);
  }

  function pauseTimer() {
    clearInterval(timerRef.current);

    pausedTimeRef.current = remainingTime;

    setIsRunning(false);
    setIsPaused(true);
  }

  function resumeTimer() {
    endTimeRef.current =
      Date.now() + pausedTimeRef.current * 1000;

    setIsRunning(true);
    setIsPaused(false);
  }

  function resetTimer() {
    clearInterval(timerRef.current);
    clearInterval(countdownRef.current);

    lastIntervalBellRef.current = -1;

    setCountdown(null);

    setRemainingTime(duration);

    setIsRunning(false);
    setIsPaused(false);
    setSessionCompleted(false);
  }

  // =====================================
  // JSX
  // =====================================

  return (
    <main className="app">
      <div className="container">

        <header className="hero">
          <h1>ZenTimer</h1>

          <p>
            One Timer. Endless Uses.
          </p>

          <p>
            A minimal timer designed for meditation, deep work, study, and everyday moments.
          </p>
        </header>

        <section
          className="timer-display"
          aria-live="polite"
        >
          {countdown !== null ? (
            <div className="countdown">
              {countdown}
            </div>
          ) : (
            <div className="time">
              {formattedTime}
            </div>
          )}
        </section>

        <section className="preset-grid">
          {PRESETS.map((preset) => (
            <button
              key={preset.seconds}
              className="preset-button"
              onClick={() =>
                applyPreset(preset.seconds)
              }
              disabled={isRunning}
            >
              {preset.label}
            </button>
          ))}
        </section>
                <section className="card">
          <h2>Custom Duration</h2>

          <div className="input-grid">
            <label>
              <span>Hours</span>
              <input
                type="number"
                min="0"
                max="24"
                value={hours}
                onChange={(e) =>
                  updateDuration("hours", e.target.value)
                }
                disabled={isRunning}
              />
            </label>

            <label>
              <span>Minutes</span>
              <input
                type="number"
                min="0"
                max="59"
                value={minutes}
                onChange={(e) =>
                  updateDuration("minutes", e.target.value)
                }
                disabled={isRunning}
              />
            </label>

            <label>
              <span>Seconds</span>
              <input
                type="number"
                min="0"
                max="59"
                value={seconds}
                onChange={(e) =>
                  updateDuration("seconds", e.target.value)
                }
                disabled={isRunning}
              />
            </label>
          </div>

          {durationError && (
            <p className="error">
              {durationError}
            </p>
          )}
        </section>

        <section className="card">
          <h2>Interval Bell</h2>

          <label className="select-group">
            <span>Interval</span>

            <select
              value={intervalMode}
              onChange={(e) =>
                setIntervalMode(e.target.value)
              }
            >
              {INTERVAL_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {intervalMode === "custom" && (
            <div className="input-grid">

              <label>
                <span>Hours</span>

                <input
                  type="number"
                  min="0"
                  max="24"
                  value={intervalHours}
                  onChange={(e) =>
                    updateInterval(
                      "hours",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                <span>Minutes</span>

                <input
                  type="number"
                  min="0"
                  max="59"
                  value={intervalMinutes}
                  onChange={(e) =>
                    updateInterval(
                      "minutes",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                <span>Seconds</span>

                <input
                  type="number"
                  min="0"
                  max="59"
                  value={intervalSeconds}
                  onChange={(e) =>
                    updateInterval(
                      "seconds",
                      e.target.value
                    )
                  }
                />
              </label>

            </div>
          )}

          {intervalError && (
            <p className="error">
              {intervalError}
            </p>
          )}
        </section>

        <section
          className="controls"
          aria-label="Timer Controls"
        >
          {!isRunning && !isPaused && countdown === null && (
            <button
              className="primary-button"
              onClick={startCountdown}
              disabled={!canStart}
            >
              Start
            </button>
          )}

          {isRunning && (
            <button
              className="secondary-button"
              onClick={pauseTimer}
            >
              Pause
            </button>
          )}

          {isPaused && (
            <>
              <button
                className="primary-button"
                onClick={resumeTimer}
              >
                Resume
              </button>

              <button
                className="secondary-button"
                onClick={resetTimer}
              >
                Reset
              </button>
            </>
          )}

          {!isRunning && !isPaused && (
            <button
              className="secondary-button"
              onClick={resetTimer}
            >
              Reset
            </button>
          )}
        </section>
          {sessionCompleted && (
          <section
            className="success-card"
            role="status"
            aria-live="polite"
          >
            <h2>Session Complete</h2>

            <p>
              Your meditation session has ended.
            </p>
          </section>
        )}

        <footer className="footer">
          <p>ZenTimer</p>
        </footer>

      </div>
    </main>
  );
}