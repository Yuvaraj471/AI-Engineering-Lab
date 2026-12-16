
import { Activity, Clock, Gauge } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

function PerformanceOverview({ metrics }) {
  const hasMetrics = metrics !== null && metrics !== undefined
  const average = Number(metrics?.average_response_time ?? 0)
  const maximum = Number(metrics?.max_response_time ?? 0)

  const formatTime = (value) => {
    if (!hasMetrics) return "--"
    return Number.isFinite(value) ? `${value.toFixed(2)}s` : "--"
  }

  const averageWidth =
    maximum > 0 ? Math.min((average / maximum) * 100, 100) : 0

  const latencyData = hasMetrics
    ? [
        { name: "AVG (s)", value: Number(average.toFixed(3)), color: "#FF6B00" },
        { name: "MAX (s)", value: Number(maximum.toFixed(3)), color: "#FFAA00" },
      ]
    : []

  const stats = [
    {
      label: "AVERAGE RESPONSE",
      value: formatTime(average),
      icon: Clock,
      description: "Mean API response time",
    },
    {
      label: "MAXIMUM RESPONSE",
      value: formatTime(maximum),
      icon: Gauge,
      description: "Highest recorded response time",
    },
    {
      label: "TOTAL REQUESTS",
      value: metrics?.total_requests ?? "--",
      icon: Activity,
      description: "Tracked requests in PostgreSQL",
    },
  ]

  return (
    <section className="arcade-panel rounded-xl border-arcade-accent/25 p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
            PERFORMANCE OVERVIEW
          </h2>
          <p className="mt-1.5 text-xs text-arcade-text-muted">
            API response-time telemetry from live metrics
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-arcade-accent/30 bg-arcade-bg">
          <Gauge size={18} className="text-arcade-accent" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.label}
              className="arcade-card arcade-card-interactive rounded-lg p-4"
            >
              <div className="flex items-center justify-between">
                <p className="font-mono text-[9px] tracking-widest text-arcade-text-muted">
                  {stat.label}
                </p>
                <Icon size={15} className="text-arcade-accent" />
              </div>

              <p className="mt-4 font-mono text-2xl font-bold text-arcade-text">
                {stat.value}
              </p>

              <p className="mt-1.5 text-[11px] text-arcade-text-muted">
                {stat.description}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-5 rounded-lg border border-arcade-border bg-arcade-bg/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-wider text-arcade-text-muted">
            LATENCY COMPARISON (SECONDS)
          </span>
          <span className="font-mono text-[10px] text-arcade-secondary">
            AVG / MAX: {hasMetrics ? `${averageWidth.toFixed(1)}%` : "--"}
          </span>
        </div>

        {hasMetrics ? (
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={latencyData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid stroke="#303030" strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: "#A3A3A3", fontSize: 10 }}
                  axisLine={{ stroke: "#303030" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={60}
                  tick={{ fill: "#FFF1D6", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255, 107, 0, 0.08)" }}
                  contentStyle={{
                    backgroundColor: "#151515",
                    border: "1px solid #FF6B00",
                    borderRadius: "8px",
                    color: "#FFF1D6",
                    fontSize: "12px",
                  }}
                  formatter={(val) => [`${val}s`, "Latency"]}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
                  {latencyData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-28 items-center justify-center border border-dashed border-arcade-border">
            <span className="font-mono text-[10px] text-arcade-text-muted">
              WAITING FOR LATENCY METRICS...
            </span>
          </div>
        )}

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-arcade-border">
          <div
            className="h-full bg-arcade-accent transition-all duration-500 motion-reduce:transition-none"
            style={{ width: `${averageWidth}%` }}
          />
        </div>
      </div>
    </section>
  )
}

export default PerformanceOverview
