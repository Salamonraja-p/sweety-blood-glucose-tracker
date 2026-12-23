import { slots, formatDate } from "../utils/readings";

export function Icon({ name, ...props }) {
  return (
    <span aria-hidden="true" className="material-symbols-outlined" {...props}>
      {name}
    </span>
  );
}
export function Brand({ subtitle = false }) {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Icon name="water_drop" />
      </span>
      <div>
        <strong>Sweety</strong>
        {subtitle && <small>Blood Glucose Tracker</small>}
      </div>
    </div>
  );
}
export function Tabs({ value, onChange, label = "Report range" }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {[
        ["daily", "Daily"],
        ["month-to-date", "Month-to-date"],
        ["previous-month", "Monthly"],
      ].map(([key, title]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
        >
          {title}
        </button>
      ))}
    </div>
  );
}
export function Metrics({ report, large = false }) {
  const items = [
    ["Highest reading", report?.highest, "Peak recorded value"],
    ["Lowest reading", report?.lowest, "Lowest recorded value"],
    [
      "Average",
      report?.average == null ? null : Number(report.average).toFixed(1),
      "Rounded to 1 decimal",
    ],
    ["Total readings", report?.total, "Across 4 daily slots"],
  ];
  return (
    <div className={large ? "metrics large" : "metrics"}>
      {items.map(([label, value, hint], index) => (
        <article
          className={`metric ${index === 2 ? "average" : ""}`}
          key={label}
        >
          <span>
            {large
              ? label
              : ["Highest", "Lowest", "Average", "Readings"][index]}
          </span>
          <p>
            {value ?? "—"}
            {index < 3 && <small>mg/dl</small>}
          </p>
          {large && <small>{hint}</small>}
        </article>
      ))}
    </div>
  );
}
export function Breakdown({ readings = [], date }) {
  return (
    <article className="panel">
      <header>
        <div>
          <h2>Daily readings ({formatDate(date)})</h2>
          <p>Each recorded reading listed by meal slot.</p>
        </div>
      </header>
      <div className="breakdown">
        {readings.length ? (
          slots.flatMap((slot) =>
            readings
              .filter((row) => row.slot === slot.value)
              .map((row) => (
                <div key={row.id}>
                  <span>{slot.label}</span>
                  <strong>{row.value} mg/dl</strong>
                </div>
              )),
          )
        ) : (
          <p className="empty-small">No readings logged for this date.</p>
        )}
      </div>
    </article>
  );
}
