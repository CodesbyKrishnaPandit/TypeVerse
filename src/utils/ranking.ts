import type { LeaderboardEntry } from '../types'

/**
 * Local leaderboard ranking:
 *  1. Highest level reached
 *  2. Highest score
 *  3. Highest accuracy
 *  4. Earlier achievement wins a complete tie
 */
export function compareLeaderboardEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  if (b.level !== a.level) return b.level - a.level
  if (b.score !== a.score) return b.score - a.score
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
  return new Date(a.date).getTime() - new Date(b.date).getTime()
}

export interface LeaderboardInsertResult {
  list: LeaderboardEntry[]
  /** 1-based rank, or null when the entry did not make the Top 10. */
  rank: number | null
}

/** Inserts a record into a top-10 leaderboard and returns its rank (if it placed). */
export function insertLeaderboardEntry(
  entries: LeaderboardEntry[],
  entry: LeaderboardEntry,
  limit = 10,
): LeaderboardInsertResult {
  const sorted = [...entries, entry].sort(compareLeaderboardEntries)
  const list = sorted.slice(0, limit)
  const index = list.findIndex((item) => item.id === entry.id)
  return { list, rank: index === -1 ? null : index + 1 }
}
