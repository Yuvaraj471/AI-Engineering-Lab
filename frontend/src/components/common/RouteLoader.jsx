export default function RouteLoader({ fullScreen = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-center bg-arcade-bg px-4 ${
        fullScreen ? "min-h-screen" : "min-h-[60vh]"
      }`}
    >
      <div className="arcade-panel arcade-glow-border flex flex-col items-center gap-4 rounded-xl px-8 py-7 text-center">
        <div
          aria-hidden="true"
          className="h-9 w-9 animate-spin rounded-full border-3 border-arcade-accent/20 border-t-arcade-accent motion-reduce:animate-none"
        />
        <div className="space-y-1">
          <p className="font-mono text-xs font-bold tracking-[0.25em] text-arcade-accent">
            LOADING MODULE
          </p>
          <p className="font-mono text-[11px] text-arcade-text-muted">
            INITIALIZING WORKSTATION...
          </p>
        </div>
      </div>
    </div>
  )
}
