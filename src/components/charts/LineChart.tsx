import { ChartLine } from 'lucide-react'
import { useId, useMemo, useState, type MouseEvent } from 'react'

export interface ChartPoint {
  label: string
  value: number
  title?: string
}

interface LineChartProps {
  data: ChartPoint[]
  color?: string
  unit?: string
  formatValue?: (value: number) => string
  emptyTitle?: string
  emptyDescription?: string
  ariaLabel?: string
}

const VB_W = 640
const VB_H = 232
const M = { top: 16, right: 16, bottom: 30, left: 44 }

function niceCeil(value: number): number {
  if (value <= 1) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(value)))
  const frac = value / exp
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 2.5 ? 2.5 : frac <= 5 ? 5 : 10
  return nice * exp
}

function tickLabel(value: number): string {
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(1)
}

function buildLinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  const clampY = (v: number) => Math.min(VB_H - M.bottom, Math.max(M.top, v))
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = clampY(p1.y + (p2.y - p0.y) / 6)
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = clampY(p2.y - (p3.y - p1.y) / 6)
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  return d
}

export function LineChart({
  data,
  color = '#22d3ee',
  unit = '',
  formatValue,
  emptyTitle = 'No data yet',
  emptyDescription = 'Play a session to start building your progression chart.',
  ariaLabel,
}: LineChartProps) {
  const [hover, setHover] = useState<number | null>(null)
  const rawId = useId()
  const gradientId = `chart-grad-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`

  const model = useMemo(() => {
    const plotW = VB_W - M.left - M.right
    const plotH = VB_H - M.top - M.bottom
    const maxVal = Math.max(...data.map((d) => d.value), 0)
    const yMax = niceCeil(Math.max(maxVal * 1.1, 1))
    const n = data.length
    const points = data.map((d, i) => ({
      x: n === 1 ? M.left + plotW / 2 : M.left + (i / (n - 1)) * plotW,
      y: M.top + plotH - (Math.max(0, d.value) / yMax) * plotH,
    }))
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      value: yMax * t,
      y: M.top + plotH - t * plotH,
    }))
    return { plotW, plotH, yMax, points, ticks, baseline: M.top + plotH }
  }, [data])

  if (data.length === 0) {
    return (
      <div className="flex h-[208px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/15 px-4 text-center">
        <ChartLine className="h-6 w-6 text-slate-600" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-slate-300">{emptyTitle}</p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">{emptyDescription}</p>
      </div>
    )
  }

  const fmt = formatValue ?? ((v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1)))
  const linePath = buildLinePath(model.points)
  const first = model.points[0]
  const last = model.points[model.points.length - 1]
  const areaPath = `${linePath} L ${last.x} ${model.baseline} L ${first.x} ${model.baseline} Z`

  const activeIndex = hover !== null && hover >= 0 && hover < data.length ? hover : null
  const activePoint = activeIndex !== null ? model.points[activeIndex] : null

  const xLabelIndices =
    data.length === 1
      ? [0]
      : data.length === 2
        ? [0, 1]
        : [0, Math.floor((data.length - 1) / 2), data.length - 1]

  const summary = ariaLabel ?? `Line chart with ${data.length} points. Latest value ${fmt(data[data.length - 1].value)}${unit ? ` ${unit}` : ''}.`

  const handleMove = (event: MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const vbX = ((event.clientX - rect.left) / rect.width) * VB_W
    let best = 0
    let bestDist = Infinity
    model.points.forEach((p, i) => {
      const dist = Math.abs(p.x - vbX)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    setHover(best)
  }

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-label={summary}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* horizontal grid + y-axis tick labels */}
        {model.ticks.map((tick, i) => (
          <g key={i}>
            <line
              x1={M.left}
              x2={VB_W - M.right}
              y1={tick.y}
              y2={tick.y}
              stroke="rgba(148,163,184,0.12)"
              strokeDasharray={i === 0 ? undefined : '3 5'}
            />
            <text
              x={M.left - 8}
              y={tick.y + 3.5}
              textAnchor="end"
              fontSize="10.5"
              fill="#64748b"
              fontFamily="inherit"
            >
              {tickLabel(tick.value)}
            </text>
          </g>
        ))}

        {/* area + line */}
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        {/* points */}
        {model.points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={activeIndex === i ? 4.5 : data.length > 24 ? 1.8 : 3}
            fill={activeIndex === i ? '#ffffff' : '#0b1428'}
            stroke={color}
            strokeWidth="2"
          />
        ))}

        {/* hover guide */}
        {activePoint && activeIndex !== null && (
          <g>
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={M.top}
              y2={model.baseline}
              stroke={color}
              strokeOpacity="0.35"
              strokeDasharray="3 4"
            />
            <circle cx={activePoint.x} cy={activePoint.y} r="7" fill={color} fillOpacity="0.18" />
          </g>
        )}

        {/* x-axis labels */}
        {xLabelIndices.map((idx, pos) => {
          const point = model.points[idx]
          if (!point) return null
          const anchor = pos === 0 ? 'start' : pos === xLabelIndices.length - 1 && xLabelIndices.length > 1 ? 'end' : 'middle'
          return (
            <text
              key={`${idx}-${pos}`}
              x={point.x}
              y={VB_H - 8}
              textAnchor={anchor}
              fontSize="10.5"
              fill="#64748b"
              fontFamily="inherit"
            >
              {data[idx].label}
            </text>
          )
        })}
      </svg>

      {activePoint && activeIndex !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-white/10 bg-[#0b1428] px-2.5 py-1.5 text-xs shadow-xl"
          style={{
            left: `clamp(64px, ${(activePoint.x / VB_W) * 100}%, calc(100% - 64px))`,
            top: `${(activePoint.y / VB_H) * 100}%`,
          }}
        >
          <p className="font-semibold tabular-nums text-white">
            {fmt(data[activeIndex].value)}
            {unit ? <span className="ml-1 text-[10px] font-normal text-slate-400">{unit}</span> : null}
          </p>
          <p className="whitespace-nowrap text-[10px] text-slate-400">
            {data[activeIndex].title ?? data[activeIndex].label}
          </p>
        </div>
      )}
    </div>
  )
}
