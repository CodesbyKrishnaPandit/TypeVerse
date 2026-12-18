import {
  Activity,
  BarChart3,
  Clock,
  Crosshair,
  Gauge,
  Gamepad2,
  Keyboard,
  LayoutDashboard,
  Play,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LineChart, type ChartPoint } from '../components/charts/LineChart'
import { KeyInsights } from '../components/stats/KeyInsights'
import { EmptyState } from '../components/ui/EmptyState'
import { MODE_ICONS } from '../components/ui/icons'
import { PageHeader } from '../components/ui/PageHeader'
import { Segmented } from '../components/ui/Segmented'
import { StatCard } from '../components/ui/StatCard'
import { MODE_META, MODE_ORDER, PRACTICE_CATEGORY_META } from '../config/modes'
import { useApp } from '../hooks/useApp'
import {
  getCombinedSessions,
  getModeAverageAccuracy,
  getModeAverageWpm,
  getModeSeries,
  getOverallStats,
  getPracticeAverageAccuracy,
  getPracticeAverageWpm,
  getPracticeSeries,
} from '../services/analytics/selectors'
import type { GameMode, PersistedData, PracticeCategoryOrCustom } from '../types'
import {
  formatDecimal,
  formatDuration,
  formatFriendlyDate,
  formatLongDuration,
  formatNumber,
  formatTimeOfDay,
} from '../utils/format'

type StatsTab = 'overview' | GameMode | 'practice'

function OverviewTab({
  data,
  onSelectTab,
}: {
  data: PersistedData
  onSelectTab: (tab: StatsTab) => void
}) {
  const overall = useMemo(() => getOverallStats(data), [data])

  const { wpmPoints, accPoints, sessionCount } = useMemo(() => {
    const sessions = getCombinedSessions(data)
      .filter((s) => s.wpm > 0 || s.accuracy > 0)
      .slice(0, 20)
      .reverse()
    return {
      sessionCount: sessions.length,
      wpmPoints: sessions.map<ChartPoint>((s) => ({
        label: formatFriendlyDate(s.date),
        value: Math.round(s.wpm * 10) / 10,
        title: `${s.title} · ${formatDecimal(s.wpm, 1)} WPM`,
      })),
      accPoints: sessions.map<ChartPoint>((s) => ({
        label: formatFriendlyDate(s.date),
        value: Math.round(s.accuracy * 10) / 10,
        title: `${s.title} · ${formatDecimal(s.accuracy, 1)}% accuracy`,
      })),
    }
  }, [data])

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Average WPM"
          value={overall.avgWpm > 0 ? formatDecimal(overall.avgWpm, 1) : '—'}
          unit={overall.avgWpm > 0 ? 'WPM' : undefined}
          hint="Across recorded sessions"
          icon={Gauge}
          iconClass="bg-cyan-400/10 text-cyan-300"
        />
        <StatCard
          label="Best WPM"
          value={overall.bestWpm > 0 ? formatDecimal(overall.bestWpm, 1) : '—'}
          unit={overall.bestWpm > 0 ? 'WPM' : undefined}
          hint="Arcade or practice"
          icon={TrendingUp}
          iconClass="bg-emerald-400/10 text-emerald-300"
        />
        <StatCard
          label="Average accuracy"
          value={overall.avgAccuracy > 0 ? formatDecimal(overall.avgAccuracy, 1) : '—'}
          unit={overall.avgAccuracy > 0 ? '%' : undefined}
          hint="Correct ÷ total keystrokes"
          icon={Target}
          iconClass="bg-violet-400/10 text-violet-300"
        />
        <StatCard
          label="Total sessions"
          value={overall.totalSessions}
          hint={`${overall.totalGames} arcade · ${overall.totalPracticeSessions} practice`}
          icon={Activity}
          iconClass="bg-amber-400/10 text-amber-300"
        />
        <StatCard
          label="Time trained"
          value={overall.totalTimeMs > 0 ? formatLongDuration(overall.totalTimeMs) : '—'}
          hint="Arcade + practice combined"
          icon={Clock}
          iconClass="bg-sky-400/10 text-sky-300"
        />
        <StatCard
          label="Targets destroyed"
          value={formatNumber(overall.totalTargetsDestroyed)}
          hint="Across all arcade modes"
          icon={Crosshair}
          iconClass="bg-rose-400/10 text-rose-300"
        />
        <StatCard
          label="Highest level"
          value={overall.highestLevel > 0 ? overall.highestLevel : '—'}
          unit={overall.highestLevelMode ? MODE_META[overall.highestLevelMode].shortName : undefined}
          hint="Each mode tracks its own best level"
          icon={Trophy}
          iconClass="bg-amber-400/10 text-amber-300"
        />
        <StatCard
          label="Games played"
          value={overall.totalGames}
          hint={`${formatNumber(data.badges.length)} daily badge${data.badges.length === 1 ? '' : 's'} earned`}
          icon={Gamepad2}
          iconClass="bg-fuchsia-400/10 text-fuchsia-300"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">WPM trend</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">Net WPM across your last {sessionCount || 20} sessions</p>
            </div>
            <BarChart3 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          </div>
          <div className="mt-3">
            <LineChart
              data={wpmPoints}
              color="#22d3ee"
              unit="WPM"
              emptyTitle="No sessions yet"
              emptyDescription="Play an arcade mode or complete a practice session to start your trend."
              ariaLabel="WPM trend chart"
            />
          </div>
        </div>
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Accuracy trend</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">Keystroke accuracy per session</p>
            </div>
            <Target className="h-4 w-4 text-violet-300" aria-hidden="true" />
          </div>
          <div className="mt-3">
            <LineChart
              data={accPoints}
              color="#a78bfa"
              unit="%"
              formatValue={(v) => `${v.toFixed(1)}%`}
              emptyTitle="No accuracy data yet"
              emptyDescription="Accuracy appears after your first recorded sessions."
              ariaLabel="Accuracy trend chart"
            />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-base font-semibold text-white sm:text-lg">Mode performance</h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Each arcade mode is tracked independently — separate bests, averages and history.
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {MODE_ORDER.map((mode) => {
            const meta = MODE_META[mode]
            const stats = data.modeStats[mode]
            const Icon = MODE_ICONS[mode]
            return (
              <article key={mode} className="panel flex flex-col p-5">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl border"
                    style={{ background: meta.accentSoft, borderColor: `${meta.accent}55`, color: meta.accent }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{meta.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      {stats.gamesPlayed} run{stats.gamesPlayed === 1 ? '' : 's'} ·{' '}
                      {stats.totalTimeMs > 0 ? formatLongDuration(stats.totalTimeMs) : '0s'}
                    </p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-2.5 text-center">
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-slate-500">Best score</dt>
                    <dd className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                      {stats.bestScore > 0 ? formatNumber(stats.bestScore) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-slate-500">Best level</dt>
                    <dd className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                      {stats.bestLevel > 0 ? stats.bestLevel : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-slate-500">Best WPM</dt>
                    <dd className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                      {stats.bestWpm > 0 ? formatDecimal(stats.bestWpm, 1) : '—'}
                    </dd>
                  </div>
                </dl>
                <button
                  type="button"
                  className="btn btn-ghost mt-4 w-full"
                  onClick={() => onSelectTab(mode)}
                >
                  Inspect mode
                </button>
              </article>
            )
          })}
        </div>
      </section>

      <KeyInsights />

      <section className="panel p-5">
        <h3 className="text-sm font-semibold text-slate-100">How every metric is calculated</h3>
        <div className="mt-3 grid gap-3 text-xs leading-relaxed sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
            <p className="font-semibold text-cyan-200">Net WPM</p>
            <p className="mt-1 font-mono text-[11px] text-slate-300">(correct chars ÷ 5) ÷ minutes</p>
            <p className="mt-1 text-slate-400">Correct keystrokes matched the expected key; elapsed time runs from first keystroke to finish.</p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
            <p className="font-semibold text-violet-200">Accuracy</p>
            <p className="mt-1 font-mono text-[11px] text-slate-300">correct ÷ total keystrokes × 100</p>
            <p className="mt-1 text-slate-400">Backspace and Escape are not counted as keystrokes. 100% when nothing was typed.</p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
            <p className="font-semibold text-emerald-200">Gross WPM &amp; CPM</p>
            <p className="mt-1 font-mono text-[11px] text-slate-300">(total chars ÷ 5) ÷ minutes · correct chars ÷ minutes</p>
            <p className="mt-1 text-slate-400">Gross WPM counts every keystroke; CPM counts correct characters per minute without the ÷5 word factor.</p>
          </div>
        </div>
      </section>
    </div>
  )
}

function SessionTable({
  rows,
  emptyTitle,
  emptyDescription,
  action,
}: {
  rows: Array<{
    id: string
    date: string
    title: string
    score: string
    level: string
    wpm: string
    accuracy: string
    extra: string
    duration: string
  }>
  emptyTitle: string
  emptyDescription: string
  action?: ReactNode
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title={emptyTitle}
        description={emptyDescription}
        action={action}
      />
    )
  }
  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-xs">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-slate-500">
            <th className="pb-2 pr-3 font-semibold">When</th>
            <th className="pb-2 pr-3 font-semibold">Session</th>
            <th className="pb-2 pr-3 text-right font-semibold">Score</th>
            <th className="pb-2 pr-3 text-right font-semibold">Level</th>
            <th className="pb-2 pr-3 text-right font-semibold">WPM</th>
            <th className="pb-2 pr-3 text-right font-semibold">Accuracy</th>
            <th className="pb-2 pr-3 text-right font-semibold">Detail</th>
            <th className="pb-2 text-right font-semibold">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="whitespace-nowrap py-2.5 pr-3 text-slate-400">
                {formatFriendlyDate(row.date)}{' '}
                <span className="text-slate-600">{formatTimeOfDay(row.date)}</span>
              </td>
              <td className="py-2.5 pr-3 font-medium text-slate-100">{row.title}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-white">{row.score}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-cyan-200">{row.level}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-emerald-300">{row.wpm}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-violet-200">{row.accuracy}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-slate-400">{row.extra}</td>
              <td className="py-2.5 text-right tabular-nums text-slate-400">{row.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ModeTab({ data, mode }: { data: PersistedData; mode: GameMode }) {
  const navigate = useNavigate()
  const meta = MODE_META[mode]
  const stats = data.modeStats[mode]
  const Icon = MODE_ICONS[mode]
  const series = useMemo(() => getModeSeries(data, mode, 30), [data, mode])
  const avgWpm = useMemo(() => getModeAverageWpm(data, mode), [data, mode])
  const avgAcc = useMemo(() => getModeAverageAccuracy(data, mode), [data, mode])
  const recent = useMemo(
    () => data.gameHistory.filter((g) => g.mode === mode).slice(-10).reverse(),
    [data.gameHistory, mode],
  )

  const wpmPoints: ChartPoint[] = series.map((g, index) => ({
    label: formatFriendlyDate(g.date),
    value: Math.round(g.wpm * 10) / 10,
    title: `Run ${index + 1} · ${formatDecimal(g.wpm, 1)} WPM · Level ${g.level}`,
  }))
  const accPoints: ChartPoint[] = series.map((g, index) => ({
    label: formatFriendlyDate(g.date),
    value: Math.round(g.accuracy * 10) / 10,
    title: `Run ${index + 1} · ${formatDecimal(g.accuracy, 1)}% accuracy`,
  }))

  return (
    <div className="space-y-5">
      <section
        className="panel relative overflow-hidden p-5 sm:p-6"
        style={{ background: `linear-gradient(135deg, ${meta.accent}14, transparent 55%)` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-2xl border"
              style={{ background: meta.accentSoft, borderColor: `${meta.accent}55`, color: meta.accent }}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow" style={{ color: meta.accent }}>
                {meta.tagline}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">{meta.name}</h2>
              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-400">{meta.description}</p>
            </div>
          </div>
          <button type="button" className="btn btn-primary px-4 py-2.5" onClick={() => navigate(`/play/${mode}`)}>
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            Play {meta.shortName}
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Best score" value={stats.bestScore > 0 ? formatNumber(stats.bestScore) : '—'} icon={Trophy} iconClass="bg-amber-400/10 text-amber-300" hint="Highest single run" />
        <StatCard label="Best level" value={stats.bestLevel > 0 ? stats.bestLevel : '—'} icon={TrendingUp} iconClass="bg-cyan-400/10 text-cyan-300" hint="Starts at level 1 each run" />
        <StatCard label="Best WPM" value={stats.bestWpm > 0 ? formatDecimal(stats.bestWpm, 1) : '—'} unit={stats.bestWpm > 0 ? 'WPM' : undefined} icon={Gauge} iconClass="bg-emerald-400/10 text-emerald-300" />
        <StatCard label="Best accuracy" value={stats.gamesPlayed > 0 ? `${formatDecimal(stats.bestAccuracy, 1)}%` : '—'} icon={Target} iconClass="bg-violet-400/10 text-violet-300" />
        <StatCard label="Runs recorded" value={stats.gamesPlayed} hint={`${stats.totalTargetsDestroyed.toLocaleString('en-US')} targets destroyed`} icon={Gamepad2} iconClass="bg-fuchsia-400/10 text-fuchsia-300" />
        <StatCard label="Average WPM" value={avgWpm > 0 ? formatDecimal(avgWpm, 1) : '—'} unit={avgWpm > 0 ? 'WPM' : undefined} hint="Runs with typing" icon={Gauge} iconClass="bg-sky-400/10 text-sky-300" />
        <StatCard label="Average accuracy" value={avgAcc > 0 ? formatDecimal(avgAcc, 1) : '—'} unit={avgAcc > 0 ? '%' : undefined} icon={Target} iconClass="bg-indigo-400/10 text-indigo-300" />
        <StatCard label="Time in mode" value={stats.totalTimeMs > 0 ? formatLongDuration(stats.totalTimeMs) : '—'} icon={Clock} iconClass="bg-slate-400/10 text-slate-300" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">WPM per run</h3>
            <span className="text-[11px] text-slate-500">Last {Math.min(series.length, 30) || 30} runs</span>
          </div>
          <div className="mt-3">
            <LineChart
              data={wpmPoints}
              color={meta.accent}
              unit="WPM"
              emptyTitle="No runs in this mode yet"
              emptyDescription={`Finish a ${meta.name} run to plot your WPM trend.`}
              ariaLabel={`${meta.name} WPM chart`}
            />
          </div>
        </div>
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Accuracy per run</h3>
            <span className="text-[11px] text-slate-500">Correct ÷ total keystrokes</span>
          </div>
          <div className="mt-3">
            <LineChart
              data={accPoints}
              color="#a78bfa"
              unit="%"
              formatValue={(v) => `${v.toFixed(1)}%`}
              emptyTitle="No accuracy history yet"
              emptyDescription={`Complete a ${meta.name} run to see accuracy over time.`}
              ariaLabel={`${meta.name} accuracy chart`}
            />
          </div>
        </div>
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-100">Recent {meta.shortName} runs</h3>
          <span className="text-[11px] text-slate-500">Newest first · local device only</span>
        </div>
        <SessionTable
          rows={recent.map((g) => ({
            id: g.id,
            date: g.date,
            title: meta.name,
            score: formatNumber(g.score),
            level: String(g.level),
            wpm: formatDecimal(g.wpm, 1),
            accuracy: `${formatDecimal(g.accuracy, 1)}%`,
            extra: `${g.targetsDestroyed} targets`,
            duration: formatDuration(g.durationMs),
          }))}
          emptyTitle={`No ${meta.shortName} runs yet`}
          emptyDescription="Runs end at Game Over and are saved to this device's statistics and leaderboard."
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate(`/play/${mode}`)}>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Play {meta.name}
            </button>
          }
        />
      </section>
    </div>
  )
}

const PRACTICE_TAB_CATEGORIES: PracticeCategoryOrCustom[] = [
  'characters',
  'words',
  'sentences',
  'paragraphs',
  'custom',
]

function PracticeTab({ data }: { data: PersistedData }) {
  const navigate = useNavigate()
  const series = useMemo(() => getPracticeSeries(data, undefined, 30), [data])
  const recent = useMemo(() => [...data.practiceHistory].reverse().slice(0, 10), [data.practiceHistory])
  const avgWpm = getPracticeAverageWpm(data)
  const avgAcc = getPracticeAverageAccuracy(data)
  const bestWpm = data.practiceHistory.reduce((best, p) => Math.max(best, p.wpm), 0)
  const totalCorrect = data.practiceHistory.reduce((sum, p) => sum + p.correctChars, 0)
  const totalKeystrokes = data.practiceHistory.reduce((sum, p) => sum + p.totalChars, 0)

  const categoryRows = PRACTICE_TAB_CATEGORIES.map((category) => {
    const list = data.practiceHistory.filter((p) => p.category === category)
    const best = list.reduce((m, p) => Math.max(m, p.wpm), 0)
    const avgW = list.length > 0 ? list.reduce((s, p) => s + p.wpm, 0) / list.length : 0
    const avgA = list.length > 0 ? list.reduce((s, p) => s + p.accuracy, 0) / list.length : 0
    return { category, sessions: list.length, best, avgW, avgA }
  })

  const wpmPoints: ChartPoint[] = series.map((p, index) => ({
    label: formatFriendlyDate(p.date),
    value: Math.round(p.wpm * 10) / 10,
    title: `Practice ${index + 1} · ${PRACTICE_CATEGORY_META[p.category].label} · ${formatDecimal(p.wpm, 1)} WPM`,
  }))
  const accPoints: ChartPoint[] = series.map((p, index) => ({
    label: formatFriendlyDate(p.date),
    value: Math.round(p.accuracy * 10) / 10,
    title: `Practice ${index + 1} · ${formatDecimal(p.accuracy, 1)}% accuracy`,
  }))

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Practice sessions" value={data.practiceTotals.sessions} hint="Timed sessions recorded" icon={Keyboard} iconClass="bg-violet-400/10 text-violet-300" />
        <StatCard label="Time practiced" value={data.practiceTotals.timeMs > 0 ? formatLongDuration(data.practiceTotals.timeMs) : '—'} icon={Clock} iconClass="bg-cyan-400/10 text-cyan-300" />
        <StatCard label="Average WPM" value={avgWpm > 0 ? formatDecimal(avgWpm, 1) : '—'} unit={avgWpm > 0 ? 'WPM' : undefined} icon={Gauge} iconClass="bg-emerald-400/10 text-emerald-300" />
        <StatCard label="Average accuracy" value={avgAcc > 0 ? formatDecimal(avgAcc, 1) : '—'} unit={avgAcc > 0 ? '%' : undefined} icon={Target} iconClass="bg-violet-400/10 text-violet-300" />
        <StatCard label="Best WPM" value={bestWpm > 0 ? formatDecimal(bestWpm, 1) : '—'} unit={bestWpm > 0 ? 'WPM' : undefined} hint="Across practice categories" icon={TrendingUp} iconClass="bg-amber-400/10 text-amber-300" />
        <StatCard label="Correct keystrokes" value={formatNumber(totalCorrect)} hint="Recent practice history" icon={Activity} iconClass="bg-sky-400/10 text-sky-300" />
        <StatCard label="Total keystrokes" value={formatNumber(totalKeystrokes)} hint="Recent practice history" icon={Keyboard} iconClass="bg-fuchsia-400/10 text-fuchsia-300" />
        <StatCard label="Daily badges" value={data.badges.length} hint={`Best streak ${data.bestDailyStreak} day${data.bestDailyStreak === 1 ? '' : 's'}`} icon={Trophy} iconClass="bg-amber-400/10 text-amber-300" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Practice WPM</h3>
            <span className="text-[11px] text-slate-500">Last {series.length || 30} sessions</span>
          </div>
          <div className="mt-3">
            <LineChart
              data={wpmPoints}
              color="#a78bfa"
              unit="WPM"
              emptyTitle="No practice sessions yet"
              emptyDescription="Complete a timed practice session and your WPM trend appears here."
              ariaLabel="Practice WPM chart"
            />
          </div>
        </div>
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Practice accuracy</h3>
            <span className="text-[11px] text-slate-500">Keystroke accuracy</span>
          </div>
          <div className="mt-3">
            <LineChart
              data={accPoints}
              color="#34d399"
              unit="%"
              formatValue={(v) => `${v.toFixed(1)}%`}
              emptyTitle="No accuracy history yet"
              emptyDescription="Accuracy per practice session will appear here."
              ariaLabel="Practice accuracy chart"
            />
          </div>
        </div>
      </section>

      <section className="panel p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-slate-100">By practice category</h3>
        <div className="scroll-thin mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                <th className="pb-2 pr-3 font-semibold">Category</th>
                <th className="pb-2 pr-3 text-right font-semibold">Sessions</th>
                <th className="pb-2 pr-3 text-right font-semibold">Best WPM</th>
                <th className="pb-2 pr-3 text-right font-semibold">Average WPM</th>
                <th className="pb-2 text-right font-semibold">Average accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {categoryRows.map((row) => (
                <tr key={row.category}>
                  <td className="py-2.5 pr-3 font-medium text-slate-100">
                    {PRACTICE_CATEGORY_META[row.category].label}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-slate-300">{row.sessions}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-emerald-300">
                    {row.best > 0 ? formatDecimal(row.best, 1) : '—'}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-slate-200">
                    {row.avgW > 0 ? formatDecimal(row.avgW, 1) : '—'}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-violet-200">
                    {row.avgA > 0 ? `${formatDecimal(row.avgA, 1)}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-100">Recent practice sessions</h3>
          <span className="text-[11px] text-slate-500">Newest first</span>
        </div>
        <SessionTable
          rows={recent.map((p) => ({
            id: p.id,
            date: p.date,
            title: PRACTICE_CATEGORY_META[p.category].label,
            score: `${p.totalChars} keys`,
            level: `${p.durationSec}s`,
            wpm: formatDecimal(p.wpm, 1),
            accuracy: `${formatDecimal(p.accuracy, 1)}%`,
            extra: `${p.correctChars}✓ ${p.incorrectChars}✗`,
            duration: formatSecondsLocal(p.elapsedSec),
          }))}
          emptyTitle="No practice sessions yet"
          emptyDescription="Pick a text type and timer on the Practice page to build speed and accuracy."
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate('/practice')}>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Open Practice
            </button>
          }
        />
      </section>

      <KeyInsights />
    </div>
  )
}

function formatSecondsLocal(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  return rem === 0 ? `${m}m` : `${m}m ${rem}s`
}

export function StatsPage() {
  const { data } = useApp()
  const [tab, setTab] = useState<StatsTab>('overview')

  const options = useMemo(() => {
    const items: Array<{ value: StatsTab; label: string; icon: typeof LayoutDashboard }> = [
      { value: 'overview', label: 'Overview', icon: LayoutDashboard },
      ...MODE_ORDER.map((mode) => ({
        value: mode as StatsTab,
        label: MODE_META[mode].shortName,
        icon: MODE_ICONS[mode],
      })),
      { value: 'practice', label: 'Practice', icon: Keyboard },
    ]
    return items
  }, [])

  return (
    <div>
      <PageHeader
        eyebrow="Analytics"
        title="Statistics"
        description="Your typing performance across every arcade mode and practice drill, plus per-key accuracy, weakest keys, most improved keys and personalized coaching."
        actions={
          <Link to="/leaderboards" className="btn btn-secondary px-3.5 py-2 text-xs">
            <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Leaderboards
          </Link>
        }
      />

      <Segmented
        options={options}
        value={tab}
        onChange={setTab}
        ariaLabel="Statistics sections"
        className="mb-5"
      />

      {tab === 'overview' && <OverviewTab data={data} onSelectTab={setTab} />}
      {tab !== 'overview' && tab !== 'practice' && <ModeTab data={data} mode={tab} />}
      {tab === 'practice' && <PracticeTab data={data} />}
    </div>
  )
}
