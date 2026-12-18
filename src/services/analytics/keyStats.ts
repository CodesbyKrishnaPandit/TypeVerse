import { ALL_WORDS } from '../../data/words'
import type { KeyDeltaMap, KeyStat } from '../../types'
import { KEY_HISTORY_LIMIT } from '../storage/storage'

/* ------------------------------------------------------------------ */
/* Finger hints                                                        */
/* ------------------------------------------------------------------ */

const FINGER_GROUPS: Array<{ finger: string; chars: string }> = [
  { finger: 'left pinky', chars: '`1qaz!QAZ~' },
  { finger: 'left ring', chars: '2wsx@WSX' },
  { finger: 'left middle', chars: '3edc#EDC' },
  { finger: 'left index', chars: '45rfvtgb$%RFVTGB' },
  { finger: 'thumb', chars: ' ' },
  { finger: 'right index', chars: '67yhnujm^&YHNUJM' },
  { finger: 'right middle', chars: '8ik,*(IK<' },
  { finger: 'right ring', chars: '9ol.)OL>' },
  { finger: 'right pinky', chars: "0-=p[]\\;'/PLM?\":{}|_+" },
]

const FINGER_MAP: Record<string, string> = {}
for (const group of FINGER_GROUPS) {
  for (const ch of group.chars) FINGER_MAP[ch] = group.finger
}
// Fix a few characters that appear in several groups above (keep the canonical finger).
FINGER_MAP['m'] = 'right index'
FINGER_MAP['M'] = 'right index'
FINGER_MAP['p'] = 'right pinky'
FINGER_MAP['P'] = 'right pinky'
FINGER_MAP['l'] = 'right ring'
FINGER_MAP['L'] = 'right ring'

export function fingerForKey(key: string): string {
  return FINGER_MAP[key] ?? FINGER_MAP[key.toLowerCase()] ?? 'index'
}

export function labelForKey(key: string): string {
  if (key === ' ') return 'Space'
  if (key === '\t') return 'Tab'
  return key
}

/* ------------------------------------------------------------------ */
/* Merging session key attempts                                        */
/* ------------------------------------------------------------------ */

/**
 * Merges a session's per-key attempts into persisted key stats.
 * Only keys that were actually attempted are touched.
 */
export function mergeKeyDeltas(
  keyStats: Record<string, KeyStat>,
  deltas: KeyDeltaMap,
): Record<string, KeyStat> {
  const next: Record<string, KeyStat> = { ...keyStats }

  for (const [key, delta] of Object.entries(deltas)) {
    if (!key || key.length > 2) continue
    const correct = Math.max(0, Math.floor(delta.correct))
    const incorrect = Math.max(0, Math.floor(delta.incorrect))
    const total = correct + incorrect
    if (total <= 0) continue

    const existing = next[key] ?? {
      attempts: 0,
      correct: 0,
      incorrect: 0,
      expected: 0,
      substitutions: {},
      history: [],
    }

    const substitutions = { ...existing.substitutions }
    for (const [sub, count] of Object.entries(delta.substitutions)) {
      const c = Math.floor(count)
      if (sub.length >= 1 && sub.length <= 2 && c > 0) {
        substitutions[sub] = (substitutions[sub] ?? 0) + c
      }
    }

    // Distribute results evenly across the sequence so improvement trends stay meaningful.
    const added: number[] = []
    const sampleSize = Math.min(total, KEY_HISTORY_LIMIT)
    const startIdx = total - sampleSize
    for (let i = 0; i < sampleSize; i++) {
      const idx = startIdx + i
      const wrongBefore = Math.floor((idx * incorrect) / total)
      const wrongAfter = Math.floor(((idx + 1) * incorrect) / total)
      added.push(wrongAfter > wrongBefore ? 0 : 1)
    }
    const history = [...existing.history, ...added].slice(-KEY_HISTORY_LIMIT)

    next[key] = {
      attempts: existing.attempts + total,
      correct: existing.correct + correct,
      incorrect: existing.incorrect + incorrect,
      expected: existing.expected + total,
      substitutions,
      history,
    }
  }

  return next
}

/** Accumulates key attempts in a session-local map. */
export function recordKeyAttempt(
  deltas: KeyDeltaMap,
  expected: string,
  correct: boolean,
  actual?: string,
): void {
  let entry = deltas[expected]
  if (!entry) {
    entry = { correct: 0, incorrect: 0, substitutions: {} }
    deltas[expected] = entry
  }
  if (correct) {
    entry.correct += 1
  } else {
    entry.incorrect += 1
    if (actual) entry.substitutions[actual] = (entry.substitutions[actual] ?? 0) + 1
  }
}

/* ------------------------------------------------------------------ */
/* Weakest key analysis                                                */
/* ------------------------------------------------------------------ */

export interface KeySubstitution {
  key: string
  label: string
  count: number
}

export interface WeakKeyInfo {
  key: string
  label: string
  attempts: number
  correct: number
  incorrect: number
  accuracy: number
  topSubstitution: KeySubstitution | null
  finger: string
  tip: string
}

export function buildKeyTip(key: string, finger: string, topSubstitution: KeySubstitution | null): string {
  const label = labelForKey(key)
  const isLetter = /^[a-zA-Z]$/.test(key)
  const shiftNote = isLetter && key !== key.toLowerCase()
    ? ' Hold Shift with the opposite hand for capitals.'
    : ''
  if (topSubstitution) {
    return `You often press ${topSubstitution.label} instead of ${label}. Slow down and practice ${label}–${topSubstitution.label} pairs with your ${finger} finger.${shiftNote}`
  }
  return `Practice short ${label} drills with your ${finger} finger until the reach feels automatic, then build up speed.${shiftNote}`
}

export function getTopSubstitution(stat: KeyStat): KeySubstitution | null {
  let bestKey: string | null = null
  let bestCount = 0
  for (const [sub, count] of Object.entries(stat.substitutions)) {
    if (count > bestCount) {
      bestKey = sub
      bestCount = count
    }
  }
  if (bestKey === null) return null
  return { key: bestKey, label: labelForKey(bestKey), count: bestCount }
}

/**
 * Returns up to `count` weakest keys ranked by accuracy (ascending).
 * Keys without any recorded mistakes are never reported as weak, and keys
 * with fewer than `minAttempts` real attempts are ignored.
 */
export function getWeakestKeys(
  keyStats: Record<string, KeyStat>,
  count = 5,
  minAttempts = 4,
): WeakKeyInfo[] {
  const candidates: WeakKeyInfo[] = []
  for (const [key, stat] of Object.entries(keyStats)) {
    if (stat.attempts < minAttempts) continue
    if (stat.incorrect <= 0) continue
    const accuracy = (stat.correct / stat.attempts) * 100
    const topSubstitution = getTopSubstitution(stat)
    const finger = fingerForKey(key)
    candidates.push({
      key,
      label: labelForKey(key),
      attempts: stat.attempts,
      correct: stat.correct,
      incorrect: stat.incorrect,
      accuracy,
      topSubstitution,
      finger,
      tip: buildKeyTip(key, finger, topSubstitution),
    })
  }
  candidates.sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts || a.label.localeCompare(b.label))
  return candidates.slice(0, count)
}

/* ------------------------------------------------------------------ */
/* Most improved keys                                                  */
/* ------------------------------------------------------------------ */

export interface ImprovedKeyInfo {
  key: string
  label: string
  attempts: number
  accuracy: number
  improvement: number
  recentAccuracy: number
  previousAccuracy: number
}

/**
 * Compares each key's latest results against its earlier results from the
 * rolling history window. Positive values mean the key is getting better.
 */
export function getMostImprovedKeys(
  keyStats: Record<string, KeyStat>,
  count = 5,
  minAttempts = 10,
): ImprovedKeyInfo[] {
  const out: ImprovedKeyInfo[] = []
  const window = 10

  for (const [key, stat] of Object.entries(keyStats)) {
    if (stat.attempts < minAttempts) continue
    if (stat.history.length < window + 4) continue
    const recent = stat.history.slice(-window)
    const previousLen = Math.min(window, stat.history.length - window)
    if (previousLen < 4) continue
    const previous = stat.history.slice(-window - previousLen, -window)
    const recentAcc = recent.reduce((a, b) => a + b, 0) / recent.length
    const prevAcc = previous.reduce((a, b) => a + b, 0) / previous.length
    const improvement = (recentAcc - prevAcc) * 100
    if (improvement < 2) continue
    out.push({
      key,
      label: labelForKey(key),
      attempts: stat.attempts,
      accuracy: (stat.correct / stat.attempts) * 100,
      improvement,
      recentAccuracy: recentAcc * 100,
      previousAccuracy: prevAcc * 100,
    })
  }

  out.sort((a, b) => b.improvement - a.improvement || b.attempts - a.attempts)
  return out.slice(0, count)
}

/* ------------------------------------------------------------------ */
/* Personalized weak-key drill                                         */
/* ------------------------------------------------------------------ */

export interface WeakKeyDrill {
  text: string
  keys: string[]
  title: string
  description: string
}

const FALLBACK_PARTNERS = ['e', 'a', 't', 'n', 's', 'r', 'o', 'i', 'l', 'd']

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * Builds a targeted drill from the player's weakest keys: key-pair clusters
 * followed by real words that contain those keys. Returns null until enough
 * key data exists (no made-up advice).
 */
export function generateWeakKeyDrill(
  keyStats: Record<string, KeyStat>,
  minAttempts = 4,
): WeakKeyDrill | null {
  const weakest = getWeakestKeys(keyStats, 6, minAttempts)
  if (weakest.length === 0) return null

  const focus = weakest.slice(0, 4)
  const keys = focus.map((w) => w.key)
  const pairs: string[] = []

  for (const info of focus.slice(0, 3)) {
    if (info.key === ' ') continue
    const key = info.key
    const subKey = info.topSubstitution?.key
    const partner =
      subKey && subKey !== ' ' && subKey.toLowerCase() !== key.toLowerCase() && /^[a-zA-Z0-9]$/.test(subKey)
        ? subKey
        : key.toLowerCase() === key
          ? FALLBACK_PARTNERS[Math.floor(Math.random() * FALLBACK_PARTNERS.length)]
          : key
    pairs.push(`${key}${key}`, `${key}${partner}`, `${partner}${key}`, `${key}${key}`)
  }

  // Real words that exercise the weak keys (prefer words hitting several weak letters).
  const letterKeys = keys
    .filter((k) => /^[a-z]$/i.test(k))
    .map((k) => k.toLowerCase())
  let matching: string[] = []
  if (letterKeys.length > 0) {
    const scored: Array<{ word: string; hits: number }> = []
    for (const word of ALL_WORDS) {
      if (word.length > 8) continue
      let hits = 0
      for (const letter of letterKeys) {
        if (word.includes(letter)) hits++
      }
      if (hits > 0) scored.push({ word, hits })
    }
    scored.sort((a, b) => b.hits - a.hits)
    const topTier = scored.filter((s) => s.hits === scored[0]?.hits)
    const rest = scored.filter((s) => s.hits < (scored[0]?.hits ?? 0))
    const picked = shuffle(topTier).slice(0, 5).concat(shuffle(rest).slice(0, 11))
    matching = picked.map((p) => p.word)
  }
  if (matching.length < 4) {
    matching = shuffle(ALL_WORDS.filter((w) => w.length <= 6)).slice(0, 12)
  }
  matching = matching.slice(0, 14)

  const pairBlock = pairs.length > 0 ? pairs.join(' ') : matching.slice(0, 2).join(' ')
  const chunks: string[] = []
  chunks.push(pairBlock, matching.slice(0, 7).join(' '), shuffle(pairs).join(' '), matching.slice(7).join(' '))
  let text = chunks.filter(Boolean).join(' ')
  // Top up short drills with another word pass so a 30s session has enough text.
  let guard = 0
  while (text.length < 160 && guard < 4) {
    text += ' ' + shuffle(matching).join(' ')
    guard++
  }
  text = text.replace(/\s+/g, ' ').trim()

  const labels = focus.map((f) => f.label)
  return {
    text,
    keys,
    title: `Weak-key drill: ${labels.join(', ')}`,
    description: `A personalized mix of ${labels.join(', ')} key pairs and real words that contain your weakest keys.`,
  }
}
