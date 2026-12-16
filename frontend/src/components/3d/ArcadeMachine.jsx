import { useEffect, useState } from "react"

const WORKSTATION_MODES = [
  { id: "core", label: "AI CORE", sub: "NEURAL ENGINE ONLINE" },
  { id: "rag", label: "RAG ENGINE", sub: "QDRANT VECTOR INDEX" },
  { id: "eval", label: "EVAL SUITE", sub: "FAITHFULNESS & MRR" },
  { id: "logs", label: "TELEMETRY", sub: "LIVE METRICS STREAM" },
]

const JOYSTICK_TILT_MAP = {
  center: { x: 0, y: 0 },
  left: { x: -16, y: 0 },
  right: { x: 16, y: 0 },
  up: { x: 0, y: -14 },
  down: { x: 0, y: 14 },
}

export default function ArcadeMachine({ className = "" }) {
  const [tilt, setTilt] = useState({ rotateX: 5, rotateY: -9 })
  const [reducedMotion, setReducedMotion] = useState(false)
  const [credits, setCredits] = useState(0)
  const [modeIndex, setModeIndex] = useState(0)
  const [stickDirection, setStickDirection] = useState("center")
  const [boostActive, setBoostActive] = useState(false)
  const [statusNotice, setStatusNotice] = useState("INITIALIZING INTELLIGENCE")

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const syncPreference = () => setReducedMotion(mediaQuery.matches)

    syncPreference()
    mediaQuery.addEventListener("change", syncPreference)

    return () => mediaQuery.removeEventListener("change", syncPreference)
  }, [])

  const currentMode = WORKSTATION_MODES[modeIndex]
  const stickAngles = JOYSTICK_TILT_MAP[stickDirection] || JOYSTICK_TILT_MAP.center

  const handlePointerMove = (event) => {
    if (reducedMotion) return

    const rect = event.currentTarget.getBoundingClientRect()
    const relativeX = (event.clientX - rect.left) / rect.width - 0.5
    const relativeY = (event.clientY - rect.top) / rect.height - 0.5

    setTilt({
      rotateX: Number((5 - relativeY * 10).toFixed(2)),
      rotateY: Number((-9 + relativeX * 14).toFixed(2)),
    })
  }

  const handlePointerLeave = () => {
    setTilt({ rotateX: 5, rotateY: -9 })
  }

  const handleInsertCoin = () => {
    setCredits((prev) => (prev + 1 > 99 ? 1 : prev + 1))
    setStatusNotice("CREDIT ACCEPTED // CORE READY")
  }

  const handleCycleMode = () => {
    const nextIndex = (modeIndex + 1) % WORKSTATION_MODES.length
    setModeIndex(nextIndex)
    setStickDirection(nextIndex % 2 === 0 ? "left" : "right")
    setStatusNotice(`CHANNEL: ${WORKSTATION_MODES[nextIndex].label}`)
  }

  const handleToggleBoost = () => {
    setBoostActive((prev) => {
      const next = !prev
      setStatusNotice(
        next ? "OVERCLOCK // TURBO PIPELINE" : "INITIALIZING INTELLIGENCE",
      )
      return next
    })
  }

  const handleJoystickStep = () => {
    const directions = ["left", "up", "right", "down", "center"]
    const currentIdx = directions.indexOf(stickDirection)
    const nextDirection = directions[(currentIdx + 1) % directions.length]
    setStickDirection(nextDirection)

    const nextMode = (modeIndex + 1) % WORKSTATION_MODES.length
    setModeIndex(nextMode)
    setStatusNotice(`SECTOR: ${WORKSTATION_MODES[nextMode].label}`)
  }

  const handleJoystickKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      setStickDirection("left")
      setModeIndex((prev) => (prev + WORKSTATION_MODES.length - 1) % WORKSTATION_MODES.length)
      setStatusNotice("JOYSTICK LEFT // PREV MODULE")
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      setStickDirection("right")
      setModeIndex((prev) => (prev + 1) % WORKSTATION_MODES.length)
      setStatusNotice("JOYSTICK RIGHT // NEXT MODULE")
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setStickDirection("up")
      setStatusNotice("JOYSTICK UP // CALIBRATED")
    } else if (event.key === "ArrowDown") {
      event.preventDefault()
      setStickDirection("down")
      setStatusNotice("JOYSTICK DOWN // LOCKED")
    }
  }

  return (
    <div
      className={`arcade-perspective relative mx-auto flex w-full max-w-[270px] flex-col items-center select-none sm:max-w-[300px] ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Subtle ambient glow behind cabinet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 h-44 w-44 rounded-full bg-arcade-accent/15 blur-3xl"
      />

      {/* 3D Cabinet Stage */}
      <div
        className="arcade-cabinet-stage relative w-full"
        style={{
          transform: reducedMotion
            ? "rotateX(4deg) rotateY(-6deg)"
            : `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
        }}
      >
        {/* Right 3D extruded cabinet wall */}
        <div
          aria-hidden="true"
          className="absolute top-3 right-0 bottom-3 hidden w-7 rounded-r-md border border-arcade-accent/35 bg-gradient-to-b from-[#1A1A1A] via-[#121212] to-[#0D0D0D] sm:block"
          style={{
            transform: "translateX(26px) rotateY(76deg)",
            transformOrigin: "left center",
          }}
        >
          <div className="mx-auto mt-6 h-3/4 w-[2px] bg-arcade-accent/45" />
        </div>

        {/* Front Cabinet Face */}
        <div className="arcade-preserve-3d relative rounded-t-2xl rounded-b-lg border-2 border-arcade-accent/70 bg-[#151515] p-3 shadow-[0_18px_40px_rgba(0,0,0,0.75),0_0_24px_rgba(255,107,0,0.18)]">
          {/* Illuminated Top Marquee */}
          <div className="relative mb-2.5 rounded-t-xl border border-arcade-accent/75 bg-[#0D0D0D] px-3 py-2 text-center shadow-[inset_0_0_16px_rgba(255,107,0,0.28)]">
            <div className="mb-1 flex items-center justify-between">
              <span className="h-1.5 w-3 bg-arcade-accent" />
              <span className="font-mono text-[8px] font-bold tracking-[0.28em] text-arcade-secondary">
                ARCADE UNIT // 01
              </span>
              <span className="h-1.5 w-3 bg-arcade-accent" />
            </div>

            <p className="font-mono text-xs font-black tracking-[0.14em] text-arcade-text sm:text-[13px]">
              AI ENGINEERING LAB
            </p>
          </div>

          {/* CRT Monitor Housing */}
          <div className="rounded-lg border border-[#303030] bg-[#0D0D0D] p-2">
            <div className="arcade-crt-screen relative overflow-hidden rounded-md border border-arcade-accent/45 px-3 py-3.5">
              <div aria-hidden="true" className="arcade-scanlines absolute inset-0" />

              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between font-mono text-[9px] text-arcade-secondary">
                  <span>{currentMode.label}</span>
                  <span>
                    CR:{String(credits).padStart(2, "0")}
                  </span>
                </div>

                {/* Pixel neural wireframe SVG */}
                <svg
                  viewBox="0 0 180 48"
                  className="mx-auto h-11 w-full"
                  aria-hidden="true"
                >
                  <g
                    stroke={boostActive ? "#FFAA00" : "#FF6B00"}
                    strokeWidth="1.3"
                    strokeOpacity="0.6"
                  >
                    <line x1="22" y1="24" x2="64" y2="12" />
                    <line x1="22" y1="24" x2="64" y2="36" />
                    <line x1="64" y1="12" x2="116" y2="12" />
                    <line x1="64" y1="12" x2="116" y2="36" />
                    <line x1="64" y1="36" x2="116" y2="12" />
                    <line x1="64" y1="36" x2="116" y2="36" />
                    <line x1="116" y1="12" x2="158" y2="24" />
                    <line x1="116" y1="36" x2="158" y2="24" />
                  </g>

                  {[
                    { x: 22, y: 24, c: "#FFAA00" },
                    { x: 64, y: 12, c: "#FF6B00" },
                    { x: 64, y: 36, c: "#FF6B00" },
                    { x: 116, y: 12, c: "#FFF1D6" },
                    { x: 116, y: 36, c: "#FFAA00" },
                    { x: 158, y: 24, c: "#FF6B00" },
                  ].map((node, index) => (
                    <rect
                      key={index}
                      x={node.x - 4}
                      y={node.y - 4}
                      width="8"
                      height="8"
                      fill="#0D0D0D"
                      stroke={node.c}
                      strokeWidth="2"
                    />
                  ))}
                </svg>

                <div className="border-t border-arcade-accent/25 pt-2 text-center">
                  <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-arcade-accent">
                    INSERT COIN
                  </p>
                  <p
                    aria-live="polite"
                    className="mt-1 truncate font-mono text-[9px] tracking-[0.14em] text-arcade-text"
                  >
                    {statusNotice}
                  </p>
                  <p className="mt-0.5 font-mono text-[8px] tracking-widest text-arcade-text-muted">
                    {currentMode.sub}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Angled Control Deck */}
          <div
            className="mt-2.5 flex items-center justify-between gap-3 rounded-md border border-arcade-accent/40 bg-[#1A1A1A] px-3.5 py-2.5 shadow-inner"
            style={{ transform: "translateZ(10px)" }}
          >
            {/* Interactive Joystick */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleJoystickStep}
                onKeyDown={handleJoystickKeyDown}
                aria-label={`Arcade joystick, direction ${stickDirection}. Click or use arrow keys to switch telemetry mode.`}
                title="Move joystick (Click or Arrow keys)"
                className="group relative flex h-11 w-11 items-center justify-center rounded-full border border-[#303030] bg-[#0D0D0D] transition hover:border-arcade-accent/70"
              >
                <span
                  aria-hidden="true"
                  className="absolute h-5 w-5 rounded-full border border-arcade-accent/30 bg-[#151515]"
                />
                <span
                  aria-hidden="true"
                  className="relative flex h-5 w-5 items-center justify-center rounded-full bg-arcade-accent shadow-[0_0_10px_rgba(255,107,0,0.65)] transition-transform duration-150"
                  style={{
                    transform: `translate3d(${stickAngles.x * 0.35}px, ${stickAngles.y * 0.35}px, 0)`,
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-arcade-text/80" />
                </span>
              </button>

              <span className="hidden font-mono text-[8px] tracking-widest text-arcade-text-muted sm:inline">
                STICK
              </span>
            </div>

            {/* Interactive Neon-Orange Arcade Buttons */}
            <div
              className="flex items-center gap-2"
              role="group"
              aria-label="Arcade cabinet action buttons"
            >
              <button
                type="button"
                onClick={handleInsertCoin}
                aria-label="Insert coin credit"
                title="Insert Coin"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-arcade-text/40 bg-arcade-accent font-mono text-[8px] font-black text-arcade-bg shadow-[0_3px_0_#9A3D00,0_0_10px_rgba(255,107,0,0.45)] transition hover:bg-arcade-secondary active:translate-y-0.5 active:shadow-[0_1px_0_#9A3D00]"
              >
                $
              </button>

              <button
                type="button"
                onClick={handleCycleMode}
                aria-label="Switch AI channel mode"
                title="Switch Channel"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-arcade-text/40 bg-arcade-secondary font-mono text-[8px] font-black text-arcade-bg shadow-[0_3px_0_#9A6000,0_0_10px_rgba(255,170,0,0.4)] transition hover:bg-arcade-highlight active:translate-y-0.5 active:shadow-[0_1px_0_#9A6000]"
              >
                M
              </button>

              <button
                type="button"
                onClick={handleToggleBoost}
                aria-label="Toggle pipeline boost display"
                aria-pressed={boostActive}
                title="Toggle Boost"
                className={`flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[8px] font-black text-arcade-bg shadow-[0_3px_0_#9A6000] transition active:translate-y-0.5 active:shadow-[0_1px_0_#9A6000] ${
                  boostActive
                    ? "border-arcade-text bg-arcade-text shadow-[0_3px_0_#A38B60,0_0_12px_rgba(255,241,214,0.55)]"
                    : "border-arcade-text/40 bg-arcade-highlight"
                }`}
              >
                B
              </button>
            </div>
          </div>

          {/* Lower Coin Door Panel */}
          <div className="mt-2.5 flex items-center justify-between rounded-b border border-[#303030] bg-[#0D0D0D] px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleInsertCoin}
                aria-label="Coin slot — click to insert coin"
                className="flex h-6 w-9 items-center justify-center rounded-sm border border-arcade-accent/55 bg-[#151515] font-mono text-[8px] font-bold text-arcade-accent transition hover:border-arcade-secondary hover:text-arcade-secondary"
              >
                25¢
              </button>
              <span className="font-mono text-[8px] tracking-widest text-arcade-text-muted">
                CREDITS: {String(credits).padStart(2, "0")}
              </span>
            </div>

            {/* Ventilation Louvers */}
            <div aria-hidden="true" className="flex flex-col gap-1">
              <span className="h-[2px] w-7 bg-[#303030]" />
              <span className="h-[2px] w-7 bg-[#303030]" />
              <span className="h-[2px] w-7 bg-[#303030]" />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Ambient Floor Reflection */}
      <div
        aria-hidden="true"
        className="mt-2 h-2.5 w-3/4 rounded-full bg-arcade-accent/25 blur-md"
      />
    </div>
  )
}
