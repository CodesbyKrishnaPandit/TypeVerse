/**
 * TYPEVERSE procedural audio engine.
 * Every sound is synthesized with the Web Audio API (oscillators + filtered
 * noise) — there are no audio files and no external dependencies.
 *
 * Browser autoplay rules require a user gesture before audio can start, so
 * `unlock()` is called from the first pointer/key interaction.
 */

export type SoundName =
  | 'key'
  | 'keyError'
  | 'laser'
  | 'explosion'
  | 'wordComplete'
  | 'combo'
  | 'damage'
  | 'powerup'
  | 'slowCast'
  | 'shieldCast'
  | 'blastCast'
  | 'shieldHit'
  | 'levelUp'
  | 'gameOver'
  | 'button'
  | 'cancel'
  | 'countdown'
  | 'countdownGo'

interface ToneOptions {
  freq: number
  endFreq?: number
  type?: OscillatorType
  duration: number
  volume: number
  delay?: number
  attack?: number
}

interface NoiseOptions {
  duration: number
  volume: number
  delay?: number
  filterType?: BiquadFilterType
  freqStart: number
  freqEnd?: number
  q?: number
}

const MIN_GAP_MS: Partial<Record<SoundName, number>> = {
  key: 20,
  laser: 35,
  explosion: 45,
  keyError: 90,
  damage: 120,
}

class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private enabled = true
  private volume = 0.7
  private lastPlayed: Partial<Record<SoundName, number>> = {}

  configure(settings: { soundEnabled: boolean; masterVolume: number }): void {
    this.enabled = settings.soundEnabled
    this.volume = Math.min(1, Math.max(0, settings.masterVolume))
    if (this.ctx && this.master) {
      const target = this.enabled ? this.volume * 0.9 : 0
      try {
        this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02)
      } catch {
        this.master.gain.value = target
      }
    }
  }

  /** Creates/resumes the AudioContext. Safe to call repeatedly. */
  unlock(): void {
    if (typeof window === 'undefined') return
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Ctor) return
        this.ctx = new Ctor()
        this.master = this.ctx.createGain()
        this.master.gain.value = this.enabled ? this.volume * 0.9 : 0
        this.master.connect(this.ctx.destination)
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined)
      }
    } catch {
      // Audio must never break gameplay.
    }
  }

  get contextState(): string {
    return this.ctx?.state ?? 'uninitialized'
  }

  private ready(name: SoundName): boolean {
    if (!this.enabled || this.volume <= 0) return false
    const ctx = this.ctx
    if (!ctx || !this.master || ctx.state !== 'running') return false
    const gap = MIN_GAP_MS[name]
    if (gap) {
      const nowMs = performance.now()
      const last = this.lastPlayed[name] ?? 0
      if (nowMs - last < gap) return false
      this.lastPlayed[name] = nowMs
    }
    return true
  }

  private tone(opts: ToneOptions): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    try {
      const t0 = ctx.currentTime + (opts.delay ?? 0)
      const attack = Math.max(0.004, opts.attack ?? 0.008)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = opts.type ?? 'sine'
      osc.frequency.setValueAtTime(Math.max(20, opts.freq), t0)
      if (opts.endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), t0 + opts.duration)
      }
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.volume), t0 + attack)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration)
      osc.connect(gain)
      gain.connect(master)
      osc.start(t0)
      osc.stop(t0 + opts.duration + 0.03)
    } catch {
      // ignore synthesis errors
    }
  }

  private getNoiseBuffer(): AudioBuffer | null {
    const ctx = this.ctx
    if (!ctx) return null
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) return this.noiseBuffer
    try {
      const length = Math.floor(ctx.sampleRate * 1)
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
      this.noiseBuffer = buffer
      return buffer
    } catch {
      return null
    }
  }

  private noise(opts: NoiseOptions): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    const buffer = this.getNoiseBuffer()
    if (!buffer) return
    try {
      const t0 = ctx.currentTime + (opts.delay ?? 0)
      const src = ctx.createBufferSource()
      src.buffer = buffer
      const filter = ctx.createBiquadFilter()
      filter.type = opts.filterType ?? 'lowpass'
      filter.frequency.setValueAtTime(Math.max(30, opts.freqStart), t0)
      if (opts.freqEnd !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), t0 + opts.duration)
      }
      filter.Q.value = opts.q ?? 0.8
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.volume), t0 + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration)
      src.connect(filter)
      filter.connect(gain)
      gain.connect(master)
      src.start(t0)
      src.stop(t0 + opts.duration + 0.03)
    } catch {
      // ignore synthesis errors
    }
  }

  play(name: SoundName): void {
    if (!this.ready(name)) return
    switch (name) {
      case 'key': {
        const jitter = 1 + (Math.random() - 0.5) * 0.12
        this.tone({ freq: 760 * jitter, endFreq: 560 * jitter, type: 'triangle', duration: 0.045, volume: 0.07 })
        break
      }
      case 'keyError': {
        this.tone({ freq: 190, endFreq: 120, type: 'sawtooth', duration: 0.12, volume: 0.08 })
        this.noise({ duration: 0.08, volume: 0.05, freqStart: 900, freqEnd: 300 })
        break
      }
      case 'laser': {
        this.tone({ freq: 1250, endFreq: 420, type: 'sawtooth', duration: 0.11, volume: 0.055, attack: 0.004 })
        this.tone({ freq: 1900, endFreq: 900, type: 'sine', duration: 0.08, volume: 0.03 })
        break
      }
      case 'explosion': {
        this.noise({ duration: 0.3, volume: 0.24, freqStart: 1600, freqEnd: 160, q: 0.7 })
        this.tone({ freq: 150, endFreq: 42, type: 'sine', duration: 0.3, volume: 0.2 })
        break
      }
      case 'wordComplete': {
        this.tone({ freq: 659.25, type: 'triangle', duration: 0.16, volume: 0.07 })
        this.tone({ freq: 880, type: 'triangle', duration: 0.18, volume: 0.07, delay: 0.055 })
        this.tone({ freq: 1318.5, type: 'sine', duration: 0.2, volume: 0.045, delay: 0.11 })
        break
      }
      case 'combo': {
        const notes = [523.25, 659.25, 783.99, 1046.5]
        notes.forEach((freq, i) => {
          this.tone({ freq, type: 'triangle', duration: 0.18, volume: 0.065, delay: i * 0.06 })
        })
        this.tone({ freq: 1568, type: 'sine', duration: 0.26, volume: 0.04, delay: 0.24 })
        break
      }
      case 'damage': {
        this.tone({ freq: 210, endFreq: 62, type: 'sawtooth', duration: 0.32, volume: 0.15 })
        this.noise({ duration: 0.26, volume: 0.2, freqStart: 900, freqEnd: 120 })
        break
      }
      case 'powerup': {
        this.tone({ freq: 300, endFreq: 900, type: 'triangle', duration: 0.32, volume: 0.07 })
        this.tone({ freq: 600, endFreq: 1400, type: 'sine', duration: 0.3, volume: 0.045, delay: 0.05 })
        this.tone({ freq: 1174.7, type: 'triangle', duration: 0.2, volume: 0.05, delay: 0.22 })
        this.tone({ freq: 1568, type: 'sine', duration: 0.24, volume: 0.04, delay: 0.28 })
        break
      }
      case 'slowCast': {
        // Time-warp: a slowly falling pitch bend with a soft shimmer.
        this.tone({ freq: 720, endFreq: 240, type: 'sine', duration: 0.55, volume: 0.09, attack: 0.03 })
        this.tone({ freq: 1080, endFreq: 360, type: 'triangle', duration: 0.5, volume: 0.04, delay: 0.06 })
        break
      }
      case 'shieldCast': {
        // Shimmering protective chord.
        this.tone({ freq: 392, type: 'triangle', duration: 0.4, volume: 0.07, attack: 0.03 })
        this.tone({ freq: 587.33, type: 'sine', duration: 0.42, volume: 0.055, delay: 0.04 })
        this.tone({ freq: 880, type: 'sine', duration: 0.46, volume: 0.045, delay: 0.08 })
        break
      }
      case 'blastCast': {
        // Space blast: charging whoosh followed by a deep boom.
        this.tone({ freq: 220, endFreq: 1400, type: 'sawtooth', duration: 0.16, volume: 0.06 })
        this.noise({ duration: 0.55, volume: 0.28, freqStart: 2400, freqEnd: 140, q: 0.9, delay: 0.12 })
        this.tone({ freq: 190, endFreq: 38, type: 'sine', duration: 0.5, volume: 0.22, delay: 0.12 })
        break
      }
      case 'shieldHit': {
        this.tone({ freq: 880, type: 'sine', duration: 0.16, volume: 0.06 })
        this.tone({ freq: 1320, type: 'sine', duration: 0.14, volume: 0.04, delay: 0.02 })
        break
      }
      case 'levelUp': {
        const notes = [392, 523.25, 659.25, 783.99, 1046.5]
        notes.forEach((freq, i) => {
          this.tone({ freq, type: 'triangle', duration: 0.22, volume: 0.07, delay: i * 0.07 })
        })
        break
      }
      case 'gameOver': {
        const notes = [440, 349.23, 293.66, 196]
        notes.forEach((freq, i) => {
          this.tone({ freq, endFreq: freq * 0.94, type: 'triangle', duration: 0.36, volume: 0.085, delay: i * 0.18 })
        })
        this.tone({ freq: 65, type: 'sine', duration: 1.1, volume: 0.1, delay: 0.2, attack: 0.05 })
        break
      }
      case 'button': {
        this.tone({ freq: 540, endFreq: 660, type: 'sine', duration: 0.05, volume: 0.045 })
        break
      }
      case 'cancel': {
        this.tone({ freq: 430, endFreq: 260, type: 'triangle', duration: 0.09, volume: 0.05 })
        break
      }
      case 'countdown': {
        this.tone({ freq: 523.25, type: 'sine', duration: 0.12, volume: 0.07 })
        break
      }
      case 'countdownGo': {
        this.tone({ freq: 1046.5, type: 'triangle', duration: 0.26, volume: 0.08 })
        this.tone({ freq: 783.99, type: 'sine', duration: 0.24, volume: 0.055, delay: 0.01 })
        break
      }
    }
  }
}

export const audio = new AudioEngine()
