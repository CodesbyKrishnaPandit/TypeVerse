import { MODE_META, MODE_ORDER, PRACTICE_CATEGORY_META } from '../../config/modes'
import type { GameMode, GameRecord, PersistedData, PracticeCategoryOrCustom, PracticeRecord } from '../../types'

function average(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

export interface OverallStats {
  avgWpm: number
  bestWpm: number
  avgAccuracy: number
  totalGames: number
  totalPracticeSessions: number
  totalSessions: number
  totalTimeMs: number
  highestLevel: number
  highestLevelMode: GameMode | null
  totalTargetsDestroyed: number
  hasData: boolean
}

/**
 * Aggregates profile-wide statistics from persisted mode stats and recent history.
 * Averages are session-weighted over recorded history (last 100 games / 100 practice runs).
 */
export function getOverallStats(data: PersistedData): OverallStats {
  const games = data.gameHistory
  const practices = data.practiceHistory
  const wpms = [
    ...games.filter((g) => g.wpm > 0).map((g) => g.wpm),
    ...practices.filter((p) => p.wpm > 0).map((p) => p.wpm),
  ]
  const accuracies = [
    ...games.filter((g) => g.wpm > 0 || g.targetsDestroyed > 0).map((g) => g.accuracy),
    ...practices.filter((p) => p.totalChars > 0).map((p) => p.accuracy),
  ]

  let highestLevel = 0
  let highestLevelMode: GameMode | null = null
  for (const mode of MODE_ORDER) {
    const level = data.modeStats[mode].bestLevel
    if (level > highestLevel) {
      highestLevel = level
      highestLevelMode = mode
    }
  }

  const totalGames = MODE_ORDER.reduce((sum, mode) => sum + data.modeStats[mode].gamesPlayed, 0)
  const totalModeTime = MODE_ORDER.reduce((sum, mode) => sum + data.modeStats[mode].totalTimeMs, 0)
  const totalTargetsDestroyed = MODE_ORDER.reduce(
    (sum, mode) => sum + data.modeStats[mode].totalTargetsDestroyed,
    0,
  )
  const totalPracticeSessions = data.practiceTotals.sessions

  return {
    avgWpm: average(wpms),
    bestWpm: Math.max(
      0,
      ...MODE_ORDER.map((m) => data.modeStats[m].bestWpm),
      ...practices.map((p) => p.wpm),
    ),
    avgAccuracy: average(accuracies),
    totalGames,
    totalPracticeSessions,
    totalSessions: totalGames + totalPracticeSessions,
    totalTimeMs: totalModeTime + data.practiceTotals.timeMs,
    highestLevel,
    highestLevelMode,
    totalTargetsDestroyed,
    hasData: wpms.length > 0 || accuracies.length > 0 || totalGames > 0,
  }
}

export interface CombinedSession {
  id: string
  kind: 'game' | 'practice'
  date: string
  title: string
  subtitle: string
  mode?: GameMode
  category?: PracticeCategoryOrCustom
  wpm: number
  accuracy: number
  score: number
  level: number
  durationMs: number
}

export function getCombinedSessions(data: PersistedData): CombinedSession[] {
  const games: CombinedSession[] = data.gameHistory.map((g) => ({
    id: g.id,
    kind: 'game',
    date: g.date,
    title: MODE_META[g.mode].name,
    subtitle: `Level ${g.level} · ${g.targetsDestroyed} targets`,
    mode: g.mode,
    wpm: g.wpm,
    accuracy: g.accuracy,
    score: g.score,
    level: g.level,
    durationMs: g.durationMs,
  }))
  const practices: CombinedSession[] = data.practiceHistory.map((p) => ({
    id: p.id,
    kind: 'practice',
    date: p.date,
    title: `Practice · ${PRACTICE_CATEGORY_META[p.category].label}`,
    subtitle: `${p.durationSec}s timer · ${p.correctChars} correct`,
    category: p.category,
    wpm: p.wpm,
    accuracy: p.accuracy,
    score: 0,
    level: 0,
    durationMs: p.elapsedSec * 1000,
  }))
  return [...games, ...practices].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )
}

export function getRecentSessions(data: PersistedData, limit = 6): CombinedSession[] {
  return getCombinedSessions(data).slice(0, limit)
}

/** Chronological game records for one mode (oldest first), optionally limited to the latest N. */
export function getModeSeries(data: PersistedData, mode: GameMode, limit = 30): GameRecord[] {
  return data.gameHistory
    .filter((g) => g.mode === mode)
    .slice(-limit)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
}

/** Chronological practice records (oldest first), optionally limited to one category. */
export function getPracticeSeries(
  data: PersistedData,
  category?: PracticeCategoryOrCustom,
  limit = 30,
): PracticeRecord[] {
  return data.practiceHistory
    .filter((p) => !category || p.category === category)
    .slice(-limit)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
}

export function getModeAverageWpm(data: PersistedData, mode: GameMode): number {
  const list = data.gameHistory.filter((g) => g.mode === mode && g.wpm > 0)
  return average(list.map((g) => g.wpm))
}

export function getModeAverageAccuracy(data: PersistedData, mode: GameMode): number {
  const list = data.gameHistory.filter((g) => g.mode === mode && (g.wpm > 0 || g.targetsDestroyed > 0))
  return average(list.map((g) => g.accuracy))
}

export function getPracticeAverageWpm(data: PersistedData): number {
  return average(data.practiceHistory.filter((p) => p.wpm > 0).map((p) => p.wpm))
}

export function getPracticeAverageAccuracy(data: PersistedData): number {
  return average(data.practiceHistory.filter((p) => p.totalChars > 0).map((p) => p.accuracy))
}

export function getModeTotalTimeMs(data: PersistedData, mode: GameMode): number {
  return data.modeStats[mode].totalTimeMs
}
