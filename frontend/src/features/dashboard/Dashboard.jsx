
import { Suspense, lazy, useEffect, useState } from "react"
import { Link } from "react-router-dom"

import PerformanceOverview from "./components/PerformanceOverview"
import ErrorMonitoring from "./components/ErrorMonitoring"
import StatusCodeChart from "./components/StatusCodeChart"
import { buttonVariants } from "../../components/ui/button-variants"

import {
  getDashboardStatus,
  getHealthStatus,
  getDashboardMetrics,
  getDashboardActivity,
} from "../../services/dashboardService"

import {
  Activity,
  Bot,
  Database,
  Gauge,
  ArrowUpRight,
  Clock,
  Server,
  Cpu,
  Zap,
  Terminal,
  RefreshCw,
} from "lucide-react"

const ArcadeMachine = lazy(() => import("../../components/3d/ArcadeMachine"))
const PixelParticles = lazy(() => import("../../components/3d/PixelParticles"))

function ArcadeHeroFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[270px] flex-col items-center sm:max-w-[300px]">
      <div className="w-full rounded-t-2xl rounded-b-lg border-2 border-arcade-accent/50 bg-arcade-panel p-4 text-center">
        <p className="font-mono text-xs font-black tracking-[0.14em] text-arcade-text">
          AI ENGINEERING LAB
        </p>
        <div className="my-4 flex h-36 flex-col items-center justify-center rounded-lg border border-arcade-accent/35 bg-arcade-bg p-3">
          <Bot size={44} className="text-arcade-accent" />
          <p className="mt-2 font-mono text-[10px] font-bold tracking-[0.2em] text-arcade-accent">
            INSERT COIN
          </p>
          <p className="mt-1 font-mono text-[9px] tracking-widest text-arcade-text-muted">
            INITIALIZING INTELLIGENCE
          </p>
        </div>
      </div>
    </div>
  )
}

function StaticPixelFallback() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <span className="absolute top-6 left-8 h-1.5 w-1.5 bg-arcade-accent/40" />
      <span className="absolute top-12 right-10 h-1.5 w-1.5 bg-arcade-secondary/40" />
      <span className="absolute bottom-8 left-1/3 h-1.5 w-1.5 bg-arcade-text/30" />
    </div>
  )
}

function Dashboard() {
  const [backendHealth, setBackendHealth] = useState(null)
  const [apiStatus, setApiStatus] = useState(null)
  const [metrics, setMetrics] = useState(null)

  const [activities, setActivities] = useState([])
  const [activityLoading, setActivityLoading] = useState(true)
  const [activityError, setActivityError] = useState(false)

  const [lastChecked, setLastChecked] = useState("--")
  const [lastMetricsUpdated, setLastMetricsUpdated] = useState("--")

  const [connectionError, setConnectionError] = useState(false)
  const [metricsError, setMetricsError] = useState(false)

  useEffect(() => {
    let isMounted = true

    const checkBackend = async (force = false) => {
      if (
        !force &&
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return
      }

      const [
        healthResult,
        statusResult,
        metricsResult,
        activityResult,
      ] = await Promise.allSettled([
        getHealthStatus(),
        getDashboardStatus(),
        getDashboardMetrics(),
        getDashboardActivity(10),
      ])

      if (!isMounted) return

      // Backend health
      if (healthResult.status === "fulfilled") {
        setBackendHealth(healthResult.value)
      } else {
        setBackendHealth(null)
      }

      // API status
      if (statusResult.status === "fulfilled") {
        setApiStatus(statusResult.value)
      } else {
        setApiStatus(null)
      }

      // Metrics data
      if (metricsResult.status === "fulfilled") {
        setMetrics(metricsResult.value)
        setMetricsError(false)
        setLastMetricsUpdated(new Date().toLocaleTimeString())
      } else {
        setMetricsError(true)
      }

      // Activity data
      if (activityResult.status === "fulfilled") {
        setActivities(activityResult.value.records ?? [])
        setActivityError(false)
      } else {
        setActivityError(true)
      }

      setActivityLoading(false)

      const backendFailed =
        healthResult.status === "rejected" ||
        statusResult.status === "rejected"

      setConnectionError(backendFailed)
      setLastChecked(new Date().toLocaleTimeString())
    }

    checkBackend(true)

    const interval = setInterval(() => checkBackend(false), 30000)

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  const backendConnected = backendHealth?.status === "healthy"
  const apiConnected = apiStatus?.status === "success"

  const systemConnected = backendConnected && apiConnected

  const formatResponseTime = (value) => {
    if (value === null || value === undefined) return "--"

    const numericValue = Number(value)

    return Number.isFinite(numericValue)
      ? `${numericValue.toFixed(2)}s`
      : "--"
  }

  const formatActivityTime = (value) => {
    if (!value) return "--"

    const date = new Date(value)

    return Number.isNaN(date.getTime())
      ? "--"
      : date.toLocaleString()
  }

  const difficultyBreakdown = activities.reduce((acc, item) => {
    const label = item.difficulty || "Unspecified"
    acc[label] = (acc[label] || 0) + 1
    return acc
  }, {})

  const stats = [
    {
      title: "AI REQUESTS",
      value: metrics?.total_requests ?? "--",
      description: "Total API request activity",
      icon: Activity,
      code: "SYS_01",
    },
    {
      title: "SUCCESSFUL REQUESTS",
      value: metrics?.successful_requests ?? "--",
      description: "Successfully processed requests",
      icon: Database,
      code: "SYS_02",
    },
    {
      title: "FAILED REQUESTS",
      value: metrics?.failed_requests ?? "--",
      description: "Failed API requests",
      icon: Gauge,
      code: "SYS_03",
    },
    {
      title: "AVG RESPONSE TIME",
      value: formatResponseTime(metrics?.average_response_time),
      description: "Mean API response latency",
      icon: Bot,
      code: "SYS_04",
    },
  ]

  return (
    <div className="relative space-y-8">
      {/* Hero Section with 3D Arcade Cabinet */}
      <section className="arcade-panel arcade-glow-border relative overflow-hidden rounded-xl p-6 sm:p-8">
        <Suspense fallback={<StaticPixelFallback />}>
          <PixelParticles count={12} />
        </Suspense>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-arcade-accent/10 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <Terminal size={15} className="text-arcade-accent" />

              <p className="font-mono text-xs font-bold tracking-[0.28em] text-arcade-secondary">
                INSERT COIN // BUILD INTELLIGENCE
              </p>
            </div>

            <h2 className="text-3xl font-black uppercase tracking-tight text-arcade-text-bright sm:text-4xl">
              Welcome to the{" "}
              <span className="text-arcade-accent">Lab.</span>
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-arcade-text-muted">
              Your retro-arcade AI engineering command center. Experiment with
              conversational intelligence, orchestrate retrieval pipelines, and
              monitor live backend telemetry.
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <div className="flex items-center gap-2 rounded-md border border-arcade-accent/30 bg-arcade-bg/80 px-3 py-2 font-mono text-[10px] text-arcade-secondary">
                <Zap size={13} className="text-arcade-accent" />
                AI CORE
              </div>

              <div className="flex items-center gap-2 rounded-md border border-arcade-accent/30 bg-arcade-bg/80 px-3 py-2 font-mono text-[10px] text-arcade-secondary">
                <Database size={13} className="text-arcade-accent" />
                RAG ENGINE
              </div>

              <div className="flex items-center gap-2 rounded-md border border-arcade-accent/30 bg-arcade-bg/80 px-3 py-2 font-mono text-[10px] text-arcade-secondary">
                <Cpu size={13} className="text-arcade-accent" />
                GEMINI PIPELINE
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/playground"
                className={buttonVariants({ variant: "default", size: "lg" })}
              >
                <Bot size={16} />
                Launch AI Playground
              </Link>

              <span className="font-mono text-[11px] text-arcade-text-muted">
                STATUS:{" "}
                <strong
                  className={
                    systemConnected
                      ? "text-green-400"
                      : "text-arcade-secondary"
                  }
                >
                  {systemConnected ? "READY" : "CHECKING"}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <Suspense fallback={<ArcadeHeroFallback />}>
              <ArcadeMachine />
            </Suspense>
          </div>
        </div>
      </section>

      {/* System Metrics */}
      <section>
        <div className="mb-5 flex items-center gap-3">
          <span className="h-5 w-1 bg-arcade-accent" />

          <h2 className="font-mono text-sm font-bold tracking-[0.2em] text-arcade-text-bright">
            SYSTEM METRICS
          </h2>

          <span className="font-mono text-[10px] text-arcade-text-muted">
            // 01
          </span>
        </div>

        <div className="arcade-perspective grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon

            return (
              <div
                key={stat.title}
                className="arcade-card arcade-card-interactive group relative overflow-hidden rounded-xl border-arcade-accent/25 p-5 hover:-translate-y-1 motion-reduce:hover:translate-y-0"
              >
                <div
                  aria-hidden="true"
                  className="absolute right-0 top-0 h-16 w-16 bg-arcade-accent/5 transition group-hover:bg-arcade-accent/12"
                />

                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-arcade-text-muted">
                    {stat.title}
                  </p>

                  <Icon size={18} className="text-arcade-accent" />
                </div>

                <h3 className="mt-5 font-mono text-3xl font-black text-arcade-text">
                  {stat.value}
                </h3>

                <p className="mt-2 text-xs text-arcade-text-muted">
                  {stat.description}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-arcade-border pt-3">
                  <span className="font-mono text-[9px] text-arcade-text-muted">
                    {stat.code}
                  </span>

                  <span className="font-mono text-[9px] text-arcade-accent">
                    {metricsError
                      ? "DATA UNAVAILABLE"
                      : metrics
                        ? "LIVE DATA"
                        : "LOADING..."}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Performance & Error Telemetry Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <PerformanceOverview metrics={metrics} />
        <ErrorMonitoring metrics={metrics} />
      </div>

      {/* HTTP Status Distribution */}
      <StatusCodeChart metrics={metrics} />

      {/* Metrics Refresh Information */}
      <section className="arcade-panel flex flex-wrap items-center justify-between gap-3 rounded-xl border-arcade-accent/25 px-5 py-4">
        <div className="flex items-center gap-3">
          <Clock size={17} className="text-arcade-accent" />

          <div>
            <p className="font-mono text-[10px] font-bold tracking-widest text-arcade-text">
              METRICS REFRESH
            </p>

            <p className="mt-1 text-[11px] text-arcade-text-muted">
              Automatically refreshed every 30 seconds while tab is active
            </p>
          </div>
        </div>

        <span className="font-mono text-[10px] text-arcade-secondary">
          LAST UPDATE: {lastMetricsUpdated}
        </span>
      </section>

      {/* Activity and Health */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Activity Panel */}
        <div className="arcade-panel rounded-xl border-arcade-accent/25 p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
                ACTIVITY LOG
              </h2>

              <p className="mt-1.5 text-xs text-arcade-text-muted">
                Recent tracked AI requests from PostgreSQL
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-arcade-text-muted">
                {activities.length} RECORDS
              </span>

              <Activity size={19} className="text-arcade-accent" />
            </div>
          </div>

          {/* Real-Data Difficulty Breakdown from fetched activity records */}
          {!activityLoading && !activityError && activities.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg border border-arcade-border bg-arcade-bg/70 px-3.5 py-2.5">
              <span className="font-mono text-[9px] tracking-widest text-arcade-text-muted">
                RECENT BREAKDOWN:
              </span>
              {Object.entries(difficultyBreakdown).map(([level, count]) => (
                <span
                  key={level}
                  className="rounded border border-arcade-accent/30 bg-arcade-accent/10 px-2 py-0.5 font-mono text-[10px] text-arcade-secondary"
                >
                  {level.toUpperCase()}: {count}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 min-h-52 space-y-3">
            {/* Loading */}
            {activityLoading && (
              <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-arcade-accent/25 bg-arcade-bg/50">
                <RefreshCw
                  size={25}
                  className="animate-spin text-arcade-accent motion-reduce:animate-none"
                />

                <p className="mt-4 font-mono text-xs text-arcade-text-muted">
                  LOADING ACTIVITY...
                </p>
              </div>
            )}

            {/* Error */}
            {!activityLoading && activityError && (
              <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-red-500/30 bg-arcade-bg/50 px-4">
                <Activity size={25} className="text-red-400" />

                <p className="mt-4 font-mono text-xs font-bold text-red-400">
                  ACTIVITY UNAVAILABLE
                </p>

                <p className="mt-2 text-center text-xs text-arcade-text-muted">
                  Unable to retrieve dashboard activity.
                  Please check your session and API connection.
                </p>
              </div>
            )}

            {/* Empty State */}
            {!activityLoading &&
              !activityError &&
              activities.length === 0 && (
                <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-arcade-accent/25 bg-arcade-bg/50 px-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-arcade-accent/30 bg-arcade-accent/5">
                    <Activity size={25} className="text-arcade-accent" />
                  </div>

                  <p className="mt-4 font-mono text-xs font-bold tracking-widest text-arcade-text">
                    NO ACTIVITY DATA
                  </p>

                  <p className="mt-2 text-center text-xs text-arcade-text-muted">
                    Your recent AI request activity will appear here.
                  </p>

                  <span className="mt-4 font-mono text-[9px] text-arcade-accent/80">
                    &gt; WAITING FOR ANALYTICS DATA_
                  </span>
                </div>
              )}

            {/* Activity Records */}
            {!activityLoading &&
              !activityError &&
              activities.length > 0 && (
                <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {activities.map((item) => {
                    const isSuccess =
                      (item.status || "success").toLowerCase() === "success"

                    return (
                      <div
                        key={item.id}
                        className="arcade-card flex flex-wrap items-center justify-between gap-4 rounded-lg p-4 transition hover:border-arcade-accent/45"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-arcade-accent/25 bg-arcade-accent/10">
                            <Activity
                              size={16}
                              className="text-arcade-accent"
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-arcade-text">
                              {item.topic || "General AI Request"}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="rounded border border-arcade-accent/25 bg-arcade-accent/10 px-2 py-0.5 font-mono text-[9px] text-arcade-secondary">
                                {item.difficulty || "UNSPECIFIED"}
                              </span>

                              <span className="font-mono text-[9px] text-arcade-text-muted">
                                ID: {item.id}
                              </span>
                            </div>

                            <p className="mt-2 flex items-center gap-1 text-[10px] text-arcade-text-muted">
                              <Clock size={11} />
                              {formatActivityTime(item.created_at)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`flex items-center gap-2 font-mono text-[9px] font-bold ${
                            isSuccess ? "text-green-400" : "text-red-400"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isSuccess ? "bg-green-500" : "bg-red-500"
                            }`}
                          />
                          {item.status?.toUpperCase() || "SUCCESS"}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-arcade-border pt-4">
            <span className="font-mono text-[9px] text-arcade-text-muted">
              AUTO REFRESH: 30 SECONDS
            </span>

            <span className="font-mono text-[9px] text-arcade-secondary">
              LIVE ACTIVITY FEED
            </span>
          </div>
        </div>

        {/* Live Health Panel */}
        <div className="arcade-panel rounded-xl border-arcade-accent/25 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
                SYSTEM STATUS
              </h2>

              <p className="mt-1.5 text-xs text-arcade-text-muted">
                Live backend connectivity
              </p>
            </div>

            <Server size={19} className="text-arcade-accent" />
          </div>

          <div className="mt-7 space-y-5">
            {/* FastAPI */}
            <div className="flex items-center gap-3">
              <Server size={17} className="text-arcade-accent" />

              <div className="flex-1">
                <p className="text-xs font-semibold text-arcade-text">
                  FastAPI Backend
                </p>

                <p className="mt-1 font-mono text-[10px] text-arcade-text-muted">
                  {backendHealth?.status?.toUpperCase() || "UNAVAILABLE"}
                </p>
              </div>

              <span
                className={`h-2 w-2 rounded-full ${
                  backendConnected ? "bg-green-500" : "bg-red-500"
                }`}
              />
            </div>

            {/* API Status */}
            <div className="flex items-center gap-3">
              <Database size={17} className="text-arcade-accent" />

              <div className="flex-1">
                <p className="text-xs font-semibold text-arcade-text">
                  API Service
                </p>

                <p className="mt-1 font-mono text-[10px] text-arcade-text-muted">
                  {apiStatus?.api_version
                    ? `VERSION ${apiStatus.api_version}`
                    : "UNAVAILABLE"}
                </p>
              </div>

              <span
                className={`h-2 w-2 rounded-full ${
                  apiConnected ? "bg-green-500" : "bg-red-500"
                }`}
              />
            </div>

            {/* Gemini Configuration */}
            <div className="flex items-center gap-3">
              <Cpu size={17} className="text-arcade-accent" />

              <div className="flex-1">
                <p className="text-xs font-semibold text-arcade-text">
                  Gemini Engine
                </p>

                <p className="mt-1 font-mono text-[10px] text-arcade-text-muted">
                  {backendHealth
                    ? backendHealth.gemini_configured
                      ? "CONFIGURED"
                      : "UNCONFIGURED"
                    : "UNAVAILABLE"}
                </p>
              </div>

              <span
                className={`h-2 w-2 rounded-full ${
                  backendHealth?.gemini_configured
                    ? "bg-green-500"
                    : "bg-arcade-secondary"
                }`}
              />
            </div>

            {/* Last Check */}
            <div className="flex items-center gap-3">
              <Clock size={17} className="text-arcade-accent" />

              <div className="flex-1">
                <p className="text-xs font-semibold text-arcade-text">
                  Last Health Check
                </p>

                <p className="mt-1 font-mono text-[10px] text-arcade-text-muted">
                  {lastChecked}
                </p>
              </div>
            </div>
          </div>

          {/* Connection Status */}
          <div className="mt-8 border-t border-arcade-border pt-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] tracking-widest text-arcade-text-muted">
                CONNECTION
              </span>

              <span
                className={`font-mono text-[10px] font-bold ${
                  connectionError
                    ? "text-red-400"
                    : systemConnected
                      ? "text-green-400"
                      : "text-arcade-secondary"
                }`}
              >
                {connectionError
                  ? "DISCONNECTED"
                  : systemConnected
                    ? "CONNECTED"
                    : "CHECKING..."}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="font-mono text-[9px] tracking-widest text-arcade-text-muted">
                ENVIRONMENT
              </span>

              <span className="font-mono text-[10px] font-bold uppercase text-arcade-text">
                {backendHealth?.environment || "--"}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="font-mono text-[9px] tracking-widest text-arcade-text-muted">
                PLATFORM VERSION
              </span>

              <span className="font-mono text-xs font-bold text-arcade-secondary">
                {apiStatus?.api_version || "--"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Banner */}
      <section className="arcade-panel flex flex-wrap items-center justify-between gap-4 rounded-xl border-arcade-accent/25 px-6 py-5">
        <div>
          <p className="font-mono text-xs font-bold tracking-widest text-arcade-secondary">
            READY PLAYER ONE?
          </p>

          <p className="mt-1.5 text-xs text-arcade-text-muted">
            INSERT COIN // BUILD INTELLIGENCE — Your next AI engineering
            milestone starts here.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px] text-arcade-accent">
          <span
            className={`h-2 w-2 rounded-full ${
              systemConnected
                ? "animate-pulse bg-green-500 motion-reduce:animate-none"
                : "animate-pulse bg-arcade-accent motion-reduce:animate-none"
            }`}
          />

          {systemConnected ? "SYSTEM ONLINE" : "SYSTEM STANDBY"}

          <ArrowUpRight size={15} />
        </div>
      </section>
    </div>
  )
}

export default Dashboard
