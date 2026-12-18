import { Clock, Gauge, Heart, Pause, Target, Zap } from 'lucide-react'
import { MODE_META } from '../../config/modes'
import type { HudState } from '../../game/engine/types'
import { formatDuration, formatNumber } from '../../utils/format'
import { ProgressBar } from '../ui/ProgressBar'
import { MODE_ICONS } from '../ui/icons'

function formatMultiplier(value: number): string {
  return value % 0.5 === 0 ? value.toFixed(1) : value.toFixed(2)
}

export function GameHud({ hud, onPause }: { hud: HudState; onPause: () => void }) {
  const meta = MODE_META[hud.mode]
  const ModeIcon = MODE_ICONS[hud.mode]
  const low = hud.lowHealth && hud.status !== 'gameover'
  const interactive = hud.status === 'running' || hud.status === 'countdown'
  const hpColor = low ? '#f87171' : hud.hp > 60 ? '#34d399' : '#fbbf24'

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-2.5 sm:p-4">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-2">
        {/* Left: pause button + mode badge */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onPause}
            disabled={!interactive}
            aria-label="Pause game"
            title="Pause (Esc)"
            className="icon-btn h-10 w-10 border-white/10 bg-[#070d1c]/80 backdrop-blur disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Pause className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#070d1c]/80 px-3 py-2 backdrop-blur md:flex">
            <ModeIcon className="h-4 w-4" style={{ color: meta.accent }} aria-hidden="true" />
            <div className="leading-tight">
              <p className="text-xs font-semibold text-slate-100">{meta.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">{meta.tagline}</p>
            </div>
          </div>
        </div>

        {/* Center: score, level progress and live metrics */}
        <div className="flex min-w-0 flex-col items-center rounded-2xl border border-white/10 bg-[#070d1c]/80 px-3 py-2 backdrop-blur sm:px-5">
          <div className="flex items-baseline gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Score
            </span>
            <span className="text-xl font-bold leading-none tabular-nums text-white sm:text-2xl">
              {formatNumber(hud.score)}
            </span>
            <span className="rounded-md bg-cyan-400/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-cyan-200">
              LV {hud.level}
            </span>
          </div>
          <ProgressBar
            value={hud.levelProgress}
            max={1}
            color="#22d3ee"
            height={5}
            className="mt-2 w-40 sm:w-60"
            label="Level progress"
          />
          <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-400 sm:gap-3 sm:text-[11px]">
            <span className="inline-flex items-center gap-1">
              <Gauge className="h-3 w-3 text-cyan-300" aria-hidden="true" />
              <span className="font-semibold tabular-nums text-slate-100">{hud.wpm.toFixed(1)}</span>
              WPM
            </span>
            <span className="h-3 w-px bg-white/10" aria-hidden="true" />
            <span className="inline-flex items-center gap-1">
              <Target className="h-3 w-3 text-violet-300" aria-hidden="true" />
              <span className="font-semibold tabular-nums text-slate-100">
                {hud.accuracy.toFixed(1)}%
              </span>
              ACC
            </span>
            <span className="h-3 w-px bg-white/10" aria-hidden="true" />
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-emerald-300" aria-hidden="true" />
              <span className="font-semibold tabular-nums text-slate-100">
                {formatDuration(hud.elapsedMs)}
              </span>
            </span>
          </div>
        </div>

        {/* Right: health + combo */}
        <div className="flex flex-col items-end gap-1.5">
          <div
            className={`w-28 rounded-2xl border px-2.5 py-2 backdrop-blur sm:w-48 sm:px-3.5 ${
              low
                ? 'border-red-400/60 bg-red-950/60 shadow-[0_0_24px_-6px_rgba(248,113,113,0.6)]'
                : 'border-white/10 bg-[#070d1c]/80'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">
              <span
                className={`inline-flex items-center gap-1 ${
                  low ? 'text-red-300 motion-safe:animate-pulse' : 'text-slate-300'
                }`}
              >
                <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                HP
              </span>
              <span className="tabular-nums text-white">
                {hud.hp}
                <span className="font-normal text-slate-500">/{hud.maxHp}</span>
              </span>
            </div>
            <ProgressBar
              value={hud.hp}
              max={hud.maxHp}
              color={hpColor}
              height={6}
              className="mt-1.5"
              label="Health"
            />
          </div>
          {hud.combo >= 2 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur sm:text-[11px]">
              <Zap className="h-3 w-3 fill-current" aria-hidden="true" />
              Combo {hud.combo}
              <span className="rounded bg-amber-300/20 px-1 tabular-nums text-amber-100">
                ×{formatMultiplier(hud.multiplier)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
