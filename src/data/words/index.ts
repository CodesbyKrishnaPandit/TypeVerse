import { LONG_WORDS } from './long'
import { MEDIUM_WORDS } from './medium'
import { SHORT_WORDS } from './short'

export type WordCategory = 'short' | 'medium' | 'long'

export const WORD_POOLS: Record<WordCategory, string[]> = {
  short: SHORT_WORDS,
  medium: MEDIUM_WORDS,
  long: LONG_WORDS,
}

export const ALL_WORDS: string[] = [...SHORT_WORDS, ...MEDIUM_WORDS, ...LONG_WORDS]

export const WORD_COUNTS: Record<WordCategory, number> = {
  short: SHORT_WORDS.length,
  medium: MEDIUM_WORDS.length,
  long: LONG_WORDS.length,
}

export { SHORT_WORDS, MEDIUM_WORDS, LONG_WORDS }
