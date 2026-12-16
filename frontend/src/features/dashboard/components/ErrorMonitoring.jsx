
import { AlertTriangle, CheckCircle, ShieldAlert } from "lucide-react"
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

function ErrorMonitoring({ metrics }) {
  const hasMetrics = metrics !== null && metrics !== undefined
  const total = Number(metrics?.total_requests ?? 0)
  const successful = Number(metrics?.successful_requests ?? 0)
  const failed = Number(metrics?.failed_requests ?? 0)
  const aiFailures = Number(metrics?.ai_service_failures ?? 0)
  const errorRate = Number(metrics?.error_rate_percentage ?? 0)

  const successRate =
    total > 0 ? (successful / total) * 100 : 0

  const outcomeData = hasMetrics
    ? [
        { name: "SUCCESS", value: successful, color: "#22C55E" },
        { name: "FAILED", value: failed, color: "#EF4444" },
        { name: "AI ERR", value: aiFailures, color: "#FFAA00" },
      ]
    : []

  const stats = [
    {
      label: "FAILED REQUESTS",
      value: metrics?.failed_requests ?? "--",
      icon: AlertTriangle,
      color: "text-red-400",
    },
    {
      label: "ERROR RATE",
      value: hasMetrics ? `${errorRate.toFixed(2)}%` : "--",
      icon: ShieldAlert,
      color: "text-arcade-accent",
    },
    {
      label: "AI SERVICE FAILURES",
      value: metrics?.ai_service_failures ?? "--",
      icon: AlertTriangle,
      color: "text-arcade-secondary",
    },
  ]

  return (
    <section className="arcade-panel rounded-xl border-arcade-accent/25 p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
            ERROR MONITORING
          </h2>
          <p className="mt-1.5 text-xs text-arcade-text-muted">
            API reliability and failure distribution
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-arcade-accent/30 bg-arcade-bg">
          <ShieldAlert size={18} className="text-arcade-accent" />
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
                <Icon size={15} className={stat.color} />
              </div>

              <p className={`mt-4 font-mono text-2xl font-bold ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-5 rounded-lg border border-arcade-border bg-arcade-bg/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-wider text-arcade-text-muted">
            OUTCOME BREAKDOWN
          </span>
          <span className="font-mono text-[10px] text-green-400">
            SUCCESS: {hasMetrics ? `${successRate.toFixed(2)}%` : "--"}
          </span>
        </div>

        {hasMetrics ? (
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={outcomeData}
                margin={{ top: 6, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke="#303030" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#FFF1D6", fontSize: 10 }}
                  axisLine={{ stroke: "#303030" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#A3A3A3", fontSize: 10 }}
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
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={32}>
                  {outcomeData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-28 items-center justify-center border border-dashed border-arcade-border">
            <span className="font-mono text-[10px] text-arcade-text-muted">
              WAITING FOR ERROR METRICS...
            </span>
          </div>
        )}

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-arcade-border">
          <div
            className="h-full bg-green-500 transition-all duration-500 motion-reduce:transition-none"
            style={{ width: `${Math.min(successRate, 100)}%` }}
          />
        </div>

        <div className="mt-3 flex items-center gap-2">
          <CheckCircle size={13} className="text-green-500" />
          <span className="text-[11px] text-arcade-text-muted">
            {total > 0
              ? `${successful} successful out of ${total} tracked requests`
              : "Waiting for tracked request activity"}
          </span>
        </div>
      </div>
    </section>
  )
}

export default ErrorMonitoring
