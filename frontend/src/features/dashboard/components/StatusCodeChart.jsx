
import { PieChart as PieChartIcon } from "lucide-react"
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts"

const COLORS = ["#22C55E", "#FF6B00", "#EF4444", "#FFAA00"]

function StatusCodeChart({ metrics }) {
  const statusCodes = metrics?.status_codes ?? {}

  const data = Object.entries(statusCodes).map(([code, count]) => ({
    name: String(code),
    value: Number(count),
  }))

  const total = data.reduce((sum, item) => sum + item.value, 0)

  const getColor = (code) => {
    if (code.startsWith("2")) return COLORS[0]
    if (code.startsWith("3")) return COLORS[1]
    if (code.startsWith("4")) return COLORS[2]
    return COLORS[3]
  }

  return (
    <section className="arcade-panel flex flex-col rounded-xl border-arcade-accent/25 p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
            HTTP STATUS DISTRIBUTION
          </h2>
          <p className="mt-1.5 text-xs text-arcade-text-muted">
            Tracked response codes across AI requests
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-arcade-accent/30 bg-arcade-bg">
          <PieChartIcon size={18} className="text-arcade-accent" />
        </div>
      </div>

      {data.length > 0 ? (
        <div className="grid flex-1 grid-cols-1 items-center gap-6 md:grid-cols-2">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={4}
                  stroke="#0D0D0D"
                  strokeWidth={2}
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={getColor(entry.name)}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151515",
                    border: "1px solid #FF6B00",
                    borderRadius: "8px",
                    color: "#FFF1D6",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {data.map((item) => (
                <div
                  key={item.name}
                  className="arcade-card flex items-center justify-between rounded-lg p-3"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: getColor(item.name) }}
                    />
                    <span className="font-mono text-xs text-arcade-text-muted">
                      HTTP {item.name}
                    </span>
                  </div>

                  <span className="font-mono text-sm font-bold text-arcade-text">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-arcade-border bg-arcade-bg/70 px-3.5 py-2.5">
              <span className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
                TOTAL TRACKED RESPONSES
              </span>
              <span className="font-mono text-xs font-bold text-arcade-secondary">
                {total}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-arcade-accent/25 bg-arcade-bg/50">
          <p className="font-mono text-xs text-arcade-text">
            NO STATUS DATA
          </p>
          <p className="mt-2 text-xs text-arcade-text-muted">
            Waiting for tracked API requests.
          </p>
        </div>
      )}
    </section>
  )
}

export default StatusCodeChart
