import { GAME_CONFIG } from '../../config/gameConfig'
import { clamp } from '../../utils/typing'
import type { GameMode } from '../../types'
import type { TargetLine } from './types'

const charWidthCache = new Map<string, number>()

/** Measures a single monospace glyph width at the given font size. */
export function charWidthFor(fontSize: number): number {
  const key = fontSize.toFixed(2)
  const cached = charWidthCache.get(key)
  if (cached !== undefined) return cached
  let width = fontSize * 0.6
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.font = `700 ${fontSize}px ${GAME_CONFIG.targets.monoFont}`
      width = ctx.measureText('M').width
    }
  } catch {
    // Offscreen canvas unavailable (tests) → monospace approximation.
  }
  charWidthCache.set(key, width)
  return width
}

/**
 * Wraps text into lines that fit `maxWidth`. Spaces are kept as the final
 * character of the line they follow so every index of the original string
 * belongs to exactly one line (typing order stays continuous).
 */
export function wrapText(text: string, maxWidth: number, charWidth: number): TargetLine[] {
  const safeCharWidth = Math.max(1, charWidth)
  const maxChars = Math.max(4, Math.floor(maxWidth / safeCharWidth))
  if (text.length <= maxChars) return [{ text, start: 0 }]

  const words = text.split(' ')
  const lines: TargetLine[] = []
  let start = 0
  let line = ''

  for (const word of words) {
    const candidate = line.length > 0 ? `${line} ${word}` : word
    if (line.length > 0 && candidate.length > maxChars) {
      const pushed = `${line} `
      lines.push({ text: pushed, start })
      start += pushed.length
      line = word
      // Hard-break a single word longer than the line (never happens with curated data).
      while (line.length > maxChars) {
        const chunk = line.slice(0, maxChars)
        lines.push({ text: chunk, start })
        start += chunk.length
        line = line.slice(maxChars)
      }
    } else {
      line = candidate
    }
  }
  if (line.length > 0) lines.push({ text: line, start })
  return lines
}

export interface TargetMetrics {
  lines: TargetLine[]
  width: number
  height: number
  fontSize: number
  lineHeight: number
  charWidth: number
  padX: number
  padY: number
}

/**
 * Computes pill dimensions and wrapped lines for a target at the current
 * canvas size. `scale` is canvas height / 720 with a floor so small screens
 * keep readable glyphs.
 */
export function measureTarget(
  mode: GameMode,
  text: string,
  canvasWidth: number,
  scale: number,
): TargetMetrics {
  const size = GAME_CONFIG.targets.sizes[mode]
  const fontSize = Math.max(13, Math.round(size.fontSize * scale * 100) / 100)
  const padX = Math.max(12, size.padX * scale)
  const padY = Math.max(8, size.padY * scale)
  const lineHeight = fontSize * GAME_CONFIG.targets.lineHeightFactor
  const charWidth = charWidthFor(fontSize)
  const maxWidth = Math.max(140, canvasWidth * size.maxWidthFraction)
  const availWidth = Math.max(60, maxWidth - padX * 2)
  const lines = mode === 'sentence' ? wrapText(text, availWidth, charWidth) : [{ text, start: 0 }]
  let contentWidth = 0
  for (const line of lines) {
    contentWidth = Math.max(contentWidth, line.text.trimEnd().length * charWidth)
  }
  const width = clamp(contentWidth + padX * 2, fontSize * 1.55 + padX * 2, maxWidth)
  const height = lines.length * lineHeight + padY * 2
  return { lines, width, height, fontSize, lineHeight, charWidth, padX, padY }
}
