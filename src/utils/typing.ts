/**
 * Typing metric calculations — the single source of truth used by arcade,
 * practice, analytics and the statistics dashboard.
 *
 * Definitions (also documented in README.md):
 *  - Correct characters: keystrokes that matched the expected character.
 *  - Total characters: correct + incorrect keystrokes (Backspace/Escape excluded).
 *  - Net WPM   = (correctCharacters / 5) / minutesElapsed
 *  - Gross WPM = (totalCharacters / 5) / minutesElapsed
 *  - CPM       = correctCharacters / minutesElapsed
 *  - Accuracy  = correctCharacters / totalCharacters × 100   (100 when nothing was typed)
 */

export function calcNetWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || correctChars <= 0) return 0
  const minutes = elapsedMs / 60000
  return correctChars / 5 / minutes
}

export function calcGrossWpm(totalChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || totalChars <= 0) return 0
  const minutes = elapsedMs / 60000
  return totalChars / 5 / minutes
}

export function calcCpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || correctChars <= 0) return 0
  const minutes = elapsedMs / 60000
  return correctChars / minutes
}

export function calcAccuracy(correctChars: number, totalChars: number): number {
  if (totalChars <= 0) return 100
  return (correctChars / totalChars) * 100
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
