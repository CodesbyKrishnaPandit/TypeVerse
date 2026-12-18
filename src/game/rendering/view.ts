import type { GameMode } from '../../types'
import type { EffectProfile } from '../engine/effects'
import type {
  EngineStatus,
  Laser,
  Particle,
  Popup,
  Ring,
  Star,
  Target,
} from '../engine/types'

/**
 * Read-only snapshot consumed by the canvas renderer. The engine populates
 * these fields directly (no per-frame React state involved).
 */
export interface RenderView {
  mode: GameMode
  status: EngineStatus
  width: number
  height: number
  scale: number
  defenseLineY: number
  shipX: number
  shipY: number
  /** Ship facing angle in radians; 0 points straight up. */
  aimAngle: number
  targets: Target[]
  lasers: Laser[]
  particles: Particle[]
  rings: Ring[]
  popups: Popup[]
  stars: Star[]
  lockedTargetId: number | null
  hp: number
  maxHp: number
  lowHealth: boolean
  slowRemaining: number
  shieldRemaining: number
  countdownLeft: number
  /** Time (seconds) accumulated while the game is running; drives pulses. */
  time: number
  shakeTime: number
  shakeDuration: number
  profile: EffectProfile
  showKeyHints: boolean
  /** Normalized 0..1 time until next spawn (used for subtle radar sweep). */
  blink: number
}
