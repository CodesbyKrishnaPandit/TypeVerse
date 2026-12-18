import { GAME_CONFIG } from '../../config/gameConfig'
import { MODE_ORDER } from '../../config/modes'
import type {
  DailyChallengeState,
  EffectsIntensity,
  GameMode,
  GameRecord,
  KeyStat,
  LeaderboardEntry,
  ModeStats,
  PersistedData,
  PracticeCategoryOrCustom,
  PracticeRecord,
  Settings,
} from '../../types'
import { compareLeaderboardEntries } from '../../utils/ranking'

export const STORAGE_KEY = 'typeverse:data'
export const DATA_VERSION = 1
export const HISTORY_LIMIT = 100
export const KEY_HISTORY_LIMIT = 40

export const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  masterVolume: 0.7,
  effectsIntensity: 'medium',
  reducedMotion: false,
  displayName: 'Pilot',
  showKeyHints: true,
  autoPauseOnBlur: true,
}

export function createEmptyModeStats(): ModeStats {
  return {
    gamesPlayed: 0,
    bestScore: 0,
    bestLevel: 0,
    bestWpm: 0,
    bestAccuracy: 0,
    totalTargetsDestroyed: 0,
    totalTimeMs: 0,
  }
}

export function createEmptyKeyStat(): KeyStat {
  return {
    attempts: 0,
    correct: 0,
    incorrect: 0,
    expected: 0,
    substitutions: {},
    history: [],
  }
}

export function createDefaultData(): PersistedData {
  return {
    version: DATA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    modeStats: {
      alphabet: createEmptyModeStats(),
      word: createEmptyModeStats(),
      sentence: createEmptyModeStats(),
    },
    leaderboards: { alphabet: [], word: [], sentence: [] },
    gameHistory: [],
    practiceHistory: [],
    practiceTotals: { sessions: 0, timeMs: 0 },
    keyStats: {},
    daily: null,
    dailyStreak: 0,
    bestDailyStreak: 0,
    lastDailyCompletedDate: null,
    badges: [],
    practiceBests: {},
  }
}

/* ------------------------------------------------------------------ */
/* Sanitizers — defensive parsing for missing, corrupt or old data.   */
/* ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function num(value: unknown, fallback = 0, min = -Infinity, max = Infinity): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback
  return Math.min(max, Math.max(min, n))
}

function int(value: unknown, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  return Math.round(num(value, fallback, min, max))
}

function text(value: unknown, fallback: string, maxLength = 200): string {
  return typeof value === 'string' ? value.slice(0, maxLength) : fallback
}

const EFFECTS: EffectsIntensity[] = ['low', 'medium', 'high']
const PRACTICE_CATEGORIES: PracticeCategoryOrCustom[] = [
  'characters',
  'words',
  'sentences',
  'paragraphs',
  'custom',
]

export function sanitizeSettings(raw: unknown): Settings {
  const src = isRecord(raw) ? raw : {}
  const displayName = text(src.displayName, DEFAULT_SETTINGS.displayName, 18).trim()
  return {
    soundEnabled: typeof src.soundEnabled === 'boolean' ? src.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    masterVolume: num(src.masterVolume, DEFAULT_SETTINGS.masterVolume, 0, 1),
    effectsIntensity: EFFECTS.includes(src.effectsIntensity as EffectsIntensity)
      ? (src.effectsIntensity as EffectsIntensity)
      : DEFAULT_SETTINGS.effectsIntensity,
    reducedMotion: typeof src.reducedMotion === 'boolean' ? src.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    displayName: displayName.length > 0 ? displayName : DEFAULT_SETTINGS.displayName,
    showKeyHints: typeof src.showKeyHints === 'boolean' ? src.showKeyHints : DEFAULT_SETTINGS.showKeyHints,
    autoPauseOnBlur:
      typeof src.autoPauseOnBlur === 'boolean' ? src.autoPauseOnBlur : DEFAULT_SETTINGS.autoPauseOnBlur,
  }
}

function sanitizeModeStats(raw: unknown): ModeStats {
  const src = isRecord(raw) ? raw : {}
  return {
    gamesPlayed: int(src.gamesPlayed, 0),
    bestScore: int(src.bestScore, 0),
    bestLevel: int(src.bestLevel, 0),
    bestWpm: num(src.bestWpm, 0, 0, 1000),
    bestAccuracy: num(src.bestAccuracy, 0, 0, 100),
    totalTargetsDestroyed: int(src.totalTargetsDestroyed, 0),
    totalTimeMs: int(src.totalTimeMs, 0),
  }
}

function sanitizeLeaderboardEntry(raw: unknown, mode: GameMode): LeaderboardEntry | null {
  if (!isRecord(raw)) return null
  const playerName = text(raw.playerName, 'Pilot', 18).trim()
  const level = int(raw.level, 0, 0, 100000)
  const score = int(raw.score, 0, 0)
  const date = text(raw.date, '')
  if (!date || Number.isNaN(new Date(date).getTime())) return null
  return {
    id: text(raw.id, `lb_${Math.random().toString(36).slice(2)}`, 64),
    playerName: playerName.length > 0 ? playerName : 'Pilot',
    mode,
    level,
    score,
    accuracy: num(raw.accuracy, 0, 0, 100),
    date,
  }
}

function sanitizeLeaderboards(raw: unknown): Record<GameMode, LeaderboardEntry[]> {
  const src = isRecord(raw) ? raw : {}
  const out = {} as Record<GameMode, LeaderboardEntry[]>
  for (const mode of MODE_ORDER) {
    const list = Array.isArray(src[mode]) ? src[mode] : []
    const entries: LeaderboardEntry[] = []
    for (const item of list) {
      const entry = sanitizeLeaderboardEntry(item, mode)
      // Only completed runs (level >= 1, level reached) qualify.
      if (entry && entry.level >= 1) entries.push(entry)
    }
    out[mode] = entries.sort(compareLeaderboardEntries).slice(0, 10)
  }
  return out
}

function sanitizeGameRecord(raw: unknown): GameRecord | null {
  if (!isRecord(raw)) return null
  const mode = raw.mode as GameMode
  if (!MODE_ORDER.includes(mode)) return null
  const date = text(raw.date, '')
  if (!date || Number.isNaN(new Date(date).getTime())) return null
  return {
    id: text(raw.id, `g_${Math.random().toString(36).slice(2)}`, 64),
    mode,
    score: int(raw.score, 0),
    level: int(raw.level, 1, 1, 100000),
    accuracy: num(raw.accuracy, 0, 0, 100),
    wpm: num(raw.wpm, 0, 0, 1000),
    targetsDestroyed: int(raw.targetsDestroyed, 0),
    durationMs: int(raw.durationMs, 0),
    completed: raw.completed !== false,
    date,
  }
}

function sanitizePracticeRecord(raw: unknown): PracticeRecord | null {
  if (!isRecord(raw)) return null
  const category = raw.category as PracticeCategoryOrCustom
  if (!PRACTICE_CATEGORIES.includes(category)) return null
  const date = text(raw.date, '')
  if (!date || Number.isNaN(new Date(date).getTime())) return null
  return {
    id: text(raw.id, `p_${Math.random().toString(36).slice(2)}`, 64),
    category,
    durationSec: int(raw.durationSec, 60, 1, 3600),
    elapsedSec: int(raw.elapsedSec, 0, 0, 3600),
    wpm: num(raw.wpm, 0, 0, 1000),
    grossWpm: num(raw.grossWpm, 0, 0, 1000),
    cpm: num(raw.cpm, 0, 0, 5000),
    accuracy: num(raw.accuracy, 0, 0, 100),
    totalChars: int(raw.totalChars, 0),
    correctChars: int(raw.correctChars, 0),
    incorrectChars: int(raw.incorrectChars, 0),
    date,
  }
}

function sanitizeKeyStats(raw: unknown): Record<string, KeyStat> {
  if (!isRecord(raw)) return {}
  const out: Record<string, KeyStat> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (key.length === 0 || key.length > 2 || !isRecord(value)) continue
    const correct = int(value.correct, 0)
    const incorrect = int(value.incorrect, 0)
    const attempts = correct + incorrect
    if (attempts <= 0) continue
    const substitutions: Record<string, number> = {}
    if (isRecord(value.substitutions)) {
      for (const [sub, count] of Object.entries(value.substitutions)) {
        if (sub.length === 1) {
          const c = int(count, 0)
          if (c > 0) substitutions[sub] = c
        }
      }
    }
    const history = Array.isArray(value.history)
      ? value.history
          .filter((item): item is number => item === 0 || item === 1)
          .slice(-KEY_HISTORY_LIMIT)
      : []
    out[key] = { attempts, correct, incorrect, expected: attempts, substitutions, history }
  }
  return out
}

function sanitizeDailyState(raw: unknown): DailyChallengeState | null {
  if (!isRecord(raw)) return null
  const date = text(raw.date, '')
  const challengeId = text(raw.challengeId, '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !challengeId) return null
  const state: DailyChallengeState = {
    date,
    challengeId,
    progress: num(raw.progress, 0, 0, 1e9),
    target: int(raw.target, 1, 1, 1e9),
    completed: raw.completed === true,
  }
  if (typeof raw.completedAt === 'string') state.completedAt = raw.completedAt
  return state
}

export function sanitizeData(raw: unknown): PersistedData {
  const base = createDefaultData()
  if (!isRecord(raw)) return base
  const src = raw

  const modeStatsRaw = isRecord(src.modeStats) ? src.modeStats : {}
  const modeStats = {} as Record<GameMode, ModeStats>
  for (const mode of MODE_ORDER) modeStats[mode] = sanitizeModeStats(modeStatsRaw[mode])

  const gameHistory = (Array.isArray(src.gameHistory) ? src.gameHistory : [])
    .map(sanitizeGameRecord)
    .filter((item): item is GameRecord => item !== null)
    .slice(-HISTORY_LIMIT)

  const practiceHistory = (Array.isArray(src.practiceHistory) ? src.practiceHistory : [])
    .map(sanitizePracticeRecord)
    .filter((item): item is PracticeRecord => item !== null)
    .slice(-HISTORY_LIMIT)

  const totalsRaw = isRecord(src.practiceTotals) ? src.practiceTotals : {}
  const practiceTotals = {
    sessions: Math.max(int(totalsRaw.sessions, 0), practiceHistory.length),
    timeMs: int(totalsRaw.timeMs, 0),
  }

  const practiceBests: Record<string, number> = {}
  if (isRecord(src.practiceBests)) {
    for (const [key, value] of Object.entries(src.practiceBests)) {
      const v = num(value, 0, 0, 1000)
      if (v > 0) practiceBests[text(key, '', 80)] = v
    }
  }

  const badges = Array.isArray(src.badges)
    ? Array.from(new Set(src.badges.filter((b): b is string => typeof b === 'string'))).slice(-120)
    : []

  const lastCompleted = typeof src.lastDailyCompletedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src.lastDailyCompletedDate)
    ? src.lastDailyCompletedDate
    : null

  return {
    version: DATA_VERSION,
    settings: sanitizeSettings(src.settings),
    modeStats,
    leaderboards: sanitizeLeaderboards(src.leaderboards),
    gameHistory,
    practiceHistory,
    practiceTotals,
    keyStats: sanitizeKeyStats(src.keyStats),
    daily: sanitizeDailyState(src.daily),
    dailyStreak: int(src.dailyStreak, 0, 0, 100000),
    bestDailyStreak: Math.max(int(src.bestDailyStreak, 0, 0, 100000), int(src.dailyStreak, 0, 0, 100000)),
    lastDailyCompletedDate: lastCompleted,
    badges,
    practiceBests,
  }
}

/* ------------------------------------------------------------------ */
/* LocalStorage IO                                                     */
/* ------------------------------------------------------------------ */

export function loadData(): PersistedData {
  if (typeof window === 'undefined') return createDefaultData()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultData()
    const parsed: unknown = JSON.parse(raw)
    return sanitizeData(parsed)
  } catch {
    // Corrupted or inaccessible storage: fall back to a clean profile.
    return createDefaultData()
  }
}

export function saveData(data: PersistedData): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    // Quota exceeded or storage disabled — gameplay must continue regardless.
    return false
  }
}

export function clearStoredData(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

/** Builds the practice best key, e.g. "words:60" or "custom:30". */
export function practiceBestKey(category: PracticeCategoryOrCustom, durationSec: number): string {
  return `${category}:${durationSec}`
}

/** Practice durations allowed by the UI. */
export const PRACTICE_DURATIONS = GAME_CONFIG.practice.durations
