import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  BarChart3,
  CalendarCheck,
  CircleCheck,
  Clock,
  Gauge,
  RotateCcw,
  Skull,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MODE_META } from '../../config/modes'
import type { GameResult, RecordGameOutcome } from '../../types'
import { formatDuration, formatNumber } from '../../utils/format'
import { MODE_ICONS } from '../ui/icons'

interface GameOverOverlayProps {
  result: GameResult
  outcome: RecordGameOutcome
  onRestart: () => void
  onExit: () => void
}

function MiniStat({
  label,
  value,
  icon: Icon,
  accent = 'text-cyan-300',
}: {
  label: string
  value: string
  icon: typeof Clock
  accent?: string
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-black/25 px-3 py-2">
      <Icon className={`h-4 w-4 shrink-0 ${accent}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-base font-semibold leading-tight tabular-nums text-white">{value}</p>
      </div>
    </div>
  )
}

export function GameOverOverlay({ result, outcome, onRestart, onExit }: GameOverOverlayProps) {
  const meta = MODE_META[result.mode]
  const ModeIcon = MODE_ICONS[result.mode]
  const { daily, personalBestBefore, leaderboardRank, newBest, newBestLabels } = outcome

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
        return
      }
      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      event.preventDefault()
      onRestart()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onRestart])

  return (
    <AnimatePresence>
      <motion.div
        className="scroll-thin absolute inset-0 z-30 flex justify-center overflow-y-auto bg-[#020612b8] p-3 backdrop-blur-sm sm:items-center sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        role="dialog"
        aria-modal="true"
        aria-label="Game over results"
      >
        <motion.div
          className="panel-solid my-auto w-full max-w-2xl p-4 sm:p-6"
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25, ease: 'easeOut', delay: 0.04 }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-red-400/30 bg-red-500/15 text-red-300">
                <Skull className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow text-red-300/90">Hull integrity lost</p>
                <h2 className="mt-0.5 text-xl font-semibold text-white sm:text-2xl">Game Over</h2>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              {newBest && (
                <motion.span
                  className="badge border border-amber-300/40 bg-amber-400/15 text-amber-200"
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.22, type: 'spring', stiffness: 320, damping: 16 }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  NEW BEST!
                </motion.span>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <ModeIcon className="h-3.5 w-3.5" style={{ color: meta.accent }} aria-hidden="true" />
                {meta.name}
              </span>
            </div>
          </div>

          {newBest && newBestLabels.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {newBestLabels.map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200"
                >
                  {label}
                </span>
              ))}
            </div>
          )}

          {/* Headline result */}
          <div className="mt-3.5 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-cyan-400/[0.08] via-transparent to-violet-500/[0.08] px-4 py-3.5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Final score
                </p>
                <p className="mt-1 text-3xl font-bold leading-none tabular-nums text-white sm:text-4xl">
                  {formatNumber(result.score)}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-5 text-right sm:gap-7">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Level</p>
                  <p className="mt-1 text-xl font-semibold leading-none tabular-nums text-cyan-200">
                    {result.level}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">WPM</p>
                  <p className="mt-1 text-xl font-semibold leading-none tabular-nums text-emerald-200">
                    {result.wpm.toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Accuracy</p>
                  <p className="mt-1 text-xl font-semibold leading-none tabular-nums text-violet-200">
                    {result.accuracy.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              {result.correctChars} correct of {result.totalChars} keystrokes
              {result.mode === 'word' ? ` · ${result.wordsCompleted} word${result.wordsCompleted === 1 ? '' : 's'} destroyed` : ''}
              {result.mode === 'sentence'
                ? ` · ${result.sentencesCompleted} sentence${result.sentencesCompleted === 1 ? '' : 's'} destroyed`
                : ''}
              {' · '}Previous best: {formatNumber(personalBestBefore.bestScore)} pts · Level{' '}
              {personalBestBefore.bestLevel} · {personalBestBefore.bestWpm.toFixed(1)} WPM
            </p>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat
              label="Targets"
              value={formatNumber(result.targetsDestroyed)}
              icon={Target}
              accent="text-cyan-300"
            />
            <MiniStat
              label="Max combo"
              value={formatNumber(result.maxCombo)}
              icon={Zap}
              accent="text-amber-300"
            />
            <MiniStat
              label="Time"
              value={formatDuration(result.durationMs)}
              icon={Clock}
              accent="text-emerald-300"
            />
            <MiniStat
              label="Gross WPM"
              value={result.grossWpm.toFixed(1)}
              icon={Gauge}
              accent="text-sky-300"
            />
          </div>

          {/* Progression notices */}
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <Trophy className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              {leaderboardRank !== null ? (
                <p className="text-xs leading-snug text-slate-300">
                  Entered the local leaderboard at{' '}
                  <span className="font-semibold text-amber-200">#{leaderboardRank}</span>
                </p>
              ) : (
                <p className="text-xs leading-snug text-slate-400">
                  Outside the local Top 10 this run — keep pushing.
                </p>
              )}
            </div>
            {daily.newlyCompleted ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-3 py-2.5">
                <CalendarCheck className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <p className="text-xs leading-snug text-emerald-100">
                  Daily challenge complete!{' '}
                  <span className="font-semibold">{daily.challenge.title}</span> · {daily.streak}-day
                  streak
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                <CircleCheck className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <p className="text-xs leading-snug text-slate-400">
                  {daily.challenge.title} — view your progress on the Daily Challenge page.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button type="button" className="btn btn-ghost px-3 py-2" onClick={onExit}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Arcade
              </button>
              <Link to="/stats" className="btn btn-ghost px-3 py-2">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                Stats
              </Link>
            </div>
            <button type="button" className="btn btn-primary px-5 py-2.5" onClick={onRestart}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Play again
              <span className="ml-1 hidden rounded-md border border-white/25 px-1.5 py-0.5 text-[10px] font-semibold opacity-80 sm:inline">
                Enter
              </span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
