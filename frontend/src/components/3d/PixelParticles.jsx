const PIXEL_PARTICLES = [
  { id: 1, left: "8%", top: "16%", size: 6, color: "#FF6B00", x: "4px", y: "-12px", duration: "4.8s", delay: "0s" },
  { id: 2, left: "18%", top: "72%", size: 4, color: "#FFAA00", x: "-5px", y: "-10px", duration: "5.4s", delay: "0.7s" },
  { id: 3, left: "27%", top: "28%", size: 5, color: "#FFF1D6", x: "3px", y: "-14px", duration: "6.1s", delay: "1.2s" },
  { id: 4, left: "36%", top: "82%", size: 6, color: "#FF6B00", x: "-4px", y: "-11px", duration: "5.2s", delay: "0.4s" },
  { id: 5, left: "48%", top: "14%", size: 4, color: "#FFAA00", x: "5px", y: "-9px", duration: "4.6s", delay: "1.6s" },
  { id: 6, left: "58%", top: "64%", size: 5, color: "#FF6B00", x: "-3px", y: "-13px", duration: "5.8s", delay: "0.9s" },
  { id: 7, left: "68%", top: "22%", size: 6, color: "#FFAA00", x: "4px", y: "-10px", duration: "5.1s", delay: "1.9s" },
  { id: 8, left: "76%", top: "78%", size: 4, color: "#FFF1D6", x: "-5px", y: "-12px", duration: "6.3s", delay: "0.3s" },
  { id: 9, left: "84%", top: "36%", size: 5, color: "#FF6B00", x: "3px", y: "-14px", duration: "4.9s", delay: "1.4s" },
  { id: 10, left: "91%", top: "68%", size: 6, color: "#FFAA00", x: "-4px", y: "-10px", duration: "5.6s", delay: "0.6s" },
  { id: 11, left: "14%", top: "46%", size: 4, color: "#FF6B00", x: "4px", y: "-8px", duration: "5.9s", delay: "1.1s" },
  { id: 12, left: "63%", top: "86%", size: 5, color: "#FFF1D6", x: "-3px", y: "-11px", duration: "6.0s", delay: "1.7s" },
]

export default function PixelParticles({ count = 12, className = "" }) {
  const safeCount = Math.min(Math.max(Number(count) || 12, 1), 12)
  const items = PIXEL_PARTICLES.slice(0, safeCount)

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {items.map((particle) => (
        <span
          key={particle.id}
          className="arcade-pixel-float absolute block"
          style={{
            left: particle.left,
            top: particle.top,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            backgroundColor: particle.color,
            boxShadow: `0 0 8px ${particle.color}66`,
            "--float-x": particle.x,
            "--float-y": particle.y,
            "--float-duration": particle.duration,
            "--float-delay": particle.delay,
          }}
        />
      ))}
    </div>
  )
}
