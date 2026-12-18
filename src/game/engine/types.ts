import type { SoundName } from '../../services/audio/AudioEngine'
import type { EffectsIntensity, GameMode, GameResult, KeyDeltaMap, PowerUpType } from '../../types'

export type EngineStatus = 'countdown' | 'running' | 'paused' | 'gameover'

export type TargetCategory =
  | 'lowercase'
  | 'uppercase'
  | 'numbers'
  | 'symbols'
  | 'short'
  | 'medium'
  | 'long'
  | 'sentence'

export interface TargetLine {
  text: string
  /** Index in the full target text where this line starts. */
  start: number
}

export interface Target {
  id: number
  text: string
  /** Number of characters correctly typed so far (word / sentence modes). */
  typed: number
  /** Current center position in CSS pixels. */
  x: number
  y: number
  /** Resting horizontal center used as the base for sway. */
  baseX: number
  width: number
  height: number
  fontSize: number
  lineHeight: number
  charWidth: number
  padX: number
  padY: number
  lines: TargetLine[]
  /** Descent speed in design-space px/sec (scaled by canvas height / 720). */
  designSpeed: number
  swayPhase: number
  swayAmp: number
  swayFreq: number
  age: number
  /** Remaining error shake time in seconds. */
  shake: number
  /** Error flash intensity 0..1, decays over time. */
  errorFlash: number
  category: TargetCategory
  accent: string
  /** True for the first target of a newly unlocked alphabet category. */
  isNewCategory: boolean
  spawnOrder: number
  /** Distance fraction towards the defense line at spawn (for progress visuals). */
  spawnY: number
}

export interface Laser {
  x1: number
  y1: number
  x2: number
  y2: number
  age: number
  duration: number
  color: string
  big: boolean
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  gravity: number
  drag: number
  kind: 'dot' | 'spark'
}

export interface Ring {
  x: number
  y: number
  life: number
  maxLife: number
  radius: number
  maxRadius: number
  color: string
  lineWidth: number
}

export interface Popup {
  x: number
  y: number
  vy: number
  life: number
  maxLife: number
  text: string
  color: string
  size: number
}

export interface Star {
  /** Normalized position 0..1. */
  x: number
  y: number
  /** Depth 0..1 → size, speed and alpha. */
  z: number
  phase: number
  drift: number
}

export interface PowerUpSlot {
  charges: number
  /** Remaining active time in ms (0 when inactive). Timed power-ups only. */
  activeMs: number
}

export interface HudState {
  mode: GameMode
  status: EngineStatus
  hp: number
  maxHp: number
  score: number
  level: number
  /** 0..1 progress towards the next level. */
  levelProgress: number
  levelScore: number
  levelRequirement: number
  combo: number
  maxCombo: number
  multiplier: number
  accuracy: number
  wpm: number
  elapsedMs: number
  targetsDestroyed: number
  activeTargets: number
  lockedTargetId: number | null
  lockedText: string | null
  lockedTyped: number
  powerUps: Record<PowerUpType, PowerUpSlot>
  lowHealth: boolean
  countdownLabel: string
  slowActive: boolean
  shieldActive: boolean
  /** Increments whenever a target is hit (used for subtle CSS accent animations). */
  hitPulse: number
}

export interface EngineCallbacks {
  onHud: (hud: HudState) => void
  onGameOver: (result: GameResult) => void
  onSfx?: (name: SoundName) => void
}

export interface RuntimeSettings {
  reducedMotion: boolean
  effectsIntensity: EffectsIntensity
  showKeyHints: boolean
  autoPauseOnBlur: boolean
}

export interface EngineOptions {
  canvas: HTMLCanvasElement
  mode: GameMode
  settings: RuntimeSettings
  callbacks: EngineCallbacks
}

export interface EngineResultExtras {
  result: GameResult
  keyDeltas: KeyDeltaMap
}
