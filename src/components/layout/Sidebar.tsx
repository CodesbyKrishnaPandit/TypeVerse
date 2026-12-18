import {
  BarChart3,
  CalendarCheck,
  Flame,
  Gamepad2,
  Home,
  Keyboard,
  Settings,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useApp } from '../../hooks/useApp'
import { Logo } from '../ui/Logo'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/arcade', label: 'Arcade', icon: Gamepad2 },
  { to: '/practice', label: 'Practice', icon: Keyboard },
  { to: '/stats', label: 'Statistics', icon: BarChart3 },
  { to: '/daily', label: 'Daily Challenge', icon: CalendarCheck },
  { to: '/leaderboards', label: 'Leaderboards', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { data, dailyState } = useApp()
  const streak = data.dailyStreak
  const name = data.settings.displayName || 'Pilot'
  const initials = name.slice(0, 2).toUpperCase()

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6">
        <NavLink
          to="/"
          onClick={onNavigate}
          className="inline-flex rounded-xl"
          aria-label="TYPEVERSE home"
        >
          <Logo size="md" />
        </NavLink>
      </div>

      <nav className="scroll-thin flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-cyan-400/[0.09] text-cyan-50'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.7)]" />
                  )}
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="flex-1">{item.label}</span>
                  {item.to === '/daily' && dailyState.completed && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                      title="Today's challenge complete"
                    />
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="m-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-300/25 bg-cyan-400/15 text-xs font-bold text-cyan-100">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-100">{name}</p>
            <p className="text-[11px] text-slate-500">Local pilot profile</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-lg bg-black/25 px-2.5 py-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Flame className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            {streak} day{streak === 1 ? '' : 's'} streak
          </span>
          {dailyState.completed ? (
            <span className="font-medium text-emerald-300">Done</span>
          ) : (
            <span className="text-slate-500">Daily open</span>
          )}
        </div>
      </div>
    </div>
  )
}
