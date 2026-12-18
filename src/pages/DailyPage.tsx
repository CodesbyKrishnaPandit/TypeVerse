import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  Keyboard,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { MODE_ICONS } from '../components/ui/icons'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { MODE_META } from '../config/modes'
import { useApp } from '../hooks/useApp'
import { formatChallengeProgress } from '../services/daily/challenge'
import type { ChallengeType } from '../types'
import {
  formatDecimal,
  formatLongDate,
  formatNumber,
  formatTimeOfDay,
} from '../utils/format'

const TYPE_META: Record<ChallengeType, { label: string; icon: typeof Target; accent: string }> = {
  wpm: { label: 'Speed', icon: Sparkles, accent: '#22d3ee' },
  accuracy: { label: 'Accuracy', icon: Target, accent: '#a78bfa' },
  words: { label: 'Words', icon: Keyboard, accent: '#38bdf8' },
  level: { label: 'Level', icon: Trophy, accent: '#fbbf24' },
  score: { label: 'Score', icon: Award, accent: '#fb923c' },
  sentences: { label: 'Sentences', icon: CheckCircle2, accent: '#34d399' },
}

function badgeLabel(id: string): { date: string; label: string } {
  const [date, type] = id.split(':')
  const meta = TYPE_META[type as ChallengeType]
  return { date, label: meta ? `${meta.label} challenge` : 'Daily challenge' }
}

export function DailyPage() {
  const { data, dailyDef, dailyState } = useApp()
  const typeMeta = TYPE_META[dailyDef.type]
  const TypeIcon = typeMeta.icon
  const ModeIcon = dailyDef.mode ? MODE_ICONS[dailyDef.mode] : Keyboard
  const completed = dailyState.completed
  const pct = completed
    ? 100
    : Math.min(100, dailyState.target > 0 ? (dailyState.progress / dailyState.target) * 100 : 0)

  const cta = dailyDef.mode
    ? { to: `/play/${dailyDef.mode}`, label: `Play ${MODE_META[dailyDef.mode].name}` }
    : { to: '/practice', label: 'Open Practice' }

  const recentBadges = [...data.badges].reverse()

  return (
    <div>
      <PageHeader
        eyebrow="Daily Challenge"
        title="Today's Mission"
        description="A new date-seeded challenge every local day. Progress is saved automatically and rewards are granted exactly once."
        actions={
          <span className="badge border border-orange-300/25 bg-orange-400/10 text-orange-200">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            {data.dailyStreak}-day streak
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <section className="panel relative overflow-hidden p-5 sm:p-7">
            <div className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
            <div className="relative">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                    style={{
                      background: `${typeMeta.accent}1f`,
                      borderColor: `${typeMeta.accent}4d`,
                      color: typeMeta.accent,
                    }}
                  >
                    <TypeIcon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: typeMeta.accent }}>
                      {typeMeta.label} challenge · {formatLongDate(dailyDef.date)}
                    </p>
                    <h2 className="mt-0.5 text-xl font-semibold text-white sm:text-2xl">{dailyDef.title}</h2>
                  </div>
                </div>
                {completed ? (
                  <span className="badge border border-emerald-300/30 bg-emerald-400/15 text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Completed
                  </span>
                ) : (
                  <span className="badge border border-amber-300/25 bg-amber-400/10 text-amber-200">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    In progress
                  </span>
                )}
              </div>

              <p className="mt-5 text-sm leading-relaxed text-slate-300 sm:text-[15px]">{dailyDef.description}</p>
              <p className="mt-2 text-xs text-slate-500">
                Objective: <span className="text-slate-300">{dailyDef.objective}</span>
              </p>

              <div className="mt-6">
                <div className="mb-2 flex items-end justify-between gap-3">
                  <span className="text-xs font-medium text-slate-400">Today&apos;s progress</span>
                  <span className="text-lg font-semibold tabular-nums text-white">
                    {formatChallengeProgress(dailyDef, dailyState.progress)}
                  </span>
                </div>
                <ProgressBar
                  value={pct}
                  max={100}
                  color={completed ? '#34d399' : typeMeta.accent}
                  height={9}
                  label="Daily challenge progress"
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    {dailyDef.type === 'words' || dailyDef.type === 'sentences'
                      ? 'Accumulates across sessions today.'
                      : 'Best qualifying session today counts.'}
                  </span>
                  <span>{formatDecimal(pct, 0)}% complete</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-400/[0.07] px-3.5 py-3 text-xs text-amber-100">
                <Award className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <span>
                  <span className="font-semibold">Reward:</span> {dailyDef.reward}
                </span>
                <span className="text-amber-200/60">·</span>
                {completed ? (
                  <span className="text-emerald-200">
                    Applied{dailyState.completedAt ? ` at ${formatTimeOfDay(dailyState.completedAt)}` : ''} — no
                    duplicate rewards on repeat attempts.
                  </span>
                ) : (
                  <span className="text-amber-200/80">Unlocks the moment you hit the target.</span>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link to={cta.to} className="btn btn-primary px-5 py-2.5">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  {cta.label}
                </Link>
                {dailyDef.type === 'words' && (
                  <Link to="/play/word" className="btn btn-secondary px-4 py-2.5">
                    <ModeIcon className="h-4 w-4" style={{ color: MODE_META.word.accent }} aria-hidden="true" />
                    Play Word Warrior
                  </Link>
                )}
                <Link to="/practice" className="btn btn-ghost px-4 py-2.5">
                  Open Practice
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          <section className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-100">Daily badges</h3>
              </div>
              <span className="text-[11px] text-slate-500">
                {data.badges.length} earned · best streak {data.bestDailyStreak}
              </span>
            </div>
            {recentBadges.length === 0 ? (
              <EmptyState
                className="mt-4"
                icon={Award}
                title="No daily badges yet"
                description="Complete today's challenge to earn your first badge. Each daily challenge pays out once — repeats never grant duplicates."
              />
            ) : (
              <>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {recentBadges.slice(0, 9).map((id) => {
                    const info = badgeLabel(id)
                    return (
                      <div
                        key={id}
                        className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-3"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
                          <Award className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-100">{info.label}</p>
                          <p className="text-[11px] text-slate-500">{formatLongDate(info.date)}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <p className="mt-3 text-[11px] text-slate-500">
                  Showing the {Math.min(recentBadges.length, 9)} most recent of {recentBadges.length} badge
                  {recentBadges.length === 1 ? '' : 's'}; the latest 120 are kept in local storage.
                </p>
              </>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-100">Streak</h3>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-orange-300/20 bg-orange-400/10 p-3.5 text-center">
                <p className="text-3xl font-bold leading-none tabular-nums text-orange-200">{data.dailyStreak}</p>
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-orange-200/70">
                  Current days
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5 text-center">
                <p className="text-3xl font-bold leading-none tabular-nums text-white">{data.bestDailyStreak}</p>
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Best streak
                </p>
              </div>
            </div>
            <p className="mt-3.5 text-xs leading-relaxed text-slate-400">
              {data.lastDailyCompletedDate === dailyDef.date
                ? 'Today is locked in. Come back tomorrow to extend your streak — consecutive local days build it up.'
                : data.dailyStreak > 0
                  ? 'Finish today’s challenge to keep your streak alive. Missing a day resets it to 1 on your next completion.'
                  : 'Complete today’s challenge to start a streak.'}
            </p>
            {data.lastDailyCompletedDate && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                <CalendarCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Last completed {formatLongDate(data.lastDailyCompletedDate)}
              </p>
            )}
          </section>

          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-100">How daily challenges work</h3>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-400">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400" />
                Today&apos;s challenge is derived deterministically from the local date, so the same day
                always produces the same mission.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400" />
                {dailyDef.type === 'words'
                  ? 'Correctly typed words in Practice plus words destroyed in Word Warrior both add to today’s total.'
                  : dailyDef.type === 'sentences'
                    ? 'Each sentence target destroyed in Sentence Strike adds to today’s total.'
                    : dailyDef.type === 'wpm'
                      ? 'Only timed Practice sessions of 30 seconds or longer qualify; your best result of the day counts.'
                      : dailyDef.type === 'accuracy'
                        ? `Requires a single ${dailyDef.mode ? MODE_META[dailyDef.mode].name : 'arcade'} run with at least ${dailyDef.minTargets ?? 1} targets destroyed.`
                        : 'Your best qualifying run today counts across all attempts.'}
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400" />
                Progress and completion are stored locally and survive page reloads. A completed daily
                is rewarded once — repeating it never grants duplicate rewards.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400" />
                The challenge resets at local midnight (new date, new mission) while your badge
                history and streak are kept.
              </li>
            </ul>
            <p className="mt-3 text-[11px] text-slate-500">
              Today: {formatNumber(dailyState.progress)} / {formatNumber(dailyState.target)} {dailyDef.unit}.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
