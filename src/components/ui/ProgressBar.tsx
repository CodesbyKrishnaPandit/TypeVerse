import type { CSSProperties } from 'react'

interface ProgressBarProps {
  value: number
  max: number
  color?: string
  height?: number
  className?: string
  glow?: boolean
  label?: string
}

export function ProgressBar({
  value,
  max,
  color = '#22d3ee',
  height = 8,
  className = '',
  glow = true,
  label,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100))
  const style: CSSProperties = {
    width: `${pct}%`,
    background: color,
    boxShadow: glow ? `0 0 14px ${color}55` : undefined,
  }
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(safeMax)}
      aria-valuenow={Math.round(Math.max(0, Math.min(value, safeMax)))}
      className={`w-full overflow-hidden rounded-full bg-white/[0.07] ${className}`}
      style={{ height }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={style}
      />
    </div>
  )
}
