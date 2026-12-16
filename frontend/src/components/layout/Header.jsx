import { useEffect, useState } from "react"
import { LogOut, Menu, Terminal, UserCircle } from "lucide-react"
import { useLocation } from "react-router-dom"

import {
  getDashboardStatus,
  getHealthStatus,
} from "../../services/dashboardService"

const ROUTE_META = [
  {
    path: "/",
    title: "Dashboard",
    subtitle: "AI command center & live telemetry",
  },
  {
    path: "/playground",
    title: "AI Playground",
    subtitle: "Conversational Gemini engineering studio",
  },
  {
    path: "/rag",
    title: "RAG Chat",
    subtitle: "Retrieval-augmented document Q&A",
  },
  {
    path: "/knowledge-base",
    title: "Knowledge Base",
    subtitle: "Document ingestion & vector index",
  },
  {
    path: "/evaluation",
    title: "Evaluation",
    subtitle: "Retrieval & response quality analysis",
  },
  {
    path: "/analytics",
    title: "Analytics",
    subtitle: "Request metrics & operational activity",
  },
  {
    path: "/settings",
    title: "Settings",
    subtitle: "Workspace & interface preferences",
  },
]

function getRouteMeta(pathname) {
  const exact = ROUTE_META.find((item) => item.path === pathname)
  if (exact) return exact

  const prefix = ROUTE_META.find(
    (item) => item.path !== "/" && pathname.startsWith(`${item.path}/`),
  )
  return (
    prefix || {
      title: "AI Workspace",
      subtitle: "Build, monitor and evaluate AI systems",
    }
  )
}

export default function Header({
  onOpenMobileNav,
  mobileNavOpen = false,
  onLogout,
}) {
  const location = useLocation()
  const pageMeta = getRouteMeta(location.pathname)

  const [systemState, setSystemState] = useState("checking")
  const [apiVersion, setApiVersion] = useState("1.3.0")
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    let active = true

    const fetchStatus = async () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return
      }

      const [healthRes, statusRes] = await Promise.allSettled([
        getHealthStatus(),
        getDashboardStatus(),
      ])

      if (!active) return

      const healthy =
        healthRes.status === "fulfilled" &&
        healthRes.value?.status === "healthy"
      const apiOk =
        statusRes.status === "fulfilled" &&
        statusRes.value?.status === "success"

      if (statusRes.status === "fulfilled" && statusRes.value?.api_version) {
        setApiVersion(statusRes.value.api_version)
      }

      if (healthy && apiOk) {
        setSystemState("online")
      } else if (healthy || apiOk) {
        setSystemState("degraded")
      } else {
        setSystemState("offline")
      }
    }

    fetchStatus()
    const interval = setInterval(fetchStatus, 60000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  const handleLogoutClick = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await onLogout()
    } finally {
      setLoggingOut(false)
    }
  }

  const statusConfig = {
    online: {
      label: "ONLINE",
      dotClass: "bg-green-500",
      textClass: "text-green-400",
      borderClass: "border-green-500/30 bg-green-500/5",
    },
    degraded: {
      label: "STANDBY",
      dotClass: "bg-arcade-secondary",
      textClass: "text-arcade-secondary",
      borderClass: "border-arcade-secondary/35 bg-arcade-secondary/5",
    },
    offline: {
      label: "OFFLINE",
      dotClass: "bg-red-500",
      textClass: "text-red-400",
      borderClass: "border-red-500/35 bg-red-500/5",
    },
    checking: {
      label: "SYNCING",
      dotClass: "bg-arcade-accent",
      textClass: "text-arcade-accent",
      borderClass: "border-arcade-accent/35 bg-arcade-accent/5",
    },
  }[systemState]

  return (
    <header className="sticky top-0 z-30 border-b border-arcade-border bg-arcade-bg/92 backdrop-blur-md">
      <div className="flex min-h-[4.75rem] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile menu button + workspace & page title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-sidebar-drawer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-arcade-border bg-arcade-panel text-arcade-text transition hover:border-arcade-accent/60 hover:text-arcade-accent lg:hidden"
          >
            <Menu size={19} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Terminal
                size={13}
                className="hidden shrink-0 text-arcade-accent sm:inline"
              />
              <span className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-arcade-accent">
                AI Engineering Lab
              </span>
              <span className="hidden font-mono text-[10px] text-arcade-text-muted sm:inline">
                // WORKSTATION
              </span>
            </div>

            <h1 className="truncate text-base font-bold tracking-tight text-arcade-text-bright sm:text-lg">
              {pageMeta.title}
            </h1>

            <p className="hidden truncate text-xs text-arcade-text-muted md:block">
              {pageMeta.subtitle}
            </p>
          </div>
        </div>

        {/* Right: System status, version, user profile, logout */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
          <div
            className={`hidden items-center gap-2 rounded-lg border px-2.5 py-1.5 sm:flex ${statusConfig.borderClass}`}
            title={`Backend status: ${statusConfig.label}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${statusConfig.dotClass} ${
                systemState === "online"
                  ? "animate-pulse motion-reduce:animate-none"
                  : ""
              }`}
            />
            <span
              className={`font-mono text-[10px] font-bold tracking-widest ${statusConfig.textClass}`}
            >
              {statusConfig.label}
            </span>
          </div>

          <div className="hidden rounded-lg border border-arcade-border bg-arcade-panel px-2.5 py-1.5 font-mono text-[10px] text-arcade-secondary md:block">
            v{apiVersion}
          </div>

          <div className="hidden items-center gap-2 border-l border-arcade-border pl-4 sm:flex">
            <UserCircle size={26} className="text-arcade-accent" />
            <div className="leading-tight">
              <p className="text-xs font-semibold text-arcade-text-bright">
                Admin
              </p>
              <p className="font-mono text-[10px] text-arcade-text-muted">
                Operator
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogoutClick}
            disabled={loggingOut}
            title="Logout"
            aria-label="Logout"
            className="flex items-center gap-2 rounded-lg border border-arcade-border bg-arcade-panel px-3 py-2 text-xs font-medium text-arcade-text-muted transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">
              {loggingOut ? "Exiting..." : "Logout"}
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
