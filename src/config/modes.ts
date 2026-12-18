import type { GameMode, PowerUpType, PracticeCategory, PracticeCategoryOrCustom } from '../types'

export interface ModeMeta {
  id: GameMode
  name: string
  shortName: string
  tagline: string
  description: string
  howTo: string
  bulletPoints: string[]
  /** Tailwind-friendly accent tokens (hex so canvas + CSS can share them). */
  accent: string
  accentSoft: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  icon: 'rocket' | 'swords' | 'scroll'
}

export const MODE_ORDER: GameMode[] = ['alphabet', 'word', 'sentence']

export const MODE_META: Record<GameMode, ModeMeta> = {
  alphabet: {
    id: 'alphabet',
    name: 'Alphabet Assault',
    shortName: 'Alphabet',
    tagline: 'One key. One kill.',
    description:
      'Incoming letter pods descend toward your ship. Press the matching key to lock on and blast each target out of the sky.',
    howTo: 'Press the exact key shown on an incoming target to destroy it before it reaches your ship.',
    bulletPoints: [
      'Starts with lowercase letters only',
      'Uppercase joins at level 4, numbers at level 7',
      'Symbols unlock at level 10',
      'Fast reflexes, single-key precision',
    ],
    accent: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.14)',
    difficulty: 'Beginner',
    icon: 'rocket',
  },
  word: {
    id: 'word',
    name: 'Word Warrior',
    shortName: 'Word',
    tagline: 'Type it. Erase it.',
    description:
      'Enemy frigates arrive carrying full words. Start typing and your ship locks onto the right target automatically — finish the word to fire.',
    howTo: 'Type the first letter to lock a target, then finish the word. Backspace fixes mistakes, Escape releases the lock.',
    bulletPoints: [
      'Automatic target lock based on your keystrokes',
      'Short words early, longer words at higher levels',
      'Backspace removes the last typed letter',
      'Escape cancels the active buffer',
    ],
    accent: '#a78bfa',
    accentSoft: 'rgba(139, 92, 246, 0.14)',
    difficulty: 'Intermediate',
    icon: 'swords',
  },
  sentence: {
    id: 'sentence',
    name: 'Sentence Strike',
    shortName: 'Sentence',
    tagline: 'Precision under pressure.',
    description:
      'Massive dreadnoughts broadcast full sentences: capitals, spaces and punctuation included. Two slow targets at a time — every character counts.',
    howTo: 'Lock a sentence by typing its first character, then type the full sentence exactly. Longer sentences travel slower to give you time.',
    bulletPoints: [
      'Maximum of two sentence targets on screen',
      'Spaces, punctuation and capitals matter',
      'Longer sentences receive more travel time',
      'Escape cancels the active sentence buffer',
    ],
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.14)',
    difficulty: 'Advanced',
    icon: 'scroll',
  },
}

export interface PowerUpMeta {
  id: PowerUpType
  name: string
  shortName: string
  description: string
  accent: string
  icon: 'slow' | 'shield' | 'blast'
}

export const PRACTICE_CATEGORY_ORDER: PracticeCategory[] = [
  'characters',
  'words',
  'sentences',
  'paragraphs',
]

export const PRACTICE_CATEGORY_META: Record<
  PracticeCategoryOrCustom,
  { label: string; description: string }
> = {
  characters: {
    label: 'Characters',
    description: 'Random letters, numbers and symbols grouped into short bursts.',
  },
  words: {
    label: 'Words',
    description: 'A steady stream of short, medium and long English words.',
  },
  sentences: {
    label: 'Sentences',
    description: 'Complete sentences with capitals, spaces and punctuation.',
  },
  paragraphs: {
    label: 'Paragraphs',
    description: 'Longer passages that build rhythm, stamina and consistency.',
  },
  custom: {
    label: 'Weak-key drill',
    description: 'A personalized drill generated from your weakest keys.',
  },
}

export const POWERUP_ORDER: PowerUpType[] = ['slow', 'shield', 'blast']

export const POWERUP_META: Record<PowerUpType, PowerUpMeta> = {
  slow: {
    id: 'slow',
    name: 'Slow Motion',
    shortName: 'Slow',
    description: 'Warps time so every incoming target crawls forward for 6 seconds.',
    accent: '#38bdf8',
    icon: 'slow',
  },
  shield: {
    id: 'shield',
    name: 'Deflector Shield',
    shortName: 'Shield',
    description: 'Absorbs all breach damage for 8 seconds and disintegrates anything that touches the line.',
    accent: '#a78bfa',
    icon: 'shield',
  },
  blast: {
    id: 'blast',
    name: 'Space Blast',
    shortName: 'Blast',
    description: 'Instantly vaporizes up to five of the closest targets on screen.',
    accent: '#fbbf24',
    icon: 'blast',
  },
}
