import type { ReactNode } from 'react'
import { bandFor } from '../engine/score'
import { formatSigned, deltaClass } from '../lib/format'
import { IconArrowUp, IconArrowDown } from '../icons'

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="eyebrow">{children}</div>
}

export function Card({
  title,
  eyebrow,
  actions,
  children,
  className = '',
  style,
}: {
  title?: ReactNode
  eyebrow?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <section className={`card ${className}`} style={style}>
      {(title || eyebrow || actions) && (
        <header className="card-head">
          <div>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            {title && <div className="card-title">{title}</div>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export interface SegOption<T extends string> {
  value: T
  label?: string
  icon?: ReactNode
  title?: string
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegOption<T>[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          title={o.title}
          className={`seg-opt ${o.value === value ? 'active' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.icon}
          {o.label && <span>{o.label}</span>}
        </button>
      ))}
    </div>
  )
}

export function ScoreBadge({ score }: { score: number }) {
  const band = bandFor(score)
  return (
    <span
      className="score-badge tnum"
      style={{ color: band.colorVar, background: 'var(--bg-inset)' }}
    >
      {Math.round(score)}
    </span>
  )
}

export function BandLabel({ label, colorVar }: { label: string; colorVar: string }) {
  return (
    <span className="band-label" style={{ color: colorVar, background: 'var(--bg-inset)' }}>
      {label}
    </span>
  )
}

export function DeltaPill({
  delta,
  suffix = 'vs prev day',
}: {
  delta: number | null
  suffix?: string
}) {
  if (delta == null) {
    return <span className="delta flat">— {suffix}</span>
  }
  const cls = deltaClass(delta)
  return (
    <span className={`delta ${cls}`}>
      {delta > 0 && <IconArrowUp width={14} height={14} />}
      {delta < 0 && <IconArrowDown width={14} height={14} />}
      {formatSigned(delta)} {suffix}
    </span>
  )
}

export function PillarTag({ name, colorVar }: { name: string; colorVar: string }) {
  return (
    <span className="pillar-tag">
      <span className="dot" style={{ background: colorVar }} />
      {name}
    </span>
  )
}
