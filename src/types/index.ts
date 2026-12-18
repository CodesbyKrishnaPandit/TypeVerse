/**
 * Shared domain types for TYPEVERSE.
 * The persisted shape is versioned in `services/storage/storage.ts`.
 */

export type GameMode = 'alphabet' | 'word' | 'sentence'

export type PracticeCategory = 'characters' | 'words' | 'sentences' | 'paragraphs'
export type PracticeCategoryOrCustom = PracticeCategory | 'custom'

export type PowerUpType = 'slow' | 'shield' | 'blast'
export type EffectsIntensity = 'low' | 'medium' | 'high'

export interface Settings {
  soundEnabled: boolean
  masterVolume: number
  effectsIntensity: EffectsIntensity
  reducedMotion: boolean
  displayName: string
  /** Show a subtle hint of the next expected key on locked targets. */
  showKeyHints: boolean
  /** Automatically pause an arcade run when the tab loses focus. */
  autoPauseOnBlur: boolean
}

export interface ModeStats {
  gamesPlayed: number
  bestScore: number
  bestLevel: number
  bestWpm: number
  bestAccuracy: number
  totalTargetsDestroyed: number
  totalTimeMs: number
}

export interface GameRecord {
  id: string
  mode: GameMode
  score: number
  level: number
  accuracy: number
  wpm: number
  targetsDestroyed: number
  durationMs: number
  /** True when the run ended through the Game Over flow (health depleted). */
  completed: boolean
  date: string
}

export interface PracticeRecord {
  id: string
  category: PracticeCategoryOrCustom
  durationSec: number
  elapsedSec: number
  wpm: number
  grossWpm: number
  cpm: number
  accuracy: number
  totalChars: number
  correctChars: number
  incorrectChars: number
  date: string
}

export interface LeaderboardEntry {
  id: string
  playerName: string
  mode: GameMode
  level: number
  score: number
  accuracy: number
  date: string
}

export interface KeyStat {
  /** Expected-key attempts. Keys that were never attempted stay at zero. */
  attempts: number
  correct: number
  incorrect: number
  /** How many times this key was the expected key. */
  expected: number
  /** Wrong keys pressed instead, keyed by the key that was actually pressed. */
  substitutions: Record<string, number>
  /** Rolling sequence of recent results (1 = correct, 0 = wrong), oldest first. */
  history: number[]
}

export interface KeyAttemptDelta {
  correct: number
  incorrect: number
  substitutions: Record<string, number>
}

export type KeyDeltaMap = Record<string, KeyAttemptDelta>

export type ChallengeType = 'wpm' | 'accuracy' | 'words' | 'level' | 'score' | 'sentences'

export interface DailyChallengeDef {
  id: string
  date: string
  type: ChallengeType
  title: string
  description: string
  objective: string
  target: number
  unit: string
  reward: string
  mode?: GameMode
  /** Optional minimum targets/words requirement for a session to qualify. */
  minTargets?: number
}

export interface DailyChallengeState {
  date: string
  challengeId: string
  progress: number
  target: number
  completed: boolean
  completedAt?: string
}

export interface PersistedData {
  version: number
  settings: Settings
  modeStats: Record<GameMode, ModeStats>
  leaderboards: Record<GameMode, LeaderboardEntry[]>
  gameHistory: GameRecord[]
  practiceHistory: PracticeRecord[]
  practiceTotals: {
    sessions: number
    timeMs: number
  }
  keyStats: Record<string, KeyStat>
  daily: DailyChallengeState | null
  dailyStreak: number
  bestDailyStreak: number
  lastDailyCompletedDate: string | null
  badges: string[]
  practiceBests: Record<string, number>
}

/** Normalized description of any completed game/practice session used by daily challenges. */
export interface SessionSummary {
  kind: 'game' | 'practice'
  mode?: GameMode
  category?: PracticeCategoryOrCustom
  wpm: number
  accuracy: number
  level: number
  score: number
  wordsTyped: number
  sentencesDestroyed: number
  targetsDestroyed: number
  durationSec: number
}

/** Aggregated key attempts collected by an engine or practice session. */
export interface KeyTracking {
  correct: number
  incorrect: number
  keyDeltas: KeyDeltaMap
}

/** Result emitted by the arcade engine when a run ends. */
export interface GameResult {
  mode: GameMode
  score: number
  level: number
  hp: number
  accuracy: number
  wpm: number
  grossWpm: number
  correctChars: number
  totalChars: number
  targetsDestroyed: number
  wordsCompleted: number
  sentencesCompleted: number
  maxCombo: number
  durationMs: number
  completed: boolean
  keyDeltas: KeyDeltaMap
  date: string
}

export interface RecordGameOutcome {
  /** True when this run set a new personal best in any headline category. */
  newBest: boolean
  newBestLabels: string[]
  personalBestBefore: { bestScore: number; bestLevel: number; bestWpm: number }
  leaderboardRank: number | null
  daily: {
    challenge: DailyChallengeDef
    newlyCompleted: boolean
    streak: number
  }
}

export interface RecordPracticeOutcome {
  previousBestWpm: number | null
  newBest: boolean
  daily: {
    challenge: DailyChallengeDef
    newlyCompleted: boolean
    streak: number
  }
}
