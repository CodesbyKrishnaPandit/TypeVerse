import { SENTENCES } from '../../data/sentences'
import { SHORT_WORDS, MEDIUM_WORDS, LONG_WORDS } from '../../data/words'
import type { PracticeCategory } from '../../types'

const CHAR_SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%&*?+-=/:;.,()',
}

function randomInt(max: number): number {
  return Math.floor(Math.random() * max)
}

function pickChar(pool: string): string {
  return pool[randomInt(pool.length)]
}

export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** Rough text length needed so an average typist does not run out before time expires. */
export function estimatePracticeLength(durationSec: number): number {
  return Math.max(110, Math.min(2400, Math.round(durationSec * 4.4)))
}

function generateCharacters(targetLength: number): string {
  const tokens: string[] = []
  let length = 0
  while (length < targetLength) {
    const tokenLength = 3 + randomInt(3)
    let token = ''
    for (let i = 0; i < tokenLength; i++) {
      const roll = Math.random()
      if (roll < 0.7) token += pickChar(CHAR_SETS.lower)
      else if (roll < 0.82) token += pickChar(CHAR_SETS.upper)
      else if (roll < 0.93) token += pickChar(CHAR_SETS.digits)
      else token += pickChar(CHAR_SETS.symbols)
    }
    tokens.push(token)
    length += token.length + 1
  }
  return tokens.join(' ')
}

function generateWords(targetLength: number): string {
  const pools = [SHORT_WORDS, MEDIUM_WORDS, LONG_WORDS]
  const weights = [0.26, 0.46, 0.28]
  const words: string[] = []
  let length = 0
  let last = ''
  while (length < targetLength) {
    const roll = Math.random()
    const poolIndex = roll < weights[0] ? 0 : roll < weights[0] + weights[1] ? 1 : 2
    let word = pools[poolIndex][randomInt(pools[poolIndex].length)]
    let guard = 0
    while (word === last && guard < 5) {
      word = pools[poolIndex][randomInt(pools[poolIndex].length)]
      guard++
    }
    last = word
    words.push(word)
    length += word.length + 1
  }
  return words.join(' ')
}

function generateSentences(targetLength: number, paragraphs: boolean): string {
  const parts: string[] = []
  let length = 0
  let queue: string[] = []
  let last = ''

  const nextSentence = (): string => {
    if (queue.length === 0) {
      queue = shuffle(SENTENCES.filter((s) => s !== last))
    }
    const sentence = queue.pop() ?? SENTENCES[0]
    last = sentence
    return sentence
  }

  if (paragraphs) {
    // Paragraphs group several sentences into coherent blocks of text.
    while (length < targetLength) {
      const sentenceCount = 4 + randomInt(3)
      const block: string[] = []
      for (let i = 0; i < sentenceCount && length < targetLength + 60; i++) {
        const sentence = nextSentence()
        block.push(sentence)
        length += sentence.length + 1
      }
      parts.push(block.join(' '))
    }
    return parts.join(' ')
  }

  while (length < targetLength) {
    const sentence = nextSentence()
    parts.push(sentence)
    length += sentence.length + 1
  }
  return parts.join(' ')
}

/**
 * Generates practice text for a category and duration.
 * The text is sized for comfortable typing at ~50 WPM; finishing early is allowed.
 */
export function generatePracticeText(category: PracticeCategory, durationSec: number): string {
  const targetLength = estimatePracticeLength(durationSec)
  let text: string
  switch (category) {
    case 'characters':
      text = generateCharacters(targetLength)
      break
    case 'words':
      text = generateWords(targetLength)
      break
    case 'sentences':
      text = generateSentences(targetLength, false)
      break
    case 'paragraphs':
      text = generateSentences(targetLength, true)
      break
  }
  return text.trim()
}

/** Cleans user-provided or drill text for practice typing. */
export function sanitizePracticeText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim()
}

/** Builds a focused word list preview used by the weak-key cards. */
export function wordsContaining(keys: string[], limit = 6): string[] {
  const letters = keys.filter((k) => /^[a-zA-Z]$/.test(k)).map((k) => k.toLowerCase())
  if (letters.length === 0) return []
  return [...SHORT_WORDS, ...MEDIUM_WORDS]
    .filter((w) => letters.some((letter) => w.includes(letter)))
    .slice(0, limit)
}
