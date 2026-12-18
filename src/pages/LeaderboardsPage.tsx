import { Crown, Info, Medal, Play, ShieldCheck, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState } from '../components/ui/EmptyState'
import { MODE_ICONS } from '../components/ui/icons'
import { PageHeader } from '../components/ui/PageHeader'
import { Segmented } from '../components/ui/Segmented'
import { MODE_META, MODE_ORDER } from '../config/modes'
import { useApp } from '../hooks/useApp'
import type { GameMode, LeaderboardEntry } from '../types'
import {
  formatDecimal,
  formatFriendlyDate,
  formatNumber,
  formatTimeOfDay,
} from '../utils/format'

const RANK_STYLES = [
  {
    card: 'border-amber-300/40 bg-gradient-to-b from-amber-400/[0.14] to-transparent',
    badge: 'border-amber-300/50 bg-amber-400/20 text-amber-200',
    label: 'text-amber-200',
  },
  {
    card: 'border-slate-300/25 bg-gradient-to-b from-slate-300/[0.1] to-transparent',
    badge: 'border-slate-300/40 bg-slate-300/15 text-slate-200',
    label: 'text-slate-200',
  },
  {
    card: 'border-orange-400/30 bg-gradient-to-b from-orange-500/[0.1] to-transparent',
    badge: 'border-orange-400/40 bg-orange-500/15 text-orange-200',
    label: 'text-orange-200',
  },
]

function PodiumCard({
  entry,
  rank,
  isNewBest,
  accent,
}: {
  entry: LeaderboardEntry
  rank: number
  isNewBest: boolean
  accent: string
}) {
  const style = RANK_STYLES[rank - 1]
  const order = rank === 1 ? 'sm:order-2' : rank === 2 ? 'sm:order-1' : 'sm:order-3'
  return (
    <article
      className={`panel relative flex flex-col overflow-hidden p-5 ${style.card} ${order} ${
        rank === 1 ? 'sm:-mt-3 sm:pb-7' : ''
      }`}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${rank === 1 ? '#fbbf24' : accent}, transparent)` }}
      />
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-sm font-bold tabular-nums ${style.badge}`}>
          {rank === 1 ? <Crown className="h-4 w-4" aria-hidden="true" /> : rank}
        </span>
        {isNewBest && (
          <span className="badge border border-amber-300/40 bg-amber-400/15 text-amber-200">
            <Trophy className="h-3 w-3" aria-hidden="true" />
            NEW BEST!
          </span>
        )}
      </div>
      <p className="mt-4 truncate text-base font-semibold text-white">{entry.playerName || 'Pilot'}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">
        {formatFriendlyDate(entry.date)} · {formatTimeOfDay(entry.date)}
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-black/25 p-2.5 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Level</p>
          <p className={`mt-0.5 text-lg font-bold leading-none tabular-nums ${style.label}`}>{entry.level}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Score</p>
          <p className="mt-0.5 text-lg font-bold leading-none tabular-nums text-white">
            {formatNumber(entry.score)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Accuracy</p>
          <p className="mt-0.5 text-lg font-bold leading-none tabular-nums text-violet-200">
            {formatDecimal(entry.accuracy, 1)}%
          </p>
        </div>
      </div>
    </article>
  )
}

export function LeaderboardsPage() {
  const { data } = useApp()
  const navigate = useNavigate()
  const [mode, setMode] = useState<GameMode>('alphabet')

  const meta = MODE_META[mode]
  const ModeIcon = MODE_ICONS[mode]
  const entries = data.leaderboards[mode]
  const stats = data.modeStats[mode]

  // Ranking is highest level, then score, then accuracy (applied when entries are inserted).
  const latestId = useMemo(() => {
    let best: LeaderboardEntry | null = null
    for (const entry of entries) {
      if (!best || new Date(entry.date).getTime() > new Date(best.date).getTime()) best = entry
    }
    return best?.id ?? null
  }, [entries])

  const top3 = entries.slice(0, 3)
  const rest = entries.slice(3)
  const newBestEntry = entries[0] && entries[0].id === latestId ? entries[0] : null

  const options = MODE_ORDER.map((m) => ({
    value: m,
    label: MODE_META[m].shortName,
    icon: MODE_ICONS[m],
  }))

  return (
    <div>
      <PageHeader
        eyebrow="Records"
        title="Leaderboards"
        description="Your personal hall of fame for each arcade mode. Ranking is by highest level, then score, then accuracy."
        actions={
          <span className="badge border border-cyan-300/25 bg-cyan-400/10 text-cyan-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Local device only
          </span>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-xs leading-relaxed text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <p className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <span>
            <span className="font-medium text-slate-200">These leaderboards are stored locally on this device.</span>{' '}
            They are not online, not shared and not visible to other players — clearing browser data or
            resetting stats removes them. Each mode keeps its own Top 10.
          </span>
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-[11px]">
          <span className="rounded-full border border-white/[0.08] bg-black/25 px-2.5 py-1 text-slate-300">1. Level</span>
          <span className="rounded-full border border-white/[0.08] bg-black/25 px-2.5 py-1 text-slate-300">2. Score</span>
          <span className="rounded-full border border-white/[0.08] bg-black/25 px-2.5 py-1 text-slate-300">3. Accuracy</span>
          <span className="rounded-full border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-1 text-emerald-200">
            Game Over runs only
          </span>
        </div>
      </div>

      <Segmented options={options} value={mode} onChange={setMode} ariaLabel="Leaderboard mode" className="mb-5" />

      <section
        className="panel relative mb-5 overflow-hidden p-5"
        style={{ background: `linear-gradient(135deg, ${meta.accent}12, transparent 55%)` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-xl border"
              style={{ background: meta.accentSoft, borderColor: `${meta.accent}55`, color: meta.accent }}
            >
              <ModeIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-white">{meta.name}</h2>
              <p className="text-xs text-slate-400">
                {entries.length} of 10 slots filled · Best: Level {stats.bestLevel || '—'} ·{' '}
                {stats.bestScore > 0 ? `${formatNumber(stats.bestScore)} pts` : 'no score yet'}
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-primary px-4 py-2.5" onClick={() => navigate(`/play/${mode}`)}>
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            Play {meta.shortName}
          </button>
        </div>
      </section>

      {entries.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title={`No ${meta.name} records yet`}
          description="Finish a run at Game Over and it will be ranked here. Quitting or restarting from the pause menu discards that run, so only completed sessions enter the board."
          action={
            <button type="button" className="btn btn-primary" onClick={() => navigate(`/play/${mode}`)}>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Play {meta.name}
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {top3.map((entry, index) => (
              <PodiumCard
                key={entry.id}
                entry={entry}
                rank={index + 1}
                isNewBest={newBestEntry?.id === entry.id}
                accent={meta.accent}
              />
            ))}
          </div>

          {rest.length > 0 && (
            <section className="panel p-2 sm:p-3">
              <div className="flex items-center gap-2 px-2.5 py-2">
                <Medal className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-200">Ranks 4–10</h3>
              </div>
              <div className="scroll-thin overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                      <th className="px-2.5 pb-2 font-semibold">Rank</th>
                      <th className="px-2.5 pb-2 font-semibold">Pilot</th>
                      <th className="px-2.5 pb-2 text-right font-semibold">Level</th>
                      <th className="px-2.5 pb-2 text-right font-semibold">Score</th>
                      <th className="px-2.5 pb-2 text-right font-semibold">Accuracy</th>
                      <th className="px-2.5 pb-2 text-right font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {rest.map((entry, index) => {
                      const rank = index + 4
                      const isLatest = entry.id === latestId
                      return (
                        <tr key={entry.id}>
                          <td className="px-2.5 py-2.5 font-semibold tabular-nums text-slate-400">#{rank}</td>
                          <td className="px-2.5 py-2.5 font-medium text-slate-100">
                            {entry.playerName || 'Pilot'}
                            {isLatest && (
                              <span className="ml-2 rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-slate-400">
                                Latest run
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-right tabular-nums text-cyan-200">{entry.level}</td>
                          <td className="px-2.5 py-2.5 text-right tabular-nums text-white">
                            {formatNumber(entry.score)}
                          </td>
                          <td className="px-2.5 py-2.5 text-right tabular-nums text-violet-200">
                            {formatDecimal(entry.accuracy, 1)}%
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right text-slate-500">
                            {formatFriendlyDate(entry.date)} · {formatTimeOfDay(entry.date)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <p className="px-1 text-[11px] leading-relaxed text-slate-500">
            Entries are inserted when a run ends in Game Over. Ties are broken by accuracy, then by
            whichever run reached the score first. “NEW BEST!” marks the newest run when it sits at
            #1. Player names are captured from the display name in Settings at the time of the run.
          </p>
        </div>
      )}
    </div>
  )
}
