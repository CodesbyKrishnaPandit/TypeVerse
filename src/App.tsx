import { MotionConfig } from 'framer-motion'
import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { AppProvider, useApp } from './hooks/useApp'
import { ArcadeGamePage } from './pages/ArcadeGamePage'
import { ArcadePage } from './pages/ArcadePage'
import { DailyPage } from './pages/DailyPage'
import { HomePage } from './pages/HomePage'
import { LeaderboardsPage } from './pages/LeaderboardsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PracticePage } from './pages/PracticePage'
import { SettingsPage } from './pages/SettingsPage'
import { StatsPage } from './pages/StatsPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function AppShell() {
  const { settings } = useApp()
  return (
    <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'never'}>
      <ScrollToTop />
      <Routes>
        <Route path="/play/:mode" element={<ArcadeGamePage />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/arcade" element={<ArcadePage />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/daily" element={<DailyPage />} />
          <Route path="/leaderboards" element={<LeaderboardsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/play" element={<Navigate to="/arcade" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </MotionConfig>
  )
}

/** Strip the trailing slash from Vite's base so React Router knows the sub-path (e.g. "/typeverse"). */
const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'

export default function App() {
  return (
    <BrowserRouter basename={ROUTER_BASENAME}>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  )
}
