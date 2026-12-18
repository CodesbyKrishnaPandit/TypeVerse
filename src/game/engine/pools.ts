import { SENTENCES } from '../../data/sentences'
import { WORD_POOLS } from '../../data/words'
import { GAME_CONFIG } from '../../config/gameConfig'
import {
  ALPHABET_CATEGORIES,
  WORD_CATEGORIES,
  alphabetUnlockLevel,
  alphabetWeights,
  weightedPick,
  wordCategoryWeights,
  type AlphabetCategory,
  type WordCategory,
} from './difficulty'

function shuffleInPlace<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

/**
 * Manages spawn text pools. Each pool is drawn without replacement from a
 * shuffled queue, so every item is seen before any repeat, and the same
 * word/sentence is never spawned twice in a row.
 */
export class GamePools {
  private random: () => number
  private wordQueues: Record<WordCategory, string[]> = { short: [], medium: [], long: [] }
  private lastWord: Record<WordCategory, string> = { short: '', medium: '', long: '' }
  private sentenceQueue: string[] = []
  private lastSentence = ''
  private lastAlphabetChar = ''

  constructor(random: () => number = Math.random) {
    this.random = random
  }

  private refillWords(category: WordCategory): void {
    const items = WORD_POOLS[category].filter((w) => w !== this.lastWord[category])
    this.wordQueues[category] = shuffleInPlace(items.length > 0 ? [...items] : [...WORD_POOLS[category]], this.random)
  }

  /** Next alphabet character. `blocked` holds characters already on screen. */
  nextAlphabetChar(level: number, blocked: Set<string>): { text: string; category: AlphabetCategory } {
    const weights = alphabetWeights(level)
    const pools = GAME_CONFIG.alphabet.pools
    const unlocked = ALPHABET_CATEGORIES.filter((c) => alphabetUnlockLevel(c) <= level && weights[c] > 0)

    for (let attempt = 0; attempt < 30; attempt++) {
      const category = weightedPick(weights, this.random())
      const pool = pools[category]
      const char = pool[Math.floor(this.random() * pool.length)]
      if (blocked.has(char) || char === this.lastAlphabetChar) continue
      this.lastAlphabetChar = char
      return { text: char, category }
    }

    // Fallback: any unlocked character that is not currently blocked.
    const fallback: Array<{ char: string; category: AlphabetCategory }> = []
    for (const category of unlocked) {
      for (const char of pools[category]) {
        if (!blocked.has(char)) fallback.push({ char, category })
      }
    }
    if (fallback.length > 0) {
      const choice = fallback[Math.floor(this.random() * fallback.length)]
      this.lastAlphabetChar = choice.char
      return { text: choice.char, category: choice.category }
    }
    const category = unlocked[0] ?? 'lowercase'
    const pool = pools[category]
    const char = pool[Math.floor(this.random() * pool.length)]
    this.lastAlphabetChar = char
    return { text: char, category }
  }

  /** Next word from the level-weighted short/medium/long distribution. */
  nextWord(level: number, blockedFirstChars: Set<string>): { text: string; category: WordCategory } {
    const weights = wordCategoryWeights(level)
    let chosen: WordCategory = weightedPick(weights, this.random())
    let spare: string | null = null
    let spareCategory: WordCategory = chosen

    for (let attempt = 0; attempt < 6; attempt++) {
      const category = attempt === 0 ? chosen : weightedPick(weights, this.random())
      if (this.wordQueues[category].length === 0) this.refillWords(category)
      const queue = this.wordQueues[category]
      let scanned = 0
      while (queue.length > 0 && scanned < queue.length) {
        const word = queue[queue.length - 1]
        if (word === this.lastWord[category]) {
          // Rotate the duplicate to the front of the queue and keep looking.
          queue.unshift(queue.pop() as string)
          scanned++
          continue
        }
        if (blockedFirstChars.has(word[0])) {
          if (spare === null) {
            spare = word
            spareCategory = category
          }
          queue.unshift(queue.pop() as string)
          scanned++
          continue
        }
        queue.pop()
        this.lastWord[category] = word
        chosen = category
        return { text: word, category: chosen }
      }
    }

    if (spare !== null) {
      const queue = this.wordQueues[spareCategory]
      const idx = queue.indexOf(spare)
      if (idx >= 0) queue.splice(idx, 1)
      this.lastWord[spareCategory] = spare
      return { text: spare, category: spareCategory }
    }
    const fallbackPool = WORD_POOLS[chosen]
    const word = fallbackPool[Math.floor(this.random() * fallbackPool.length)]
    this.lastWord[chosen] = word
    return { text: word, category: chosen }
  }

  private refillSentences(shortOnly: boolean): void {
    const { shortMaxWords } = GAME_CONFIG.sentences
    const pool = SENTENCES.filter((s) => {
      if (s === this.lastSentence) return false
      if (shortOnly && s.split(' ').length > shortMaxWords) return false
      return true
    })
    this.sentenceQueue = shuffleInPlace(pool.length > 0 ? [...pool] : [...SENTENCES], this.random)
  }

  /** Next sentence. Early levels only use shorter sentences to stay readable. */
  nextSentence(level: number, blockedFirstChars: Set<string>): string {
    const shortOnly = level <= GAME_CONFIG.sentences.shortUntilLevel
    if (this.sentenceQueue.length === 0) this.refillSentences(shortOnly)

    let fallback: string | null = null
    for (let i = this.sentenceQueue.length - 1; i >= 0; i--) {
      const sentence = this.sentenceQueue[i]
      if (sentence === this.lastSentence) continue
      if (shortOnly && sentence.split(' ').length > GAME_CONFIG.sentences.shortMaxWords) continue
      if (blockedFirstChars.has(sentence[0])) {
        fallback = fallback ?? sentence
        continue
      }
      this.sentenceQueue.splice(i, 1)
      this.lastSentence = sentence
      return sentence
    }
    if (fallback !== null) {
      const idx = this.sentenceQueue.indexOf(fallback)
      if (idx >= 0) this.sentenceQueue.splice(idx, 1)
      this.lastSentence = fallback
      return fallback
    }
    this.refillSentences(shortOnly)
    const sentence = this.sentenceQueue.pop() ?? SENTENCES[0]
    this.lastSentence = sentence
    return sentence
  }

  /** All known sentence first characters, used by the engine for spawn blocking. */
  static firstCharsOfSentences(): Set<string> {
    return new Set(SENTENCES.map((s) => s[0]))
  }

  /** Categories list re-export for convenience. */
  static get wordCategories(): WordCategory[] {
    return WORD_CATEGORIES
  }
}
