import type { Star } from '../engine/types'

export function createStars(count: number): Star[] {
  const stars: Star[] = []
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random(),
      y: Math.random(),
      z: 0.15 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.5) * 0.004,
    })
  }
  return stars
}

/**
 * Slow downward scroll that makes the stars feel like warp streaks moving
 * past the ship. Frozen entirely when reduced motion is enabled.
 */
export function updateStars(stars: Star[], dt: number, speedMul: number, reducedMotion: boolean): void {
  if (reducedMotion) return
  for (const star of stars) {
    star.y += dt * (0.012 + star.z * 0.048) * speedMul
    star.x += star.drift * dt * 10
    if (star.y > 1.02) {
      star.y = -0.02
      star.x = Math.random()
    }
    if (star.x > 1.02) star.x = -0.02
    if (star.x < -0.02) star.x = 1.02
  }
}
