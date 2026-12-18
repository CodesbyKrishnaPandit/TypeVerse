import { GAME_CONFIG } from '../../config/gameConfig'
import { POWERUP_META, POWERUP_ORDER } from '../../config/modes'
import type { PowerUpType } from '../../types'
import type { PowerUpSlot } from '../../game/engine/types'
import { POWERUP_ICONS } from '../ui/icons'

const HOTKEYS: Record<PowerUpType, string> = {
  slow: 'Tab',
  shield: 'Del',
  blast: 'Enter',
}

const DURATIONS: Record<PowerUpType, number> = {
  slow: GAME_CONFIG.powerUps.slow.durationMs,
  shield: GAME_CONFIG.powerUps.shield.durationMs,
  blast: 0,
}

interface PowerUpBarProps {
  powerUps: Record<PowerUpType, PowerUpSlot>
  onActivate: (type: PowerUpType) => void
  disabled: boolean
}

export function PowerUpBar({ powerUps, onActivate, disabled }: PowerUpBarProps) {
  const maxCharges = GAME_CONFIG.powerUps.maxCharges
  return (
    <div
      className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-col gap-2 sm:bottom-5 sm:left-5"
      aria-label="Power-ups"
    >
      {POWERUP_ORDER.map((type) => {
        const meta = POWERUP_META[type]
        const Icon = POWERUP_ICONS[type]
        const slot = powerUps[type]
        const active = slot.activeMs > 0
        const usable = !disabled && slot.charges > 0
        const duration = DURATIONS[type]
        const activePct = duration > 0 ? Math.min(100, (slot.activeMs / duration) * 100) : 0
        const isPassiveTimed = type !== 'blast'

        return (
          <button
            key={type}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.currentTarget.blur()
              onActivate(type)
            }}
            disabled={!usable}
            aria-label={`${meta.name} (${slot.charges} of ${maxCharges} charges)${
              active ? `, active for ${Math.ceil(slot.activeMs / 1000)} more seconds` : ''
            }. Hotkey ${HOTKEYS[type]}`}
            title={`${meta.name} — ${meta.description} (Hotkey: ${HOTKEYS[type]})`}
            className={`pointer-events-auto relative flex w-[8.4rem] items-center gap-2 overflow-hidden rounded-xl border px-2.5 py-2 text-left backdrop-blur transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 sm:w-[10rem] ${
              usable ? 'cursor-pointer hover:-translate-y-0.5' : ''
            }`}
            style={{
              borderColor: active ? meta.accent : `${meta.accent}55`,
              background: active ? `${meta.accent}26` : 'rgba(7, 13, 28, 0.82)',
              boxShadow: active ? `0 0 22px -8px ${meta.accent}` : undefined,
            }}
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
              style={{
                borderColor: `${meta.accent}44`,
                background: `${meta.accent}1f`,
                color: meta.accent,
              }}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-1">
                <span className="truncate text-[11px] font-bold uppercase tracking-wide text-slate-100">
                  {meta.shortName}
                </span>
                <span className="kbd shrink-0 px-1 py-0.5 text-[9px] leading-none">
                  {HOTKEYS[type]}
                </span>
              </span>
              <span className="mt-1 flex items-center gap-1">
                {Array.from({ length: maxCharges }).map((_, i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      background: i < slot.charges ? meta.accent : 'rgba(148, 163, 184, 0.25)',
                      boxShadow: i < slot.charges ? `0 0 6px ${meta.accent}` : undefined,
                    }}
                  />
                ))}
                {isPassiveTimed && active && (
                  <span className="ml-auto text-[9px] font-semibold tabular-nums text-slate-200">
                    {(slot.activeMs / 1000).toFixed(1)}s
                  </span>
                )}
                {type === 'blast' && (
                  <span className="ml-auto text-[9px] font-medium text-slate-400">
                    up to {GAME_CONFIG.powerUps.blast.maxTargets}
                  </span>
                )}
              </span>
            </span>
            {active && (
              <span className="absolute inset-x-0 bottom-0 h-[3px] bg-black/40">
                <span
                  className="block h-full transition-[width] duration-100 ease-linear"
                  style={{ width: `${activePct}%`, background: meta.accent }}
                />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
