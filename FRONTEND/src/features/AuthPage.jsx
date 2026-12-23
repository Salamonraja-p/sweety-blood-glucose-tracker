import { useEffect, useState } from "react";
import { api, errorMessage } from "../api/client";
import { Brand, Icon } from "../components/ReferenceUI";
import { slots } from "../utils/readings";
import { countdown, retryDeadline } from "../utils/rateLimit";

const previewValues = [98, 136, 124, 118];

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState(
    () => Number(sessionStorage.getItem("sweety_auth_retry_until")) || 0,
  );
  const [clock, setClock] = useState(Date.now);
  const remaining = Math.max(0, Math.ceil((blockedUntil - clock) / 1000));
  useEffect(() => {
    if (!blockedUntil) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setClock(now);
      if (now >= blockedUntil) {
        setBlockedUntil(0);
        setError('');
        sessionStorage.removeItem("sweety_auth_retry_until");
        clearInterval(timer);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [blockedUntil]);
  function switchMode(next) {
    setMode(next);
    setError("");
    setCreated(false);
    setVisible(false);
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || remaining > 0) return;
    setError("");
    if (
      !form.email.trim() ||
      !form.password ||
      (mode === "register" && !form.name.trim())
    )
      return setError("Please complete all required fields.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return setError("Please enter a valid email address.");
    if (mode === "register" && form.password.length < 8)
      return setError("Password must contain at least 8 characters.");
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, {
        ...form,
        email: form.email.trim(),
      });
      if (mode === "register") {
        setCreated(true);
        setForm({ ...form, password: "" });
        setMode("login");
        setVisible(false);
      } else onLogin(data);
    } catch (err) {
      setError(errorMessage(err));
      if (err.response?.status === 429) {
        const deadline = retryDeadline(err);
        setClock(Date.now());
        setBlockedUntil(deadline);
        if (deadline)
          sessionStorage.setItem("sweety_auth_retry_until", String(deadline));
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <aside className="auth-story">
        <Brand subtitle />
        <div className="story-content">
          <h1>Calm, daily clarity for your glucose log.</h1>
          <p>
            Record up to four meal-time readings a day and review your daily,
            month-to-date, and monthly averages in one quiet place.
          </p>
          <div className="preview panel">
            <header>
              <strong>Four daily slots</strong>
              <span className="badge">Sample readings</span>
            </header>
            <div className="preview-grid">
              {slots.map((slot, index) => (
                <div key={slot.value}>
                  <span>{slot.label}</span>
                  <strong>
                    {previewValues[index]} <small>mg/dl</small>
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="privacy">
          <Icon name="lock" />
          Your readings are private and visible only to your account.
        </p>
      </aside>
      <main className="auth-main">
        <article className="auth-card panel">
          <>
            <div
              className="tabs auth-tabs"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
              >
                Log in
              </button>
              <button
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => switchMode("register")}
              >
                Sign up
              </button>
            </div>
            <form noValidate onSubmit={submit}>
              <div className="form-title">
                <h2>
                  {mode === "login" ? "Welcome back" : "Create your account"}
                </h2>
                <p>
                  {mode === "login"
                    ? "Log in to view your readings and monthly reports."
                    : "Start tracking your daily blood glucose readings."}
                </p>
              </div>
              {created && (
                <div className="feedback success-feedback" role="status">
                  <Icon name="check_circle" />
                  Account created successfully. Please log in.
                </div>
              )}
              {mode === "register" && (
                <label>
                  Full name
                  <input
                    autoComplete="name"
                    placeholder="Your full name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </label>
              )}
              <label>
                Email address
                <div className="input-wrap">
                  <Icon name="mail" />
                  <input
                    type="email"
                    aria-label="Email address"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                  />
                </div>
              </label>
              <label>
                Password
                <div className="input-wrap">
                  <Icon name="lock" />
                  <input
                    aria-label="Password"
                    type={visible ? "text" : "password"}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    placeholder={
                      mode === "login"
                        ? "Enter your password"
                        : "At least 8 characters"
                    }
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={visible ? "Hide password" : "Show password"}
                    onClick={() => setVisible(!visible)}
                  >
                    <Icon name={visible ? "visibility_off" : "visibility"} />
                  </button>
                </div>
                {mode === "register" && (
                  <small>Use at least 8 characters.</small>
                )}
              </label>
              {error && (
                <div role="alert" className="feedback error">
                  <Icon name="error" />
                  {error}
                </div>
              )}
              {remaining > 0 && (
                <p
                  className="feedback error"
                  role="timer"
                  aria-label="Time until you can try again"
                >
                  Try again in {countdown(remaining)}
                </p>
              )}
              <button
                className="primary auth-submit"
                disabled={busy || remaining > 0}
              >
                {remaining > 0
                  ? `Try again in ${countdown(remaining)}`
                  : busy
                    ? "Please wait…"
                    : mode === "login"
                      ? "Log in"
                      : "Create account"}
              </button>
            </form>
          </>
        </article>
      </main>
    </div>
  );
}
