import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { api, errorMessage } from "./api/client";
import {
  Brand,
  Breakdown,
  Icon,
  Metrics,
  Tabs,
} from "./components/ReferenceUI";
import AuthPage from "./features/AuthPage";
import HistoryPage from "./features/HistoryPage";
import { exportReport } from "./utils/exportReport";
import { formatDate, slots, today, validateReading } from "./utils/readings";
import "./App.css";

const TrendChart = lazy(() => import("./components/TrendChart"));
const blankReading = (date) => ({
  readingDate: date,
  slot: "MORNING",
  value: "",
});
function useReport(type, date, refresh) {
  const key = `${type}:${date}:${refresh}`;
  const [state, setState] = useState({
    key: null,
    data: null,
    loading: true,
    error: "",
  });
  useEffect(() => {
    const controller = new AbortController();
    api
      .get(`/reports/${type}`, { params: { date }, signal: controller.signal })
      .then(({ data }) => setState({ key, data, loading: false, error: "" }))
      .catch((error) => {
        if (error.code !== "ERR_CANCELED")
          setState({
            key,
            data: null,
            loading: false,
            error: errorMessage(error),
          });
      });
    return () => controller.abort();
  }, [type, date, key]);
  return state.key === key ? state : { data: null, loading: true, error: "" };
}
function Chart(props) {
  return (
    <Suspense
      fallback={
        <div className="panel loading" role="status">
          Loading trend…
        </div>
      }
    >
      <TrendChart {...props} />
    </Suspense>
  );
}
function PeriodCaption({ report, date, type }) {
  if (type === "daily") return <>Selected date: {formatDate(date)}</>;
  if (!report)
    return <>{type === "month-to-date" ? "Month-to-date" : "Previous month"}</>;
  const end = new Date(report.to);
  end.setUTCDate(end.getUTCDate() - 1);
  return (
    <>
      {type === "month-to-date" ? "Month-to-date" : "Monthly"}:{" "}
      {formatDate(report.from)} – {formatDate(end.toISOString())}
    </>
  );
}
function DatePicker({ date, onChange, arrows = false }) {
  function move(offset) {
    const next = new Date(`${date}T12:00:00`);
    next.setDate(next.getDate() + offset);
    onChange(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`,
    );
  }
  return (
    <div className="date-picker">
      {arrows && (
        <button
          className="icon-button"
          aria-label="Previous day"
          onClick={() => move(-1)}
        >
          <Icon name="chevron_left" />
        </button>
      )}
      <input
        type="date"
        aria-label="Selected date"
        value={date}
        max={today()}
        onChange={(event) => {
          if (event.target.value && event.target.value <= today())
            onChange(event.target.value);
        }}
      />
      {arrows && (
        <button
          className="icon-button"
          aria-label="Next day"
          disabled={date >= today()}
          onClick={() => move(1)}
        >
          <Icon name="chevron_right" />
        </button>
      )}
    </div>
  );
}
function DailyPage({ date, setDate, refresh, onRefresh }) {
  const daily = useReport("daily", date, refresh);
  const monthly = useReport("month-to-date", date, refresh);
  const [type, setType] = useState("daily");
  const summary = useReport(type, date, refresh);
  const [form, setForm] = useState(blankReading(date));
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const dialog = useRef(null);
  function select(slot, reading) {
    setEditing(reading?.id || null);
    setForm({ readingDate: date, slot, value: reading?.value ?? "" });
    setError("");
    document.getElementById("form-value")?.focus();
  }
  async function save(event) {
    event.preventDefault();
    const validation = validateReading(form.value, form.readingDate);
    if (validation) return setError(validation);
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.request({
        url: editing ? `/readings/${editing}` : "/readings",
        method: editing ? "PUT" : "POST",
        data: { ...form, value: Number(form.value) },
      });
      setForm(blankReading(date));
      setEditing(null);
      setNotice("Reading saved successfully.");
      onRefresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }
  async function deleteReading() {
    setSaving(true);
    try {
      await api.delete(`/readings/${deleting.id}`);
      if (editing === deleting.id) {
        setEditing(null);
        setForm(blankReading(date));
      }
      dialog.current.close();
      setDeleting(null);
      setNotice("Reading deleted.");
      onRefresh();
    } catch (err) {
      setError(errorMessage(err));
      dialog.current.close();
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <section className="page-bar">
        <div>
          <h1>Daily glucose log</h1>
          <p>{formatDate(date, { weekday: "long" })}</p>
        </div>
        <div className="date-actions">
          <DatePicker date={date} onChange={setDate} arrows />
          <span className="badge">
            <Icon name="check_circle" />
            {daily.data?.total ?? 0} of 4 slots logged
          </span>
        </div>
      </section>
      {daily.error && (
        <div className="feedback error" role="alert">
          {daily.error}
        </div>
      )}
      <div className="workspace">
        <section className="left-column">
          <article className="panel">
            <header>
              <div>
                <h2>Today's 4 readings</h2>
                <p>One reading per meal slot, up to 4 per day.</p>
              </div>
              <span className="badge neutral">mg/dl</span>
            </header>
            <div className="slot-list" aria-busy={daily.loading}>
              {slots.map((slot) => {
                const reading = daily.data?.readings.find(
                  (row) => row.slot === slot.value,
                );
                return (
                  <article
                    key={slot.value}
                    className={`slot-row ${!reading ? "unlogged" : ""}`}
                  >
                    <div className="slot-identity">
                      <span className="slot-icon">
                        <Icon name={slot.icon} />
                      </span>
                      <div>
                        <h3>{slot.label}</h3>
                        <span className={reading ? "logged-label" : "muted"}>
                          {daily.loading
                            ? "Loading…"
                            : reading
                              ? "Logged"
                              : "Not logged yet"}
                        </span>
                      </div>
                    </div>
                    {reading ? (
                      <div className="slot-value">
                        <p>
                          {reading.value} <small>mg/dl</small>
                        </p>
                        <div>
                          <button
                            className="icon-button"
                            aria-label={`Edit ${slot.label} reading`}
                            onClick={() => select(slot.value, reading)}
                          >
                            <Icon name="edit" />
                          </button>
                          <button
                            className="icon-button"
                            aria-label={`Delete ${slot.label} reading`}
                            onClick={() => {
                              setDeleting(reading);
                              dialog.current.showModal();
                            }}
                          >
                            <Icon name="delete" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        className="text-button"
                        disabled={daily.loading}
                        onClick={() => select(slot.value)}
                      >
                        + Log reading
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </article>
          <article className="panel">
            <header>
              <div>
                <h2>{editing ? "Edit reading" : "Add reading"}</h2>
                <p>Enter a whole number between 40 and 600 mg/dl.</p>
              </div>
              {editing && (
                <button
                  className="text-button"
                  onClick={() => {
                    setEditing(null);
                    setForm(blankReading(date));
                  }}
                >
                  Cancel edit
                </button>
              )}
            </header>
            <form className="reading-form" noValidate onSubmit={save}>
              <label>
                Date
                <input
                  type="date"
                  max={today()}
                  value={form.readingDate}
                  onChange={(event) =>
                    setForm({ ...form, readingDate: event.target.value })
                  }
                />
              </label>
              <label>
                Time slot
                <select
                  value={form.slot}
                  onChange={(event) =>
                    setForm({ ...form, slot: event.target.value })
                  }
                >
                  {slots.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Glucose (mg/dl)
                <input
                  id="form-value"
                  type="number"
                  inputMode="numeric"
                  placeholder="e.g. 118"
                  value={form.value}
                  onChange={(event) =>
                    setForm({ ...form, value: event.target.value })
                  }
                />
              </label>
              {error && (
                <div className="feedback error full" role="alert">
                  <Icon name="error" />
                  {error}
                </div>
              )}
              {notice && (
                <div className="feedback success-feedback full" role="status">
                  {notice}
                </div>
              )}
              <div className="form-actions">
                <button className="primary" disabled={saving}>
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Update reading"
                      : "Save reading"}
                </button>
              </div>
            </form>
          </article>
        </section>
        <aside className="right-column">
          <article className="panel">
            <header>
              <h2>Reports summary</h2>
              <NavLink className="text-button" to="/reports">
                Full report
              </NavLink>
            </header>
            <Tabs value={type} onChange={setType} />
            <p className="range-caption">
              <PeriodCaption report={summary.data} date={date} type={type} />
            </p>
            {summary.loading ? (
              <div role="status" className="loading">
                Loading summary…
              </div>
            ) : summary.error ? (
              <p role="alert" className="error feedback">
                {summary.error}
              </p>
            ) : (
              <Metrics report={summary.data} />
            )}
          </article>
          <Chart
            readings={monthly.data?.readings}
            compact
            title={`${new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { month: "long" })} trend`}
            subtitle="Daily average for the selected month"
          />
        </aside>
      </div>
      <dialog
        ref={dialog}
        className="confirm-dialog"
        onCancel={() => setDeleting(null)}
      >
        <h2>Delete this reading?</h2>
        <p>This removes the selected reading from your log.</p>
        <div className="dialog-actions">
          <button className="secondary" onClick={() => dialog.current.close()}>
            Keep reading
          </button>
          <button className="primary" disabled={saving} onClick={deleteReading}>
            Delete reading
          </button>
        </div>
      </dialog>
    </>
  );
}
function ReportsPage({ date, setDate, refresh }) {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [type, setType] = useState("month-to-date");
  const report = useReport(type, date, refresh);
  const daily = useReport("daily", date, refresh);
  return (
    <>
      <section className="page-bar">
        <div>
          <h1>Glucose reports</h1>
          <p>
            <PeriodCaption report={report.data} date={date} type={type} />
          </p>
        </div>
        <div className="date-actions">
          <Tabs value={type} onChange={setType} label="Report period" />
          <DatePicker date={date} onChange={setDate} />
          <button
            className="secondary"
            disabled={!report.data || exporting || report.loading}
            onClick={async () => {
              setExporting(true);
              setExportError("");
              try {
                await exportReport(report.data, type);
              } catch {
                setExportError(
                  "Unable to export this report. Please try again.",
                );
              } finally {
                setExporting(false);
              }
            }}
          >
            <Icon name="download" />
            {exporting ? "Exporting…" : "Export Excel"}
          </button>
        </div>
      </section>
      {exportError && (
        <p role="alert" className="feedback error">
          {exportError}
        </p>
      )}
      {report.loading ? (
        <div className="panel loading" role="status">
          Loading your report…
        </div>
      ) : report.error ? (
        <div className="feedback error" role="alert">
          {report.error}
        </div>
      ) : (
        <>
          <Metrics report={report.data} large />
          {report.data?.total ? (
            <div className="workspace">
              <Chart readings={report.data.readings} />
              <Breakdown readings={daily.data?.readings} date={date} />
            </div>
          ) : (
            <section className="panel empty-report">
              <span className="empty-icon">
                <Icon name="monitoring" />
              </span>
              <h2>No readings for this date range</h2>
              <p>
                No readings found for this period. Start tracking your glucose
                to see your reports.
              </p>
              <NavLink className="primary" to="/dashboard">
                Log a reading
              </NavLink>
            </section>
          )}
        </>
      )}
    </>
  );
}
function Workspace({ user, onLogout }) {
  const [date, setDate] = useState(today());
  const [refresh, setRefresh] = useState(0);
  const location = useLocation();
  useEffect(() => {
    document.title = `${location.pathname === "/reports" ? "Glucose reports" : "Daily glucose log"} | Sweety`;
  }, [location.pathname]);
  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="application">
      <header className="app-header">
        <div className="header-inner">
          <div className="header-left">
            <Brand />
            <nav aria-label="Primary navigation">
              <NavLink to="/dashboard">Daily Log</NavLink>
              <NavLink to="/reports">Reports</NavLink>
              <NavLink to="/readings">History</NavLink>
            </nav>
          </div>
          <div className="header-right">
            <span className="user-pill">
              <span>{initials}</span>
              <strong>{user.name}</strong>
            </span>
            <button className="secondary" onClick={onLogout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="page-container">
        <Routes>
          <Route
            path="/readings"
            element={
              <HistoryPage onRefresh={() => setRefresh((value) => value + 1)} />
            }
          />
          <Route
            path="/dashboard"
            element={
              <DailyPage
                key={date}
                date={date}
                setDate={setDate}
                refresh={refresh}
                onRefresh={() => setRefresh((value) => value + 1)}
              />
            }
          />
          <Route
            path="/reports"
            element={
              <ReportsPage date={date} setDate={setDate} refresh={refresh} />
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}
export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(
    Boolean(localStorage.getItem("sweety_token")),
  );
  const [sessionError, setSessionError] = useState("");
  function logout() {
    localStorage.removeItem("sweety_token");
    setUser(null);
  }
  useEffect(() => {
    const id = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (
          error.response?.status === 401 &&
          !error.config.url.startsWith("/auth/login")
        )
          logout();
        return Promise.reject(error);
      },
    );
    if (localStorage.getItem("sweety_token"))
      api
        .get("/auth/me")
        .then(({ data }) => setUser(data.user))
        .catch((error) => {
          if (error.response?.status !== 401)
            setSessionError(errorMessage(error));
        })
        .finally(() => setChecking(false));
    return () => api.interceptors.response.eject(id);
  }, []);
  if (checking)
    return (
      <div className="session-loading" role="status">
        <Brand />
        <p>Opening your glucose log…</p>
      </div>
    );
  if (sessionError)
    return (
      <div className="session-loading">
        <p role="alert">{sessionError}</p>
        <button className="primary" onClick={() => window.location.reload()}>
          Try again
        </button>
        <button
          className="secondary"
          onClick={() => {
            logout();
            setSessionError("");
          }}
        >
          Return to login
        </button>
      </div>
    );
  return (
    <BrowserRouter>
      {user ? (
        <Workspace user={user} onLogout={logout} />
      ) : (
        <AuthPage
          onLogin={(data) => {
            localStorage.setItem("sweety_token", data.token);
            setUser(data.user);
          }}
        />
      )}
    </BrowserRouter>
  );
}
