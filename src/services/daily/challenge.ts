import { MODE_META, MODE_ORDER } from '../../config/modes'
import type {
  ChallengeType,
  DailyChallengeDef,
  DailyChallengeState,
  GameMode,
  SessionSummary,
} from '../../types'
import { round1 } from '../../utils/typing'

/** Deterministic 32-bit hash (FNV-1a). */
export function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** Small deterministic PRNG so the same date always yields the same daily challenge. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CHALLENGE_TYPES: ChallengeType[] = [
  'wpm',
  'accuracy',
  'words',
  'level',
  'score',
  'sentences',
]

const REWARD_TEXT = 'Daily streak +1 · Daily badge'

function pickMode(rng: () => number): GameMode {
  return MODE_ORDER[Math.floor(rng() * MODE_ORDER.length)]
}

/**
 * Generates the daily challenge for a local date (YYYY-MM-DD).
 * Pure and deterministic: the same date always returns the same challenge.
 */
export function generateDailyChallenge(dateStr: string): DailyChallengeDef {
  const seed = hashString(`typeverse:${dateStr}`)
  const rng = mulberry32(seed)
  const type = CHALLENGE_TYPES[Math.floor(rng() * CHALLENGE_TYPES.length)]
  const base = { id: `${dateStr}:${type}`, date: dateStr, reward: REWARD_TEXT }

  if (type === 'wpm') {
    const target = 24 + Math.floor(rng() * 10) * 2
    return {
      ...base,
      type,
      target,
      unit: 'WPM',
      title: 'Warm Up the Engines',
      description: `Reach ${target} WPM in a timed Practice session of 30 seconds or longer.`,
      objective: `Hit ${target} WPM in a single practice session.`,
    }
  }

  if (type === 'accuracy') {
    const mode = pickMode(rng)
    const target = 88 + Math.floor(rng() * 9)
    const minTargets = 6 + Math.floor(rng() * 6)
    return {
      ...base,
      type,
      mode,
      target,
      unit: '%',
      minTargets,
      title: 'Steady Hands',
      description: `Finish a ${MODE_META[mode].name} run with at least ${minTargets} targets destroyed and accuracy of ${target}% or higher.`,
      objective: `${target}% accuracy in one qualifying run.`,
    }
  }

  if (type === 'words') {
    const target = 50 + Math.floor(rng() * 6) * 10
    return {
      ...base,
      type,
      target,
      unit: 'words',
      title: 'Word Smith',
      description: `Type ${target} words today across Practice and Word Warrior. Progress accumulates through the day.`,
      objective: `Type ${target} words correctly in total.`,
    }
  }

  if (type === 'level') {
    const mode = pickMode(rng)
    const target = 2 + Math.floor(rng() * 3)
    return {
      ...base,
      type,
      mode,
      target,
      unit: 'level',
      title: 'Rising Star',
      description: `Reach level ${target} in ${MODE_META[mode].name}.`,
      objective: `Reach level ${target} in a single run.`,
    }
  }

  if (type === 'score') {
    const mode = pickMode(rng)
    const range = mode === 'alphabet' ? [300, 750] : mode === 'word' ? [350, 900] : [450, 1000]
    const target = range[0] + Math.floor(rng() * ((range[1] - range[0]) / 50 + 1)) * 50
    return {
      ...base,
      type,
      mode,
      target,
      unit: 'pts',
      title: 'High Score Hunter',
      description: `Score ${target} points in a single ${MODE_META[mode].name} run.`,
      objective: `Score ${target} points in one run.`,
    }
  }

  // sentences
  const target = 4 + Math.floor(rng() * 5)
  return {
    ...base,
    type: 'sentences',
    mode: 'sentence',
    target,
    unit: 'sentences',
    title: 'Full Sentences',
    description: `Destroy ${target} sentence targets in Sentence Strike today. Progress accumulates through the day.`,
    objective: `Destroy ${target} sentence targets.`,
  }
}

/** Aligns a persisted daily state with today's deterministic challenge. */
export function reconcileDailyState(
  stored: DailyChallengeState | null,
  def: DailyChallengeDef,
): DailyChallengeState {
  if (stored && stored.date === def.date && stored.challengeId === def.id) {
    return {
      ...stored,
      target: def.target,
      progress: Math.min(stored.completed ? def.target : stored.progress, stored.completed ? def.target : Infinity),
    }
  }
  return {
    date: def.date,
    challengeId: def.id,
    progress: 0,
    target: def.target,
    completed: false,
  }
}

export interface DailyApplyResult {
  next: DailyChallengeState
  newlyCompleted: boolean
}

/**
 * Applies one finished session to today's daily challenge progress.
 * Progress never decreases and a completed challenge is never rewarded twice.
 */
export function applySessionToDaily(
  state: DailyChallengeState,
  def: DailyChallengeDef,
  summary: SessionSummary,
): DailyApplyResult {
  if (state.completed) return { next: state, newlyCompleted: false }

  let progress = state.progress
  let complete = false

  switch (def.type) {
    case 'wpm': {
      if (summary.kind !== 'practice' || summary.durationSec < 30) break
      const best = Math.max(progress, round1(summary.wpm))
      if (best >= def.target) {
        complete = true
        progress = def.target
      } else {
        progress = best
      }
      break
    }
    case 'accuracy': {
      if (summary.kind !== 'game' || summary.mode !== def.mode) break
      if (summary.targetsDestroyed < (def.minTargets ?? 1)) break
      const best = Math.max(progress, round1(summary.accuracy))
      if (summary.accuracy >= def.target) {
        complete = true
        progress = def.target
      } else {
        progress = best
      }
      break
    }
    case 'words': {
      let gained = 0
      if (summary.kind === 'practice') gained = summary.wordsTyped
      else if (summary.mode === 'word') gained = summary.targetsDestroyed
      progress = Math.min(def.target, progress + Math.max(0, gained))
      complete = progress >= def.target
      break
    }
    case 'level': {
      if (summary.kind !== 'game' || summary.mode !== def.mode) break
      progress = Math.max(progress, summary.level)
      if (progress >= def.target) {
        complete = true
        progress = def.target
      }
      break
    }
    case 'score': {
      if (summary.kind !== 'game' || summary.mode !== def.mode) break
      progress = Math.max(progress, summary.score)
      if (progress >= def.target) {
        complete = true
        progress = def.target
      }
      break
    }
    case 'sentences': {
      if (summary.kind !== 'game' || summary.mode !== 'sentence') break
      progress = Math.min(def.target, progress + Math.max(0, summary.sentencesDestroyed))
      complete = progress >= def.target
      break
    }
  }

  if (complete) {
    return {
      next: { ...state, progress: def.target, completed: true, completedAt: new Date().toISOString() },
      newlyCompleted: true,
    }
  }
  return { next: { ...state, progress }, newlyCompleted: false }
}

export function formatChallengeProgress(def: DailyChallengeDef, progress: number): string {
  const p = Math.min(progress, def.target)
  if (def.type === 'accuracy' || def.type === 'wpm') {
    return `${Math.round(p * 10) / 10} / ${def.target} ${def.unit}`
  }
  return `${Math.round(p)} / ${def.target} ${def.unit}`
}
