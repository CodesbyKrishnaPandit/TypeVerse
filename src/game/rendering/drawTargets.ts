import { clamp } from '../../utils/typing'
import type { Target } from '../engine/types'
import { monoFont, roundRectPath, uiFont } from './scene'
import type { RenderView } from './view'

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function drawLockLine(ctx: CanvasRenderingContext2D, view: RenderView): void {
  if (view.lockedTargetId === null) return
  const target = view.targets.find((t) => t.id === view.lockedTargetId)
  if (!target) return
  const s = view.scale
  ctx.save()
  ctx.strokeStyle = hexToRgba(target.accent, 0.32)
  ctx.lineWidth = 1.2
  ctx.setLineDash([5 * s, 8 * s])
  ctx.lineDashOffset = view.profile.pulses ? -view.time * 48 : 0
  ctx.beginPath()
  ctx.moveTo(view.shipX, view.shipY - 34 * s)
  ctx.lineTo(target.x, target.y)
  ctx.stroke()
  ctx.restore()
}

function drawLockReticle(ctx: CanvasRenderingContext2D, view: RenderView, target: Target, shakeX: number): void {
  const s = clamp(view.scale, 0.8, 1.2)
  const pulse = view.profile.pulses ? Math.sin(view.time * 7) * 2.5 * s : 0
  const x = target.x - target.width / 2 - 9 * s + shakeX + pulse
  const y = target.y - target.height / 2 - 9 * s + pulse
  const w = target.width + 18 * s - pulse * 2
  const h = target.height + 18 * s - pulse * 2
  const len = 12 * s
  ctx.save()
  ctx.strokeStyle = target.accent
  ctx.lineWidth = 2.2
  ctx.lineCap = 'round'
  if (view.profile.glow) {
    ctx.shadowColor = target.accent
    ctx.shadowBlur = 12
  }
  ctx.beginPath()
  // top-left
  ctx.moveTo(x + len, y)
  ctx.lineTo(x, y)
  ctx.lineTo(x, y + len)
  // top-right
  ctx.moveTo(x + w - len, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + len)
  // bottom-right
  ctx.moveTo(x + w, y + h - len)
  ctx.lineTo(x + w, y + h)
  ctx.lineTo(x + w - len, y + h)
  // bottom-left
  ctx.moveTo(x + len, y + h)
  ctx.lineTo(x, y + h)
  ctx.lineTo(x, y + h - len)
  ctx.stroke()
  ctx.restore()
}

function drawKeyHint(ctx: CanvasRenderingContext2D, view: RenderView, target: Target): void {
  if (!view.showKeyHints || view.lockedTargetId !== target.id) return
  if (target.text.length <= 1 || target.typed >= target.text.length) return
  const s = clamp(view.scale, 0.8, 1.15)
  const nextChar = target.text[target.typed]
  const label = nextChar === ' ' ? 'SPACE' : nextChar
  const fontSize = 11 * s
  ctx.save()
  ctx.font = uiFont(fontSize, 700)
  const textW = ctx.measureText(label).width
  const chipW = Math.max(24 * s, textW + 16 * s)
  const chipH = 21 * s
  const cx = clamp(target.x, chipW / 2 + 8, view.width - chipW / 2 - 8)
  const cy = Math.min(target.y + target.height / 2 + 15 * s + chipH / 2, view.defenseLineY - 8 - chipH / 2)
  roundRectPath(ctx, cx - chipW / 2, cy - chipH / 2, chipW, chipH, 6 * s)
  ctx.fillStyle = 'rgba(6, 12, 28, 0.94)'
  ctx.fill()
  ctx.strokeStyle = hexToRgba(target.accent, 0.6)
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, cx, cy + 0.5)
  ctx.restore()
}

export function drawTargets(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const { targets, scale: s, time, profile } = view
  // Key hint chips are drawn first so target pills sit above them if they overlap.
  for (const t of targets) drawKeyHint(ctx, view, t)

  for (const t of targets) {
    if (t.y + t.height / 2 < -8) continue
    const locked = view.lockedTargetId === t.id
    const accent = t.accent
    const hasError = t.errorFlash > 0.05
    const shakeX =
      t.shake > 0 && profile.pulses ? Math.sin(t.age * 130) * 5 * s * Math.min(1, t.shake / 0.16) : 0
    const px = t.x - t.width / 2 + shakeX
    const py = t.y - t.height / 2
    const radius = Math.min(t.height / 2, 16 * s + 3)
    const closing = clamp((t.y - t.spawnY) / Math.max(1, view.defenseLineY - t.spawnY), 0, 1.2)

    // "NEW" tag for the first target of a newly unlocked alphabet category.
    if (t.isNewCategory && t.age < 6) {
      const fade = clamp((6 - t.age) / 1.5, 0, 1)
      ctx.save()
      ctx.globalAlpha = fade
      roundRectPath(ctx, px - 4 * s, py - 4 * s, t.width + 8 * s, t.height + 8 * s, radius + 4 * s)
      ctx.strokeStyle = hexToRgba(accent, 0.55)
      ctx.lineWidth = 1.3
      ctx.setLineDash([4 * s, 5 * s])
      ctx.stroke()
      ctx.setLineDash([])
      ctx.font = uiFont(9.5 * s, 800)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      const tagW = ctx.measureText('NEW').width + 12 * s
      const tagX = px + 8 * s
      const tagY = py - 9 * s
      roundRectPath(ctx, tagX, tagY - 8 * s, tagW, 16 * s, 8 * s)
      ctx.fillStyle = accent
      ctx.fill()
      ctx.fillStyle = '#04101c'
      ctx.fillText('NEW', tagX + 6 * s, tagY + 0.5)
      ctx.restore()
    }

    // Target body.
    ctx.save()
    const body = ctx.createLinearGradient(0, py, 0, py + t.height)
    body.addColorStop(0, 'rgba(13, 23, 46, 0.94)')
    body.addColorStop(1, 'rgba(5, 10, 24, 0.94)')
    roundRectPath(ctx, px, py, t.width, t.height, radius)
    ctx.fillStyle = body
    ctx.fill()

    const borderColor = hasError ? '#f87171' : accent
    const borderAlpha = hasError ? 1 : locked ? 1 : 0.62
    roundRectPath(ctx, px, py, t.width, t.height, radius)
    ctx.strokeStyle = hexToRgba(borderColor, borderAlpha)
    ctx.lineWidth = locked ? 2.3 : 1.5
    if (profile.glow) {
      ctx.shadowColor = hasError ? 'rgba(248, 113, 113, 0.9)' : hexToRgba(accent, 0.85)
      ctx.shadowBlur = hasError ? 18 : locked ? 22 : 9
    }
    ctx.stroke()
    ctx.shadowBlur = 0

    // Inner top highlight for a glassy capsule look.
    roundRectPath(ctx, px + 1, py + 1, t.width - 2, t.height - 2, radius - 1)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)'
    ctx.lineWidth = 1
    ctx.stroke()

    // Danger warning when a target is about to breach the defense line.
    if (closing > 0.76 && !locked) {
      const pulse = profile.pulses ? 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 9 + t.id)) : 0.5
      roundRectPath(ctx, px - 3.5, py - 3.5, t.width + 7, t.height + 7, radius + 3.5)
      ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`
      ctx.lineWidth = 1.5
      ctx.setLineDash([6 * s, 5 * s])
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Text layout.
    ctx.font = monoFont(t.fontSize, 700)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    const contentH = t.lines.length * t.lineHeight
    const firstBaseline = py + (t.height - contentH) / 2 + t.lineHeight * 0.5 + t.fontSize * 0.35
    const single = t.text.length === 1

    // Highlight box behind the next expected character of the locked target.
    if (locked && t.typed < t.text.length) {
      for (let li = 0; li < t.lines.length; li++) {
        const line = t.lines[li]
        if (t.typed < line.start || t.typed >= line.start + line.text.length) continue
        const ci = t.typed - line.start
        const visibleLen = line.text.trimEnd().length
        const lineW = visibleLen * t.charWidth
        const startX = t.x + shakeX - lineW / 2
        const cx = startX + ci * t.charWidth
        const baseY = firstBaseline + li * t.lineHeight
        const isSpace = line.text[ci] === ' '
        ctx.fillStyle = hasError ? 'rgba(248, 113, 113, 0.35)' : hexToRgba(accent, 0.3)
        if (isSpace) {
          roundRectPath(ctx, cx - 1, baseY + 4, t.charWidth + 2, 4, 2)
          ctx.fill()
        } else {
          roundRectPath(ctx, cx - 1.5, baseY - t.fontSize * 0.86, t.charWidth + 3, t.fontSize * 1.08, 4.5)
          ctx.fill()
          ctx.strokeStyle = hexToRgba(hasError ? '#f87171' : accent, 0.85)
          ctx.lineWidth = 1.4
          ctx.stroke()
        }
      }
    }

    // Characters.
    for (let li = 0; li < t.lines.length; li++) {
      const line = t.lines[li]
      const visibleLen = line.text.trimEnd().length
      const lineW = visibleLen * t.charWidth
      const startX = t.x + shakeX - lineW / 2
      const baseY = firstBaseline + li * t.lineHeight
      for (let ci = 0; ci < line.text.length; ci++) {
        const ch = line.text[ci]
        if (ch === ' ') continue
        const index = line.start + ci
        const charX = startX + ci * t.charWidth
        if (single) {
          ctx.fillStyle = '#f8fafc'
          if (profile.glow && locked) {
            ctx.shadowColor = hexToRgba(accent, 0.9)
            ctx.shadowBlur = 10
          }
        } else if (index < t.typed) {
          ctx.fillStyle = hexToRgba(accent, 0.55)
        } else if (index === t.typed && locked) {
          ctx.fillStyle = hasError ? '#fecaca' : '#ffffff'
        } else {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.92)'
        }
        ctx.fillText(ch, charX, baseY)
        ctx.shadowBlur = 0
      }
    }

    // Typing progress bar inside the pill.
    if (!single) {
      const progress = clamp(t.typed / t.text.length, 0, 1)
      if (progress > 0) {
        const innerW = t.width - t.padX * 2
        const barY = py + t.height - Math.max(5, t.padY * 0.48)
        roundRectPath(ctx, px + t.padX, barY, innerW, 2.5, 1.5)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
        ctx.fill()
        roundRectPath(ctx, px + t.padX, barY, Math.max(2, innerW * progress), 2.5, 1.5)
        ctx.fillStyle = hexToRgba(accent, 0.9)
        ctx.fill()
      }
    }
    ctx.restore()

    if (locked) drawLockReticle(ctx, view, t, shakeX)

    // Error flash overlay border.
    if (hasError) {
      ctx.save()
      ctx.globalAlpha = t.errorFlash * 0.9
      roundRectPath(ctx, px, py, t.width, t.height, radius)
      ctx.strokeStyle = '#f87171'
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.restore()
    }
  }
}
