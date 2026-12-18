/**
 * Parses a whitespace-separated word list into clean, lowercase, unique words
 * restricted to the requested length range.
 */
export function parseWords(raw: string, minLength: number, maxLength: number): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const token of raw.split(/\s+/)) {
    if (!token) continue
    const word = token.toLowerCase()
    if (!/^[a-z]+$/.test(word)) continue
    if (word.length < minLength || word.length > maxLength) continue
    if (seen.has(word)) continue
    seen.add(word)
    result.push(word)
  }
  return result
}
