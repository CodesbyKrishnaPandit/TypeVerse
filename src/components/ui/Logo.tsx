interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  withText?: boolean
  className?: string
}

const SIZES = {
  sm: { mark: 'h-8 w-8', text: 'text-base', gap: 'gap-2' },
  md: { mark: 'h-10 w-10', text: 'text-xl', gap: 'gap-2.5' },
  lg: { mark: 'h-12 w-12', text: 'text-2xl', gap: 'gap-3' },
}

export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tv-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#67e8f9" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#081120" stroke="rgba(34,211,238,0.38)" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="15" fill="none" stroke="rgba(34,211,238,0.28)" strokeWidth="1.2" strokeDasharray="3 5" />
      <path d="M24 8.5 L36.5 37.5 L24 31.2 L11.5 37.5 Z" fill="url(#tv-logo-grad)" />
      <circle cx="24" cy="24.5" r="2.7" fill="#050914" />
      <circle cx="39" cy="12" r="1.6" fill="#a78bfa" />
    </svg>
  )
}

export function Logo({ size = 'md', withText = true, className = '' }: LogoProps) {
  const s = SIZES[size]
  return (
    <span className={`inline-flex items-center ${s.gap} ${className}`}>
      <LogoMark className={s.mark} />
      {withText && (
        <span className={`flex flex-col leading-none ${s.text}`}>
          <span className="font-bold tracking-[0.16em] text-white">
            TYPE<span className="text-cyan-300">VERSE</span>
          </span>
        </span>
      )}
    </span>
  )
}
