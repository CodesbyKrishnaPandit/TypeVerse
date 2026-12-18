import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Crosshair,
  Gauge,
  Keyboard,
  RotateCcw,
  Settings2,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PRACTICE_CATEGORY_META } from '../../config/modes'
import { useApp } from '../../hooks/useApp'
import { generateWeakKeyDrill, getWeakestKeys, labelForKey } from '../../services/analytics/keyStats'
import type {
  PracticeCategoryOrCustom,
  PracticeRecord,
  RecordPracticeOutcome,
} from '../../types'
import { formatDecimal, formatSeconds } from '../../utils/format'
import { ProgressBar } from '../ui/ProgressBar'
import { StatCard } from '../ui/StatCard'

interface PracticeResultsProps {
  record: PracticeRecord
  outcome: RecordPracticeOutcome
  wordsTyped: number
  onRetry: () => void
  onChangeSetup: () => void
  onStartDrill: () => void
}

function categoryLabel(category: PracticeCategoryOrCustom): string {
  return PRACTICE_CATEGORY_META[category].label
}

export function PracticeResults({
  record,
  outcome,
  wordsTyped,
  onRetry,
  onChangeSetup,
  onStartDrill,
}: PracticeResultsProps) {
  const { data } = useApp()
  const weakest = useMemo(() => getWeakestKeys(data.keyStats, 4), [data.keyStats])
  const drill = useMemo(() => generateWeakKeyDrill(data.keyStats), [data.keyStats])
  const previous = outcome.previousBestWpm
  const delta = previous === null ? null : record.wpm - previous

  return (
    <div className="space-y-5">
      <section className="panel relative overflow-hidden p-5 sm:p-7">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Session complete
            </p>
            <h2 className="mt-2 text-xl font-semibold text-white sm:text-2xl">
              {categoryLabel(record.category)} · {record.durationSec}s timer
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {record.elapsedSec < record.durationSec
                ? `Ended after ${formatSeconds(record.elapsedSec)} of the ${record.durationSec}s timer.`
                : `You typed for the full ${record.durationSec} seconds.`}
            </p>
          </div>
          {outcome.newBest && (
            <span className="badge border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-amber-200">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              NEW BEST!
            </span>
          )}
        </div>

        <div className="relative mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Net WPM
            </p>
            <p className="mt-1 text-5xl font-bold leading-none tabular-nums text-white sm:text-6xl">
              {formatDecimal(record.wpm, 1)}
            </p>
            <p className="mt-3 text-sm text-slate-400">
              {previous === null ? (
                <>First recorded result for this category and timer — this is now your benchmark.</>
              ) : (
                <>
                  Previous best: <span className="font-medium text-slate-200">{formatDecimal(previous, 1)} WPM</span>
                  {delta !== null && (
                    <>
                      {' · '}
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          delta > 0 ? 'text-emerald-300' : delta < 0 ? 'text-slate-400' : 'text-slate-300'
                        }`}
                      >
                        <TrendingUp
                          className={`h-3.5 w-3.5 ${delta < 0 ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                        {delta > 0 ? '+' : ''}
                        {formatDecimal(delta, 1)} WPM
                      </span>
                    </>
                  )}
                </>
              )}
            </p>
            <div className="mt-4 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Accuracy</span>
                <span className="font-semibold tabular-nums text-white">
                  {formatDecimal(record.accuracy, 1)}%
                </span>
              </div>
              <ProgressBar
                value={record.accuracy}
                max={100}
                color={record.accuracy >= 95 ? '#34d399' : record.accuracy >= 85 ? '#fbbf24' : '#f87171'}
                height={6}
                className="mt-2"
                label="Session accuracy"
              />
              <p className="mt-2 text-[11px] text-slate-500">
                {record.correctChars} correct of {record.totalChars} keystrokes
                {record.incorrectChars > 0 ? ` · ${record.incorrectChars} incorrect` : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 self-start sm:grid-cols-2">
            <StatCard
              label="Gross WPM"
              value={formatDecimal(record.grossWpm, 1)}
              icon={Gauge}
              iconClass="bg-sky-400/10 text-sky-300"
            />
            <StatCard
              label="CPM"
              value={formatDecimal(record.cpm, 0)}
              icon={Keyboard}
              iconClass="bg-violet-400/10 text-violet-300"
            />
            <StatCard
              label="Correct chars"
              value={record.correctChars}
              icon={CheckCircle2}
              iconClass="bg-emerald-400/10 text-emerald-300"
            />
            <StatCard
              label="Incorrect keys"
              value={record.incorrectChars}
              icon={XCircle}
              iconClass="bg-red-400/10 text-red-300"
            />
            <StatCard
              label="Time used"
              value={formatSeconds(record.elapsedSec)}
              hint={`of ${record.durationSec}s`}
              icon={Clock}
              iconClass="bg-cyan-400/10 text-cyan-300"
            />
            <StatCard
              label="Words completed"
              value={wordsTyped}
              icon={Target}
              iconClass="bg-amber-400/10 text-amber-300"
            />
          </div>
        </div>

        {outcome.daily.newlyCompleted && (
          <div className="relative mt-5 flex items-center gap-3 rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-3">
            <CalendarCheck className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
            <p className="text-sm text-emerald-100">
              Daily challenge complete:{' '}
              <span className="font-semibold">{outcome.daily.challenge.title}</span> — reward applied
              once, {outcome.daily.streak}-day streak. Repeating this challenge today will not grant
              duplicate rewards.
            </p>
          </div>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="panel p-5">
          <div className="flex items-center gap-2">
            <Crosshair className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-100">Keys to watch next</h3>
          </div>
          {weakest.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              No weak keys detected yet. Keep typing — keys with repeated mistakes and at least 4
              attempts will show up here with personalized tips.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {weakest.map((item) => (
                <li
                  key={item.key}
                  className="rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="kbd min-w-8 justify-center px-2 py-1 font-mono text-sm font-semibold text-white">
                      {labelForKey(item.key)}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-red-300">
                      {formatDecimal(item.accuracy, 0)}% accuracy
                    </span>
                    <span className="ml-auto text-[11px] text-slate-500">
                      {item.incorrect} miss{item.incorrect === 1 ? '' : 'es'} / {item.attempts}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.tip}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel flex flex-col p-5">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-100">What next?</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {drill
              ? 'Turn your weakest keys into a personalized drill of key pairs and real words.'
              : 'Complete a few more sessions to unlock a personalized weak-key drill.'}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" className="btn btn-primary w-full" onClick={onRetry}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <button
              type="button"
              className="btn btn-violet w-full"
              onClick={onStartDrill}
              disabled={!drill}
            >
              <Crosshair className="h-4 w-4" aria-hidden="true" />
              Start weak-key drill
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-secondary w-full" onClick={onChangeSetup}>
                <Settings2 className="h-4 w-4" aria-hidden="true" />
                Change setup
              </button>
              <Link to="/stats" className="btn btn-ghost w-full">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                Stats
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
