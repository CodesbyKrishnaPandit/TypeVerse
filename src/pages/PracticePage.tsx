import {
  AlignLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Crosshair,
  FileText,
  Gauge,
  Keyboard,
  Play,
  RotateCcw,
  SpellCheck,
  Square,
  Target,
  Timer,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PracticeResults } from '../components/practice/PracticeResults'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { PRACTICE_CATEGORY_META } from '../config/modes'
import { useApp } from '../hooks/useApp'
import { audio } from '../services/audio/AudioEngine'
import { generateWeakKeyDrill, getWeakestKeys, labelForKey, recordKeyAttempt } from '../services/analytics/keyStats'
import { formatChallengeProgress } from '../services/daily/challenge'
import { generatePracticeText, sanitizePracticeText } from '../services/practice/generator'
import type {
  KeyDeltaMap,
  PracticeCategory,
  PracticeCategoryOrCustom,
  PracticeRecord,
  RecordPracticeOutcome,
} from '../types'
import { uid } from '../utils/format'
import { calcAccuracy, calcCpm, calcGrossWpm, calcNetWpm, round1 } from '../utils/typing'

type Selection = PracticeCategory | 'drill'
type CharState = 'pending' | 'correct' | 'incorrect'
type Phase = 'setup' | 'active' | 'done'

interface SessionData {
  selection: Selection
  recordedCategory: PracticeCategoryOrCustom
  durationSec: number
  text: string
  states: CharState[]
  cursor: number
  correct: number
  incorrect: number
  wordsTyped: number
  startedAt: number | null
  keyDeltas: KeyDeltaMap
}

interface SessionResult {
  record: PracticeRecord
  outcome: RecordPracticeOutcome
  wordsTyped: number
  selection: Selection
  durationSec: number
}

const PRESET_TIMERS = [30, 60, 120] as const
const MIN_CUSTOM = 10
const MAX_CUSTOM = 300
const SCROLL_KEYS = new Set([
  ' ',
  'Backspace',
  'Tab',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
])

const CATEGORY_ORDER: Selection[] = ['characters', 'words', 'sentences', 'paragraphs', 'drill']

const CATEGORY_CARDS: Array<{ id: Selection; icon: typeof Keyboard; accent: string }> = [
  { id: 'characters', icon: Keyboard, accent: '#22d3ee' },
  { id: 'words', icon: SpellCheck, accent: '#a78bfa' },
  { id: 'sentences', icon: FileText, accent: '#34d399' },
  { id: 'paragraphs', icon: AlignLeft, accent: '#fbbf24' },
  { id: 'drill', icon: Crosshair, accent: '#fb7185' },
]

function LiveStat({
  label,
  value,
  tone = 'text-white',
}: {
  label: string
  value: string
  tone?: string
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-0.5 text-base font-semibold leading-tight tabular-nums sm:text-lg ${tone}`}>
        {value}
      </p>
    </div>
  )
}

export function PracticePage() {
  const { data, settings, recordPractice, dailyDef, dailyState } = useApp()
  const location = useLocation()
  const startDrillRequested = Boolean((location.state as { startDrill?: boolean } | null)?.startDrill)

  const [selection, setSelection] = useState<Selection>(startDrillRequested ? 'drill' : 'words')
  const [timerChoice, setTimerChoice] = useState<number | 'custom'>(60)
  const [customTimer, setCustomTimer] = useState('45')
  const [phase, setPhase] = useState<Phase>('setup')
  const [result, setResult] = useState<SessionResult | null>(null)
  const [version, setVersion] = useState(0)
  const [now, setNow] = useState(() => performance.now())

  const sessionRef = useRef<SessionData | null>(null)
  const phaseRef = useRef<Phase>('setup')
  const finishRef = useRef<() => void>(() => {})
  const recordPracticeRef = useRef(recordPractice)
  recordPracticeRef.current = recordPractice
  const textBoxRef = useRef<HTMLDivElement>(null)
  const cursorElRef = useRef<HTMLSpanElement | null>(null)

  const rerender = useCallback(() => setVersion((v) => v + 1), [])

  const drill = useMemo(() => generateWeakKeyDrill(data.keyStats), [data.keyStats])
  const weakest = useMemo(() => getWeakestKeys(data.keyStats, 3), [data.keyStats])

  const parsedCustom = Number.parseInt(customTimer, 10)
  const effectiveDuration =
    timerChoice === 'custom'
      ? Number.isFinite(parsedCustom)
        ? Math.min(MAX_CUSTOM, Math.max(MIN_CUSTOM, parsedCustom))
        : 60
      : timerChoice
  const timerPreview = effectiveDuration

  function startSession(sel: Selection = selection, dur: number = effectiveDuration) {
    let text: string
    let recordedCategory: PracticeCategoryOrCustom
    if (sel === 'drill') {
      const generated = generateWeakKeyDrill(data.keyStats)
      if (!generated) return
      text = sanitizePracticeText(generated.text)
      recordedCategory = 'custom'
    } else {
      text = sanitizePracticeText(generatePracticeText(sel, dur))
      recordedCategory = sel
    }
    if (!text) return
    if (sel !== selection) setSelection(sel)
    sessionRef.current = {
      selection: sel,
      recordedCategory,
      durationSec: dur,
      text,
      states: Array<CharState>(text.length).fill('pending'),
      cursor: 0,
      correct: 0,
      incorrect: 0,
      wordsTyped: 0,
      startedAt: null,
      keyDeltas: {},
    }
    phaseRef.current = 'active'
    setResult(null)
    setNow(performance.now())
    setPhase('active')
    setVersion((v) => v + 1)
  }

  function finishSession() {
    if (phaseRef.current !== 'active') return
    const s = sessionRef.current
    if (!s) return
    const total = s.correct + s.incorrect
    phaseRef.current = s.startedAt === null || total === 0 ? 'setup' : 'done'
    if (s.startedAt === null || total === 0) {
      sessionRef.current = null
      setPhase('setup')
      return
    }
    const elapsedMs = Math.min(s.durationSec * 1000, Math.max(1, performance.now() - s.startedAt))
    const record: PracticeRecord = {
      id: uid('practice'),
      category: s.recordedCategory,
      durationSec: s.durationSec,
      elapsedSec: Math.round(elapsedMs / 100) / 10,
      wpm: round1(calcNetWpm(s.correct, elapsedMs)),
      grossWpm: round1(calcGrossWpm(total, elapsedMs)),
      cpm: round1(calcCpm(s.correct, elapsedMs)),
      accuracy: round1(calcAccuracy(s.correct, total)),
      totalChars: total,
      correctChars: s.correct,
      incorrectChars: s.incorrect,
      date: new Date().toISOString(),
    }
    const outcome = recordPracticeRef.current(record, s.keyDeltas, s.wordsTyped)
    sessionRef.current = null
    setResult({ record, outcome, wordsTyped: s.wordsTyped, selection: s.selection, durationSec: s.durationSec })
    setPhase('done')
    audio.play('wordComplete')
  }
  finishRef.current = finishSession

  // Countdown ticker while a session is active.
  useEffect(() => {
    if (phase !== 'active') return
    const id = window.setInterval(() => {
      const s = sessionRef.current
      if (!s || phaseRef.current !== 'active') return
      if (s.startedAt === null) return
      const t = performance.now()
      if (t - s.startedAt >= s.durationSec * 1000) {
        finishRef.current()
        return
      }
      setNow(t)
    }, 100)
    return () => window.clearInterval(id)
  }, [phase])

  // Global keyboard handling for the active session.
  useEffect(() => {
    if (phase !== 'active') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (phaseRef.current !== 'active') return
      const s = sessionRef.current
      if (!s) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return

      if (event.key === 'Escape') {
        event.preventDefault()
        finishRef.current()
        return
      }
      if (event.key === 'Backspace') {
        event.preventDefault()
        if (s.cursor > 0) {
          s.cursor -= 1
          s.states[s.cursor] = 'pending'
          audio.play('cancel')
          rerender()
        }
        return
      }
      if (event.key === 'Tab') {
        event.preventDefault()
        return
      }
      if (event.key.length !== 1) {
        if (SCROLL_KEYS.has(event.key)) event.preventDefault()
        return
      }
      event.preventDefault()
      if (event.repeat) return
      if (s.cursor >= s.text.length) return

      if (s.startedAt === null) s.startedAt = performance.now()
      const expected = s.text[s.cursor]
      const correct = event.key === expected
      recordKeyAttempt(s.keyDeltas, expected, correct, correct ? undefined : event.key)
      s.states[s.cursor] = correct ? 'correct' : 'incorrect'
      if (correct) {
        s.correct += 1
        if (expected === ' ') s.wordsTyped += 1
      } else {
        s.incorrect += 1
      }
      s.cursor += 1
      audio.play(correct ? 'key' : 'keyError')

      // Keep generated text long enough for fast typists; drills end when exhausted.
      if (s.selection !== 'drill' && s.cursor >= s.text.length - 12 && s.text.length < 8000) {
        const extra = ' ' + generatePracticeText(s.selection, 30)
        s.text += extra
        const pendingExtra: CharState[] = Array<CharState>(extra.length).fill('pending')
        s.states.push(...pendingExtra)
      }

      setNow(performance.now())
      if (s.cursor >= s.text.length) {
        finishRef.current()
        return
      }
      rerender()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, rerender])

  // Keep the caret line comfortably visible inside the text viewport.
  useEffect(() => {
    if (phase !== 'active') return
    const box = textBoxRef.current
    const el = cursorElRef.current
    if (!box || !el) return
    const top = el.offsetTop
    if (top < box.scrollTop + 24 || top > box.scrollTop + box.clientHeight - 60) {
      box.scrollTop = Math.max(0, top - box.clientHeight / 2)
    }
  }, [phase, version])

  const session = phase === 'active' ? sessionRef.current : null
  const live = session
    ? (() => {
        const started = session.startedAt
        const elapsedMs =
          started === null ? 0 : Math.min(session.durationSec * 1000, Math.max(0, now - started))
        const total = session.correct + session.incorrect
        return {
          elapsedMs,
          remainingMs: Math.max(0, session.durationSec * 1000 - elapsedMs),
          remainingChars: Math.max(0, session.text.length - session.cursor),
          wpm: calcNetWpm(session.correct, elapsedMs),
          cpm: calcCpm(session.correct, elapsedMs),
          accuracy: calcAccuracy(session.correct, total),
        }
      })()
    : null

  function goToSetup() {
    phaseRef.current = 'setup'
    sessionRef.current = null
    setResult(null)
    setPhase('setup')
  }

  const activeCategoryLabel =
    session?.recordedCategory === 'custom'
      ? 'Weak-key drill'
      : session
        ? PRACTICE_CATEGORY_META[session.recordedCategory].label
        : ''

  return (
    <div>
      <PageHeader
        eyebrow="Traditional Practice"
        title="Practice Without the Pressure"
        description="No enemies, no damage. Pick a text type and a timer, then type at your own pace — every keystroke feeds your per-key analytics and weak-key coaching."
        actions={
          <span className="badge border border-emerald-300/20 bg-emerald-400/10 text-emerald-300">
            <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Daily: {formatChallengeProgress(dailyDef, dailyState.progress)}
          </span>
        }
      />

      {phase === 'setup' && (
        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="space-y-4">
            <section className="panel p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Step 1</p>
                  <h2 className="mt-1.5 text-lg font-semibold text-white">Choose your text</h2>
                </div>
                <span className="hidden text-xs text-slate-500 sm:inline">
                  2,000+ words · 110+ sentences
                </span>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {CATEGORY_ORDER.map((id) => {
                  const card = CATEGORY_CARDS.find((c) => c.id === id)!
                  const Icon = card.icon
                  const meta = PRACTICE_CATEGORY_META[id === 'drill' ? 'custom' : id]
                  const selected = selection === id
                  const disabled = id === 'drill' && !drill
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selected}
                      disabled={disabled}
                      onClick={() => setSelection(id)}
                      className={`group relative flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
                        selected
                          ? 'border-transparent bg-white/[0.06]'
                          : 'border-white/[0.07] bg-black/20 hover:border-white/15 hover:bg-white/[0.04]'
                      } ${id === 'drill' ? 'sm:col-span-2' : ''}`}
                      style={
                        selected
                          ? { borderColor: `${card.accent}88`, boxShadow: `0 0 0 1px ${card.accent}44, 0 12px 30px -18px ${card.accent}` }
                          : undefined
                      }
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                        style={{
                          background: `${card.accent}1f`,
                          borderColor: `${card.accent}4d`,
                          color: card.accent,
                        }}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-100">{meta.label}</span>
                          {selected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: card.accent }} aria-hidden="true" />
                          )}
                        </span>
                        <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                          {id === 'drill'
                            ? drill
                              ? drill.title
                              : 'Locked until your key analytics reveal weak keys (at least 4 attempts and 1 mistake on a key).'
                            : meta.description}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="panel p-5 sm:p-6">
              <p className="eyebrow">Step 2</p>
              <h2 className="mt-1.5 text-lg font-semibold text-white">Set your timer</h2>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {PRESET_TIMERS.map((sec) => {
                  const active = timerChoice === sec
                  return (
                    <button
                      key={sec}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTimerChoice(sec)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold tabular-nums transition ${
                        active
                          ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-100'
                          : 'border-white/[0.08] bg-black/20 text-slate-300 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                      {sec}s
                    </button>
                  )
                })}
                <button
                  type="button"
                  aria-pressed={timerChoice === 'custom'}
                  onClick={() => setTimerChoice('custom')}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    timerChoice === 'custom'
                      ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-100'
                      : 'border-white/[0.08] bg-black/20 text-slate-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  Custom
                </button>
                {timerChoice === 'custom' && (
                  <label className="flex items-center gap-2 text-xs text-slate-400">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={MIN_CUSTOM}
                      max={MAX_CUSTOM}
                      value={customTimer}
                      onChange={(event) => setCustomTimer(event.target.value)}
                      onBlur={() => setCustomTimer(String(effectiveDuration))}
                      className="input w-24 text-center text-sm font-semibold tabular-nums"
                      aria-label="Custom timer in seconds"
                    />
                    seconds
                    <span className="text-slate-600">({MIN_CUSTOM}–{MAX_CUSTOM})</span>
                  </label>
                )}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                The clock starts on your first keystroke. Text continues automatically if you type
                faster than expected, and ends early when the passage (or drill) is finished.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-300">
                  <span className="font-semibold text-white">
                    {selection === 'drill' ? 'Weak-key drill' : PRACTICE_CATEGORY_META[selection].label}
                  </span>{' '}
                  · {timerPreview}s timer
                </p>
                <button
                  type="button"
                  className="btn btn-primary px-6 py-3 text-base"
                  disabled={selection === 'drill' && !drill}
                  onClick={() => startSession()}
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Start practice
                </button>
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="panel p-5">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-rose-300" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-100">Your weakest keys</h3>
              </div>
              {weakest.length === 0 ? (
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  No weak keys detected yet. Keys need at least 4 attempts and at least one mistake
                  before they appear here, so nothing is guessed.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {weakest.map((item) => (
                    <li key={item.key} className="flex items-center gap-2.5 text-sm">
                      <span className="kbd min-w-7 justify-center px-1.5 py-0.5 font-mono text-xs font-semibold text-white">
                        {labelForKey(item.key)}
                      </span>
                      <span className="tabular-nums text-slate-200">{item.accuracy.toFixed(0)}%</span>
                      <span className="truncate text-xs text-slate-500">{item.finger} finger</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to="/stats"
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-cyan-300 transition hover:text-cyan-200"
              >
                Full key analytics on Stats
                <span aria-hidden="true">→</span>
              </Link>
            </section>

            <section className="panel p-5">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-100">How metrics work</h3>
              </div>
              <dl className="mt-3 space-y-2.5 text-xs leading-relaxed">
                <div>
                  <dt className="font-semibold text-slate-200">Net WPM</dt>
                  <dd className="text-slate-400">(correct characters ÷ 5) ÷ minutes elapsed</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-200">Accuracy</dt>
                  <dd className="text-slate-400">correct keystrokes ÷ total keystrokes</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-200">CPM</dt>
                  <dd className="text-slate-400">correct characters per minute</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-200">Gross WPM</dt>
                  <dd className="text-slate-400">(all keystrokes ÷ 5) ÷ minutes elapsed</dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                Backspace moves the caret back without erasing the keystroke from accuracy. Weakest
                keys need at least 4 attempts and ≥1 error; nothing is guessed.
              </p>
            </section>
            <p className="flex items-center gap-1.5 px-1 text-[11px] text-slate-500">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Sound {settings.soundEnabled ? 'on' : 'off'} — change it in Settings.
            </p>
          </aside>
        </div>
      )}

      {phase === 'active' && session && live && (
        <div className="space-y-4">
          <section className="panel p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 text-cyan-300">
                  <Keyboard className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{activeCategoryLabel}</p>
                  <p className="text-[11px] text-slate-500">
                    {session.durationSec}s timed session ·{' '}
                    {session.selection === 'drill' ? 'ends when the drill is finished' : 'text extends automatically'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn btn-secondary px-3.5 py-2 text-xs"
                  onClick={(event) => {
                    event.currentTarget.blur()
                    startSession(session.selection, session.durationSec)
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  New text
                </button>
                <button
                  type="button"
                  className="btn btn-ghost px-3.5 py-2 text-xs"
                  onClick={(event) => {
                    event.currentTarget.blur()
                    finishRef.current()
                  }}
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  End session
                </button>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Timer className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  {session.startedAt === null
                    ? `Ready — clock starts on your first keystroke`
                    : `${Math.ceil(live.remainingMs / 1000)}s remaining`}
                </span>
                <span className="tabular-nums text-slate-500">
                  {Math.round(((session.durationSec * 1000 - live.remainingMs) / (session.durationSec * 1000)) * 100)}%
                </span>
              </div>
              <ProgressBar
                value={session.durationSec * 1000 - live.remainingMs}
                max={session.durationSec * 1000}
                color={
                  session.startedAt !== null && live.remainingMs <= 5000 ? '#f87171' : '#22d3ee'
                }
                height={5}
                label="Time elapsed"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              <LiveStat
                label="Time left"
                value={`${Math.ceil(live.remainingMs / 1000)}s`}
                tone={
                  session.startedAt !== null && live.remainingMs <= 5000
                    ? 'text-red-300'
                    : 'text-cyan-200'
                }
              />
              <LiveStat label="WPM" value={live.wpm.toFixed(1)} />
              <LiveStat label="CPM" value={String(Math.round(live.cpm))} />
              <LiveStat
                label="Accuracy"
                value={`${live.accuracy.toFixed(1)}%`}
                tone={
                  live.accuracy >= 95
                    ? 'text-emerald-300'
                    : live.accuracy >= 85
                      ? 'text-amber-300'
                      : 'text-red-300'
                }
              />
              <LiveStat label="Correct" value={String(session.correct)} tone="text-emerald-300" />
              <LiveStat
                label="Incorrect"
                value={String(session.incorrect)}
                tone={session.incorrect > 0 ? 'text-red-300' : 'text-slate-300'}
              />
              <LiveStat label="Remaining" value={String(live.remainingChars)} tone="text-slate-200" />
            </div>
          </section>

          <section className="panel p-3 sm:p-4">
            {session.selection === 'drill' && drill && (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-300/20 bg-rose-400/[0.07] px-3.5 py-2.5 text-xs text-rose-100">
                <Crosshair className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
                <span className="font-semibold">Personalized weak-key drill</span>
                <span className="text-rose-200/70">Focus keys:</span>
                {drill.keys.map((key) => (
                  <span key={key} className="kbd px-1.5 py-0.5 font-mono text-[11px]">
                    {labelForKey(key)}
                  </span>
                ))}
              </div>
            )}

            <div className="relative">
              {session.startedAt === null && (
                <div className="pointer-events-none absolute right-3 top-3 z-10 rounded-full border border-cyan-300/30 bg-cyan-400/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200 backdrop-blur sm:right-5 sm:top-5">
                  Start typing to begin
                </div>
              )}
              <div
                ref={textBoxRef}
                className="scroll-thin relative h-64 overflow-y-auto rounded-xl border border-white/[0.06] bg-[#050b18]/85 px-4 py-5 sm:h-72 sm:px-7 sm:py-6"
              >
                <p className="whitespace-pre-wrap break-words font-mono text-[1.05rem] leading-[2.05] tracking-wide sm:text-xl">
                  {Array.from(session.text).map((ch, i) => {
                    const state = session.states[i] ?? 'pending'
                    const isCursor = i === session.cursor
                    const tone =
                      state === 'correct'
                        ? 'text-slate-100'
                        : state === 'incorrect'
                          ? 'rounded-[3px] bg-red-500/25 text-red-300'
                          : 'text-slate-500'
                    return (
                      <span
                        key={i}
                        ref={isCursor ? cursorElRef : undefined}
                        className={`relative ${tone} ${
                          isCursor
                            ? 'before:absolute before:-left-[1.5px] before:top-[0.2em] before:h-[1.2em] before:w-[2px] before:animate-pulse before:rounded-full before:bg-cyan-300'
                            : ''
                        }`}
                      >
                        {ch}
                      </span>
                    )
                  })}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
              <span>Type the passage above — wrong keys advance and are marked red.</span>
              <span className="flex flex-wrap items-center gap-3">
                <span>
                  <span className="kbd mr-1">Backspace</span> move caret back
                </span>
                <span>
                  <span className="kbd mr-1">Esc</span> end &amp; save session
                </span>
              </span>
            </div>
          </section>
        </div>
      )}

      {phase === 'done' && result && (
        <PracticeResults
          record={result.record}
          outcome={result.outcome}
          wordsTyped={result.wordsTyped}
          onRetry={() => startSession(result.selection, result.durationSec)}
          onChangeSetup={goToSetup}
          onStartDrill={() => startSession('drill', 60)}
        />
      )}
    </div>
  )
}
