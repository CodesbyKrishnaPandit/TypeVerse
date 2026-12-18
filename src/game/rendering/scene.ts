import { GAME_CONFIG } from '../../config/gameConfig'
import { clamp } from '../../utils/typing'
import type { RenderView } from './view'

const UI_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'
const MONO_FONT = GAME_CONFIG.targets.monoFont

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

export function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#030712')
  bg.addColorStop(0.45, '#071026')
  bg.addColorStop(1, '#040915')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Deep-space nebula glows (cheap radial gradients, no blur filters).
  const glowA = ctx.createRadialGradient(w * 0.18, h * 0.22, 0, w * 0.18, h * 0.22, Math.max(w, h) * 0.42)
  glowA.addColorStop(0, 'rgba(56, 189, 248, 0.10)')
  glowA.addColorStop(1, 'rgba(56, 189, 248, 0)')
  ctx.fillStyle = glowA
  ctx.fillRect(0, 0, w, h)

  const glowB = ctx.createRadialGradient(w * 0.85, h * 0.6, 0, w * 0.85, h * 0.6, Math.max(w, h) * 0.38)
  glowB.addColorStop(0, 'rgba(139, 92, 246, 0.10)')
  glowB.addColorStop(1, 'rgba(139, 92, 246, 0)')
  ctx.fillStyle = glowB
  ctx.fillRect(0, 0, w, h)
}

export function drawStars(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const { width: w, height: h, stars, time, profile } = view
  for (let i = 0; i < stars.length; i++) {
    const star = stars[i]
    const x = star.x * w
    const y = star.y * h
    let alpha = 0.22 + star.z * 0.55
    if (profile.pulses) {
      alpha *= 0.78 + 0.22 * Math.sin(time * 1.8 + star.phase)
    }
    ctx.globalAlpha = alpha
    ctx.fillStyle = star.z > 0.82 ? '#a5b4fc' : star.z > 0.5 ? '#bae6fd' : '#e2e8f0'
    const size = 0.5 + star.z * 1.5
    if (star.z > 0.78) {
      // Brighter stars get a tiny cross glint.
      ctx.fillRect(x - size, y - 0.3, size * 2, 0.6)
      ctx.fillRect(x - 0.3, y - size, 0.6, size * 2)
    } else {
      ctx.beginPath()
      ctx.arc(x, y, size, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

/** Distant planet horizon that the player defends, drawn behind the playfield. */
export function drawPlanet(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const radius = Math.max(w * 0.62, h * 0.52)
  const cx = w / 2
  const cy = h + radius * 0.78
  const grad = ctx.createLinearGradient(0, cy - radius, 0, h)
  grad.addColorStop(0, 'rgba(30, 64, 175, 0.30)')
  grad.addColorStop(0.35, 'rgba(8, 20, 56, 0.75)')
  grad.addColorStop(1, 'rgba(3, 8, 22, 0.95)')
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  ctx.save()
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy, radius, Math.PI * 1.08, Math.PI * 1.92)
  ctx.stroke()
  ctx.restore()
}

export function drawDefenseLine(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const { width: w, defenseLineY: y, time, shieldRemaining, lowHealth, profile, scale } = view
  const shielded = shieldRemaining > 0

  // Soft glow strip under the line.
  const strip = ctx.createLinearGradient(0, y - 20 * scale, 0, y + 8 * scale)
  strip.addColorStop(0, 'rgba(34, 211, 238, 0)')
  strip.addColorStop(0.7, shielded ? 'rgba(167, 139, 250, 0.14)' : 'rgba(34, 211, 238, 0.10)')
  strip.addColorStop(1, 'rgba(34, 211, 238, 0)')
  ctx.fillStyle = strip
  ctx.fillRect(0, y - 20 * scale, w, 28 * scale)

  ctx.save()
  const pulse = profile.pulses && lowHealth ? 0.65 + 0.35 * Math.sin(time * 6) : 1
  const color = shielded ? '#a78bfa' : lowHealth ? '#f87171' : '#22d3ee'
  ctx.strokeStyle = color
  ctx.globalAlpha = (shielded ? 0.75 : 0.42) * pulse
  ctx.lineWidth = shielded ? 2 : 1.4
  ctx.setLineDash([12 * scale, 9 * scale])
  ctx.lineDashOffset = profile.pulses ? -time * 24 : 0
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(w, y)
  ctx.stroke()
  ctx.setLineDash([])

  // Edge-to-edge gradient fade so the line melts into the frame.
  const mask = ctx.createLinearGradient(0, 0, w, 0)
  mask.addColorStop(0, 'rgba(4, 9, 21, 0.95)')
  mask.addColorStop(0.12, 'rgba(4, 9, 21, 0)')
  mask.addColorStop(0.88, 'rgba(4, 9, 21, 0)')
  mask.addColorStop(1, 'rgba(4, 9, 21, 0.95)')
  ctx.globalAlpha = 1
  ctx.fillStyle = mask
  ctx.fillRect(0, y - 2, w, 4)

  ctx.font = `600 ${Math.max(9, 10 * scale)}px ${UI_FONT}`
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.fillStyle = shielded ? 'rgba(196, 181, 253, 0.85)' : 'rgba(103, 232, 249, 0.55)'
  ctx.fillText(shielded ? 'SHIELD ONLINE' : 'DEFENSE LINE', w - 14 * scale, y - 7 * scale)
  ctx.restore()
}

export function drawShip(ctx: CanvasRenderingContext2D, view: RenderView): void {
  const { shipX: x, shipY: y, scale, time, profile, aimAngle, shieldRemaining, slowRemaining } = view
  const s = clamp(scale, 0.78, 1.2) * 0.95
  const shielded = shieldRemaining > 0

  // Engine aura.
  const flameBase = clamp(scale, 0.8, 1.2)
  ctx.save()
  ctx.translate(x, y)

  const attract = ctx.createRadialGradient(0, 6 * s, 0, 0, 6 * s, 64 * s)
  attract.addColorStop(0, slowRemaining > 0 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(34, 211, 238, 0.18)')
  attract.addColorStop(1, 'rgba(34, 211, 238, 0)')
  ctx.fillStyle = attract
  ctx.beginPath()
  ctx.arc(0, 6 * s, 64 * s, 0, Math.PI * 2)
  ctx.fill()

  // Deflector shield bubble.
  if (shielded) {
    const radius = (50 + (profile.pulses ? Math.sin(time * 4) * 2.5 : 0)) * s
    const bubble = ctx.createRadialGradient(0, 0, radius * 0.55, 0, 0, radius)
    bubble.addColorStop(0, 'rgba(167, 139, 250, 0.02)')
    bubble.addColorStop(0.82, 'rgba(167, 139, 250, 0.12)')
    bubble.addColorStop(1, 'rgba(167, 139, 250, 0.28)')
    ctx.fillStyle = bubble
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.8)'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.stroke()
    if (profile.pulses) {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)'
      ctx.setLineDash([4, 8])
      ctx.lineDashOffset = time * 26
      ctx.beginPath()
      ctx.arc(0, 0, radius + 6, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }
  }

  // Thruster plume (drawn in ship-local space below the hull).
  const flicker = profile.pulses ? Math.sin(time * 38) * 0.25 + Math.sin(time * 23) * 0.15 : 0
  const plumeLen = (34 + flicker * 18) * flameBase
  const plume = ctx.createLinearGradient(0, 22 * s, 0, 22 * s + plumeLen)
  plume.addColorStop(0, 'rgba(255, 255, 255, 0.9)')
  plume.addColorStop(0.3, 'rgba(103, 232, 249, 0.85)')
  plume.addColorStop(1, 'rgba(59, 130, 246, 0)')
  ctx.fillStyle = plume
  ctx.beginPath()
  ctx.moveTo(-7 * s, 22 * s)
  ctx.lineTo(0, 22 * s + plumeLen)
  ctx.lineTo(7 * s, 22 * s)
  ctx.closePath()
  ctx.fill()

  // Hull, rotated towards the current target.
  ctx.rotate(aimAngle)
  const hull = ctx.createLinearGradient(0, -34 * s, 0, 28 * s)
  hull.addColorStop(0, '#a5f3fc')
  hull.addColorStop(0.45, '#38bdf8')
  hull.addColorStop(1, '#2563eb')
  ctx.fillStyle = hull
  if (profile.glow) {
    ctx.shadowColor = 'rgba(34, 211, 238, 0.85)'
    ctx.shadowBlur = 18
  }
  ctx.beginPath()
  ctx.moveTo(0, -36 * s)
  ctx.lineTo(8 * s, -6 * s)
  ctx.lineTo(27 * s, 24 * s)
  ctx.lineTo(10 * s, 17 * s)
  ctx.lineTo(0, 22 * s)
  ctx.lineTo(-10 * s, 17 * s)
  ctx.lineTo(-27 * s, 24 * s)
  ctx.lineTo(-8 * s, -6 * s)
  ctx.closePath()
  ctx.fill()
  ctx.shadowBlur = 0

  // Highlight face + cockpit.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.beginPath()
  ctx.moveTo(0, -36 * s)
  ctx.lineTo(0, 22 * s)
  ctx.lineTo(-10 * s, 17 * s)
  ctx.lineTo(-27 * s, 24 * s)
  ctx.lineTo(-8 * s, -6 * s)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#040b1a'
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.9)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.ellipse(0, -8 * s, 5.2 * s, 9 * s, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Wing tip lights.
  ctx.fillStyle = '#f0abfc'
  ctx.beginPath()
  ctx.arc(-25 * s, 21 * s, 1.8 * s, 0, Math.PI * 2)
  ctx.arc(25 * s, 21 * s, 1.8 * s, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

  // Muzzle glow at the nose.
  ctx.save()
  ctx.globalAlpha = 0.9
  ctx.fillStyle = '#a5f3fc'
  ctx.beginPath()
  ctx.arc(x, y - 36 * s, 2 * s, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function monoFont(px: number, weight = 700): string {
  return `${weight} ${px}px ${MONO_FONT}`
}

export function uiFont(px: number, weight = 600): string {
  return `${weight} ${px}px ${UI_FONT}`
}
