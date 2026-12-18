import type { EffectsIntensity } from '../../types'
import type { Laser, Particle, Popup, Ring } from './types'

export interface EffectProfile {
  /** Multiplier for emitted particle counts. */
  particleMul: number
  /** Screen shake strength multiplier (0 disables shake). */
  shake: number
  /** Whether glow (shadowBlur) effects are drawn. */
  glow: boolean
  maxParticles: number
  starCount: number
  /** Whether popups / reticles animate with scale pulses. */
  pulses: boolean
}

export function effectProfile(reducedMotion: boolean, intensity: EffectsIntensity): EffectProfile {
  const base =
    intensity === 'high'
      ? { particleMul: 1, shake: 1, maxParticles: 420, starCount: 130 }
      : intensity === 'medium'
        ? { particleMul: 0.62, shake: 0.6, maxParticles: 240, starCount: 85 }
        : { particleMul: 0.32, shake: 0.25, maxParticles: 110, starCount: 48 }

  if (reducedMotion) {
    return {
      particleMul: base.particleMul * 0.18,
      shake: 0,
      glow: false,
      maxParticles: Math.min(base.maxParticles, 70),
      starCount: Math.min(base.starCount, 40),
      pulses: false,
    }
  }
  return { ...base, glow: intensity !== 'low', pulses: true }
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)

function trimParticles(particles: Particle[], max: number): void {
  if (particles.length > max) particles.splice(0, particles.length - max)
}

export function spawnExplosion(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  profile: EffectProfile,
  options: { count?: number; power?: number; palette?: string[] } = {},
): void {
  const power = options.power ?? 1
  const count = Math.max(3, Math.round((options.count ?? 26) * profile.particleMul * power))
  const palette = options.palette ?? [color, '#ffffff', color]
  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2)
    const speed = rand(60, 300) * power
    const maxLife = rand(0.32, 0.8)
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: maxLife,
      maxLife,
      size: rand(1.4, 3.4),
      color: palette[Math.floor(Math.random() * palette.length)],
      gravity: rand(20, 80),
      drag: 2.2,
      kind: i % 3 === 0 ? 'spark' : 'dot',
    })
  }
  trimParticles(particles, profile.maxParticles)
}

export function spawnSparkBurst(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  profile: EffectProfile,
  count = 6,
): void {
  const n = Math.max(1, Math.round(count * profile.particleMul))
  for (let i = 0; i < n; i++) {
    const angle = rand(0, Math.PI * 2)
    const speed = rand(30, 120)
    const maxLife = rand(0.18, 0.36)
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: maxLife,
      maxLife,
      size: rand(1, 2.2),
      color,
      gravity: 0,
      drag: 3,
      kind: 'dot',
    })
  }
  trimParticles(particles, profile.maxParticles)
}

export function spawnRing(
  rings: Ring[],
  x: number,
  y: number,
  color: string,
  options: { radius?: number; maxRadius?: number; life?: number; lineWidth?: number } = {},
): void {
  rings.push({
    x,
    y,
    radius: options.radius ?? 6,
    maxRadius: options.maxRadius ?? 70,
    life: options.life ?? 0.42,
    maxLife: options.life ?? 0.42,
    color,
    lineWidth: options.lineWidth ?? 2.5,
  })
}

export function spawnPopup(
  popups: Popup[],
  x: number,
  y: number,
  text: string,
  color: string,
  options: { size?: number; life?: number; vy?: number } = {},
): void {
  popups.push({
    x,
    y,
    vy: options.vy ?? -46,
    life: options.life ?? 0.95,
    maxLife: options.life ?? 0.95,
    text,
    color,
    size: options.size ?? 22,
  })
}

export function spawnLaser(
  lasers: Laser[],
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  big = false,
  duration = 0.16,
): void {
  lasers.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, age: 0, duration, color, big })
  if (lasers.length > 40) lasers.splice(0, lasers.length - 40)
}

export function updateEffects(
  particles: Particle[],
  rings: Ring[],
  popups: Popup[],
  lasers: Laser[],
  dt: number,
): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.life -= dt
    if (p.life <= 0) {
      particles.splice(i, 1)
      continue
    }
    const damping = Math.exp(-p.drag * dt)
    p.vx *= damping
    p.vy = p.vy * damping + p.gravity * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]
    r.life -= dt
    if (r.life <= 0) {
      rings.splice(i, 1)
      continue
    }
    const t = 1 - r.life / r.maxLife
    r.radius = r.radius + (r.maxRadius - r.radius) * Math.min(1, t * 2.4)
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i]
    p.life -= dt
    if (p.life <= 0) {
      popups.splice(i, 1)
      continue
    }
    p.y += p.vy * dt
    p.vy *= Math.exp(-1.6 * dt)
  }
  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i]
    l.age += dt
    if (l.age >= l.duration) lasers.splice(i, 1)
  }
}
