import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: ReactNode
  unit?: string
  hint?: ReactNode
  icon?: LucideIcon
  iconClass?: string
  className?: string
}

export function StatCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  iconClass = 'bg-cyan-400/10 text-cyan-300',
  className = '',
}: StatCardProps) {
  return (
    <div className={`panel p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-slate-400">{label}</p>
          <p className="mt-2 flex items-baseline gap-1.5 font-semibold tabular-nums text-white">
            <span className="text-2xl leading-none sm:text-[1.7rem]">{value}</span>
            {unit && <span className="text-xs font-medium text-slate-400">{unit}</span>}
          </p>
        </div>
        {Icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}
      </div>
      {hint && <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{hint}</p>}
    </div>
  )
}
