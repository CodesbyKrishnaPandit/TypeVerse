/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { audio } from '../services/audio/AudioEngine'
import { generateDailyChallenge, reconcileDailyState } from '../services/daily/challenge'
import {
  applyGameResult,
  applyPracticeResult,
  resetStatistics,
} from '../services/storage/progress'
import {
  createDefaultData,
  loadData,
  sanitizeSettings,
  saveData,
} from '../services/storage/storage'
import type {
  DailyChallengeDef,
  DailyChallengeState,
  GameResult,
  KeyDeltaMap,
  PersistedData,
  PracticeRecord,
  RecordGameOutcome,
  RecordPracticeOutcome,
  Settings,
} from '../types'
import { todayStr } from '../utils/format'

export interface AppContextValue {
  data: PersistedData
  settings: Settings
  dailyDef: DailyChallengeDef
  dailyState: DailyChallengeState
  updateSettings: (patch: Partial<Settings>) => void
  recordGame: (result: GameResult) => RecordGameOutcome
  recordPractice: (
    record: PracticeRecord,
    keyDeltas: KeyDeltaMap,
    wordsTyped: number,
  ) => RecordPracticeOutcome
  resetStats: () => void
  resetAll: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function needsDailyReconcile(current: DailyChallengeState | null, def: DailyChallengeDef): boolean {
  if (!current) return true
  return current.date !== def.date || current.challengeId !== def.id || current.target !== def.target
}

export function AppProvider({ children }: { children: ReactNode }) {
  const dataRef = useRef<PersistedData | null>(null)
  if (dataRef.current === null) {
    const loaded = loadData()
    const today = todayStr()
    const def = generateDailyChallenge(today)
    if (needsDailyReconcile(loaded.daily, def)) {
      loaded.daily = reconcileDailyState(loaded.daily, def)
    }
    dataRef.current = loaded
  }

  const [data, setData] = useState<PersistedData>(dataRef.current)
  const [today, setToday] = useState<string>(() => todayStr())

  const commit = useCallback((next: PersistedData) => {
    dataRef.current = next
    setData(next)
    saveData(next)
  }, [])

  // Keep the local day fresh if the app stays open past midnight.
  useEffect(() => {
    const checkDate = () => {
      const current = todayStr()
      setToday((prev) => (prev === current ? prev : current))
    }
    const timer = window.setInterval(checkDate, 60000)
    window.addEventListener('focus', checkDate)
    document.addEventListener('visibilitychange', checkDate)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', checkDate)
      document.removeEventListener('visibilitychange', checkDate)
    }
  }, [])

  const dailyDef = useMemo(() => generateDailyChallenge(today), [today])
  const dailyState = useMemo(() => reconcileDailyState(data.daily, dailyDef), [data.daily, dailyDef])

  // Persist the freshly generated daily state when the day rolls over.
  useEffect(() => {
    const current = dataRef.current
    if (!current) return
    if (needsDailyReconcile(current.daily, dailyDef)) {
      commit({ ...current, daily: reconcileDailyState(current.daily, dailyDef) })
    }
  }, [dailyDef, commit])

  // Keep the audio engine in sync with audio settings.
  useEffect(() => {
    audio.configure({ soundEnabled: data.settings.soundEnabled, masterVolume: data.settings.masterVolume })
  }, [data.settings.soundEnabled, data.settings.masterVolume])

  // Unlock Web Audio on the first user gesture (browser autoplay policy).
  useEffect(() => {
    const unlock = () => audio.unlock()
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const current = dataRef.current
      if (!current) return
      commit({ ...current, settings: sanitizeSettings({ ...current.settings, ...patch }) })
    },
    [commit],
  )

  const recordGame = useCallback(
    (result: GameResult): RecordGameOutcome => {
      const current = dataRef.current ?? createDefaultData()
      const { data: next, outcome } = applyGameResult(current, result)
      commit(next)
      return outcome
    },
    [commit],
  )

  const recordPractice = useCallback(
    (record: PracticeRecord, keyDeltas: KeyDeltaMap, wordsTyped: number): RecordPracticeOutcome => {
      const current = dataRef.current ?? createDefaultData()
      const { data: next, outcome } = applyPracticeResult(current, record, keyDeltas, wordsTyped)
      commit(next)
      return outcome
    },
    [commit],
  )

  const resetStats = useCallback(() => {
    const current = dataRef.current
    if (!current) return
    commit(resetStatistics(current))
  }, [commit])

  const resetAll = useCallback(() => {
    commit(createDefaultData())
  }, [commit])

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      settings: data.settings,
      dailyDef,
      dailyState,
      updateSettings,
      recordGame,
      recordPractice,
      resetStats,
      resetAll,
    }),
    [
      data,
      dailyDef,
      dailyState,
      updateSettings,
      recordGame,
      recordPractice,
      resetStats,
      resetAll,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within <AppProvider>')
  return ctx
}
