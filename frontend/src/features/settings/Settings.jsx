import { useCallback, useEffect, useState } from "react"
import {
  AlertCircle,
  Cpu,
  LayoutPanelLeft,
  Loader2,
  LogOut,
  Monitor,
  RefreshCw,
  Server,
  Settings as SettingsIcon,
  ShieldCheck,
  Terminal,
  UserCircle,
} from "lucide-react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"

import { Button } from "../../components/ui/button"
import { logoutDashboard } from "../../services/authService"
import {
  getDashboardStatus,
  getHealthStatus,
} from "../../services/dashboardService"
import { logout as logoutAction } from "../auth/authSlice"
import {
  setScanlinesEnabled,
  setSidebarCollapsed,
  setTheme,
} from "./uiSlice"

export default function Settings() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const { sidebarCollapsed, theme, scanlinesEnabled } = useSelector(
    (state) => state.ui,
  )

  const [health, setHealth] = useState(null)
  const [apiStatus, setApiStatus] = useState(null)
  const [diagLoading, setDiagLoading] = useState(true)
  const [diagError, setDiagError] = useState("")
  const [loggingOut, setLoggingOut] = useState(false)

  const loadDiagnostics = useCallback(async () => {
    setDiagLoading(true)
    setDiagError("")

    const [healthRes, statusRes] = await Promise.allSettled([
      getHealthStatus(),
      getDashboardStatus(),
    ])

    if (healthRes.status === "fulfilled") {
      setHealth(healthRes.value)
    } else {
      setHealth(null)
    }

    if (statusRes.status === "fulfilled") {
      setApiStatus(statusRes.value)
    } else {
      setApiStatus(null)
    }

    if (healthRes.status === "rejected" && statusRes.status === "rejected") {
      setDiagError("Unable to reach backend diagnostics endpoints.")
    }

    setDiagLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    const initDiagnostics = async () => {
      const [healthRes, statusRes] = await Promise.allSettled([
        getHealthStatus(),
        getDashboardStatus(),
      ])

      if (!active) return

      if (healthRes.status === "fulfilled") {
        setHealth(healthRes.value)
      }
      if (statusRes.status === "fulfilled") {
        setApiStatus(statusRes.value)
      }
      if (healthRes.status === "rejected" && statusRes.status === "rejected") {
        setDiagError("Unable to reach backend diagnostics endpoints.")
      }
      setDiagLoading(false)
    }

    initDiagnostics()

    return () => {
      active = false
    }
  }, [])

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logoutDashboard()
    } catch (err) {
      console.error("Logout failed:", err)
    } finally {
      dispatch(logoutAction())
      navigate("/login", { replace: true })
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-arcade-accent" />
            <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
              SYSTEM CONTROL // PREFERENCES &amp; DIAGNOSTICS
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <SettingsIcon className="h-6 w-6 text-arcade-accent" />
            <h2 className="text-2xl font-black tracking-tight text-arcade-text-bright">
              Settings
            </h2>
          </div>

          <p className="mt-1.5 text-sm text-arcade-text-muted">
            Manage local browser interface preferences, inspect server-side
            diagnostics, and control your active session.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={loadDiagnostics}
          disabled={diagLoading}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${
              diagLoading ? "animate-spin motion-reduce:animate-none" : ""
            }`}
          />
          Refresh server status
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Local Interface Preferences */}
        <section className="arcade-panel space-y-5 rounded-xl border-arcade-accent/25 p-6">
          <div className="flex items-center justify-between border-b border-arcade-border pb-3">
            <div>
              <span className="font-mono text-[10px] font-bold tracking-widest text-arcade-accent">
                LOCAL BROWSER · REDUX STATE
              </span>
              <h3 className="mt-1 text-base font-bold text-arcade-text-bright">
                Interface Preferences
              </h3>
            </div>
            <Monitor className="h-5 w-5 text-arcade-accent" />
          </div>

          {/* Sidebar Layout */}
          <div className="arcade-card flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <LayoutPanelLeft className="mt-0.5 h-4 w-4 shrink-0 text-arcade-accent" />
              <div>
                <p className="text-sm font-semibold text-arcade-text-bright">
                  Desktop Sidebar Mode
                </p>
                <p className="mt-0.5 text-xs text-arcade-text-muted">
                  Persisted locally in your browser via Redux UI slice
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={!sidebarCollapsed ? "default" : "outline"}
                onClick={() => dispatch(setSidebarCollapsed(false))}
              >
                Expanded
              </Button>
              <Button
                type="button"
                size="sm"
                variant={sidebarCollapsed ? "default" : "outline"}
                onClick={() => dispatch(setSidebarCollapsed(true))}
              >
                Collapsed
              </Button>
            </div>
          </div>

          {/* Scanlines Toggle */}
          <div className="arcade-card flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
            <div>
              <p className="text-sm font-semibold text-arcade-text-bright">
                CRT Scanline Overlay
              </p>
              <p className="mt-0.5 text-xs text-arcade-text-muted">
                Toggle subtle retro arcade scanlines in the workspace shell
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={scanlinesEnabled ? "default" : "outline"}
                onClick={() => dispatch(setScanlinesEnabled(true))}
              >
                Enabled
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!scanlinesEnabled ? "default" : "outline"}
                onClick={() => dispatch(setScanlinesEnabled(false))}
              >
                Disabled
              </Button>
            </div>
          </div>

          {/* Theme Preference */}
          <div className="arcade-card flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
            <div>
              <p className="text-sm font-semibold text-arcade-text-bright">
                Visual Theme
              </p>
              <p className="mt-0.5 text-xs text-arcade-text-muted">
                Active Redux theme mode (Retro Arcade Dark palette)
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => dispatch(setTheme("dark"))}
              aria-pressed={theme === "dark"}
            >
              {theme === "dark" ? "Arcade Dark (Active)" : theme}
            </Button>
          </div>
        </section>

        {/* Account & Security Session */}
        <section className="arcade-panel space-y-5 rounded-xl border-arcade-accent/25 p-6">
          <div className="flex items-center justify-between border-b border-arcade-border pb-3">
            <div>
              <span className="font-mono text-[10px] font-bold tracking-widest text-arcade-secondary">
                SESSION &amp; POLICY · SERVER-ENFORCED
              </span>
              <h3 className="mt-1 text-base font-bold text-arcade-text-bright">
                Account &amp; Security
              </h3>
            </div>
            <ShieldCheck className="h-5 w-5 text-arcade-accent" />
          </div>

          <div className="arcade-card flex items-center justify-between gap-4 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <UserCircle className="h-9 w-9 text-arcade-accent" />
              <div>
                <p className="text-sm font-bold text-arcade-text-bright">
                  Admin Operator
                </p>
                <p className="font-mono text-[11px] text-arcade-text-muted">
                  Authenticated via HTTP-only dashboard_session cookie
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              {loggingOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>

          <div className="space-y-2.5 rounded-lg border border-arcade-border bg-arcade-bg/70 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-arcade-text-muted">
                BROWSER AUTH TRANSPORT
              </span>
              <span className="font-mono font-semibold text-green-400">
                HTTP-ONLY · SAMESITE LAX
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-arcade-text-muted">
                EXTERNAL API AUTH
              </span>
              <span className="font-mono font-semibold text-arcade-secondary">
                X-API-KEY (SERVER-SIDE)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-arcade-text-muted">
                SECRETS IN CLIENT BUNDLE
              </span>
              <span className="font-mono font-semibold text-green-400">
                NONE EXPOSED
              </span>
            </div>
          </div>

          <p className="text-xs text-arcade-text-muted">
            Note: Server-side preferences and password rotation are managed
            through backend environment configuration rather than client APIs.
          </p>
        </section>
      </div>

      {/* Live Server-Side System Information */}
      <section className="arcade-panel rounded-xl border-arcade-accent/25 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-arcade-border pb-4">
          <div>
            <span className="font-mono text-[10px] font-bold tracking-widest text-arcade-accent">
              READ-ONLY SERVER DIAGNOSTICS (/health &amp; /api/v1/status)
            </span>
            <h3 className="mt-1 text-base font-bold text-arcade-text-bright">
              System Information
            </h3>
          </div>
          <Server className="h-5 w-5 text-arcade-accent" />
        </div>

        {diagError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{diagError}</span>
          </div>
        )}

        {diagLoading ? (
          <div
            role="status"
            className="flex min-h-[120px] items-center justify-center gap-2 font-mono text-xs text-arcade-text-muted"
          >
            <Loader2 className="h-5 w-5 animate-spin text-arcade-accent motion-reduce:animate-none" />
            LOADING SERVER DIAGNOSTICS...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="arcade-card rounded-lg p-4">
              <p className="font-mono text-[10px] text-arcade-text-muted">
                APPLICATION
              </p>
              <p className="mt-2 truncate font-mono text-sm font-bold text-arcade-text-bright">
                {health?.application || "--"}
              </p>
            </div>

            <div className="arcade-card rounded-lg p-4">
              <p className="font-mono text-[10px] text-arcade-text-muted">
                API VERSION
              </p>
              <p className="mt-2 font-mono text-sm font-bold text-arcade-secondary">
                {apiStatus?.api_version ? `v${apiStatus.api_version}` : "--"}
              </p>
            </div>

            <div className="arcade-card rounded-lg p-4">
              <p className="font-mono text-[10px] text-arcade-text-muted">
                ENVIRONMENT
              </p>
              <p className="mt-2 font-mono text-sm font-bold uppercase text-arcade-text">
                {health?.environment || "--"}
              </p>
            </div>

            <div className="arcade-card rounded-lg p-4">
              <p className="font-mono text-[10px] text-arcade-text-muted">
                BACKEND HEALTH
              </p>
              <p
                className={`mt-2 font-mono text-sm font-bold uppercase ${
                  health?.status === "healthy"
                    ? "text-green-400"
                    : "text-red-400"
                }`}
              >
                {health?.status || "UNAVAILABLE"}
              </p>
            </div>

            <div className="arcade-card rounded-lg p-4">
              <p className="flex items-center gap-1 font-mono text-[10px] text-arcade-text-muted">
                <Cpu className="h-3 w-3 text-arcade-accent" />
                GEMINI CONFIG
              </p>
              <p
                className={`mt-2 font-mono text-sm font-bold ${
                  health?.gemini_configured
                    ? "text-green-400"
                    : "text-arcade-secondary"
                }`}
              >
                {health
                  ? health.gemini_configured
                    ? "CONFIGURED"
                    : "NOT SET"
                  : "--"}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
