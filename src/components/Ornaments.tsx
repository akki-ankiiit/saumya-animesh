import type { IconName } from '../data/wedding'

export function Sprig({ className = '' }: { className?: string }) {
  const leaves = [0, 1, 2, 3, 4]
  return (
    <svg className={className} viewBox="0 0 160 24" width="160" height="24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" aria-hidden="true">
      <path d="M4 12h152" opacity=".55" />
      {leaves.map((i) => (
        <g key={i}>
          <path d={`M${80 - 14 - i * 12} 12c-3-6-8-8-12-8 1 5 5 8 12 8z`} />
          <path d={`M${80 + 14 + i * 12} 12c3-6 8-8 12-8-1 5-5 8-12 8z`} />
          <path d={`M${80 - 14 - i * 12} 12c-3 6-8 8-12 8 1-5 5-8 12-8z`} opacity=".6" />
          <path d={`M${80 + 14 + i * 12} 12c3 6 8 8 12 8-1-5-5-8-12-8z`} opacity=".6" />
        </g>
      ))}
      <circle cx="80" cy="12" r="2.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function Arrow() {
  return (
    <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M0 5h16M12 1l4 4-4 4" />
    </svg>
  )
}

const common = { width: 28, height: 28, viewBox: '0 0 28 28', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export function TimelineIcon({ name }: { name: IconName }) {
  switch (name) {
    case 'arrival':
      return (
        <svg {...common}>
          <path d="M7 24V12a7 7 0 0 1 14 0v12M4 24h20" />
          <path d="M14 24V13" opacity=".6" />
          <circle cx="17" cy="19" r=".6" fill="currentColor" />
        </svg>
      )
    case 'ceremony':
      return (
        <svg {...common}>
          <circle cx="10.5" cy="15" r="6" />
          <circle cx="17.5" cy="15" r="6" />
          <path d="M14 5l1.4 2.2L14 9.4l-1.4-2.2z" />
        </svg>
      )
    case 'cocktail':
      return (
        <svg {...common}>
          <path d="M5 6h18l-9 10z" />
          <path d="M14 16v7M9.5 23h9" />
          <path d="M17 3.5l3 4" opacity=".7" />
        </svg>
      )
    case 'dinner':
      return (
        <svg {...common}>
          <circle cx="14" cy="14" r="7" />
          <circle cx="14" cy="14" r="3.6" opacity=".6" />
          <path d="M3.5 5v7a1.8 1.8 0 0 0 3.6 0V5M5.3 12v11M24.5 5c-2 1.5-3 4-3 7h3v11" />
        </svg>
      )
    case 'dance':
      return (
        <svg {...common}>
          <path d="M11 21V7l11-2.5V18" />
          <circle cx="8.5" cy="21" r="2.6" />
          <circle cx="19.5" cy="18" r="2.6" />
        </svg>
      )
    case 'farewell':
      return (
        <svg {...common}>
          <path d="M14 3v6M14 19v6M3 14h6M19 14h6M6.5 6.5l4 4M17.5 17.5l4 4M21.5 6.5l-4 4M10.5 17.5l-4 4" />
          <circle cx="14" cy="14" r="1.2" fill="currentColor" />
        </svg>
      )
  }
}
