import { useState } from "react"

const SIZE_MAP = {
  sm: { box: "h-9 w-9", depth: 3 },
  md: { box: "h-12 w-12", depth: 4 },
  lg: { box: "h-16 w-16", depth: 5 },
}

function CoinFaceSvg({ flipped = false }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-full w-full"
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="22"
        fill="#151515"
        stroke="#FF6B00"
        strokeWidth="2.5"
      />
      <circle
        cx="24"
        cy="24"
        r="17"
        fill="#0D0D0D"
        stroke="#FFAA00"
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />
      {/* Pixel corner accents */}
      <rect x="22" y="9" width="4" height="3" fill="#FFAA00" />
      <rect x="22" y="36" width="4" height="3" fill="#FFAA00" />
      <rect x="9" y="22" width="3" height="4" fill="#FF6B00" />
      <rect x="36" y="22" width="3" height="4" fill="#FF6B00" />

      {flipped ? (
        <g fill="#FFF1D6">
          <rect x="19" y="15" width="10" height="3" />
          <rect x="22" y="18" width="4" height="12" />
          <rect x="18" y="30" width="12" height="3" />
        </g>
      ) : (
        <g fill="#FFF1D6">
          {/* Pixelated 'AI' mark */}
          <rect x="14" y="17" width="3" height="14" />
          <rect x="17" y="17" width="4" height="3" />
          <rect x="21" y="17" width="3" height="14" />
          <rect x="17" y="23" width="4" height="3" />
          <rect x="28" y="17" width="6" height="3" />
          <rect x="30" y="20" width="3" height="8" />
          <rect x="28" y="28" width="6" height="3" />
        </g>
      )}
    </svg>
  )
}

export default function FloatingCoin({
  size = "md",
  interactive = false,
  label = "Arcade AI token",
  onClick,
  className = "",
}) {
  const [pulseCount, setPulseCount] = useState(0)
  const config = SIZE_MAP[size] || SIZE_MAP.md

  const handleActivate = () => {
    setPulseCount((prev) => prev + 1)
    if (onClick) {
      onClick()
    }
  }

  const coinContent = (
    <div
      className={`arcade-perspective inline-flex items-center justify-center ${config.box}`}
    >
      <div
        className={`arcade-preserve-3d arcade-coin-spin relative h-full w-full ${
          pulseCount > 0 ? "scale-105" : ""
        }`}
      >
        <div
          className="arcade-backface-hidden absolute inset-0 rounded-full"
          style={{
            transform: `translateZ(${config.depth}px)`,
            filter: "drop-shadow(0 0 10px rgba(255, 107, 0, 0.32))",
          }}
        >
          <CoinFaceSvg />
        </div>

        <div
          className="absolute inset-0 rounded-full border-2 border-arcade-secondary/60 bg-arcade-accent/20"
          style={{ transform: "translateZ(0px)" }}
        />

        <div
          className="arcade-backface-hidden absolute inset-0 rounded-full"
          style={{
            transform: `rotateY(180deg) translateZ(${config.depth}px)`,
            filter: "drop-shadow(0 0 10px rgba(255, 170, 0, 0.28))",
          }}
        >
          <CoinFaceSvg flipped />
        </div>
      </div>
    </div>
  )

  if (!interactive) {
    return (
      <span aria-hidden="true" className={`inline-flex ${className}`}>
        {coinContent}
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={handleActivate}
      aria-label={label}
      title={label}
      className={`group inline-flex items-center justify-center rounded-full p-1 transition-transform hover:scale-110 active:scale-95 ${className}`}
    >
      {coinContent}
    </button>
  )
}
