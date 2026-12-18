import type {
  DailyChallengeDef,
  DailyChallengeState,
  GameMode,
  GameRecord,
  GameResult,
  KeyDeltaMap,
  KeyStat,
  LeaderboardEntry,
  ModeStats,
  PersistedData,
  PracticeCategoryOrCustom,
  PracticeRecord,
  RecordGameOutcome,
  RecordPracticeOutcome,
  SessionSummary,
} from '../../types'
import { addDaysStr, todayStr, uid } from '../../utils/format'
import { insertLeaderboardEntry } from '../../utils/ranking'
import { round1 } from '../../utils/typing'
import { mergeKeyDeltas } from '../analytics/keyStats'
import {
  applySessionToDaily,
  generateDailyChallenge,
  reconcileDailyState,
} from '../daily/challenge'
import { HISTORY_LIMIT, practiceBestKey } from './storage'

interface DailyResolution {
  daily: DailyChallengeState
  dailyStreak: number
  bestDailyStreak: number
  lastDailyCompletedDate: string | null
  badges: string[]
  def: DailyChallengeDef
  newlyCompleted: boolean
}

/**
 * Advances the daily challenge with a finished session and applies streak,
 * badge and reward bookkeeping exactly once per completed daily challenge.
 */
function resolveDaily(data: PersistedData, summary: SessionSummary, now: Date): DailyResolution {
  const today = todayStr(now)
  const def = generateDailyChallenge(today)
  const reconciled = reconcileDailyState(data.daily, def)
  const applied = applySessionToDaily(reconciled, def, summary)

  let dailyStreak = data.dailyStreak
  let bestDailyStreak = data.bestDailyStreak
  let lastDailyCompletedDate = data.lastDailyCompletedDate
  let badges = data.badges

  if (applied.newlyCompleted && lastDailyCompletedDate !== today) {
    const yesterday = addDaysStr(today, -1)
    dailyStreak = lastDailyCompletedDate === yesterday ? dailyStreak + 1 : 1
    bestDailyStreak = Math.max(bestDailyStreak, dailyStreak)
    lastDailyCompletedDate = today
    if (!badges.includes(def.id)) badges = [...badges, def.id].slice(-120)
  }

  return {
    daily: applied.next,
    dailyStreak,
    bestDailyStreak,
    lastDailyCompletedDate,
    badges,
    def,
    newlyCompleted: applied.newlyCompleted,
  }
}

/**
 * Records a finished arcade run. Only Game Over sessions (result.completed)
 * enter the local leaderboard; every recorded run updates mode statistics.
 */
export function applyGameResult(
  data: PersistedData,
  result: GameResult,
  now: Date = new Date(),
): { data: PersistedData; outcome: RecordGameOutcome } {
  const mode: GameMode = result.mode
  const prev = data.modeStats[mode]
  const accuracy = round1(result.accuracy)
  const wpm = round1(result.wpm)
  const score = Math.max(0, Math.round(result.score))
  const level = Math.max(1, Math.round(result.level))

  const newBestLabels: string[] = []
  if (score > prev.bestScore) newBestLabels.push('Highest Score')
  if (level > prev.bestLevel) newBestLabels.push('Highest Level')
  if (result.completed && result.correctChars > 0 && wpm > prev.bestWpm) newBestLabels.push('Best WPM')
  if (result.completed && result.correctChars > 0 && accuracy > prev.bestAccuracy && prev.gamesPlayed > 0) {
    newBestLabels.push('Best Accuracy')
  }

  const nextModeStats: ModeStats = {
    gamesPlayed: prev.gamesPlayed + 1,
    bestScore: Math.max(prev.bestScore, score),
    bestLevel: Math.max(prev.bestLevel, level),
    bestWpm: Math.max(prev.bestWpm, wpm),
    bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
    totalTargetsDestroyed: prev.totalTargetsDestroyed + result.targetsDestroyed,
    totalTimeMs: prev.totalTimeMs + Math.max(0, Math.round(result.durationMs)),
  }

  const record: GameRecord = {
    id: uid('game'),
    mode,
    score,
    level,
    accuracy,
    wpm,
    targetsDestroyed: result.targetsDestroyed,
    durationMs: Math.max(0, Math.round(result.durationMs)),
    completed: result.completed,
    date: result.date,
  }

  let leaderboards = data.leaderboards
  let leaderboardRank: number | null = null
  if (result.completed) {
    const entry: LeaderboardEntry = {
      id: record.id,
      playerName: data.settings.displayName || 'Pilot',
      mode,
      level,
      score,
      accuracy,
      date: result.date,
    }
    const inserted = insertLeaderboardEntry(data.leaderboards[mode], entry)
    leaderboards = { ...data.leaderboards, [mode]: inserted.list }
    leaderboardRank = inserted.rank
  }

  const keyStats: Record<string, KeyStat> = mergeKeyDeltas(data.keyStats, result.keyDeltas)

  const summary: SessionSummary = {
    kind: 'game',
    mode,
    wpm,
    accuracy,
    level,
    score,
    wordsTyped: result.wordsCompleted,
    sentencesDestroyed: result.sentencesCompleted,
    targetsDestroyed: result.targetsDestroyed,
    durationSec: Math.round(result.durationMs / 1000),
  }

  const dailyRes = resolveDaily(data, summary, now)

  const next: PersistedData = {
    ...data,
    modeStats: { ...data.modeStats, [mode]: nextModeStats },
    leaderboards,
    gameHistory: [...data.gameHistory, record].slice(-HISTORY_LIMIT),
    keyStats,
    daily: dailyRes.daily,
    dailyStreak: dailyRes.dailyStreak,
    bestDailyStreak: dailyRes.bestDailyStreak,
    lastDailyCompletedDate: dailyRes.lastDailyCompletedDate,
    badges: dailyRes.badges,
  }

  return {
    data: next,
    outcome: {
      newBest: newBestLabels.length > 0 && (score > 0 || level > 1 || result.correctChars > 0),
      newBestLabels,
      personalBestBefore: {
        bestScore: prev.bestScore,
        bestLevel: prev.bestLevel,
        bestWpm: prev.bestWpm,
      },
      leaderboardRank,
      daily: {
        challenge: dailyRes.def,
        newlyCompleted: dailyRes.newlyCompleted,
        streak: dailyRes.dailyStreak,
      },
    },
  }
}

/**
 * Records a traditional practice session (completed or timed out).
 */
export function applyPracticeResult(
  data: PersistedData,
  record: PracticeRecord,
  keyDeltas: KeyDeltaMap,
  wordsTyped: number,
  now: Date = new Date(),
): { data: PersistedData; outcome: RecordPracticeOutcome } {
  const bestKey = practiceBestKey(record.category, record.durationSec)
  const previousBestWpm = data.practiceBests[bestKey] ?? null
  const wpm = round1(record.wpm)
  const newBest = previousBestWpm === null ? wpm > 0 : wpm > previousBestWpm

  const practiceBests = {
    ...data.practiceBests,
    [bestKey]: Math.max(previousBestWpm ?? 0, wpm),
  }

  const keyStats = mergeKeyDeltas(data.keyStats, keyDeltas)

  const summary: SessionSummary = {
    kind: 'practice',
    category: record.category,
    wpm,
    accuracy: round1(record.accuracy),
    level: 0,
    score: 0,
    wordsTyped: Math.max(0, Math.round(wordsTyped)),
    sentencesDestroyed: 0,
    targetsDestroyed: 0,
    durationSec: Math.max(1, Math.round(record.elapsedSec)),
  }

  const dailyRes = resolveDaily(data, summary, now)

  const next: PersistedData = {
    ...data,
    practiceHistory: [...data.practiceHistory, record].slice(-HISTORY_LIMIT),
    practiceTotals: {
      sessions: data.practiceTotals.sessions + 1,
      timeMs: data.practiceTotals.timeMs + Math.max(0, Math.round(record.elapsedSec * 1000)),
    },
    practiceBests,
    keyStats,
    daily: dailyRes.daily,
    dailyStreak: dailyRes.dailyStreak,
    bestDailyStreak: dailyRes.bestDailyStreak,
    lastDailyCompletedDate: dailyRes.lastDailyCompletedDate,
    badges: dailyRes.badges,
  }

  return {
    data: next,
    outcome: {
      previousBestWpm,
      newBest,
      daily: {
        challenge: dailyRes.def,
        newlyCompleted: dailyRes.newlyCompleted,
        streak: dailyRes.dailyStreak,
      },
    },
  }
}

/** Clears all statistics and records while keeping player settings. */
export function resetStatistics(data: PersistedData): PersistedData {
  return {
    version: data.version,
    settings: data.settings,
    modeStats: {
      alphabet: { gamesPlayed: 0, bestScore: 0, bestLevel: 0, bestWpm: 0, bestAccuracy: 0, totalTargetsDestroyed: 0, totalTimeMs: 0 },
      word: { gamesPlayed: 0, bestScore: 0, bestLevel: 0, bestWpm: 0, bestAccuracy: 0, totalTargetsDestroyed: 0, totalTimeMs: 0 },
      sentence: { gamesPlayed: 0, bestScore: 0, bestLevel: 0, bestWpm: 0, bestAccuracy: 0, totalTargetsDestroyed: 0, totalTimeMs: 0 },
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

export type { PracticeCategoryOrCustom }
