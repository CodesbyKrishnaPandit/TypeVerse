import { AnimatePresence, motion } from 'framer-motion'
import { LogOut, Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { MODE_META } from '../../config/modes'
import type { HudState } from '../../game/engine/types'
import { formatNumber } from '../../utils/format'

interface PauseOverlayProps {
  hud: HudState
  onResume: () => void
  onRestart: () => void
  onQuit: () => void
}

export function PauseOverlay({ hud, onResume, onRestart, onQuit }: PauseOverlayProps) {
  const resumeRef = useRef<HTMLButtonElement>(null)
  const visible = hud.status === 'paused'
  const meta = MODE_META[hud.mode]

  useEffect(() => {
    if (visible) resumeRef.current?.focus()
  }, [visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#02061299] p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Game paused"
        >
          <motion.div
            className="panel-solid my-auto w-full max-w-md p-5 sm:p-6"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 text-cyan-300">
                <Pause className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">Simulation paused</p>
                <h2 className="mt-1 text-xl font-semibold text-white">{meta.name}</h2>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2 rounded-xl border border-white/[0.06] bg-black/25 p-3 text-center">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Score</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                  {formatNumber(hud.score)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Level</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">{hud.level}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">HP</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                  {hud.hp}/{hud.maxHp}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">WPM</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                  {hud.wpm.toFixed(1)}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] text-slate-400">
              <p className="flex items-center justify-between gap-2">
                <span>Cancel active lock / pause</span>
                <span className="kbd">Esc</span>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span>Slow Motion · Deflector Shield · Space Blast</span>
                <span className="flex gap-1">
                  <span className="kbd">Tab</span>
                  <span className="kbd">Del</span>
                  <span className="kbd">Enter</span>
                </span>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span>Remove last typed character</span>
                <span className="kbd">Backspace</span>
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button ref={resumeRef} type="button" className="btn btn-primary w-full" onClick={onResume}>
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-secondary w-full" onClick={onRestart}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Restart
                </button>
                <button type="button" className="btn btn-ghost w-full" onClick={onQuit}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Quit
                </button>
              </div>
            </div>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-500">
              Game time is frozen while paused. Restarting or quitting discards this run without
              recording it — only runs that end in Game Over are saved to statistics and leaderboards.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
