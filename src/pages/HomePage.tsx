import {
  Activity,
  ArrowRight,
  Award,
  CalendarCheck,
  ChevronRight,
  CircleCheck,
  Gamepad2,
  Gauge,
  GraduationCap,
  Keyboard,
  Play,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LineChart, type ChartPoint } from '../components/charts/LineChart'
import { EmptyState } from '../components/ui/EmptyState'
import { MODE_ICONS } from '../components/ui/icons'
import { ProgressBar } from '../components/ui/ProgressBar'
import { StatCard } from '../components/ui/StatCard'
import { MODE_META, MODE_ORDER } from '../config/modes'
import { useApp } from '../hooks/useApp'
import { getCombinedSessions, getOverallStats, getRecentSessions, type CombinedSession } from '../services/analytics/selectors'
import { formatChallengeProgress } from '../services/daily/challenge'
import type { GameMode, ModeStats } from '../types'
import {
  formatDecimal,
  formatFriendlyDate,
  formatNumber,
  formatTimeOfDay,
} from '../utils/format'

function HeroVisual() {
  return (
    <div className="relative mx-auto hidden aspect-[5/4] w-full max-w-[430px] select-none sm:block" aria-hidden="true">
      <svg viewBox="0 0 440 352" className="h-full w-full">
        <defs>
          <linearGradient id="hero-ship" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#67e8f9" />
            <stop offset="1" stopColor="#3b82f6" />
          </linearGradient>
          <radialGradient id="hero-planet" cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#3b82f6" stopOpacity="0.55" />
            <stop offset="0.55" stopColor="#6d28d9" stopOpacity="0.35" />
            <stop offset="1" stopColor="#0b1428" stopOpacity="0.1" />
          </radialGradient>
          <radialGradient id="hero-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#22d3ee" stopOpacity="0.3" />
            <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* glow + orbit rings */}
        <circle cx="220" cy="176" r="150" fill="url(#hero-glow)" />
        <circle cx="220" cy="176" r="150" fill="none" stroke="rgba(148,163,184,0.14)" />
        <circle cx="220" cy="176" r="112" fill="none" stroke="rgba(34,211,238,0.22)" strokeDasharray="4 8" />
        <circle cx="220" cy="176" r="74" fill="none" stroke="rgba(139,92,246,0.3)" />
        <ellipse cx="220" cy="176" rx="192" ry="60" fill="none" stroke="rgba(34,211,238,0.16)" transform="rotate(-20 220 176)" />
        <ellipse cx="220" cy="176" rx="170" ry="50" fill="none" stroke="rgba(139,92,246,0.14)" transform="rotate(32 220 176)" />

        {/* planet */}
        <circle cx="366" cy="296" r="86" fill="url(#hero-planet)" stroke="rgba(148,163,184,0.18)" />
        <path d="M 296 268 Q 366 300 432 250" fill="none" stroke="rgba(167,139,250,0.28)" strokeWidth="2" />
        <circle cx="70" cy="80" r="26" fill="rgba(34,211,238,0.08)" stroke="rgba(34,211,238,0.25)" />

        {/* stars */}
        {[
          [44, 46, 1.6], [124, 28, 1.2], [326, 34, 1.7], [398, 96, 1.2], [62, 214, 1.4],
          [390, 196, 1.5], [168, 320, 1.2], [36, 300, 1.6], [262, 24, 1.1], [418, 142, 1.3],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill={i % 3 === 0 ? '#a78bfa' : '#cbd5e1'} opacity="0.7" />
        ))}

        {/* incoming letter pods */}
        <g className="animate-float">
          <rect x="112" y="70" width="52" height="46" rx="13" fill="#0b1428" stroke="rgba(34,211,238,0.55)" strokeWidth="1.5" />
          <text x="138" y="101" textAnchor="middle" fontSize="24" fontWeight="700" fill="#67e8f9" fontFamily="ui-monospace, monospace">A</text>
        </g>
        <g className="animate-float" style={{ animationDelay: '1.2s' }}>
          <rect x="286" y="92" width="52" height="46" rx="13" fill="#0b1428" stroke="rgba(167,139,250,0.55)" strokeWidth="1.5" />
          <text x="312" y="123" textAnchor="middle" fontSize="24" fontWeight="700" fill="#c4b5fd" fontFamily="ui-monospace, monospace">W</text>
        </g>
        <g className="animate-float" style={{ animationDelay: '2.1s' }}>
          <rect x="54" y="150" width="92" height="46" rx="13" fill="#0b1428" stroke="rgba(52,211,153,0.5)" strokeWidth="1.5" />
          <text x="73" y="180" fontSize="20" fontWeight="700" fill="#6ee7b7" fontFamily="ui-monospace, monospace">ST</text>
          <text x="100" y="180" fontSize="20" fontWeight="700" fill="#e2e8f0" fontFamily="ui-monospace, monospace">AR</text>
        </g>

        {/* ship with engine trail */}
        <g transform="translate(220 212)">
          <ellipse cx="0" cy="42" rx="14" ry="26" fill="url(#hero-glow)" />
          <path d="M0 -34 L30 34 L0 20 L-30 34 Z" fill="url(#hero-ship)" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          <path d="M0 -34 L0 20 L-30 34 Z" fill="rgba(255,255,255,0.14)" />
          <circle cx="0" cy="-2" r="6" fill="#050914" stroke="rgba(103,232,249,0.8)" strokeWidth="1.5" />
          <path d="M-8 30 L0 58 L8 30 Z" fill="rgba(103,232,249,0.75)" />
          <path d="M-4 30 L0 44 L4 30 Z" fill="#ffffff" opacity="0.8" />
        </g>

        {/* laser */}
        <line x1="220" y1="184" x2="222" y2="120" stroke="#67e8f9" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
        <circle cx="222" cy="118" r="4" fill="#a5f3fc" />
      </svg>
    </div>
  )
}

function ModeCard({ mode, stats }: { mode: GameMode; stats: ModeStats }) {
  const navigate = useNavigate()
  const meta = MODE_META[mode]
  const Icon = MODE_ICONS[mode]
  return (
    <article className="panel panel-interactive group relative flex flex-col overflow-hidden p-5">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${meta.accent}99, transparent)` }}
      />
      <div className="flex items-start justify-between">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-xl border"
          style={{ background: meta.accentSoft, borderColor: `${meta.accent}55`, color: meta.accent }}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="badge border border-white/[0.08] bg-white/[0.04] text-slate-300">
          {meta.difficulty}
        </span>
      </div>

      <h3 className="mt-4 text-base font-semibold text-white">{meta.name}</h3>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: meta.accent }}>
        {meta.tagline}
      </p>
      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-400">{meta.description}</p>

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-2.5 text-center">
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">Best level</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-100">
            {stats.bestLevel > 0 ? stats.bestLevel : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">High score</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-100">
            {stats.bestScore > 0 ? formatNumber(stats.bestScore) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">Best WPM</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-100">
            {stats.bestWpm > 0 ? formatDecimal(stats.bestWpm, 0) : '—'}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => navigate(`/play/${mode}`)}
        className="btn btn-secondary mt-4 w-full group-hover:border-white/20 group-hover:bg-white/[0.08]"
      >
        <Play className="h-4 w-4" style={{ color: meta.accent }} aria-hidden="true" />
        Play {meta.shortName}
      </button>
    </article>
  )
}

function SessionRow({ session }: { session: CombinedSession }) {
  const meta = session.kind === 'game' && session.mode ? MODE_META[session.mode] : null
  const Icon = session.kind === 'game' && session.mode ? MODE_ICONS[session.mode] : Keyboard
  const iconStyle = meta
    ? { background: meta.accentSoft, borderColor: `${meta.accent}44`, color: meta.accent }
    : { background: 'rgba(139,92,246,0.14)', borderColor: 'rgba(167,139,250,0.32)', color: '#c4b5fd' }

  return (
    <div className="flex items-center gap-3 px-2.5 py-3 sm:px-3.5">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
        style={iconStyle}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-100">{session.title}</p>
        <p className="truncate text-xs text-slate-500">{session.subtitle}</p>
      </div>
      <div className="hidden text-right sm:block">
        <p className="text-sm font-semibold tabular-nums text-white">
          {formatDecimal(session.wpm, 1)}{' '}
          <span className="text-[10px] font-normal text-slate-500">WPM</span>
        </p>
        <p className="text-[11px] text-slate-500">{formatDecimal(session.accuracy, 0)}% accuracy</p>
      </div>
      <div className="w-[4.5rem] shrink-0 text-right text-[11px] leading-tight text-slate-500">
        {formatFriendlyDate(session.date)}
        <br />
        {formatTimeOfDay(session.date)}
      </div>
    </div>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const { data, settings, dailyDef, dailyState } = useApp()

  const overall = useMemo(() => getOverallStats(data), [data])
  const recent = useMemo(() => getRecentSessions(data, 5), [data])
  const wpmPoints = useMemo<ChartPoint[]>(() => {
    const sessions = getCombinedSessions(data)
      .filter((s) => s.wpm > 0)
      .slice(0, 14)
      .reverse()
    return sessions.map((s) => ({
      label: formatFriendlyDate(s.date),
      value: Math.round(s.wpm * 10) / 10,
      title: `${s.title} · ${formatDecimal(s.wpm, 1)} WPM`,
    }))
  }, [data])

  const bestPracticeWpm = useMemo(
    () => Math.max(0, ...data.practiceHistory.map((p) => p.wpm)),
    [data.practiceHistory],
  )
  const dailyPercent = dailyState.completed
    ? 100
    : Math.min(100, dailyState.target > 0 ? (dailyState.progress / dailyState.target) * 100 : 0)

  return (
    <div className="space-y-8">
      {/* Student mission */}
      <section
        aria-label="About TYPEVERSE"
        className="panel relative overflow-hidden px-5 py-4 text-center sm:px-7 sm:py-5"
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(34,211,238,0.65), rgba(167,139,250,0.65), transparent)',
          }}
        />
        <h2 className="flex items-center justify-center gap-2.5 text-sm font-bold leading-snug tracking-[0.1em] text-white sm:text-lg lg:text-xl">
          <GraduationCap className="h-5 w-5 shrink-0 text-cyan-300 sm:h-6 sm:w-6" aria-hidden="true" />
          <span>
            MADE BY A <span className="text-glow-cyan text-cyan-300">STUDENT</span> TO HELP STUDENTS TYPE FAST
          </span>
        </h2>
        <p className="mt-1.5 text-xs text-slate-400">
          Developed by : <span className="font-semibold tracking-wide text-slate-200">KRISHNA PANDIT</span>
        </p>
      </section>

      {/* Hero */}
      <section className="panel relative overflow-hidden rounded-2xl p-6 sm:p-8 lg:p-10">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_72%)]" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative grid items-center gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Futuristic typing arcade
            </div>
            <h1 className="mt-3 text-3xl font-semibold leading-[1.12] tracking-tight text-white sm:text-4xl xl:text-[2.65rem]">
              Master the Keyboard.
              <br />
              <span className="text-glow-cyan text-cyan-300">Conquer the Universe.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
              Welcome back, <span className="font-medium text-slate-200">{settings.displayName}</span>. Blast
              incoming letters, words and sentences with real typing, then sharpen your accuracy with guided
              practice and weak-key coaching.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn btn-primary px-5 py-3 text-[0.95rem]"
                onClick={() => navigate('/play/alphabet')}
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Start Playing
              </button>
              <button
                type="button"
                className="btn btn-secondary px-5 py-3"
                onClick={() => navigate('/arcade')}
              >
                <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                Explore Arcade
              </button>
              <button
                type="button"
                className="btn btn-ghost px-4 py-3"
                onClick={() => navigate('/practice')}
              >
                Practice typing
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-5 text-xs text-slate-500">
              No account needed — all progress, records and settings stay on this device.
            </p>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Core stats */}
      <section aria-label="Your typing snapshot" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Typing Speed"
          value={overall.avgWpm > 0 ? formatDecimal(overall.avgWpm, 1) : '—'}
          unit={overall.avgWpm > 0 ? 'WPM' : undefined}
          hint={overall.bestWpm > 0 ? `Best ${formatDecimal(overall.bestWpm, 1)} WPM` : 'Complete a session to measure your speed'}
          icon={Gauge}
          iconClass="bg-cyan-400/10 text-cyan-300"
        />
        <StatCard
          label="Accuracy"
          value={overall.avgAccuracy > 0 ? formatDecimal(overall.avgAccuracy, 1) : '—'}
          unit={overall.avgAccuracy > 0 ? '%' : undefined}
          hint="Average across recent sessions"
          icon={Target}
          iconClass="bg-violet-400/10 text-violet-300"
        />
        <StatCard
          label="Highest Level"
          value={overall.highestLevel > 0 ? overall.highestLevel : '—'}
          unit={overall.highestLevelMode ? MODE_META[overall.highestLevelMode].shortName : undefined}
          hint="Each mode tracks its own best level"
          icon={TrendingUp}
          iconClass="bg-emerald-400/10 text-emerald-300"
        />
        <StatCard
          label="Games Played"
          value={overall.totalGames}
          unit="arcade"
          hint={`${overall.totalPracticeSessions} practice session${overall.totalPracticeSessions === 1 ? '' : 's'} · ${overall.totalSessions} total`}
          icon={Gamepad2}
          iconClass="bg-amber-400/10 text-amber-300"
        />
      </section>

      {/* Arcade modes */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white sm:text-xl">Choose your mission</h2>
            <p className="mt-1 text-sm text-slate-400">Three arcade modes. Three independent journeys.</p>
          </div>
          <Link to="/arcade" className="btn btn-ghost shrink-0 px-3 py-2 text-xs">
            All modes
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {MODE_ORDER.map((mode) => (
            <ModeCard key={mode} mode={mode} stats={data.modeStats[mode]} />
          ))}
        </div>
      </section>

      {/* Daily + Practice */}
      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="panel relative overflow-hidden p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-400/10 text-amber-300">
                <CalendarCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300/90">
                  Daily challenge
                </p>
                <h3 className="mt-0.5 truncate text-lg font-semibold text-white">{dailyDef.title}</h3>
              </div>
            </div>
            {dailyState.completed ? (
              <span className="badge shrink-0 border border-emerald-300/25 bg-emerald-400/15 text-emerald-300">
                <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Complete
              </span>
            ) : (
              <span className="badge shrink-0 border border-amber-300/20 bg-amber-400/10 text-amber-300">
                Open
              </span>
            )}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">{dailyDef.description}</p>
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Today&apos;s progress</span>
              <span className="font-medium tabular-nums text-slate-200">
                {formatChallengeProgress(dailyDef, dailyState.progress)}
              </span>
            </div>
            <ProgressBar
              value={dailyPercent}
              max={100}
              color={dailyState.completed ? '#34d399' : '#fbbf24'}
            />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              <Award className="mr-1.5 inline h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Reward: {dailyDef.reward}
            </p>
            <Link to="/daily" className="btn btn-secondary px-3.5 py-2 text-xs">
              View challenge
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="panel relative flex flex-col overflow-hidden p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/25 bg-violet-400/10 text-violet-300">
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-300/90">
                Traditional practice
              </p>
              <h3 className="mt-0.5 text-lg font-semibold text-white">Train without the pressure</h3>
            </div>
          </div>
          <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-400">
            No enemies, no damage. Pick characters, words, sentences or paragraphs, set a timer and let your
            fingers find their rhythm.
          </p>
          <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
            <span>
              <strong className="text-base font-semibold tabular-nums text-white">
                {overall.totalPracticeSessions}
              </strong>{' '}
              session{overall.totalPracticeSessions === 1 ? '' : 's'}
            </span>
            <span className="h-4 w-px bg-white/10" />
            <span>
              Best{' '}
              <strong className="text-base font-semibold tabular-nums text-white">
                {bestPracticeWpm > 0 ? formatDecimal(bestPracticeWpm, 1) : '—'}
              </strong>{' '}
              WPM
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary mt-5 w-full"
            onClick={() => navigate('/practice')}
          >
            Open Practice
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Recent performance */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white sm:text-xl">Recent performance</h2>
            <p className="mt-1 text-sm text-slate-400">Your latest arcade runs and practice sessions.</p>
          </div>
          <Link to="/stats" className="btn btn-ghost shrink-0 px-3 py-2 text-xs">
            Full statistics
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No sessions yet"
            description="Finish an arcade run or a practice session and your performance summary will appear here."
            action={
              <button type="button" className="btn btn-primary" onClick={() => navigate('/play/alphabet')}>
                <Play className="h-4 w-4" aria-hidden="true" />
                Start your first run
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="panel divide-y divide-white/[0.05] p-1.5">
              {recent.map((session) => (
                <SessionRow key={session.id} session={session} />
              ))}
            </div>
            <div className="panel flex flex-col p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-200">WPM trend</p>
                <span className="text-[11px] text-slate-500">
                  Last {Math.min(wpmPoints.length, 14)} sessions
                </span>
              </div>
              <div className="mt-2 flex-1">
                <LineChart
                  data={wpmPoints}
                  color="#22d3ee"
                  unit="WPM"
                  emptyTitle="No trend yet"
                  emptyDescription="Complete a session with at least one correct character."
                />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
