import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crosshair,
  Keyboard,
  Play,
  Trophy,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { MODE_ICONS } from '../components/ui/icons'
import { MODE_META, MODE_ORDER } from '../config/modes'
import { useApp } from '../hooks/useApp'
import type { GameMode } from '../types'
import { formatDecimal, formatNumber } from '../utils/format'

const MODE_CONTROLS: Record<GameMode, string[]> = {
  alphabet: [
    'Press the exact key shown on an incoming pod to destroy it.',
    'Targets show lowercase, uppercase, numbers and symbols as you level up.',
    'No target is locked — every keypress fires at the matching pod.',
  ],
  word: [
    'Type the first letter of any word to lock onto that target.',
    'Keep typing the word — lock stays until the word is finished.',
    'Backspace removes the last letter. Escape cancels the lock.',
  ],
  sentence: [
    'Type the first character to lock onto a sentence target.',
    'Capitals, spaces and punctuation all count.',
    'Backspace removes the last character. Escape cancels the buffer.',
  ],
}

function ModeDetailCard({ mode }: { mode: GameMode }) {
  const navigate = useNavigate()
  const { data } = useApp()
  const meta = MODE_META[mode]
  const Icon = MODE_ICONS[mode]
  const stats = data.modeStats[mode]
  const leader = data.leaderboards[mode][0]

  return (
    <article className="panel relative flex flex-col overflow-hidden p-5 sm:p-6">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${meta.accent}aa, transparent)` }}
      />
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full blur-3xl"
        style={{ background: meta.accentSoft }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-2xl border"
          style={{ background: meta.accentSoft, borderColor: `${meta.accent}55`, color: meta.accent }}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="badge border border-white/[0.08] bg-white/[0.04] text-slate-300">
          {meta.difficulty}
        </span>
      </div>

      <h2 className="relative mt-4 text-xl font-semibold text-white">{meta.name}</h2>
      <p
        className="relative mt-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
        style={{ color: meta.accent }}
      >
        {meta.tagline}
      </p>
      <p className="relative mt-3 text-sm leading-relaxed text-slate-400">{meta.description}</p>

      <ul className="relative mt-4 space-y-2.5">
        {MODE_CONTROLS[mode].map((line) => (
          <li key={line} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-300">
            <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: meta.accent }} aria-hidden="true" />
            <span>{line}</span>
          </li>
        ))}
      </ul>

      <div className="relative mt-5 grid grid-cols-4 gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-3 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Runs</p>
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-100">{stats.gamesPlayed}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Best lvl</p>
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-100">
            {stats.bestLevel > 0 ? stats.bestLevel : '—'}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">High score</p>
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-100">
            {stats.bestScore > 0 ? formatNumber(stats.bestScore) : '—'}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Best WPM</p>
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-100">
            {stats.bestWpm > 0 ? formatDecimal(stats.bestWpm, 0) : '—'}
          </p>
        </div>
      </div>

      <div className="relative mt-3 flex items-center gap-2 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 text-xs text-slate-400">
        <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
        {leader ? (
          <span className="truncate">
            Local record: <span className="font-medium text-slate-200">{leader.playerName}</span> · Level{' '}
            {leader.level} · {formatNumber(leader.score)} pts
          </span>
        ) : (
          <span>No local record yet — set the first score.</span>
        )}
      </div>

      <div className="relative mt-5 flex flex-1 items-end">
        <button
          type="button"
          className="btn w-full py-3 text-[0.95rem]"
          style={{ background: meta.accent, color: '#04131c', boxShadow: `0 10px 26px -14px ${meta.accent}` }}
          onClick={() => navigate(`/play/${mode}`)}
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          Launch {meta.shortName} mode
        </button>
      </div>
    </article>
  )
}

export function ArcadePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Arcade"
        title="Select your mission"
        description="Each mode is a complete game with its own difficulty curve, personal bests, statistics and local leaderboard. Progress in one mode never changes another."
        actions={
          <Link to="/" className="btn btn-ghost px-3 py-2 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back home
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {MODE_ORDER.map((mode) => (
          <ModeDetailCard key={mode} mode={mode} />
        ))}
      </div>

      <section className="panel mt-6 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-300">
            <Crosshair className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">Pilot briefing</h2>
            <p className="text-sm text-slate-400">Everything you need before your first launch.</p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-slate-100">
              <Keyboard className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              Typing fires your ship
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Your ship rotates and locks on automatically. Pressing keys never depends on where the ship is
              pointing — targeting is handled by the game.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-slate-100">
              <span className="kbd">Esc</span> Smart escape
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              If a word or sentence buffer is active, Escape cancels it. If nothing is buffered, Escape pauses
              the game.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-slate-100">
              <span className="kbd">⌫</span> Backspace
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Removes the last typed character from the active word or sentence. Backspacing to zero releases
              the lock.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-slate-100">
              <ArrowRight className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Survive and level up
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Every destroyed target builds your combo multiplier. Targets that reach the defense line deal
              damage — lose all 100 HP and the run ends.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
