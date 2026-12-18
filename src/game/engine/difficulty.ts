import { GAME_CONFIG, type ModeConfig } from '../../config/gameConfig'
import type { GameMode } from '../../types'
import { clamp } from '../../utils/typing'
import type { TargetCategory } from './types'

/* ------------------------------------------------------------------ */
/* Pure difficulty, scoring and pool-weight formulas.                  */
/* These are exported so tests, stats and the README can reference     */
/* the exact same rules the engine uses.                               */
/* ------------------------------------------------------------------ */

export type AlphabetCategory = 'lowercase' | 'uppercase' | 'numbers' | 'symbols'
export type WordCategory = 'short' | 'medium' | 'long'

export const ALPHABET_CATEGORIES: AlphabetCategory[] = ['lowercase', 'uppercase', 'numbers', 'symbols']
export const WORD_CATEGORIES: WordCategory[] = ['short', 'medium', 'long']

/** Linear up to the knee, then asymptotically approaching the cap. */
export function softCap(rawFactor: number): number {
  const { softCapKnee: knee, softCapMax: cap } = GAME_CONFIG.speed
  if (rawFactor <= knee) return rawFactor
  return knee + (cap - knee) * (1 - Math.exp(-(rawFactor - knee) / (cap - knee)))
}

/** speed = baseSpeed × (1 + levelGrowth × (level − 1)), softly capped. */
export function speedForLevel(level: number, cfg: ModeConfig): number {
  const raw = 1 + cfg.levelGrowth * (Math.max(1, level) - 1)
  return cfg.baseSpeed * softCap(raw)
}

/** Seconds between spawns: base / (1 + growth × (level − 1)), clamped to the minimum. */
export function spawnIntervalForLevel(level: number, cfg: ModeConfig): number {
  const raw = cfg.spawnIntervalBase / (1 + cfg.spawnGrowth * (Math.max(1, level) - 1))
  return Math.max(cfg.spawnIntervalMin, raw)
}

export function maxActiveForLevel(level: number, cfg: ModeConfig): number {
  const extra = Math.floor((Math.max(1, level) - 1) / cfg.maxActiveEveryLevels)
  return Math.min(cfg.maxActiveCap, cfg.maxActive + extra)
}

export function damageForLevel(level: number, cfg: ModeConfig): number {
  const extra = Math.floor((Math.max(1, level) - 1) / cfg.damageEveryLevels)
  return Math.min(cfg.damageMax, cfg.damage + extra)
}

/** Score needed inside a level to advance to the next one. */
export function levelRequirement(level: number, cfg: ModeConfig): number {
  return cfg.levelScoreBase + (Math.max(1, level) - 1) * cfg.levelScoreStep
}

/** Base score of one target before combo multiplier. */
export function baseTargetScore(cfg: ModeConfig, textLength: number): number {
  return cfg.baseTargetScore + cfg.perCharScore * textLength
}

/** Combo multiplier = 1 + 0.25 per full 5-kill streak, capped at 3×. */
export function comboMultiplier(combo: number): number {
  const { multiplierStep, multiplierStepSize, maxMultiplier } = GAME_CONFIG.combo
  const step = Math.floor(Math.max(0, combo) / multiplierStepSize)
  return Math.min(maxMultiplier, 1 + step * multiplierStep)
}

/** Combo popup label (NICE!, GREAT!, ...) when the streak hits a configured threshold. */
export function comboPopupFor(combo: number): string | null {
  for (const popup of GAME_CONFIG.combo.popups) {
    if (combo === popup.at) return popup.label
  }
  return null
}

/** Longer words travel proportionally slower so every word stays fair. */
export function wordLengthSpeed(length: number): number {
  const { referenceLength, min, max } = GAME_CONFIG.words.lengthSpeed
  return clamp(referenceLength / Math.max(1, length), min, max)
}

/** Longer sentences travel proportionally slower (length-balanced speed). */
export function sentenceLengthSpeed(length: number): number {
  const { referenceLength, min, max } = GAME_CONFIG.sentences.lengthSpeed
  return clamp(referenceLength / Math.max(1, length), min, max)
}

export function alphabetWeights(level: number): Record<AlphabetCategory, number> {
  const { introduction, rampLevels, newCategoryWeightStart, newCategoryWeightFull, lowercaseWeight } =
    GAME_CONFIG.alphabet
  const lvl = Math.max(1, level)
  const rampCategory = (unlock: number): number => {
    if (lvl < unlock) return 0
    const ramp = clamp((lvl - unlock) / rampLevels, 0, 1)
    return newCategoryWeightStart + (newCategoryWeightFull - newCategoryWeightStart) * ramp
  }
  return {
    lowercase: lowercaseWeight,
    uppercase: rampCategory(introduction.uppercase),
    numbers: rampCategory(introduction.numbers),
    symbols: rampCategory(introduction.symbols),
  }
}

export function alphabetUnlockLevel(category: AlphabetCategory): number {
  if (category === 'lowercase') return 1
  return GAME_CONFIG.alphabet.introduction[category]
}

/** Smoothed (smoothstep) short/medium/long distribution for the current level. */
export function wordCategoryWeights(level: number): Record<WordCategory, number> {
  const { initial, mature, rampStartLevel, rampLevels, longUnlockLevel } = GAME_CONFIG.words
  const lvl = Math.max(1, level)
  const raw = clamp((lvl - rampStartLevel) / rampLevels, 0, 1)
  const t = raw * raw * (3 - 2 * raw)
  const short = initial.short + (mature.short - initial.short) * t
  const medium = initial.medium + (mature.medium - initial.medium) * t
  const long = lvl < longUnlockLevel ? 0 : initial.long + (mature.long - initial.long) * t
  const total = short + medium + long
  return { short: short / total, medium: medium / total, long: long / total }
}

/** Weighted pick from a list of keyed weights using a supplied random number in [0, 1). */
export function weightedPick<T extends string>(weights: Record<T, number>, roll: number): T {
  const entries = (Object.keys(weights) as T[]).map((key) => [key, Math.max(0, weights[key])] as const)
  const total = entries.reduce((sum, [, w]) => sum + w, 0)
  if (total <= 0) return entries[0][0]
  let cursor = roll * total
  for (const [key, w] of entries) {
    cursor -= w
    if (cursor < 0) return key
  }
  return entries[entries.length - 1][0]
}

export function categoryAccent(category: TargetCategory): string {
  switch (category) {
    case 'lowercase':
      return '#22d3ee'
    case 'uppercase':
      return '#60a5fa'
    case 'numbers':
      return '#fbbf24'
    case 'symbols':
      return '#f472b6'
    case 'short':
      return '#a78bfa'
    case 'medium':
      return '#c084fc'
    case 'long':
      return '#e879f9'
    case 'sentence':
      return '#34d399'
  }
}

export function modeConfig(mode: GameMode): ModeConfig {
  return GAME_CONFIG.modes[mode]
}

export function formatCountdown(left: number): string {
  if (left > 2.1) return '3'
  if (left > 1.35) return '2'
  if (left > 0.6) return '1'
  return 'GO'
}
