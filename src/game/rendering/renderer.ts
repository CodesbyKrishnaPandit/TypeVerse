import { clamp } from '../../utils/typing'
import { formatCountdown } from '../engine/difficulty'
import { drawLockLine, drawTargets } from './drawTargets'
import {
  drawBackground,
  drawDefenseLine,
  drawPlanet,
  drawShip,
  drawStars,
  uiFont,
} from './scene'
import type { RenderView } from './view'

function drawLasers(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const s = view.scale
  for (const laser of view.lasers) {
    const t = clamp(laser.age / laser.duration, 0, 1)
    const alpha = 1 - t * t
    const width = (laser.big ? 9 : 3.4) * s * (1 - t * 0.55)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.lineCap = 'round'
    if (view.profile.glow) {
      ctx.shadowColor = laser.color
      ctx.shadowBlur = laser.big ? 22 : 10
    }
    ctx.strokeStyle = laser.color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(laser.x1, laser.y1)
    ctx.lineTo(laser.x2, laser.y2)
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = Math.max(1, width * 0.38)
    ctx.beginPath()
    ctx.moveTo(laser.x1, laser.y1)
    ctx.lineTo(laser.x2, laser.y2)
    ctx.stroke()

    // Impact flash at the target end.
    const flashR = (laser.big ? 46 : 18) * s * (0.5 + t * 0.8)
    const flash = ctx.createRadialGradient(laser.x2, laser.y2, 0, laser.x2, laser.y2, flashR)
    flash.addColorStop(0, 'rgba(255, 255, 255, 0.85)')
    flash.addColorStop(0.4, laser.color)
    flash.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.globalAlpha = alpha * 0.55
    ctx.fillStyle = flash
    ctx.beginPath()
    ctx.arc(laser.x2, laser.y2, flashR, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, view: RenderView): void {
  if (view.particles.length === 0) return
  ctx.save()
  for (const p of view.particles) {
    const lifeRatio = p.life / p.maxLife
    ctx.globalAlpha = clamp(lifeRatio, 0, 1)
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color
      ctx.lineWidth = Math.max(1, p.size * 0.7)
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
      ctx.stroke()
    } else {
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.4, p.size * (0.5 + lifeRatio * 0.5)), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

function drawRings(ctx: CanvasRenderingContext2D, view: RenderView): void {
  for (const ring of view.rings) {
    const ratio = clamp(ring.life / ring.maxLife, 0, 1)
    ctx.save()
    ctx.globalAlpha = ratio * 0.85
    ctx.strokeStyle = ring.color
    ctx.lineWidth = ring.lineWidth * (0.35 + ratio * 0.65)
    if (view.profile.glow) {
      ctx.shadowColor = ring.color
      ctx.shadowBlur = 14
    }
    ctx.beginPath()
    ctx.arc(ring.x, ring.y, Math.max(0.5, ring.radius), 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
}

function drawPopups(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const s = clamp(view.scale, 0.8, 1.25)
  for (const popup of view.popups) {
    const ratio = clamp(popup.life / popup.maxLife, 0, 1)
    const elapsed = 1 - ratio
    const alpha = ratio < 0.3 ? ratio / 0.3 : Math.min(1, elapsed / 0.1)
    const popScale = view.profile.pulses ? 1 + 0.35 * Math.max(0, 1 - elapsed * 6) : 1
    const size = popup.size * s * popScale
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = uiFont(size, 800)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(3, size * 0.16)
    ctx.strokeStyle = 'rgba(2, 6, 18, 0.82)'
    ctx.strokeText(popup.text, popup.x, popup.y)
    if (view.profile.glow) {
      ctx.shadowColor = popup.color
      ctx.shadowBlur = 16
    }
    ctx.fillStyle = popup.color
    ctx.fillText(popup.text, popup.x, popup.y)
    ctx.restore()
  }
}

function drawVignettes(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const { width: w, height: h, profile, time, lowHealth, slowRemaining, shieldRemaining } = view
  const maxR = Math.max(w, h) * 0.76
  const minR = Math.min(w, h) * 0.34

  if (slowRemaining > 0) {
    const a = profile.pulses ? 0.055 + 0.025 * Math.sin(time * 5) : 0.06
    ctx.fillStyle = `rgba(56, 189, 248, ${a})`
    ctx.fillRect(0, 0, w, h)
    const edge = ctx.createRadialGradient(w / 2, h / 2, minR, w / 2, h / 2, maxR)
    edge.addColorStop(0, 'rgba(56, 189, 248, 0)')
    edge.addColorStop(1, 'rgba(56, 189, 248, 0.24)')
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, w, h)
  }

  if (shieldRemaining > 0) {
    const edge = ctx.createRadialGradient(w / 2, h / 2, minR * 1.1, w / 2, h / 2, maxR)
    edge.addColorStop(0, 'rgba(167, 139, 250, 0)')
    edge.addColorStop(1, 'rgba(167, 139, 250, 0.16)')
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, w, h)
  }

  if (lowHealth) {
    const pulse = profile.pulses ? 0.24 + 0.14 * (0.5 + 0.5 * Math.sin(time * 5)) : 0.3
    const red = ctx.createRadialGradient(w / 2, h / 2, minR, w / 2, h / 2, maxR)
    red.addColorStop(0, 'rgba(239, 68, 68, 0)')
    red.addColorStop(1, `rgba(239, 68, 68, ${pulse})`)
    ctx.fillStyle = red
    ctx.fillRect(0, 0, w, h)
  }

  // Base cinematic vignette.
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.44, w / 2, h / 2, maxR)
  vignette.addColorStop(0, 'rgba(2, 6, 18, 0)')
  vignette.addColorStop(1, 'rgba(2, 6, 18, 0.62)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, w, h)
}

function drawCountdown(ctx: CanvasRenderingContext2D, view: RenderView): void {
  if (view.status !== 'countdown') return
  const { width: w, height: h, scale: s, countdownLeft: left, profile, time } = view
  const label = formatCountdown(left)
  const isGo = label === 'GO'

  ctx.save()
  ctx.fillStyle = 'rgba(2, 6, 23, 0.5)'
  ctx.fillRect(0, 0, w, h)

  const cx = w / 2
  const cy = h * 0.44
  let frac: number
  if (left > 0.6) {
    const elapsed = 2.25 - (left - 0.6)
    frac = clamp((elapsed / 0.75) % 1, 0, 1)
  } else {
    frac = clamp((0.6 - left) / 0.6, 0, 1)
  }
  const baseSize = (isGo ? 86 : 126) * clamp(s, 0.85, 1.3)
  const size = profile.pulses ? baseSize * (1.14 - 0.14 * frac) : baseSize
  const color = isGo ? '#6ee7b7' : '#e0f2fe'

  // Rotating countdown ring.
  const ringR = 86 * clamp(s, 0.85, 1.3)
  ctx.strokeStyle = isGo ? 'rgba(110, 231, 183, 0.25)' : 'rgba(103, 232, 249, 0.22)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
  ctx.stroke()
  if (profile.pulses) {
    const rot = time * 0.9
    ctx.strokeStyle = isGo ? 'rgba(110, 231, 183, 0.85)' : 'rgba(103, 232, 249, 0.8)'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(cx, cy, ringR, rot, rot + Math.PI * (isGo ? 0.9 : 0.45))
    ctx.stroke()
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = uiFont(11 * clamp(s, 0.9, 1.1), 700)
  if ('letterSpacing' in ctx) {
    ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '3px'
  }
  ctx.fillStyle = 'rgba(148, 163, 184, 0.9)'
  ctx.fillText(isGo ? 'LAUNCH' : 'GET READY', cx, cy - ringR - 30 * s)
  ctx.font = uiFont(size, 800)
  if (profile.glow) {
    ctx.shadowColor = isGo ? 'rgba(52, 211, 153, 0.85)' : 'rgba(34, 211, 238, 0.85)'
    ctx.shadowBlur = 28
  }
  ctx.globalAlpha = profile.pulses ? 1 - frac * 0.4 : 1
  ctx.fillStyle = color
  ctx.fillText(label, cx, cy + 2)
  ctx.shadowBlur = 0
  ctx.globalAlpha = 1
  ctx.font = uiFont(13 * clamp(s, 0.9, 1.1), 500)
  ctx.fillStyle = 'rgba(203, 213, 225, 0.85)'
  ctx.fillText(
    isGo ? 'Type the highlighted targets to fire!' : 'Incoming targets are approaching the defense line',
    cx,
    cy + ringR + 38 * s,
  )
  if ('letterSpacing' in ctx) {
    ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px'
  }
  ctx.restore()
}

export function renderScene(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const { width: w, height: h, scale: s, profile, time } = view

  ctx.save()
  ctx.clearRect(0, 0, w, h)
  drawBackground(ctx, w, h)
  drawPlanet(ctx, w, h)

  // Screen shake applies to the whole playfield (disabled by reduced motion/low FX).
  let shakeX = 0
  let shakeY = 0
  if (view.shakeTime > 0 && profile.shake > 0) {
    const k = (view.shakeTime / Math.max(0.001, view.shakeDuration)) * 10 * s * profile.shake
    shakeX = Math.sin(time * 141) * k
    shakeY = Math.cos(time * 173) * k * 0.75
  }
  ctx.save()
  ctx.translate(shakeX, shakeY)

  drawStars(ctx, view)
  drawDefenseLine(ctx, view)
  drawLockLine(ctx, view)
  drawShip(ctx, view)
  drawTargets(ctx, view)
  drawLasers(ctx, view)
  drawRings(ctx, view)
  drawParticles(ctx, view)
  drawPopups(ctx, view)
  ctx.restore()

  drawVignettes(ctx, view)
  drawCountdown(ctx, view)

  if (view.status === 'gameover') {
    ctx.fillStyle = 'rgba(2, 6, 18, 0.66)'
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()
}
