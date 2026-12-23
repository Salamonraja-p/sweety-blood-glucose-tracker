import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "../api/client";
import { Icon } from "../components/ReferenceUI";
import { formatDate, slots, today, validateReading } from "../utils/readings";

const emptyFilters = { from: "", to: "", slot: "" };
const slotName = (value) =>
  slots.find((slot) => slot.value === value)?.label || value;
export default function HistoryPage({ onRefresh }) {
  const [draft, setDraft] = useState(emptyFilters);
  const [query, setQuery] = useState({ page: 1, limit: 8 });
  const [version, setVersion] = useState(0);
  const [view, setView] = useState("cards");
  const [result, setResult] = useState({
    key: "",
    readings: [],
    pagination: null,
    error: "",
  });
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [active, setActive] = useState(null);
  const [action, setAction] = useState("edit");
  const [saving, setSaving] = useState(false);
  const dialog = useRef(null);
  const key = JSON.stringify([query, version]);
  const loading = result.key !== key;
  useEffect(() => {
    const controller = new AbortController();
    const [params] = JSON.parse(key);
    api
      .get("/readings", { params, signal: controller.signal })
      .then(({ data }) => setResult({ key, ...data, error: "" }))
      .catch((err) => {
        if (err.code !== "ERR_CANCELED")
          setResult({
            key,
            readings: [],
            pagination: null,
            error: errorMessage(err),
          });
      });
    return () => controller.abort();
  }, [key]);
  function apply(event) {
    event.preventDefault();
    setError("");
    if (draft.from && draft.to && draft.from > draft.to)
      return setError("Start date must be on or before end date.");
    setQuery({
      page: 1,
      limit: query.limit,
      ...Object.fromEntries(Object.entries(draft).filter(([, value]) => value)),
    });
  }
  function open(row, mode) {
    setActive({ ...row, readingDate: row.readingDate.slice(0, 10) });
    setAction(mode);
    setError("");
    setModalOpen(true);
    dialog.current.showModal();
  }
  async function save(event) {
    event.preventDefault();
    if (action === "edit") {
      const message = validateReading(active.value, active.readingDate);
      if (message) return setError(message);
    }
    setSaving(true);
    setError("");
    try {
      if (action === "delete") await api.delete(`/readings/${active.id}`);
      else
        await api.put(`/readings/${active.id}`, {
          readingDate: active.readingDate,
          slot: active.slot,
          value: Number(active.value),
        });
      dialog.current.close();
      setNotice(action === "delete" ? "Reading deleted." : "Reading updated.");
      if (action === "delete" && result.readings.length === 1 && query.page > 1)
        setQuery({ ...query, page: query.page - 1 });
      else setVersion((value) => value + 1);
      onRefresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }
  const buttons = (row) => (
    <div className="history-actions">
      <button
        className="icon-button"
        aria-label={`Edit ${slotName(row.slot)} on ${formatDate(row.readingDate)}`}
        onClick={() => open(row, "edit")}
      >
        <Icon name="edit" />
      </button>
      <button
        className="icon-button"
        aria-label={`Delete ${slotName(row.slot)} on ${formatDate(row.readingDate)}`}
        onClick={() => open(row, "delete")}
      >
        <Icon name="delete" />
      </button>
    </div>
  );
  return (
    <>
      <section className="page-bar">
        <div>
          <h1>Reading history</h1>
          <p>Review and manage your personal glucose readings.</p>
        </div>
        <div className="tabs view-tabs" role="group" aria-label="Reading view">
          <button
            aria-pressed={view === "cards"}
            onClick={() => setView("cards")}
          >
            <Icon name="grid_view" />
            Cards
          </button>
          <button
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
          >
            <Icon name="table_rows" />
            Table
          </button>
        </div>
      </section>
      <form className="panel history-filters" onSubmit={apply}>
        <label>
          From date
          <input
            type="date"
            max={today()}
            value={draft.from}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })}
          />
        </label>
        <label>
          To date
          <input
            type="date"
            max={today()}
            value={draft.to}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
          />
        </label>
        <label>
          Time slot
          <select
            value={draft.slot}
            aria-label="Time slot"
            onChange={(e) => setDraft({ ...draft, slot: e.target.value })}
          >
            <option value="">All slots</option>
            {slots.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
        </label>
        <button className="primary">Apply filters</button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setDraft(emptyFilters);
            setQuery({ page: 1, limit: query.limit });
            setError("");
          }}
        >
          Clear
        </button>
      </form>
      {error && !modalOpen && (
        <p className="feedback error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="feedback success-feedback" role="status">
          {notice}
        </p>
      )}
      {loading ? (
        <div className="panel loading" role="status">
          Loading readings…
        </div>
      ) : result.error ? (
        <div className="feedback error" role="alert">
          {result.error}
        </div>
      ) : !result.readings.length ? (
        <div className="panel empty-report">
          <Icon name="monitoring" />
          <h2>No readings found</h2>
          <p>Try another date range or log a reading from Daily Log.</p>
        </div>
      ) : view === "cards" ? (
        <div className="history-grid">
          {result.readings.map((row) => (
            <article className="panel history-card" key={row.id}>
              <header>
                <span className="badge neutral">{slotName(row.slot)}</span>
                {buttons(row)}
              </header>
              <strong className="history-value">
                {row.value}
                <small>mg/dl</small>
              </strong>
              <p>{formatDate(row.readingDate)}</p>
              <small>
                Recorded {new Date(row.createdAt).toLocaleString("en-GB")}
              </small>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel table-panel">
          <table>
            <caption className="sr-only">Filtered glucose readings</caption>
            <thead>
              <tr>
                <th>Date</th>
                <th>Time slot</th>
                <th>Glucose (mg/dl)</th>
                <th>Recorded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.readings.map((row) => (
                <tr key={row.id}>
                  <td>{formatDate(row.readingDate)}</td>
                  <td>{slotName(row.slot)}</td>
                  <td className="numeric">{row.value}</td>
                  <td>{new Date(row.createdAt).toLocaleDateString("en-GB")}</td>
                  <td>{buttons(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className="pagination">
        <label>
          Per page
          <select
            value={query.limit}
            onChange={(e) =>
              setQuery({ ...query, limit: Number(e.target.value), page: 1 })
            }
          >
            {[8, 20, 50].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <span>
          {loading
            ? "Loading…"
            : `${result.pagination?.total ?? 0} readings · Page ${query.page} of ${Math.max(1, result.pagination?.pages ?? 1)}`}
        </span>
        <div>
          <button
            className="secondary"
            disabled={loading || query.page <= 1}
            onClick={() => setQuery({ ...query, page: query.page - 1 })}
          >
            Previous
          </button>
          <button
            className="secondary"
            disabled={loading || query.page >= (result.pagination?.pages || 1)}
            onClick={() => setQuery({ ...query, page: query.page + 1 })}
          >
            Next
          </button>
        </div>
      </footer>
      <dialog ref={dialog} className="confirm-dialog" onClose={() => { setModalOpen(false); setError(''); }}>
        <form onSubmit={save} noValidate>
          <h2>
            {action === "delete" ? "Delete this reading?" : "Edit reading"}
          </h2>
          {action === "delete" ? (
            <p>This removes only the selected reading.</p>
          ) : (
            active && (
              <div className="history-edit">
                <label>
                  Date
                  <input
                    type="date"
                    max={today()}
                    value={active.readingDate}
                    onChange={(e) =>
                      setActive({ ...active, readingDate: e.target.value })
                    }
                  />
                </label>
                <label>
                  Time slot
                  <select
                    value={active.slot}
                    onChange={(e) =>
                      setActive({ ...active, slot: e.target.value })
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
                    type="number"
                    value={active.value}
                    onChange={(e) =>
                      setActive({ ...active, value: e.target.value })
                    }
                  />
                </label>
              </div>
            )
          )}
          {error && (
            <p role="alert" className="feedback error">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button
              type="button"
              className="secondary"
              disabled={saving}
              onClick={() => dialog.current.close()}
            >
              Cancel
            </button>
            <button className="primary" disabled={saving}>
              {saving
                ? "Saving…"
                : action === "delete"
                  ? "Delete reading"
                  : "Update reading"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
