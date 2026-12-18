import { GAME_CONFIG, MAX_HEALTH, type ModeConfig } from '../../config/gameConfig'
import { POWERUP_META, POWERUP_ORDER } from '../../config/modes'
import { recordKeyAttempt } from '../../services/analytics/keyStats'
import { audio } from '../../services/audio/AudioEngine'
import type { GameMode, GameResult, KeyDeltaMap, PowerUpType } from '../../types'
import { calcAccuracy, calcGrossWpm, calcNetWpm, clamp, round1 } from '../../utils/typing'
import { renderScene } from '../rendering/renderer'
import { createStars, updateStars } from '../rendering/stars'
import type { RenderView } from '../rendering/view'
import {
  alphabetUnlockLevel,
  baseTargetScore,
  categoryAccent,
  comboMultiplier,
  comboPopupFor,
  damageForLevel,
  formatCountdown,
  levelRequirement,
  maxActiveForLevel,
  modeConfig,
  sentenceLengthSpeed,
  spawnIntervalForLevel,
  speedForLevel,
  wordLengthSpeed,
  type AlphabetCategory,
} from './difficulty'
import {
  effectProfile,
  spawnExplosion,
  spawnLaser,
  spawnPopup,
  spawnRing,
  spawnSparkBurst,
  updateEffects,
  type EffectProfile,
} from './effects'
import { measureTarget } from './layout'
import { GamePools } from './pools'
import type {
  EngineCallbacks,
  EngineOptions,
  EngineStatus,
  HudState,
  Laser,
  Particle,
  Popup,
  PowerUpSlot,
  Ring,
  RuntimeSettings,
  Star,
  Target,
  TargetCategory,
} from './types'

const COUNTDOWN_TOTAL = 2.85
const HUD_INTERVAL_MS = 100

const UNLOCK_ANNOUNCEMENTS: Array<{ category: AlphabetCategory; label: string }> = [
  { category: 'uppercase', label: 'UPPERCASE UNLOCKED' },
  { category: 'numbers', label: 'NUMBERS UNLOCKED' },
  { category: 'symbols', label: 'SYMBOLS UNLOCKED' },
]

/**
 * TYPEVERSE arcade engine. Owns the canvas, the RAF loop and all gameplay
 * state; React only receives throttled HUD snapshots and the final result.
 */
export class GameEngine implements RenderView {
  readonly mode: GameMode
  private readonly cfg: ModeConfig
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly callbacks: EngineCallbacks
  private settings: RuntimeSettings
  profile: EffectProfile
  private pools: GamePools
  private resizeObserver: ResizeObserver | null = null

  /* ----- RenderView state (kept in sync for the renderer) ----- */
  status: EngineStatus = 'countdown'
  width = 0
  height = 0
  scale = 1
  defenseLineY = 0
  shipX = 0
  shipY = 0
  aimAngle = 0
  targets: Target[] = []
  lasers: Laser[] = []
  particles: Particle[] = []
  rings: Ring[] = []
  popups: Popup[] = []
  stars: Star[] = []
  lockedTargetId: number | null = null
  hp: number = MAX_HEALTH
  maxHp: number = MAX_HEALTH
  lowHealth = false
  slowRemaining = 0
  shieldRemaining = 0
  countdownLeft = COUNTDOWN_TOTAL
  time = 0
  shakeTime = 0
  shakeDuration = 0.4
  showKeyHints = true
  blink = 0

  /* ----- Run state ----- */
  private score = 0
  private level = 1
  private levelScore = 0
  private combo = 0
  private maxCombo = 0
  private correctChars = 0
  private totalChars = 0
  private targetsDestroyed = 0
  private wordsCompleted = 0
  private sentencesCompleted = 0
  private elapsedMs = 0
  private keyDeltas: KeyDeltaMap = {}
  private charges: Record<PowerUpType, number> = { slow: 1, shield: 1, blast: 1 }
  private hitPulse = 0
  private spawnTimer = 0
  private nextId = 1
  private spawnOrder = 0
  private seenCategories = new Set<TargetCategory>()

  /* ----- Loop / lifecycle ----- */
  private raf = 0
  private lastFrame = 0
  private destroyed = false
  private pausedFrom: 'running' | 'countdown' = 'running'
  private lastCountdownLabel = ''
  private lastHudEmit = 0
  private hudDirty = true

  constructor(options: EngineOptions) {
    this.canvas = options.canvas
    this.mode = options.mode
    this.cfg = modeConfig(options.mode)
    this.callbacks = options.callbacks
    this.settings = { ...options.settings }
    this.profile = effectProfile(this.settings.reducedMotion, this.settings.effectsIntensity)
    this.showKeyHints = this.settings.showKeyHints
    const ctx = this.canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.')
    this.ctx = ctx
    this.pools = new GamePools()
    this.stars = createStars(this.profile.starCount)

    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('blur', this.onWindowBlur)
    document.addEventListener('visibilitychange', this.onVisibilityChange)

    this.attachResizeObserver()
    this.resize()
    this.resetRun()
    this.lastFrame = performance.now()
    this.pushHud()
    this.raf = requestAnimationFrame(this.tick)
  }

  /* ------------------------------------------------------------------ */
  /* Public controls                                                     */
  /* ------------------------------------------------------------------ */

  pause(): void {
    if (this.status !== 'running' && this.status !== 'countdown') return
    this.pausedFrom = this.status
    this.status = 'paused'
    this.pushHud()
  }

  resume(): void {
    if (this.status !== 'paused') return
    this.status = this.pausedFrom
    this.lastFrame = performance.now()
    this.pushHud()
  }

  restart(): void {
    this.resetRun()
    this.lastFrame = performance.now()
    this.pushHud()
  }

  activatePowerUp(type: PowerUpType): boolean {
    if (this.status !== 'running') return false
    if (this.charges[type] <= 0) return false
    const cfg = GAME_CONFIG.powerUps

    if (type === 'blast') {
      if (this.targets.length === 0) return false
      this.charges.blast -= 1
      this.castBlast()
    } else if (type === 'slow') {
      this.charges.slow -= 1
      this.slowRemaining = cfg.slow.durationMs / 1000
      audio.play('slowCast')
      spawnRing(this.rings, this.shipX, this.shipY, '#38bdf8', {
        maxRadius: 170 * this.scale,
        life: 0.7,
        lineWidth: 3,
      })
      spawnRing(this.rings, this.shipX, this.shipY, '#bae6fd', {
        maxRadius: 95 * this.scale,
        life: 0.45,
        lineWidth: 2,
      })
      spawnPopup(this.popups, this.shipX, this.shipY - 108 * this.scale, 'SLOW MOTION', '#38bdf8', {
        size: 20,
        life: 1,
      })
    } else {
      this.charges.shield -= 1
      this.shieldRemaining = cfg.shield.durationMs / 1000
      audio.play('shieldCast')
      spawnRing(this.rings, this.shipX, this.shipY, '#a78bfa', {
        maxRadius: 120 * this.scale,
        life: 0.6,
        lineWidth: 3,
      })
      spawnPopup(this.popups, this.shipX, this.shipY - 108 * this.scale, 'SHIELD UP', '#c4b5fd', {
        size: 20,
        life: 1,
      })
    }
    this.pushHud()
    return true
  }

  setSettings(patch: Partial<RuntimeSettings>): void {
    this.settings = { ...this.settings, ...patch }
    const nextProfile = effectProfile(this.settings.reducedMotion, this.settings.effectsIntensity)
    const starDelta = nextProfile.starCount - this.profile.starCount
    this.profile = nextProfile
    this.showKeyHints = this.settings.showKeyHints
    if (starDelta > 0) {
      this.stars = [...this.stars, ...createStars(starDelta)]
    } else if (starDelta < 0) {
      this.stars = this.stars.slice(0, nextProfile.starCount)
    }
    this.hudDirty = true
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    cancelAnimationFrame(this.raf)
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('blur', this.onWindowBlur)
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    this.targets = []
    this.lasers = []
    this.particles = []
    this.rings = []
    this.popups = []
  }

  /* ------------------------------------------------------------------ */
  /* Setup                                                               */
  /* ------------------------------------------------------------------ */

  private attachResizeObserver(): void {
    if (typeof ResizeObserver === 'undefined') return
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.destroyed) this.resize()
    })
    this.resizeObserver.observe(this.canvas)
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect()
    const cssW = Math.max(240, Math.round(rect.width || this.canvas.clientWidth || window.innerWidth))
    const cssH = Math.max(280, Math.round(rect.height || this.canvas.clientHeight || window.innerHeight))
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2)
    this.width = cssW
    this.height = cssH
    const pixelW = Math.round(cssW * dpr)
    const pixelH = Math.round(cssH * dpr)
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW
      this.canvas.height = pixelH
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.scale = cssH / 720
    this.defenseLineY = cssH - GAME_CONFIG.targets.defenseLineOffset * this.scale
    this.shipY = cssH - Math.max(28, 60 * this.scale)
    this.shipX = cssW / 2
    for (const t of this.targets) {
      const minBase = this.edgeMargin() + t.width / 2 + t.swayAmp
      const maxBase = cssW - this.edgeMargin() - t.width / 2 - t.swayAmp
      t.baseX = maxBase <= minBase ? cssW / 2 : clamp(t.baseX, minBase, maxBase)
      t.x = clamp(t.baseX, t.width / 2, cssW - t.width / 2)
    }
    if (this.ctx) this.renderFrame()
  }

  private resetRun(): void {
    const cfg = GAME_CONFIG.powerUps
    this.status = 'countdown'
    this.countdownLeft = COUNTDOWN_TOTAL
    this.lastCountdownLabel = ''
    this.time = 0
    this.elapsedMs = 0
    this.hp = MAX_HEALTH
    this.maxHp = MAX_HEALTH
    this.lowHealth = false
    this.score = 0
    this.level = 1
    this.levelScore = 0
    this.combo = 0
    this.maxCombo = 0
    this.correctChars = 0
    this.totalChars = 0
    this.targetsDestroyed = 0
    this.wordsCompleted = 0
    this.sentencesCompleted = 0
    this.keyDeltas = {}
    this.charges = {
      slow: cfg.startCharges,
      shield: cfg.startCharges,
      blast: cfg.startCharges,
    }
    this.slowRemaining = 0
    this.shieldRemaining = 0
    this.targets = []
    this.lasers = []
    this.particles = []
    this.rings = []
    this.popups = []
    this.lockedTargetId = null
    this.spawnTimer = this.cfg.firstSpawnDelay
    this.nextId = 1
    this.spawnOrder = 0
    this.seenCategories = new Set()
    this.aimAngle = 0
    this.shakeTime = 0
    this.blink = 0
    this.hitPulse = 0
    this.pausedFrom = 'running'
    this.pools = new GamePools()
    this.stars = createStars(this.profile.starCount)
    this.hudDirty = true
  }

  private edgeMargin(): number {
    return this.width * GAME_CONFIG.targets.edgeMarginFraction
  }

  /* ------------------------------------------------------------------ */
  /* Frame loop                                                          */
  /* ------------------------------------------------------------------ */

  private tick = (now: number): void => {
    if (this.destroyed) return
    this.raf = requestAnimationFrame(this.tick)
    const rawDt = (now - this.lastFrame) / 1000
    this.lastFrame = now
    const dt = Number.isFinite(rawDt) ? clamp(rawDt, 0, 0.05) : 0

    if (this.status === 'running') {
      this.updateRunning(dt)
    } else if (this.status === 'countdown') {
      this.updateCountdown(dt)
    } else if (this.status === 'gameover') {
      this.time += dt
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt)
      updateEffects(this.particles, this.rings, this.popups, this.lasers, dt)
    }

    this.emitHud()
    if (this.status !== 'paused') this.renderFrame()
  }

  private renderFrame(): void {
    if (this.width <= 0 || this.height <= 0) return
    renderScene(this.ctx, this)
  }

  private emitHud(): void {
    const now = performance.now()
    const active = this.status === 'running' || this.status === 'countdown'
    if (!this.hudDirty && !(active && now - this.lastHudEmit >= HUD_INTERVAL_MS)) return
    this.pushHud()
  }

  private pushHud(): void {
    this.callbacks.onHud(this.buildHud())
    this.lastHudEmit = performance.now()
    this.hudDirty = false
  }

  private buildHud(): HudState {
    const requirement = levelRequirement(this.level, this.cfg)
    const locked =
      this.lockedTargetId !== null
        ? (this.targets.find((t) => t.id === this.lockedTargetId) ?? null)
        : null
    const slot = (type: PowerUpType, activeMs: number): PowerUpSlot => ({
      charges: this.charges[type],
      activeMs,
    })
    return {
      mode: this.mode,
      status: this.status,
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      score: Math.round(this.score),
      level: this.level,
      levelProgress: clamp(this.levelScore / Math.max(1, requirement), 0, 1),
      levelScore: Math.round(this.levelScore),
      levelRequirement: requirement,
      combo: this.combo,
      maxCombo: this.maxCombo,
      multiplier: comboMultiplier(this.combo),
      accuracy: round1(calcAccuracy(this.correctChars, this.totalChars)),
      wpm: round1(calcNetWpm(this.correctChars, this.elapsedMs)),
      elapsedMs: this.elapsedMs,
      targetsDestroyed: this.targetsDestroyed,
      activeTargets: this.targets.length,
      lockedTargetId: locked ? locked.id : null,
      lockedText: locked ? locked.text : null,
      lockedTyped: locked ? locked.typed : 0,
      powerUps: {
        slow: slot('slow', Math.max(0, Math.round(this.slowRemaining * 1000))),
        shield: slot('shield', Math.max(0, Math.round(this.shieldRemaining * 1000))),
        blast: slot('blast', 0),
      },
      lowHealth: this.lowHealth,
      countdownLabel: formatCountdown(this.countdownLeft),
      slowActive: this.slowRemaining > 0,
      shieldActive: this.shieldRemaining > 0,
      hitPulse: this.hitPulse,
    }
  }

  /* ------------------------------------------------------------------ */
  /* Simulation                                                          */
  /* ------------------------------------------------------------------ */

  private updateCountdown(dt: number): void {
    this.countdownLeft -= dt
    this.time += dt
    updateStars(this.stars, dt, 0.55, this.settings.reducedMotion)
    updateEffects(this.particles, this.rings, this.popups, this.lasers, dt)
    const label = formatCountdown(this.countdownLeft)
    if (label !== this.lastCountdownLabel) {
      this.lastCountdownLabel = label
      audio.play(label === 'GO' ? 'countdownGo' : 'countdown')
      this.hudDirty = true
    }
    if (this.countdownLeft <= 0) {
      this.countdownLeft = 0
      this.status = 'running'
      this.lastFrame = performance.now()
      this.hudDirty = true
    }
  }

  private updateRunning(dt: number): void {
    this.time += dt
    this.elapsedMs += dt * 1000

    const worldFactor = this.slowRemaining > 0 ? GAME_CONFIG.powerUps.slow.factor : 1
    const worldDt = dt * worldFactor

    if (this.slowRemaining > 0) {
      this.slowRemaining = Math.max(0, this.slowRemaining - dt)
      if (this.slowRemaining === 0) {
        spawnPopup(this.popups, this.shipX, this.shipY - 96 * this.scale, 'TIME NORMAL', '#7dd3fc', {
          size: 15,
          life: 0.8,
        })
        this.hudDirty = true
      }
    }
    if (this.shieldRemaining > 0) {
      this.shieldRemaining = Math.max(0, this.shieldRemaining - dt)
      if (this.shieldRemaining === 0) {
        spawnPopup(this.popups, this.shipX, this.shipY - 96 * this.scale, 'SHIELD DOWN', '#c4b5fd', {
          size: 15,
          life: 0.8,
        })
        this.hudDirty = true
      }
    }
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt)

    updateStars(this.stars, dt, worldFactor, this.settings.reducedMotion)
    updateEffects(this.particles, this.rings, this.popups, this.lasers, dt)

    // Spawning uses world time so Slow Motion slows reinforcements too.
    this.spawnTimer -= worldDt
    if (this.spawnTimer <= 0) {
      if (this.targets.length < maxActiveForLevel(this.level, this.cfg)) {
        this.spawnTarget()
        this.spawnTimer = spawnIntervalForLevel(this.level, this.cfg)
      } else {
        this.spawnTimer = 0.12
      }
    }

    const surviving: Target[] = []
    const breaching: Target[] = []
    for (const t of this.targets) {
      t.age += worldDt
      t.y += t.designSpeed * this.scale * worldDt
      t.x = clamp(
        t.baseX + Math.sin(t.age * t.swayFreq * 2 + t.swayPhase) * t.swayAmp,
        t.width / 2 + 4,
        this.width - t.width / 2 - 4,
      )
      if (t.shake > 0) t.shake = Math.max(0, t.shake - dt)
      if (t.errorFlash > 0) t.errorFlash = Math.max(0, t.errorFlash - dt * 4.5)
      if (t.y + t.height / 2 >= this.defenseLineY) breaching.push(t)
      else surviving.push(t)
    }
    if (breaching.length > 0) {
      this.targets = surviving
      for (const t of breaching) {
        if (this.status !== 'running') break
        if (this.lockedTargetId === t.id) this.lockedTargetId = null
        this.handleBreach(t)
      }
    }
    if (this.status !== 'running') return

    // The ship aims at the locked target, otherwise at the most urgent threat.
    const locked =
      this.lockedTargetId !== null
        ? this.targets.find((t) => t.id === this.lockedTargetId)
        : undefined
    const focus = locked ?? this.mostUrgentTarget()
    const desired = focus ? Math.atan2(focus.x - this.shipX, -(focus.y - this.shipY)) : 0
    const delta = ((desired - this.aimAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    this.aimAngle += delta * Math.min(1, dt * 14)
    this.blink = clamp(
      this.targets.length / Math.max(1, maxActiveForLevel(this.level, this.cfg)),
      0,
      1,
    )
  }

  private spawnTarget(): void {
    const level = this.level
    const blocked = new Set<string>(this.targets.map((t) => t.text[0]))
    let text = ''
    let category: TargetCategory = 'lowercase'
    let designSpeed = speedForLevel(level, this.cfg)

    if (this.mode === 'alphabet') {
      const pick = this.pools.nextAlphabetChar(level, blocked)
      text = pick.text
      category = pick.category
    } else if (this.mode === 'word') {
      const pick = this.pools.nextWord(level, blocked)
      text = pick.text
      category = pick.category
      designSpeed *= wordLengthSpeed(text.length)
    } else {
      text = this.pools.nextSentence(level, blocked)
      category = 'sentence'
      designSpeed *= sentenceLengthSpeed(text.length)
    }

    const metrics = measureTarget(this.mode, text, this.width, this.scale)
    const accent = categoryAccent(category)
    const swayAmp = (this.mode === 'alphabet' ? 7 : this.mode === 'word' ? 5 : 3) * this.scale
    const margin = this.edgeMargin()
    const minX = margin + metrics.width / 2 + swayAmp
    const maxX = this.width - margin - metrics.width / 2 - swayAmp
    const clampX = (x: number) => (maxX <= minX ? this.width / 2 : clamp(x, minX, maxX))
    const spawnTop = Math.max(100, GAME_CONFIG.targets.spawnClearance * this.scale)
    const spawnY = spawnTop + metrics.height / 2

    // Try a few slots and keep the one with the least overlap near the top.
    let bestX = clampX(this.width / 2 + (Math.random() - 0.5) * Math.max(0, maxX - minX))
    let bestPenalty = Number.POSITIVE_INFINITY
    const gap = GAME_CONFIG.targets.slotGap * this.scale
    for (let attempt = 0; attempt < GAME_CONFIG.targets.placementAttempts; attempt++) {
      const candidate = clampX(minX + Math.random() * Math.max(0, maxX - minX))
      let penalty = 0
      for (const other of this.targets) {
        const overlapX = Math.abs(candidate - other.x) < (metrics.width + other.width) / 2 + gap
        const overlapY =
          Math.abs(spawnY - other.y) < (metrics.height + other.height) / 2 + 24 * this.scale
        if (overlapX && overlapY) penalty += 1000 - Math.abs(candidate - other.x) * 0.1
        else if (overlapX && other.y < spawnY + 200 * this.scale) penalty += 60
      }
      if (penalty < bestPenalty) {
        bestPenalty = penalty
        bestX = candidate
      }
      if (penalty === 0) break
    }

    const isNewCategory =
      this.mode === 'alphabet' && category !== 'lowercase' && !this.seenCategories.has(category)
    if (isNewCategory) this.seenCategories.add(category)

    const target: Target = {
      id: this.nextId++,
      text,
      typed: 0,
      x: bestX,
      y: spawnY,
      baseX: bestX,
      lines: metrics.lines,
      width: metrics.width,
      height: metrics.height,
      fontSize: metrics.fontSize,
      lineHeight: metrics.lineHeight,
      charWidth: metrics.charWidth,
      padX: metrics.padX,
      padY: metrics.padY,
      designSpeed,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp,
      swayFreq: 0.7 + Math.random() * 0.9,
      age: 0,
      shake: 0,
      errorFlash: 0,
      category,
      accent,
      isNewCategory,
      spawnOrder: this.spawnOrder++,
      spawnY,
    }
    this.targets.push(target)

    if (isNewCategory) {
      spawnRing(this.rings, target.x, target.y, accent, {
        maxRadius: 95 * this.scale,
        life: 0.65,
        lineWidth: 3,
      })
      spawnPopup(
        this.popups,
        target.x,
        clamp(target.y + 74 * this.scale, 150, this.height * 0.42),
        category === 'uppercase' ? 'UPPERCASE!' : category === 'numbers' ? 'NUMBERS!' : 'SYMBOLS!',
        accent,
        { size: 20, life: 1.2, vy: -18 },
      )
    }
  }

  /* ------------------------------------------------------------------ */
  /* Keyboard input                                                      */
  /* ------------------------------------------------------------------ */

  private onWindowBlur = (): void => {
    if (this.settings.autoPauseOnBlur && this.status === 'running') this.pause()
  }

  private onVisibilityChange = (): void => {
    if (document.hidden && this.settings.autoPauseOnBlur && this.status === 'running') this.pause()
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key

    if (this.status === 'paused') {
      if (key === 'Escape') {
        event.preventDefault()
        this.resume()
      }
      return
    }
    if (this.status === 'gameover') return

    if (key === 'Escape') {
      event.preventDefault()
      if (this.status === 'running' && this.lockedTargetId !== null) this.cancelLock()
      else this.pause()
      return
    }
    if (this.status !== 'running') return

    if (key === 'Tab') {
      event.preventDefault()
      this.activatePowerUp('slow')
      return
    }
    if (key === 'Delete') {
      event.preventDefault()
      this.activatePowerUp('shield')
      return
    }
    if (key === 'Enter') {
      event.preventDefault()
      this.activatePowerUp('blast')
      return
    }

    if (event.repeat) {
      if (isScrollKey(key)) event.preventDefault()
      return
    }
    if (key === 'Backspace') {
      event.preventDefault()
      this.handleBackspace()
      return
    }
    if (key.length === 1) {
      event.preventDefault()
      this.handleCharacter(key)
      return
    }
    if (isScrollKey(key)) event.preventDefault()
  }

  /* ------------------------------------------------------------------ */
  /* Typing                                                              */
  /* ------------------------------------------------------------------ */

  private muzzle(): { x: number; y: number } {
    const s = clamp(this.scale, 0.8, 1.2)
    return {
      x: this.shipX + Math.sin(this.aimAngle) * 34 * s,
      y: this.shipY - Math.cos(this.aimAngle) * 34 * s,
    }
  }

  private mostUrgentTarget(): Target | null {
    let best: Target | null = null
    for (const t of this.targets) {
      if (!best || t.y > best.y || (t.y === best.y && t.id < best.id)) best = t
    }
    return best
  }

  private handleCharacter(key: string): void {
    if (this.mode === 'alphabet') {
      const urgent = this.mostUrgentTarget()
      if (!urgent) return
      this.totalChars += 1
      let match: Target | null = null
      for (const t of this.targets) {
        if (t.text !== key) continue
        if (!match || t.y > match.y || (t.y === match.y && t.id < match.id)) match = t
      }
      if (match) {
        this.correctChars += 1
        recordKeyAttempt(this.keyDeltas, key, true)
        this.killByTyping(match)
      } else {
        // Attribute the miss to the most urgent target's expected key.
        recordKeyAttempt(this.keyDeltas, urgent.text, false, key)
        urgent.errorFlash = 1
        urgent.shake = 0.2
        this.registerMiss(urgent.x, urgent.y)
      }
      return
    }

    // Word & Sentence modes: a lock stays until the target is destroyed or cancelled.
    if (this.lockedTargetId !== null) {
      const target = this.targets.find((t) => t.id === this.lockedTargetId)
      if (!target) {
        this.lockedTargetId = null
        return
      }
      const expected = target.text[target.typed]
      if (expected === undefined) return
      this.totalChars += 1
      if (key === expected) {
        target.typed += 1
        this.correctChars += 1
        recordKeyAttempt(this.keyDeltas, expected, true)
        target.errorFlash = 0
        if (target.typed >= target.text.length) {
          this.killByTyping(target)
        } else {
          audio.play('key')
          this.hudDirty = true
        }
      } else {
        recordKeyAttempt(this.keyDeltas, expected, false, key)
        target.errorFlash = 1
        target.shake = 0.22
        this.registerMiss(target.x, target.y)
      }
      return
    }

    // No lock yet: this key must match the first character of a target.
    let candidate: Target | null = null
    for (const t of this.targets) {
      if (t.text[0] !== key) continue
      if (!candidate || t.y > candidate.y || (t.y === candidate.y && t.id < candidate.id)) {
        candidate = t
      }
    }
    if (!candidate) {
      const urgent = this.mostUrgentTarget()
      if (!urgent) return
      this.totalChars += 1
      recordKeyAttempt(this.keyDeltas, urgent.text[0], false, key)
      urgent.errorFlash = 1
      urgent.shake = 0.2
      this.registerMiss(urgent.x, urgent.y)
      return
    }
    this.totalChars += 1
    this.correctChars += 1
    recordKeyAttempt(this.keyDeltas, key, true)
    candidate.typed = 1
    this.lockedTargetId = candidate.id
    this.hudDirty = true
    if (candidate.typed >= candidate.text.length) {
      this.killByTyping(candidate)
    } else {
      audio.play('key')
    }
  }

  private registerMiss(x: number, y: number): void {
    this.combo = 0
    audio.play('keyError')
    spawnSparkBurst(this.particles, x, y, '#f87171', this.profile, 10)
    spawnPopup(this.popups, x, y - 12, 'MISS', '#f87171', { size: 15, life: 0.55, vy: -34 })
    this.hudDirty = true
  }

  private handleBackspace(): void {
    if (this.mode === 'alphabet' || this.lockedTargetId === null) return
    const target = this.targets.find((t) => t.id === this.lockedTargetId)
    if (!target) {
      this.lockedTargetId = null
      return
    }
    if (target.typed > 0) {
      target.typed -= 1
      target.errorFlash = 0
      audio.play('key')
    }
    if (target.typed <= 0) {
      this.lockedTargetId = null
      audio.play('cancel')
    }
    this.hudDirty = true
  }

  private cancelLock(): void {
    if (this.lockedTargetId === null) return
    const target = this.targets.find((t) => t.id === this.lockedTargetId)
    if (target) {
      target.typed = 0
      target.errorFlash = 0
    }
    this.lockedTargetId = null
    audio.play('cancel')
    this.hudDirty = true
  }

  /* ------------------------------------------------------------------ */
  /* Scoring, levels and power-ups                                       */
  /* ------------------------------------------------------------------ */

  private killByTyping(target: Target): void {
    const s = clamp(this.scale, 0.8, 1.2)
    if (this.lockedTargetId === target.id) this.lockedTargetId = null
    target.typed = target.text.length
    this.targets = this.targets.filter((t) => t.id !== target.id)

    this.combo += 1
    this.maxCombo = Math.max(this.maxCombo, this.combo)
    const multiplier = comboMultiplier(this.combo)
    const points = Math.round(baseTargetScore(this.cfg, target.text.length) * multiplier)
    this.targetsDestroyed += 1
    if (this.mode === 'word') this.wordsCompleted += 1
    if (this.mode === 'sentence') this.sentencesCompleted += 1
    this.hitPulse += 1

    const origin = this.muzzle()
    spawnLaser(this.lasers, origin, { x: target.x, y: target.y }, target.accent, this.mode !== 'alphabet', 0.17)
    const explosionCount = this.mode === 'sentence' ? 46 : this.mode === 'word' ? 30 : 22
    spawnExplosion(this.particles, target.x, target.y, target.accent, this.profile, {
      count: explosionCount,
      power: this.mode === 'sentence' ? 1.25 : 1,
      palette: [target.accent, '#ffffff', target.accent, '#fde68a'],
    })
    spawnRing(this.rings, target.x, target.y, target.accent, {
      maxRadius: (this.mode === 'alphabet' ? 46 : 68) * s,
      life: 0.36,
      lineWidth: 2.6,
    })

    const popupLabel = comboPopupFor(this.combo)
    if (popupLabel) {
      spawnPopup(this.popups, target.x, target.y - 8, popupLabel, '#fde047', {
        size: 30,
        life: 1.15,
        vy: -38,
      })
      spawnRing(this.rings, target.x, target.y, '#fde047', {
        maxRadius: 110 * s,
        life: 0.55,
        lineWidth: 3,
      })
      audio.play('combo')
    } else {
      spawnPopup(this.popups, target.x, target.y - 6, `+${points}`, target.accent, {
        size: this.mode === 'alphabet' ? 17 : 21,
        life: 0.8,
        vy: -50,
      })
    }
    audio.play('explosion')
    if (target.text.length > 1) audio.play('wordComplete')
    this.shakeTime = Math.max(this.shakeTime, this.mode === 'sentence' ? 0.16 : 0.08)
    this.shakeDuration = 0.16
    this.awardScore(points)
    this.hudDirty = true
  }

  private awardScore(points: number): void {
    if (points <= 0) return
    this.score += points
    this.levelScore += points
    while (this.levelScore >= levelRequirement(this.level, this.cfg) && this.level < 999) {
      this.levelScore -= levelRequirement(this.level, this.cfg)
      this.level += 1
      this.onLevelUp()
    }
    this.hudDirty = true
  }

  private onLevelUp(): void {
    const s = clamp(this.scale, 0.8, 1.2)
    this.hp = Math.min(this.maxHp, this.hp + GAME_CONFIG.health.healOnLevelUp)
    this.lowHealth = this.hp <= GAME_CONFIG.health.lowThreshold
    audio.play('levelUp')
    spawnRing(this.rings, this.shipX, this.shipY, '#fbbf24', { maxRadius: 150 * s, life: 0.7, lineWidth: 3.5 })
    spawnRing(this.rings, this.shipX, this.shipY, '#fde68a', { maxRadius: 80 * s, life: 0.5, lineWidth: 2 })
    spawnPopup(this.popups, this.shipX, this.shipY - 104 * s, `LEVEL ${this.level}`, '#fbbf24', {
      size: 30,
      life: 1.2,
      vy: -24,
    })
    if (this.level % GAME_CONFIG.powerUps.gainEveryLevels === 0) this.grantRandomCharge()
    if (this.mode === 'alphabet') {
      for (const entry of UNLOCK_ANNOUNCEMENTS) {
        if (this.level === alphabetUnlockLevel(entry.category)) {
          const color = categoryAccent(entry.category)
          spawnPopup(this.popups, this.width / 2, this.defenseLineY - 190 * s, entry.label, color, {
            size: 22,
            life: 1.8,
            vy: -10,
          })
          spawnRing(this.rings, this.width / 2, this.defenseLineY - 190 * s, color, {
            maxRadius: 130 * s,
            life: 0.8,
            lineWidth: 2.5,
          })
        }
      }
    }
    this.hudDirty = true
  }

  private grantRandomCharge(): void {
    const max = GAME_CONFIG.powerUps.maxCharges
    const available = POWERUP_ORDER.filter((type) => this.charges[type] < max)
    if (available.length === 0) return
    const pick = available[Math.floor(Math.random() * available.length)]
    this.charges[pick] += 1
    const meta = POWERUP_META[pick]
    const s = clamp(this.scale, 0.8, 1.2)
    spawnPopup(
      this.popups,
      this.width / 2,
      this.shipY - 142 * s,
      `+1 ${meta.name.toUpperCase()}`,
      meta.accent,
      { size: 17, life: 1.4, vy: -16 },
    )
    audio.play('powerup')
    this.hudDirty = true
  }

  private castBlast(): void {
    const s = clamp(this.scale, 0.8, 1.2)
    const cfg = GAME_CONFIG.powerUps
    audio.play('blastCast')
    this.shakeTime = 0.55
    this.shakeDuration = 0.55
    spawnRing(this.rings, this.shipX, this.shipY, '#fbbf24', { maxRadius: 420 * s, life: 0.8, lineWidth: 5 })
    spawnRing(this.rings, this.shipX, this.shipY, '#fef3c7', { maxRadius: 240 * s, life: 0.55, lineWidth: 3 })
    spawnPopup(this.popups, this.shipX, this.shipY - 128 * s, 'SPACE BLAST!', '#fbbf24', {
      size: 26,
      life: 1.1,
      vy: -20,
    })

    const victims = [...this.targets]
      .sort((a, b) => b.y - a.y || a.id - b.id)
      .slice(0, cfg.blast.maxTargets)
    if (victims.length === 0) return

    const victimIds = new Set(victims.map((t) => t.id))
    const origin = this.muzzle()
    const perTarget = Math.round(
      this.cfg.baseTargetScore * cfg.blast.scoreFactor * comboMultiplier(this.combo),
    )
    victims.forEach((t, i) => {
      if (this.lockedTargetId === t.id) this.lockedTargetId = null
      this.targetsDestroyed += 1
      spawnLaser(this.lasers, origin, { x: t.x, y: t.y }, t.accent, true, 0.24 + i * 0.02)
      spawnExplosion(this.particles, t.x, t.y, t.accent, this.profile, {
        count: 34,
        power: 1.3,
        palette: [t.accent, '#fbbf24', '#ffffff', '#fde68a'],
      })
      spawnRing(this.rings, t.x, t.y, '#fbbf24', { maxRadius: 84 * s, life: 0.45, lineWidth: 3 })
      spawnPopup(this.popups, t.x, t.y - 8, `+${perTarget}`, '#fde047', {
        size: 19,
        life: 0.8,
        vy: -46,
      })
    })
    this.targets = this.targets.filter((t) => !victimIds.has(t.id))
    this.hitPulse += victims.length
    this.awardScore(perTarget * victims.length)
    this.hudDirty = true
  }

  /* ------------------------------------------------------------------ */
  /* Breaches and game over                                              */
  /* ------------------------------------------------------------------ */

  private handleBreach(target: Target): void {
    const s = clamp(this.scale, 0.8, 1.2)
    const bx = target.x
    const by = this.defenseLineY

    if (this.shieldRemaining > 0) {
      audio.play('shieldHit')
      spawnExplosion(this.particles, bx, by - 10, '#a78bfa', this.profile, {
        count: 30,
        power: 1.15,
        palette: ['#a78bfa', '#e9d5ff', '#ffffff'],
      })
      spawnRing(this.rings, bx, by, '#a78bfa', { maxRadius: 82 * s, life: 0.45, lineWidth: 3 })
      spawnPopup(this.popups, bx, by - 24, 'ABSORBED', '#c4b5fd', { size: 16, life: 0.8, vy: -34 })
      return
    }

    const damage = damageForLevel(this.level, this.cfg)
    this.hp = Math.max(0, this.hp - damage)
    this.combo = 0
    this.lowHealth = this.hp > 0 && this.hp <= GAME_CONFIG.health.lowThreshold
    this.shakeTime = 0.45
    this.shakeDuration = 0.45
    audio.play('damage')
    spawnExplosion(this.particles, bx, by - 10, '#f87171', this.profile, {
      count: 34,
      power: 1.2,
      palette: ['#f87171', '#fb923c', '#fde68a', '#ffffff'],
    })
    spawnRing(this.rings, bx, by, '#f87171', { maxRadius: 96 * s, life: 0.5, lineWidth: 3.5 })
    spawnPopup(this.popups, bx, by - 26, `-${damage} HP`, '#f87171', { size: 23, life: 1, vy: -36 })
    this.hudDirty = true

    if (this.hp <= 0) this.finishGame()
  }

  private finishGame(): void {
    if (this.status === 'gameover') return
    const s = clamp(this.scale, 0.8, 1.2)
    this.status = 'gameover'
    this.hp = 0
    this.lowHealth = false
    this.lockedTargetId = null
    this.slowRemaining = 0
    this.shieldRemaining = 0
    this.shakeTime = 0.65
    this.shakeDuration = 0.65
    audio.play('gameOver')
    spawnExplosion(this.particles, this.shipX, this.shipY, '#f87171', this.profile, {
      count: 70,
      power: 1.6,
      palette: ['#f87171', '#fb923c', '#fde68a', '#67e8f9', '#ffffff'],
    })
    spawnRing(this.rings, this.shipX, this.shipY, '#f87171', { maxRadius: 260 * s, life: 0.9, lineWidth: 5 })
    spawnRing(this.rings, this.shipX, this.shipY, '#fde68a', { maxRadius: 140 * s, life: 0.6, lineWidth: 3 })

    const result: GameResult = {
      mode: this.mode,
      score: Math.round(this.score),
      level: this.level,
      hp: 0,
      accuracy: round1(calcAccuracy(this.correctChars, this.totalChars)),
      wpm: round1(calcNetWpm(this.correctChars, this.elapsedMs)),
      grossWpm: round1(calcGrossWpm(this.totalChars, this.elapsedMs)),
      correctChars: this.correctChars,
      totalChars: this.totalChars,
      targetsDestroyed: this.targetsDestroyed,
      wordsCompleted: this.wordsCompleted,
      sentencesCompleted: this.sentencesCompleted,
      maxCombo: this.maxCombo,
      durationMs: Math.round(this.elapsedMs),
      completed: true,
      keyDeltas: this.keyDeltas,
      date: new Date().toISOString(),
    }
    this.pushHud()
    this.callbacks.onGameOver(result)
  }
}

function isScrollKey(key: string): boolean {
  return (
    key === ' ' ||
    key === 'Backspace' ||
    key === 'Tab' ||
    key === 'Delete' ||
    key === 'Enter' ||
    key === 'ArrowUp' ||
    key === 'ArrowDown' ||
    key === 'ArrowLeft' ||
    key === 'ArrowRight' ||
    key === 'PageUp' ||
    key === 'PageDown' ||
    key === 'Home' ||
    key === 'End'
  )
}
