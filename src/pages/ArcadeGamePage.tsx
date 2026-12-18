import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { GameHud } from '../components/game/GameHud'
import { GameOverOverlay } from '../components/game/GameOverOverlay'
import { PauseOverlay } from '../components/game/PauseOverlay'
import { PowerUpBar } from '../components/game/PowerUpBar'
import { MODE_META } from '../config/modes'
import { GameEngine } from '../game/engine/GameEngine'
import type { HudState } from '../game/engine/types'
import { useApp } from '../hooks/useApp'
import type { GameMode, GameResult, PowerUpType, RecordGameOutcome } from '../types'

function isGameMode(value: string | undefined): value is GameMode {
  return value === 'alphabet' || value === 'word' || value === 'sentence'
}

export function ArcadeGamePage() {
  const params = useParams()
  const navigate = useNavigate()
  const { settings, recordGame } = useApp()
  const mode = isGameMode(params.mode) ? params.mode : null

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const recordGameRef = useRef(recordGame)
  recordGameRef.current = recordGame
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const [hud, setHud] = useState<HudState | null>(null)
  const [result, setResult] = useState<GameResult | null>(null)
  const [outcome, setOutcome] = useState<RecordGameOutcome | null>(null)

  // Create the engine once per mode. React never re-renders per frame: the
  // engine pushes a throttled HUD snapshot (~10 Hz) through this callback.
  useEffect(() => {
    if (!mode) return
    const canvas = canvasRef.current
    if (!canvas) return
    setHud(null)
    setResult(null)
    setOutcome(null)
    const initial = settingsRef.current
    const engine = new GameEngine({
      canvas,
      mode,
      settings: {
        reducedMotion: initial.reducedMotion,
        effectsIntensity: initial.effectsIntensity,
        showKeyHints: initial.showKeyHints,
        autoPauseOnBlur: initial.autoPauseOnBlur,
      },
      callbacks: {
        onHud: (next) => setHud(next),
        onGameOver: (finished) => {
          const recorded = recordGameRef.current(finished)
          setResult(finished)
          setOutcome(recorded)
        },
      },
    })
    engineRef.current = engine
    // Dev-only test hook: lets automated browser checks drive the engine. Stripped from production builds.
    if (import.meta.env.DEV) {
      ;(window as unknown as { __typeverseEngine?: GameEngine | null }).__typeverseEngine = engine
    }
    return () => {
      engine.destroy()
      engineRef.current = null
      if (import.meta.env.DEV) {
        ;(window as unknown as { __typeverseEngine?: GameEngine | null }).__typeverseEngine = null
      }
    }
  }, [mode])

  // Push live settings changes into the running engine.
  useEffect(() => {
    engineRef.current?.setSettings({
      reducedMotion: settings.reducedMotion,
      effectsIntensity: settings.effectsIntensity,
      showKeyHints: settings.showKeyHints,
      autoPauseOnBlur: settings.autoPauseOnBlur,
    })
  }, [
    settings.reducedMotion,
    settings.effectsIntensity,
    settings.showKeyHints,
    settings.autoPauseOnBlur,
  ])

  // Prevent page scrolling for the whole arcade session.
  useEffect(() => {
    const previousHtml = document.documentElement.style.overflow
    const previousBody = document.body.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = previousHtml
      document.body.style.overflow = previousBody
    }
  }, [])

  const handleRestart = useCallback(() => {
    setResult(null)
    setOutcome(null)
    engineRef.current?.restart()
  }, [])

  const handleQuit = useCallback(() => {
    navigate('/arcade')
  }, [navigate])

  if (!mode) return <Navigate to="/arcade" replace />

  const meta = MODE_META[mode]
  const paused = hud?.status === 'paused'

  return (
    <div className="fixed inset-0 z-40 select-none overflow-hidden bg-[#040915] text-slate-100">
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        role="img"
        aria-label={`${meta.name} arcade game canvas. ${meta.howTo}`}
      />

      {hud && <GameHud hud={hud} onPause={() => engineRef.current?.pause()} />}

      {hud && (
        <PowerUpBar
          powerUps={hud.powerUps}
          disabled={hud.status !== 'running'}
          onActivate={(type: PowerUpType) => engineRef.current?.activatePowerUp(type)}
        />
      )}

      {hud && (
        <PauseOverlay
          hud={hud}
          onResume={() => engineRef.current?.resume()}
          onRestart={handleRestart}
          onQuit={handleQuit}
        />
      )}

      {result && outcome && !paused && (
        <GameOverOverlay
          result={result}
          outcome={outcome}
          onRestart={handleRestart}
          onExit={handleQuit}
        />
      )}
    </div>
  )
}
