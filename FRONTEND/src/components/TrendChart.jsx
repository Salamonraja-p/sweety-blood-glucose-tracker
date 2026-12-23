import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function TrendChart({
  readings = [],
  title = "Glucose trend over time",
  subtitle = "Daily average in mg/dl.",
  compact = false,
}) {
  const groups = new Map();
  for (const row of readings) {
    const date = row.readingDate.slice(0, 10);
    const group = groups.get(date) || [];
    group.push(row.value);
    groups.set(date, group);
  }
  const data = [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, values]) => ({
      date,
      average: Number(
        (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1),
      ),
    }));
  return (
    <article className="panel chart-panel">
      <header>
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <span className="legend">
          <i />
          Avg mg/dl
        </span>
      </header>
      {data.length ? (
        <div
          className="chart"
          style={{ height: compact ? 210 : 280 }}
          role="img"
          aria-label="Daily average glucose trend"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 12, right: 12, bottom: 8, left: -18 }}
            >
              <CartesianGrid
                stroke="#D5C1D0"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tickFormatter={(date) =>
                  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })
                }
                minTickGap={30}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                domain={["auto", "auto"]}
              />
              <Tooltip
                labelFormatter={(date) =>
                  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB")
                }
              />
              <Line
                type="linear"
                dataKey="average"
                name="Average mg/dl"
                stroke="#006A63"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#006A63", strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "#66006E" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="chart-empty">
          Your daily averages will appear here once you log a reading.
        </div>
      )}
    </article>
  );
}
