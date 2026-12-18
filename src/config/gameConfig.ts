import type { GameMode, PowerUpType } from '../types'

/**
 * CENTRAL GAME BALANCE CONFIGURATION
 * ------------------------------------------------------------------
 * Every tunable gameplay value lives here. Change numbers in this file
 * to rebalance TYPEVERSE; gameplay components read from this config.
 */
export interface ModeConfig {
  id: GameMode
  /** Base descent speed in px/sec at a 720px design height, level 1. */
  baseSpeed: number
  /** Extra multiplier applied per level: speed = baseSpeed × (1 + levelGrowth × (level - 1)). */
  levelGrowth: number
  /** Seconds between spawns at level 1. */
  spawnIntervalBase: number
  /** Spawn interval never drops below this many seconds. */
  spawnIntervalMin: number
  /** Spawn interval shrinks by this fraction per level. */
  spawnGrowth: number
  /** Delay before the very first target appears (seconds). */
  firstSpawnDelay: number
  /** Active targets allowed at level 1. */
  maxActive: number
  /** Extra active slots granted every N levels. */
  maxActiveEveryLevels: number
  /** Hard cap on active targets. */
  maxActiveCap: number
  /** Damage when a target breaches the defense line at level 1. */
  damage: number
  /** Extra damage every N levels. */
  damageEveryLevels: number
  /** Maximum damage per breach. */
  damageMax: number
  /** Flat score for destroying a target. */
  baseTargetScore: number
  /** Additional score per character of target text. */
  perCharScore: number
  /** Score needed to advance from level N to N+1 is levelScoreBase + (N - 1) × levelScoreStep. */
  levelScoreBase: number
  levelScoreStep: number
}

export interface AlphabetConfig {
  /** Level at which each character category first appears. */
  introduction: {
    uppercase: number
    numbers: number
    symbols: number
  }
  /** Levels over which a newly unlocked category ramps to its full spawn weight. */
  rampLevels: number
  /** Spawn weight of a new category right at unlock, and once fully ramped. */
  newCategoryWeightStart: number
  newCategoryWeightFull: number
  /** Relative weight of the original lowercase pool. */
  lowercaseWeight: number
  pools: {
    lowercase: string
    uppercase: string
    numbers: string
    symbols: string
  }
}

export interface WordDifficultyConfig {
  initial: { short: number; medium: number; long: number }
  mature: { short: number; medium: number; long: number }
  rampStartLevel: number
  rampLevels: number
  /** Long words are held back until this level. */
  longUnlockLevel: number
  /** Speed multiplier = clamp(referenceLength / wordLength, min, max). */
  lengthSpeed: { referenceLength: number; min: number; max: number }
}

export interface SentenceConfig {
  /** Until this level only shorter sentences (by word count) are used. */
  shortUntilLevel: number
  shortMaxWords: number
  /** Speed multiplier = clamp(referenceLength / sentenceLength, min, max). */
  lengthSpeed: { referenceLength: number; min: number; max: number }
}

export interface PowerUpsConfig {
  startCharges: number
  maxCharges: number
  /** Gain one random charge every N levels. */
  gainEveryLevels: number
  slow: { durationMs: number; factor: number }
  shield: { durationMs: number }
  blast: { maxTargets: number; scoreFactor: number }
}

export interface ComboConfig {
  multiplierStep: number
  multiplierStepSize: number
  maxMultiplier: number
  popups: Array<{ at: number; label: string }>
}

export const GAME_CONFIG = {
  health: {
    max: 100,
    lowThreshold: 30,
    healOnLevelUp: 6,
  },
  speed: {
    /** Soft cap: linear until `knee`, then asymptotically approaches `max`. */
    softCapKnee: 1.8,
    softCapMax: 2.8,
  },
  combo: {
    multiplierStep: 0.25,
    multiplierStepSize: 5,
    maxMultiplier: 3,
    popups: [
      { at: 3, label: 'NICE!' },
      { at: 6, label: 'GREAT!' },
      { at: 10, label: 'AMAZING!' },
      { at: 15, label: 'UNSTOPPABLE!' },
      { at: 25, label: 'LEGENDARY!' },
    ],
  } satisfies ComboConfig,
  modes: {
    alphabet: {
      id: 'alphabet',
      baseSpeed: 64,
      levelGrowth: 0.12,
      spawnIntervalBase: 1.75,
      spawnIntervalMin: 0.52,
      spawnGrowth: 0.085,
      firstSpawnDelay: 0.9,
      maxActive: 6,
      maxActiveEveryLevels: 3,
      maxActiveCap: 10,
      damage: 7,
      damageEveryLevels: 5,
      damageMax: 13,
      baseTargetScore: 10,
      perCharScore: 0,
      levelScoreBase: 150,
      levelScoreStep: 60,
    },
    word: {
      id: 'word',
      baseSpeed: 44,
      levelGrowth: 0.12,
      spawnIntervalBase: 2.5,
      spawnIntervalMin: 0.85,
      spawnGrowth: 0.09,
      firstSpawnDelay: 1.3,
      maxActive: 4,
      maxActiveEveryLevels: 3,
      maxActiveCap: 7,
      damage: 9,
      damageEveryLevels: 5,
      damageMax: 16,
      baseTargetScore: 15,
      perCharScore: 4,
      levelScoreBase: 200,
      levelScoreStep: 80,
    },
    sentence: {
      id: 'sentence',
      baseSpeed: 25,
      levelGrowth: 0.12,
      spawnIntervalBase: 7.2,
      spawnIntervalMin: 3.6,
      spawnGrowth: 0.08,
      firstSpawnDelay: 1.8,
      maxActive: 2,
      maxActiveEveryLevels: 999,
      maxActiveCap: 2,
      damage: 14,
      damageEveryLevels: 5,
      damageMax: 22,
      baseTargetScore: 40,
      perCharScore: 1.2,
      levelScoreBase: 300,
      levelScoreStep: 140,
    },
  } satisfies Record<GameMode, ModeConfig>,
  alphabet: {
    introduction: {
      uppercase: 4,
      numbers: 7,
      symbols: 10,
    },
    rampLevels: 2,
    newCategoryWeightStart: 0.2,
    newCategoryWeightFull: 0.45,
    lowercaseWeight: 1,
    pools: {
      lowercase: 'abcdefghijklmnopqrstuvwxyz',
      uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      numbers: '0123456789',
      symbols: '!@#$%&*?+-=/:;.,()[]',
    },
  } satisfies AlphabetConfig,
  words: {
    initial: { short: 0.72, medium: 0.28, long: 0 },
    mature: { short: 0.26, medium: 0.44, long: 0.3 },
    rampStartLevel: 2,
    rampLevels: 12,
    longUnlockLevel: 3,
    lengthSpeed: { referenceLength: 6, min: 0.72, max: 1.05 },
  } satisfies WordDifficultyConfig,
  sentences: {
    shortUntilLevel: 3,
    shortMaxWords: 7,
    lengthSpeed: { referenceLength: 55, min: 0.55, max: 1.12 },
  } satisfies SentenceConfig,
  powerUps: {
    startCharges: 1,
    maxCharges: 3,
    gainEveryLevels: 2,
    slow: { durationMs: 6000, factor: 0.42 },
    shield: { durationMs: 8000 },
    blast: { maxTargets: 5, scoreFactor: 0.5 },
  } satisfies PowerUpsConfig,
  targets: {
    /** Target center may not spawn closer than this fraction of width to the edges. */
    edgeMarginFraction: 0.08,
    /** Attempts to find a non-overlapping spawn slot. */
    placementAttempts: 14,
    /** Horizontal buffer between spawn slots. */
    slotGap: 18,
    /** Target sizes at a 720px design height (scaled with canvas size). */
    sizes: {
      alphabet: { fontSize: 34, padX: 22, padY: 12, maxWidthFraction: 0.2 },
      word: { fontSize: 24, padX: 20, padY: 12, maxWidthFraction: 0.52 },
      sentence: { fontSize: 17, padX: 18, padY: 12, maxWidthFraction: 0.6 },
    },
    /** Minimum horizontal padding inside the playfield, px at 720 design height. */
    playfieldPadX: 18,
    /** Defense line offset from bottom, px at 720 design height. */
    defenseLineOffset: 112,
    /** Targets spawn below this many px (design height) so the HUD never covers them. */
    spawnClearance: 104,
    /** Space between wrapped sentence lines, multiplier of font size. */
    lineHeightFactor: 1.38,
    /** Default font stack used on canvas. */
    monoFont: '"JetBrains Mono", "Cascadia Code", Consolas, ui-monospace, monospace',
  },
  practice: {
    durations: [30, 60, 120] as number[],
    defaultDuration: 60,
    customMin: 10,
    customMax: 300,
  },
  daily: {
    /** Minimum attempts on a key before it can be flagged as a weakest key. */
    weakestKeyMinAttempts: 4,
    weakestKeyCount: 5,
  },
  powerUpOrder: ['slow', 'shield', 'blast'] as PowerUpType[],
} as const

export const MAX_HEALTH = GAME_CONFIG.health.max

export type GameConfig = typeof GAME_CONFIG
