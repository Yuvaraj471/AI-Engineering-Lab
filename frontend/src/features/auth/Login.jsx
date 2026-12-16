
import { Suspense, lazy, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import { LockKeyhole, ShieldCheck, Eye, EyeOff, Terminal } from "lucide-react"
import { loginDashboard } from "../../services/authService"
import { setAuthenticated, setAuthError } from "./authSlice"

const FloatingCoin = lazy(() => import("../../components/3d/FloatingCoin"))

function CoinFallback() {
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-arcade-accent/40 bg-arcade-accent/10">
      <ShieldCheck className="h-8 w-8 text-arcade-accent" />
    </div>
  )
}

export default function Login() {
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const dispatch = useDispatch()
  const navigate = useNavigate()
  const authError = useSelector((state) => state.auth.error)
  const displayError = error || authError

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    if (authError) {
      dispatch(setAuthError(null))
    }

    try {
      await loginDashboard(password)
      dispatch(setAuthenticated(true))
      navigate("/", { replace: true })
    } catch (err) {
      const message =
        err.response?.data?.detail || "Login failed. Please try again."
      setError(message)
      dispatch(setAuthError(message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dark relative flex min-h-screen items-center justify-center overflow-hidden bg-arcade-bg px-4 py-10 text-arcade-text">
      <div
        aria-hidden="true"
        className="arcade-grid-bg pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="arcade-scanlines pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 h-72 w-72 rounded-full bg-arcade-accent/10 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border border-arcade-accent/35 bg-arcade-panel shadow-[0_0_24px_rgba(255,107,0,0.14)]">
            <Suspense fallback={<CoinFallback />}>
              <FloatingCoin size="lg" />
            </Suspense>
          </div>

          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-arcade-accent/30 bg-arcade-panel px-3 py-1">
            <Terminal size={12} className="text-arcade-accent" />
            <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-arcade-secondary">
              INSERT COIN // BUILD INTELLIGENCE
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-arcade-text-bright">
            AI Engineering Lab
          </h1>
          <p className="mt-2 font-mono text-xs tracking-wider text-arcade-text-muted">
            SECURE WORKSTATION ACCESS
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="arcade-panel arcade-glow-border rounded-2xl p-6 shadow-2xl sm:p-8"
        >
          <div className="mb-6">
            <h2 className="font-mono text-lg font-bold tracking-wide text-arcade-text-bright">
              PLAYER AUTHENTICATION
            </h2>
            <p className="mt-1 text-sm text-arcade-text-muted">
              Enter your dashboard password to initialize your session.
            </p>
          </div>

          <label
            htmlFor="dashboard-password"
            className="mb-2 block font-mono text-xs font-semibold uppercase tracking-wider text-arcade-text"
          >
            Dashboard Password
          </label>

          <div className="relative">
            <LockKeyhole className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-arcade-text-muted" />

            <input
              id="dashboard-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (error) setError("")
                if (authError) dispatch(setAuthError(null))
              }}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="w-full rounded-xl border border-arcade-border bg-arcade-bg py-3 pl-11 pr-12 text-arcade-text-bright outline-none transition placeholder:text-arcade-text-muted/60 focus:border-arcade-accent"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-arcade-text-muted transition hover:text-arcade-secondary"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>

          {displayError && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300"
            >
              {displayError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="mt-6 w-full rounded-xl bg-arcade-accent py-3 font-mono text-sm font-bold tracking-wider text-arcade-bg shadow-[0_0_16px_rgba(255,107,0,0.22)] transition hover:bg-arcade-secondary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "AUTHENTICATING..." : "ACCESS DASHBOARD"}
          </button>

          <p className="mt-6 text-center font-mono text-[11px] text-arcade-text-muted">
            PROTECTED SESSION · HTTP-ONLY AUTHENTICATION
          </p>
        </form>

        <p className="mt-6 text-center font-mono text-[10px] tracking-widest text-arcade-text-muted/70">
          AI ENGINEERING LAB · SECURE ACCESS PORTAL
        </p>
      </div>
    </div>
  )
}
