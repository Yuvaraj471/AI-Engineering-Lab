import { useCallback, useEffect, useState } from "react"
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ChartNoAxesCombined,
  Clock,
  Filter,
  Gauge,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Terminal,
} from "lucide-react"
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

import { Button } from "../../components/ui/button"
import StatusCodeChart from "../dashboard/components/StatusCodeChart"
import { getAnalyticsMetrics, getRequestHistory } from "./analyticsService"

const HISTORY_PAGE_SIZE = 10

function getAnalyticsError(err, fallback) {
  const status = err.response?.status
  if (status === 401) {
    return "Your dashboard session has expired. Please log in again."
  }
  return err.response?.data?.detail || fallback
}

export default function Analytics() {
  const [metrics, setMetrics] = useState(null)
  const [metricsLoading, setMetricsLoading] = useState(true)
  const [metricsError, setMetricsError] = useState("")
  const [lastUpdated, setLastUpdated] = useState("--")

  const [historyData, setHistoryData] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState("")
  const [historySkip, setHistorySkip] = useState(0)
  const [difficultyFilter, setDifficultyFilter] = useState("")
  const [topicFilter, setTopicFilter] = useState("")

  const loadMetrics = useCallback(async () => {
    setMetricsLoading(true)
    setMetricsError("")

    try {
      const data = await getAnalyticsMetrics()
      setMetrics(data)
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (err) {
      setMetricsError(
        getAnalyticsError(err, "Unable to retrieve API metrics from backend."),
      )
    } finally {
      setMetricsLoading(false)
    }
  }, [])

  const loadHistory = useCallback(
    async ({ skip = 0, difficulty = "", topic = "" } = {}) => {
      setHistoryLoading(true)
      setHistoryError("")

      try {
        const data = await getRequestHistory({
          skip,
          limit: HISTORY_PAGE_SIZE,
          difficulty,
          topic,
        })
        setHistoryData(data)
        setHistorySkip(data.skip ?? skip)
      } catch (err) {
        setHistoryError(
          getAnalyticsError(err, "Unable to retrieve persisted request logs."),
        )
      } finally {
        setHistoryLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    let active = true

    const loadInitial = async () => {
      const [metricsRes, historyRes] = await Promise.allSettled([
        getAnalyticsMetrics(),
        getRequestHistory({ skip: 0, limit: HISTORY_PAGE_SIZE }),
      ])

      if (!active) return

      if (metricsRes.status === "fulfilled") {
        setMetrics(metricsRes.value)
        setLastUpdated(new Date().toLocaleTimeString())
      } else {
        setMetricsError(
          getAnalyticsError(
            metricsRes.reason,
            "Unable to retrieve API metrics from backend.",
          ),
        )
      }
      setMetricsLoading(false)

      if (historyRes.status === "fulfilled") {
        setHistoryData(historyRes.value)
        setHistorySkip(historyRes.value.skip ?? 0)
      } else {
        setHistoryError(
          getAnalyticsError(
            historyRes.reason,
            "Unable to retrieve persisted request logs.",
          ),
        )
      }
      setHistoryLoading(false)
    }

    loadInitial()

    return () => {
      active = false
    }
  }, [])

  const handleFilterSubmit = (event) => {
    event.preventDefault()
    loadHistory({
      skip: 0,
      difficulty: difficultyFilter,
      topic: topicFilter,
    })
  }

  const total = Number(metrics?.total_requests ?? 0)
  const successful = Number(metrics?.successful_requests ?? 0)
  const failed = Number(metrics?.failed_requests ?? 0)
  const aiFailures = Number(metrics?.ai_service_failures ?? 0)
  const avgLatency = Number(metrics?.average_response_time ?? 0)
  const maxLatency = Number(metrics?.max_response_time ?? 0)
  const errorRate = Number(metrics?.error_rate_percentage ?? 0)
  const successRate = total > 0 ? (successful / total) * 100 : 0

  const outcomeData = metrics
    ? [
        { name: "Total", value: total, color: "#FF6B00" },
        { name: "Successful", value: successful, color: "#22C55E" },
        { name: "Failed", value: failed, color: "#EF4444" },
        { name: "AI Failures", value: aiFailures, color: "#FFAA00" },
      ]
    : []

  const latencyData = metrics
    ? [
        { name: "Avg Latency", value: Number(avgLatency.toFixed(4)), color: "#FF6B00" },
        { name: "Max Latency", value: Number(maxLatency.toFixed(4)), color: "#FFAA00" },
      ]
    : []

  const kpiCards = [
    {
      label: "TOTAL REQUESTS",
      value: metrics ? total : "--",
      sub: "Persisted in AIRequestLog",
      icon: Activity,
      tone: "text-arcade-text",
    },
    {
      label: "SUCCESS RATE",
      value: metrics ? `${successRate.toFixed(2)}%` : "--",
      sub: metrics ? `${successful} successful` : "Waiting for metrics",
      icon: Gauge,
      tone: "text-green-400",
    },
    {
      label: "ERROR RATE",
      value: metrics ? `${errorRate.toFixed(2)}%` : "--",
      sub: metrics
        ? `${failed} failed (${aiFailures} AI errors)`
        : "Waiting for metrics",
      icon: ShieldAlert,
      tone: "text-red-400",
    },
    {
      label: "AVG / MAX LATENCY",
      value: metrics ? `${avgLatency.toFixed(2)}s` : "--",
      sub: metrics ? `Peak: ${maxLatency.toFixed(2)}s` : "Waiting for metrics",
      icon: Clock,
      tone: "text-arcade-secondary",
    },
  ]

  const records = historyData?.records || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-arcade-accent" />
            <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
              OBSERVABILITY // LIVE POSTGRESQL TELEMETRY
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ChartNoAxesCombined className="h-6 w-6 text-arcade-accent" />
            <h2 className="text-2xl font-black tracking-tight text-arcade-text-bright">
              Analytics
            </h2>
          </div>

          <p className="mt-1.5 text-sm text-arcade-text-muted">
            Monitor live API request volume, reliability rates, latency bounds,
            and recorded AI request history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[11px] text-arcade-text-muted">
            UPDATED: <strong className="text-arcade-secondary">{lastUpdated}</strong>
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              loadMetrics()
              loadHistory({
                skip: historySkip,
                difficulty: difficultyFilter,
                topic: topicFilter,
              })
            }}
            disabled={metricsLoading || historyLoading}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                metricsLoading || historyLoading
                  ? "animate-spin motion-reduce:animate-none"
                  : ""
              }`}
            />
            Refresh telemetry
          </Button>
        </div>
      </div>

      {metricsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{metricsError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={loadMetrics}
          >
            Retry
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      <section className="arcade-perspective grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="arcade-card arcade-card-interactive rounded-xl p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold tracking-widest text-arcade-text-muted">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-arcade-accent" />
              </div>

              <p className={`mt-4 font-mono text-3xl font-black ${card.tone}`}>
                {metricsLoading && !metrics ? "..." : card.value}
              </p>

              <p className="mt-2 text-xs text-arcade-text-muted">{card.sub}</p>
            </div>
          )
        })}
      </section>

      {/* Charts Grid */}
      {metricsLoading && !metrics ? (
        <div
          role="status"
          className="arcade-panel flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border-arcade-accent/25"
        >
          <Loader2 className="h-7 w-7 animate-spin text-arcade-accent motion-reduce:animate-none" />
          <p className="font-mono text-xs tracking-widest text-arcade-text-muted">
            LOADING ANALYTICS TELEMETRY...
          </p>
        </div>
      ) : metrics && total === 0 ? (
        <div className="arcade-panel flex min-h-[220px] flex-col items-center justify-center rounded-xl border-dashed border-arcade-accent/30 p-8 text-center">
          <AlertTriangle className="h-8 w-8 text-arcade-secondary" />
          <h3 className="mt-3 font-mono text-sm font-bold tracking-wider text-arcade-text-bright">
            NO TRACKED REQUESTS YET
          </h3>
          <p className="mt-2 max-w-md text-xs text-arcade-text-muted">
            The backend returned zero tracked AI requests in PostgreSQL. Send a
            prompt in AI Playground or via `/ai` to populate live charts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Request Volume & Outcome Chart */}
          <section className="arcade-panel rounded-xl border-arcade-accent/25 p-6">
            <div className="mb-5">
              <h3 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
                REQUEST VOLUME &amp; OUTCOMES
              </h3>
              <p className="mt-1 text-xs text-arcade-text-muted">
                Aggregate totals from <code className="font-mono">/metrics</code>
              </p>
            </div>

            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={outcomeData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#303030"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#FFF1D6", fontSize: 11 }}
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
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={38}>
                    {outcomeData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Latency Comparison Chart */}
          <section className="arcade-panel rounded-xl border-arcade-accent/25 p-6">
            <div className="mb-5">
              <h3 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
                RESPONSE LATENCY PROFILE (SECONDS)
              </h3>
              <p className="mt-1 text-xs text-arcade-text-muted">
                Mean vs maximum recorded API response times
              </p>
            </div>

            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={latencyData}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 12, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#303030"
                    strokeDasharray="3 3"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: "#A3A3A3", fontSize: 10 }}
                    axisLine={{ stroke: "#303030" }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={90}
                    tick={{ fill: "#FFF1D6", fontSize: 11 }}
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
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={28}>
                    {latencyData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Reused HTTP Status Distribution Component */}
      <StatusCodeChart metrics={metrics} />

      {/* Persisted Request History (/history) */}
      <section className="arcade-panel rounded-xl border-arcade-accent/25 p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-arcade-border pb-4">
          <div>
            <h3 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
              PERSISTED REQUEST HISTORY
            </h3>
            <p className="mt-1 text-xs text-arcade-text-muted">
              Paginated records from{" "}
              <code className="font-mono text-arcade-secondary">/history</code>{" "}
              (note: aggregate time-series trend buckets are not exposed by the
              API)
            </p>
          </div>

          <form
            onSubmit={handleFilterSubmit}
            className="flex flex-wrap items-center gap-2"
          >
            <select
              value={difficultyFilter}
              onChange={(event) => {
                const nextDiff = event.target.value
                setDifficultyFilter(nextDiff)
                loadHistory({
                  skip: 0,
                  difficulty: nextDiff,
                  topic: topicFilter,
                })
              }}
              aria-label="Filter by difficulty"
              className="rounded-lg border border-arcade-border bg-arcade-bg px-3 py-2 text-xs text-arcade-text outline-none focus:border-arcade-accent"
            >
              <option value="">All difficulties</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <input
              type="search"
              value={topicFilter}
              onChange={(event) => setTopicFilter(event.target.value)}
              placeholder="Filter topic..."
              aria-label="Filter by topic"
              className="w-40 rounded-lg border border-arcade-border bg-arcade-bg px-3 py-2 text-xs text-arcade-text outline-none placeholder:text-arcade-text-muted/60 focus:border-arcade-accent"
            />

            <Button type="submit" size="sm" variant="outline">
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Apply
            </Button>
          </form>
        </div>

        {historyError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{historyError}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                loadHistory({
                  skip: historySkip,
                  difficulty: difficultyFilter,
                  topic: topicFilter,
                })
              }
            >
              Retry
            </Button>
          </div>
        ) : historyLoading ? (
          <div
            role="status"
            className="flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-arcade-accent/25 bg-arcade-bg/50"
          >
            <Loader2 className="h-6 w-6 animate-spin text-arcade-accent motion-reduce:animate-none" />
            <p className="font-mono text-xs text-arcade-text-muted">
              LOADING REQUEST LOGS...
            </p>
          </div>
        ) : records.length === 0 ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center rounded-lg border border-dashed border-arcade-border bg-arcade-bg/50 p-6 text-center">
            <p className="font-mono text-xs font-bold text-arcade-text">
              NO HISTORY RECORDS FOUND
            </p>
            <p className="mt-1 text-xs text-arcade-text-muted">
              Try clearing filters or submit a request to populate logs.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-arcade-border font-mono text-[10px] uppercase tracking-wider text-arcade-text-muted">
                    <th className="px-3 py-2.5">ID</th>
                    <th className="px-3 py-2.5">Topic</th>
                    <th className="px-3 py-2.5">Prompt</th>
                    <th className="px-3 py-2.5">Difficulty</th>
                    <th className="px-3 py-2.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-arcade-border/60">
                  {records.map((rec) => (
                    <tr
                      key={rec.id}
                      className="transition hover:bg-arcade-card/60"
                    >
                      <td className="px-3 py-3 font-mono text-arcade-secondary">
                        #{rec.id}
                      </td>
                      <td className="max-w-[180px] truncate px-3 py-3 font-medium text-arcade-text-bright">
                        {rec.topic || "General / Failed"}
                      </td>
                      <td className="max-w-[280px] truncate px-3 py-3 text-arcade-text-muted">
                        {rec.message}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded border border-arcade-accent/30 bg-arcade-accent/10 px-2 py-0.5 font-mono text-[10px] text-arcade-secondary">
                          {rec.difficulty}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] text-arcade-text-muted">
                        {rec.created_at
                          ? new Date(rec.created_at).toLocaleString()
                          : "--"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-arcade-border pt-4">
              <span className="font-mono text-[11px] text-arcade-text-muted">
                Showing {historySkip + 1}–{historySkip + records.length} of{" "}
                {historyData?.total_records ?? records.length}
              </span>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!historyData?.has_previous || historyLoading}
                  onClick={() =>
                    loadHistory({
                      skip: Math.max(0, historySkip - HISTORY_PAGE_SIZE),
                      difficulty: difficultyFilter,
                      topic: topicFilter,
                    })
                  }
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!historyData?.has_next || historyLoading}
                  onClick={() =>
                    loadHistory({
                      skip: historySkip + HISTORY_PAGE_SIZE,
                      difficulty: difficultyFilter,
                      topic: topicFilter,
                    })
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
