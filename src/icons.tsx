import type { SVGProps } from 'react'
import type { PillarKey } from './engine/types'

type IconProps = SVGProps<SVGSVGElement>

function Svg({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  )
}

// ── Nav ──────────────────────────────────────────────────────────────────────
export const IconToday = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 12 12 4l9 8" />
    <path d="M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9" />
    <path d="M9 20v-6h6v6" />
  </Svg>
)

export const IconLog = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V3h6v1" />
    <path d="m8.5 12 2.2 2.2L15 10" />
  </Svg>
)

export const IconPillars = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="9" width="4" height="11" rx="1" />
    <rect x="10" y="5" width="4" height="15" rx="1" />
    <rect x="16" y="12" width="4" height="8" rx="1" />
  </Svg>
)

export const IconTrends = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 19V5" />
    <path d="M4 19h16" />
    <path d="m7 14 3.5-4 3 2.5L20 6" />
  </Svg>
)

export const IconImport = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3v12" />
    <path d="m8 11 4 4 4-4" />
    <path d="M5 21h14" />
  </Svg>
)

export const IconSettings = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 7h9M17 7h2" />
    <circle cx="15" cy="7" r="2" />
    <path d="M5 17h2M10 17h9" />
    <circle cx="8" cy="17" r="2" />
  </Svg>
)

// ── Pillar glyphs ─────────────────────────────────────────────────────────────
export const IconSleep = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 14a8 8 0 1 1-10-10 6 6 0 0 0 10 10Z" />
    <path d="M15 4h4l-4 4h4" strokeWidth="1.4" />
  </Svg>
)
export const IconActivity = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13 3c.5 4-2.5 5-2.5 8A2.5 2.5 0 0 0 13 13.5c2 0 2.5-1.5 2.5-1.5 1 1.5 1.5 3 1.5 4.5a5 5 0 1 1-9.7-1.7C8.5 11 13 9 13 3Z" />
  </Svg>
)
export const IconHeart = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20.8 7.6a4.6 4.6 0 0 0-7.8-2.5l-1 1-1-1A4.6 4.6 0 0 0 3.2 7.6c0 4.2 5 7.4 8.8 10.4 3.8-3 8.8-6.2 8.8-10.4Z" />
    <path d="M3.5 12h4l1.5-2.5L11 14l1.5-2h3" strokeWidth="1.4" />
  </Svg>
)
export const IconMind = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4a5 5 0 0 0-5 5c0 1.5-1.5 2-1.5 4 0 1 .8 1.8 2 1.8" />
    <path d="M12 4a5 5 0 0 1 5 5c0 1.5 1.5 2 1.5 4 0 1-.8 1.8-2 1.8" />
    <path d="M9 20.5a3 3 0 0 0 6 0v-3H9Z" />
    <path d="M12 4v13.5" />
  </Svg>
)
export const IconFocus = (p: IconProps) => (
  <Svg {...p}>
    <rect x="7" y="3" width="10" height="18" rx="2.4" />
    <path d="M11 18h2" />
  </Svg>
)
export const IconBody = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3c2.5 3.5 5 6.2 5 9.5A5 5 0 0 1 7 12.5C7 9.2 9.5 6.5 12 3Z" />
  </Svg>
)

export const PILLAR_ICON: Record<PillarKey, (p: IconProps) => JSX.Element> = {
  sleep: IconSleep,
  activity: IconActivity,
  heart: IconHeart,
  mind: IconMind,
  focus: IconFocus,
  body: IconBody,
}

// ── Controls / status ─────────────────────────────────────────────────────────
export const IconChevronLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="m14 6-6 6 6 6" />
  </Svg>
)
export const IconChevronRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="m10 6 6 6-6 6" />
  </Svg>
)
export const IconSun = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
  </Svg>
)
export const IconMoon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 14a8 8 0 1 1-10-10 6 6 0 0 0 10 10Z" />
  </Svg>
)
export const IconMenu = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Svg>
)
export const IconAlert = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10.3 4.3 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v5M12 17.5v.01" />
  </Svg>
)
export const IconArrowUp = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Svg>
)
export const IconArrowDown = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Svg>
)
export const IconTarget = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="12" cy="12" r="0.6" fill="currentColor" />
  </Svg>
)
export const IconLow = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 7h18M3 12h12M3 17h6" />
  </Svg>
)
export const IconSpark = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
    <path d="m6.5 6.5 2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2" />
    <circle cx="12" cy="12" r="2.4" />
  </Svg>
)
export const IconCheck = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 12 4.5 4.5L19 7" />
  </Svg>
)
export const IconReset = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 10a8 8 0 1 1 1.6 6" />
    <path d="M4 5v5h5" />
  </Svg>
)
export const IconApple = (p: IconProps) => (
  <Svg {...p}>
    <path d="M16 3c0 1.5-1.2 2.8-2.8 2.9" />
    <path d="M12 7c-1-.8-2.3-1.2-3.4-.7C6.8 7.2 5 9 5 12c0 3.2 2.2 8 4.2 8 1 0 1.6-.6 2.8-.6s1.8.6 2.8.6c2 0 4.2-4.8 4.2-8 0-2.4-1.3-4-2.8-4.7-1-.5-2.2-.2-3.2.4" />
  </Svg>
)

/** Lumen wordmark — a ring with a pulse, echoing the Life Score gauge. */
export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <circle cx="16" cy="16" r="12" stroke="var(--border-strong)" strokeWidth="3" />
      <path
        d="M16 4a12 12 0 0 1 9.6 19.2"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M10 16h2.2l1.4-3 2 6 1.6-3H20"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
