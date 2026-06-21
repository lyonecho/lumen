import { useEffect, useState, type ReactNode } from 'react'
import { useCountUp } from '../hooks/useCountUp'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useElementSize } from '../hooks/useElementSize'
import { bandFor } from '../engine/score'

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n))

/** Color var for a 0–100 value, using the composite score bands. */
export function valueColorVar(value: number): string {
  return bandFor(value).colorVar
}

// ── Radial gauge (generic single arc) ─────────────────────────────────────
interface RadialGaugeProps {
  value: number
  size?: number
  stroke?: number
  colorVar: string
  trackVar?: string
  children?: ReactNode
  glow?: boolean
}

export function RadialGauge({
  value,
  size = 160,
  stroke = 12,
  colorVar,
  trackVar = 'var(--bg-inset)',
  children,
  glow = false,
}: RadialGaugeProps) {
  const reduced = useReducedMotion()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = clamp(value) / 100

  const [offset, setOffset] = useState(reduced ? c * (1 - pct) : c)
  useEffect(() => {
    if (reduced) {
      setOffset(c * (1 - pct))
      return
    }
    const id = requestAnimationFrame(() => setOffset(c * (1 - pct)))
    return () => cancelAnimationFrame(id)
  }, [c, pct, reduced])

  return (
    <div className="hero-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={trackVar} strokeWidth={stroke} fill="none" />
        {glow && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colorVar}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            style={{ filter: 'blur(8px)', opacity: 0.45 }}
          />
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colorVar}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{
            transition: reduced
              ? undefined
              : 'stroke-dashoffset var(--dur-ring) var(--ease-out), stroke var(--dur-base) var(--ease)',
          }}
        />
      </svg>
      {children}
    </div>
  )
}

// ── Hero ring (Life Score centerpiece) ─────────────────────────────────────
export function HeroRing({
  score,
  bandLabel,
  bandColorVar,
  size = 320,
  eyebrow = 'Life Score',
}: {
  score: number
  bandLabel: string
  bandColorVar: string
  size?: number
  eyebrow?: string
}) {
  const display = useCountUp(score)
  const stroke = Math.round(size * 0.055)
  return (
    <RadialGauge value={score} size={size} stroke={stroke} colorVar={bandColorVar} glow>
      <div className="hero-center">
        <span className="hero-eyebrow">{eyebrow}</span>
        <span className="hero-number tnum">{Math.round(display)}</span>
        <span
          className="band-label"
          style={{ color: bandColorVar, background: 'var(--bg-inset)' }}
        >
          {bandLabel}
        </span>
      </div>
    </RadialGauge>
  )
}

// ── Pillar gauge (small) ───────────────────────────────────────────────────
export function PillarGauge({
  value,
  colorVar,
  size = 132,
}: {
  value: number
  colorVar: string
  size?: number
}) {
  const display = useCountUp(value, 900)
  return (
    <RadialGauge value={value} size={size} stroke={10} colorVar={colorVar}>
      <div className="hero-center">
        <span className="pc-score tnum" style={{ fontSize: 'var(--fs-2xl)' }}>
          {Math.round(display)}
        </span>
      </div>
    </RadialGauge>
  )
}

// ── Sparkline ──────────────────────────────────────────────────────────────
export function Sparkline({
  values,
  colorVar = 'var(--accent)',
  width = 96,
  height = 28,
}: {
  values: number[]
  colorVar?: string
  width?: number
  height?: number
}) {
  if (values.length < 2) {
    return <svg width={width} height={height} aria-hidden />
  }
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const stepX = width / (values.length - 1)
  const pts = values.map((v, i) => {
    const x = i * stepX
    const y = height - 3 - ((v - min) / span) * (height - 6)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return (
    <svg width={width} height={height} aria-hidden>
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={colorVar}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={(values.length - 1) * stepX}
        cy={height - 3 - ((values[values.length - 1] - min) / span) * (height - 6)}
        r={2.6}
        fill={colorVar}
      />
    </svg>
  )
}

// ── Trend chart (composite over days) ──────────────────────────────────────
export function TrendChart({
  values,
  labels,
  height = 240,
  colorVar = 'var(--accent)',
}: {
  values: number[]
  labels: string[]
  height?: number
  colorVar?: string
}) {
  const { ref, width } = useElementSize<HTMLDivElement>()
  const w = width || 600
  const padL = 30
  const padR = 16
  const padT = 16
  const padB = 28
  const innerW = Math.max(w - padL - padR, 10)
  const innerH = height - padT - padB

  const xFor = (i: number) =>
    padL + (values.length <= 1 ? innerW / 2 : (i / (values.length - 1)) * innerW)
  const yFor = (v: number) => padT + innerH - (clamp(v) / 100) * innerH

  const linePts = values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(' ')
  const areaPts =
    `${xFor(0)},${padT + innerH} ` +
    values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(' ') +
    ` ${xFor(values.length - 1)},${padT + innerH}`

  const gridYs = [0, 25, 50, 75, 100]
  // Thin x-labels so a 45-day axis doesn't turn to mush.
  const everyN = Math.max(1, Math.ceil(labels.length / 9))

  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg className="chart" width={w} height={height} role="img" aria-label="Life Score trend">
        <defs>
          <linearGradient id="trendfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colorVar} stopOpacity="0.28" />
            <stop offset="100%" stopColor={colorVar} stopOpacity="0" />
          </linearGradient>
        </defs>
        {gridYs.map((g) => (
          <g key={g}>
            <line className="grid-line" x1={padL} y1={yFor(g)} x2={w - padR} y2={yFor(g)} />
            <text className="axis-label" x={4} y={yFor(g) + 3}>
              {g}
            </text>
          </g>
        ))}
        {values.length > 1 && <polygon points={areaPts} fill="url(#trendfill)" />}
        {values.length > 1 && (
          <polyline className="trend-line" points={linePts} style={{ stroke: colorVar }} />
        )}
        {values.map((v, i) => (
          <g key={i}>
            {(i % everyN === 0 || i === values.length - 1) && (
              <>
                <circle className="trend-dot" cx={xFor(i)} cy={yFor(v)} r={3.4} style={{ stroke: colorVar }} />
                <text className="axis-label" x={xFor(i)} y={height - 8} textAnchor="middle">
                  {labels[i]}
                </text>
              </>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

// ── Target vs actual bar ───────────────────────────────────────────────────
export function TargetVsActualBar({
  attainment,
  colorVar,
}: {
  attainment: number | null
  colorVar?: string
}) {
  const att = attainment == null ? 0 : clamp(attainment)
  const color = colorVar ?? valueColorVar(att)
  return (
    <div className="tva">
      <div className="tva-track">
        <div
          className="tva-fill"
          style={{ width: `${att}%`, ['--barcolor' as string]: color }}
        />
      </div>
    </div>
  )
}
