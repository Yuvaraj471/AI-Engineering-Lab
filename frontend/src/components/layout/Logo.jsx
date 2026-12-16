
function Logo({ size = "md", showName = true }) {
  const dimensions = size === "lg" ? "h-12 w-12" : "h-9 w-9"

  return (
    <div className="flex items-center gap-3">
      <div className="flex shrink-0 items-center justify-center rounded-xl border border-arcade-accent/35 bg-arcade-bg p-1 shadow-[0_0_12px_rgba(255,107,0,0.12)]">
        <img
          src="/logo.png"
          alt="AI Engineering Lab logo"
          className={`${dimensions} rounded-lg object-contain`}
        />
      </div>

      {showName && (
        <div className="min-w-0">
          <p className="truncate font-mono text-xs font-black tracking-[0.14em] text-arcade-accent">
            AI ENGINEERING LAB
          </p>
          <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.2em] text-arcade-text-muted">
            ARCADE // AI LAB
          </p>
        </div>
      )}
    </div>
  )
}

export default Logo
