import {
  AlertTriangle,
  Check,
  Database,
  Gamepad2,
  Palette,
  Play,
  RotateCcw,
  Save,
  Trash2,
  User,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Segmented } from '../components/ui/Segmented'
import { Toggle } from '../components/ui/Toggle'
import { audio } from '../services/audio/AudioEngine'
import { STORAGE_KEY } from '../services/storage/storage'
import { useApp } from '../hooks/useApp'
import type { EffectsIntensity } from '../types'
import { formatNumber } from '../utils/format'

function Section({
  icon: Icon,
  title,
  description,
  accent = 'text-cyan-300',
  children,
}: {
  icon: LucideIcon
  title: string
  description?: string
  accent?: string
  children: ReactNode
}) {
  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-start gap-3 border-b border-white/[0.06] pb-4">
        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] ${accent}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-white">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{description}</p>}
        </div>
      </div>
      <div className="divide-y divide-white/[0.05]">{children}</div>
    </section>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <div className="py-4 first:pt-4 last:pb-0">{children}</div>
}

export function SettingsPage() {
  const { data, settings, updateSettings, resetStats, resetAll } = useApp()
  const [nameDraft, setNameDraft] = useState(settings.displayName)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'stats' | 'all' | null>(null)

  useEffect(() => {
    setNameDraft(settings.displayName)
  }, [settings.displayName])

  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(id)
  }, [notice])

  const volumePct = Math.round(settings.masterVolume * 100)
  const leaderboardCount =
    data.leaderboards.alphabet.length + data.leaderboards.word.length + data.leaderboards.sentence.length
  const gamesPlayed =
    data.modeStats.alphabet.gamesPlayed + data.modeStats.word.gamesPlayed + data.modeStats.sentence.gamesPlayed

  function saveName(event: FormEvent) {
    event.preventDefault()
    const clean = nameDraft.trim().slice(0, 18)
    if (!clean) {
      setNameDraft(settings.displayName)
      setNotice('Display name cannot be empty — kept your previous name.')
      return
    }
    updateSettings({ displayName: clean })
    setNameDraft(clean)
    setNotice('Display name saved.')
  }

  function confirmReset() {
    if (confirm === 'stats') {
      resetStats()
      setNotice('Statistics reset. Settings and preferences were kept.')
    } else if (confirm === 'all') {
      resetAll()
      setNameDraft('Pilot')
      setNotice('All local data reset. Settings are back to their defaults.')
    }
    setConfirm(null)
  }

  return (
    <div>
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Tune audio, visuals and gameplay comfort. Everything is stored locally in this browser — no account, no cloud sync."
      />

      {notice && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100"
        >
          <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
          {notice}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section icon={User} title="Profile" description="Shown on your local leaderboard entries and around the app." accent="text-cyan-300">
          <Row>
            <form onSubmit={saveName} className="space-y-2">
              <label htmlFor="display-name" className="block text-sm font-medium text-slate-100">
                Display name
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="display-name"
                  type="text"
                  maxLength={18}
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  placeholder="Pilot"
                  autoComplete="off"
                  spellCheck={false}
                  className="input min-w-0 flex-1"
                />
                <button
                  type="submit"
                  className="btn btn-secondary px-4"
                  disabled={nameDraft.trim() === settings.displayName || nameDraft.trim().length === 0}
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save
                </button>
              </div>
              <p className="text-xs text-slate-400">
                1–18 characters. Existing leaderboard entries keep the name they were recorded with.
              </p>
            </form>
          </Row>
          <Row>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Local profile snapshot</span>
              <span className="text-slate-500">No sign-in required</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/[0.06] bg-black/20 px-2 py-2.5">
                <p className="text-base font-semibold tabular-nums text-white">{gamesPlayed}</p>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Arcade runs</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-black/20 px-2 py-2.5">
                <p className="text-base font-semibold tabular-nums text-white">{data.practiceTotals.sessions}</p>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Practice</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-black/20 px-2 py-2.5">
                <p className="text-base font-semibold tabular-nums text-white">{formatNumber(data.badges.length)}</p>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Daily badges</p>
              </div>
            </div>
          </Row>
        </Section>

        <Section
          icon={Volume2}
          title="Audio"
          description="All sound effects are synthesized in your browser with the Web Audio API — no audio files are downloaded."
          accent="text-emerald-300"
        >
          <Row>
            <Toggle
              checked={settings.soundEnabled}
              onChange={(next) => updateSettings({ soundEnabled: next })}
              label="Sound effects"
              description="Countdown beeps, laser shots, explosions, combos and feedback tones. Audio unlocks on your first click or key press."
            />
          </Row>
          <Row>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="master-volume" className="text-sm font-medium text-slate-100">
                Master volume
              </label>
              <span className="text-sm font-semibold tabular-nums text-slate-200">{volumePct}%</span>
            </div>
            <input
              id="master-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={volumePct}
              disabled={!settings.soundEnabled}
              onChange={(event) => updateSettings({ masterVolume: Number(event.target.value) / 100 })}
              className="range-cyan mt-3 w-full disabled:cursor-not-allowed disabled:opacity-40"
              aria-valuetext={`${volumePct} percent`}
            />
            <div className="mt-3 flex items-center justify-between gap-2">
              <p className="text-xs text-slate-400">
                {settings.soundEnabled
                  ? settings.masterVolume === 0
                    ? 'Volume is at zero — you will not hear effects.'
                    : 'Changes apply instantly.'
                  : 'Sound effects are muted.'}
              </p>
              <button
                type="button"
                className="btn btn-ghost px-3 py-1.5 text-xs"
                disabled={!settings.soundEnabled || settings.masterVolume === 0}
                onClick={() => {
                  audio.unlock()
                  audio.play('powerup')
                }}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Test sound
              </button>
            </div>
          </Row>
        </Section>

        <Section
          icon={Palette}
          title="Visuals & motion"
          description="Control the intensity of particles, screen shake and animation in arcade runs."
          accent="text-violet-300"
        >
          <Row>
            <p className="text-sm font-medium text-slate-100">Effects intensity</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              Scales particle counts, glow, screen shake and popups in the arcade canvas. Low keeps
              things calm; High is the full spectacle.
            </p>
            <div className="mt-3">
              <Segmented<EffectsIntensity>
                options={[
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High' },
                ]}
                value={settings.effectsIntensity}
                onChange={(value) => updateSettings({ effectsIntensity: value })}
                ariaLabel="Effects intensity"
              />
            </div>
          </Row>
          <Row>
            <Toggle
              checked={settings.reducedMotion}
              onChange={(next) => updateSettings({ reducedMotion: next })}
              label="Reduced motion"
              description="Disables most particle effects, screen shake and drifting star motion, and removes non-essential UI animations. Recommended for motion sensitivity."
            />
          </Row>
          <Row>
            <Toggle
              checked={settings.showKeyHints}
              onChange={(next) => updateSettings({ showKeyHints: next })}
              label="Show next-key hints"
              description="Displays a small hint of the next expected character above locked targets in Word Warrior and Sentence Strike."
            />
          </Row>
        </Section>

        <Section
          icon={Gamepad2}
          title="Gameplay"
          description="Quality-of-life options for arcade sessions."
          accent="text-amber-300"
        >
          <Row>
            <Toggle
              checked={settings.autoPauseOnBlur}
              onChange={(next) => updateSettings({ autoPauseOnBlur: next })}
              label="Auto-pause when the window loses focus"
              description="Pauses an active arcade run if you switch tabs, minimize the browser or click outside the window. Prevents unfair damage while you are away."
            />
          </Row>
          <Row>
            <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5 text-xs leading-relaxed text-slate-400">
              <p className="font-medium text-slate-200">In-game controls</p>
              <ul className="mt-2 space-y-1.5">
                <li className="flex items-center justify-between gap-2">
                  <span>Type the shown key / word / sentence</span>
                  <span className="kbd">A–Z · 0–9 · symbols</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Cancel active lock, otherwise pause</span>
                  <span className="kbd">Esc</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Remove last typed character (word &amp; sentence)</span>
                  <span className="kbd">Backspace</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Slow Motion · Deflector Shield · Space Blast</span>
                  <span className="flex gap-1">
                    <span className="kbd">Tab</span>
                    <span className="kbd">Del</span>
                    <span className="kbd">Enter</span>
                  </span>
                </li>
              </ul>
            </div>
          </Row>
        </Section>

        <Section
          icon={Database}
          title="Data & privacy"
          description="TYPEVERSE has no backend. Progress, records and settings live in this browser's LocalStorage."
          accent="text-rose-300"
        >
          <Row>
            <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5 text-xs leading-relaxed text-slate-400">
              <p>
                Storage key: <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-slate-200">{STORAGE_KEY}</code>
              </p>
              <p className="mt-2">
                Includes {gamesPlayed} arcade run{gamesPlayed === 1 ? '' : 's'},{' '}
                {data.practiceTotals.sessions} practice session{data.practiceTotals.sessions === 1 ? '' : 's'},{' '}
                {leaderboardCount} leaderboard entr{leaderboardCount === 1 ? 'y' : 'ies'} and{' '}
                {Object.keys(data.keyStats).length} tracked key{Object.keys(data.keyStats).length === 1 ? '' : 's'}.
                Clearing browser site data also deletes it.
              </p>
            </div>
          </Row>
          <Row>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-100">Reset statistics</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Clears arcade and practice history, mode stats, leaderboards, key analytics, daily
                  progress, badges and streaks. Sound, display name and other settings stay.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-danger shrink-0 px-4 py-2.5"
                onClick={() => setConfirm('stats')}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset statistics
              </button>
            </div>
          </Row>
          <Row>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-100">Reset everything</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Erases all statistics and records and returns every setting (sound, visuals,
                  display name, gameplay preferences) to its default value.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-danger-solid shrink-0 px-4 py-2.5"
                onClick={() => setConfirm('all')}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Reset everything
              </button>
            </div>
          </Row>
        </Section>

        <section className="panel flex flex-col justify-center p-5 text-xs leading-relaxed text-slate-400 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />
            About resets
          </div>
          <p className="mt-2.5">
            Resets are immediate and cannot be undone. Both actions ask for confirmation first.
            Only completed arcade runs (ending in Game Over) are part of statistics and
            leaderboards; abandoned runs are never stored, so there is nothing hidden to reset.
          </p>
          <p className="mt-2.5">
            TYPEVERSE v1.0 · Local profile format version {data.version}.
          </p>
        </section>
      </div>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'all' ? 'Reset everything?' : 'Reset statistics?'}
        description={
          confirm === 'all'
            ? 'This deletes all local progress and restores default settings. This cannot be undone.'
            : 'This deletes all statistics, history, leaderboards, key analytics and daily progress while keeping your settings. This cannot be undone.'
        }
        tone="danger"
        footer={
          <>
            <button type="button" className="btn btn-secondary px-4 py-2.5" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger-solid px-4 py-2.5"
              onClick={confirmReset}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {confirm === 'all' ? 'Yes, reset everything' : 'Yes, reset statistics'}
            </button>
          </>
        }
      >
        <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-100">
          {confirm === 'all' ? (
            <>
              You will lose <strong>{gamesPlayed}</strong> arcade run{pluralSuffix(gamesPlayed)},{' '}
              <strong>{data.practiceTotals.sessions}</strong> practice session
              {pluralSuffix(data.practiceTotals.sessions)} and all leaderboard entries, badges and
              key statistics. Your display name returns to “Pilot”.
            </>
          ) : (
            <>
              You will lose <strong>{gamesPlayed}</strong> arcade run{pluralSuffix(gamesPlayed)},{' '}
              <strong>{data.practiceTotals.sessions}</strong> practice session
              {pluralSuffix(data.practiceTotals.sessions)} and all leaderboard entries, badges and
              key statistics. Settings are kept.
            </>
          )}
        </div>
      </Modal>
    </div>
  )
}

function pluralSuffix(count: number): string {
  return count === 1 ? '' : 's'
}
