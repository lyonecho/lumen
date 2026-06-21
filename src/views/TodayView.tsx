import { useStore } from '../state/store'
import { compositeDelta, trailingAvg } from '../engine/score'
import type { PillarResult, PillarKey } from '../engine/types'
import { HeroRing, Sparkline, TargetVsActualBar } from '../components/charts'
import { Card, DeltaPill } from '../components/ui'
import { formatMetric } from '../lib/format'
import { IconAlert, IconLow, IconTarget, IconSpark, PILLAR_ICON } from '../icons'
import type { ViewKey } from '../components/nav'

function PillarCard({
  result,
  weight,
  spark,
  onClick,
}: {
  result: PillarResult
  weight: number
  spark: number[]
  onClick: () => void
}) {
  const color = result.def.colorVar
  const Icon = PILLAR_ICON[result.def.key]
  return (
    <button className="pillar-card" style={{ ['--pillar' as string]: color }} onClick={onClick}>
      <div className="pc-head">
        <span className="pc-glyph" style={{ color }}>
          <Icon width={17} height={17} />
        </span>
        <span className="pc-name">{result.def.name}</span>
        <span className="pc-weight tnum">{weight}%</span>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <span className="pc-score tnum" style={{ color: result.hasData ? color : 'var(--text-faint)' }}>
          {result.hasData ? result.score : '—'}
        </span>
        <Sparkline values={spark} colorVar={color} />
      </div>
      <TargetVsActualBar attainment={result.hasData ? result.score : 0} colorVar={color} />
      <div className="pc-foot">
        <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
          {result.metrics.filter((m) => !m.gap).length}/{result.metrics.length} metrics
        </span>
        {!result.hasData ? (
          <span className="pc-gap">no data yet</span>
        ) : (
          result.hasGap && <span className="pc-gap">data gap</span>
        )}
      </div>
    </button>
  )
}

export function TodayView({
  onNavigate,
  onOpenPillar,
}: {
  onNavigate: (v: ViewKey) => void
  onOpenPillar: (k: PillarKey) => void
}) {
  const { state, scores, currentIndex, currentScore } = useStore()
  const ds = currentScore
  const day = ds.day
  const delta = compositeDelta(scores, currentIndex)
  const avg7 = trailingAvg(scores, currentIndex, 7)
  const sparkFor = (key: string) =>
    scores.map((s) => s.pillars.find((p) => p.def.key === key)?.score ?? 0)
  const compositeSpark = scores.map((s) => s.score)

  const quick: Array<[string, string]> = [
    ['Sleep', formatMetric(day.metrics.sleep_hours ?? null, 'hours')],
    ['Steps', formatMetric(day.metrics.steps ?? null, 'steps')],
    ['Resting HR', formatMetric(day.metrics.resting_hr ?? null, 'bpm')],
    ['Screen', formatMetric(day.metrics.screen_hours ?? null, 'hours')],
  ]

  const worst = ds.worstMetric
  const best = ds.bestPillar

  return (
    <div className="stack" style={{ gap: 'var(--sp-10)' }}>
      {/* Hero */}
      <section className="hero">
        <HeroRing score={ds.score} bandLabel={ds.band.label} bandColorVar={ds.band.colorVar} />
        <div className="hero-side">
          <div>
            <div className="eyebrow">{day.label}</div>
            <h1 className="hero-headline">
              Today is <span style={{ color: ds.band.colorVar }}>{ds.band.label}</span>
            </h1>
            <div className="row" style={{ marginTop: 'var(--sp-3)', gap: 'var(--sp-5)', flexWrap: 'wrap' }}>
              <DeltaPill delta={delta} />
              {avg7 != null && (
                <span className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                  7-day avg <b className="tnum" style={{ color: 'var(--text-secondary)' }}>{avg7}</b>
                </span>
              )}
            </div>
          </div>

          <div className="hero-meta">
            {quick.map(([label, val]) => (
              <span key={label}>
                {label} <b className="tnum">{val}</b>
              </span>
            ))}
          </div>

          {ds.flagged ? (
            <div className="veto-flag">
              <IconAlert width={18} height={18} />
              <span>
                <b>Recovery flag</b> — {ds.flagReason}. Score is capped so a busy day can't mask
                under-recovery.
              </span>
            </div>
          ) : (
            <div className="diagnosis">
              <div className="diag-row">
                <span className="diag-icon">
                  <IconLow />
                </span>
                <div>
                  <div className="diag-label">Weakest pillar</div>
                  <div className="diag-value">
                    {ds.worstPillar.def.name} · {ds.worstPillar.score}
                  </div>
                </div>
              </div>
              {worst && (
                <div className="diag-row">
                  <span className="diag-icon">
                    <IconTarget />
                  </span>
                  <div>
                    <div className="diag-label">Push on this</div>
                    <div className="diag-value">
                      {worst.def.name} · {Math.round(worst.attainment ?? 0)}% of target
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Pillar grid */}
      <section>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 'var(--sp-6)' }}>
          <h2 className="section-title" style={{ fontSize: 'var(--fs-lg)' }}>
            Pillars
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('pillars')}>
            View detail
          </button>
        </div>
        <div className="grid-cards">
          {ds.pillars.map((p) => (
            <PillarCard
              key={p.def.key}
              result={p}
              weight={state.weights[p.def.key]}
              spark={sparkFor(p.def.key)}
              onClick={() => onOpenPillar(p.def.key)}
            />
          ))}
        </div>
      </section>

      {/* Momentum + focus */}
      <div className="grid-2">
        <Card eyebrow="Momentum" title="Life Score over time">
          <div className="row" style={{ gap: 'var(--sp-8)', alignItems: 'flex-end' }}>
            <span className="bignum tnum" style={{ color: ds.band.colorVar }}>
              {ds.score}
            </span>
            <Sparkline values={compositeSpark} width={220} height={56} />
          </div>
          <div className="muted" style={{ marginTop: 'var(--sp-5)', fontSize: 'var(--fs-sm)' }}>
            {scores.length} days tracked · trend{' '}
            {compositeSpark[compositeSpark.length - 1] - compositeSpark[0] >= 0 ? 'up' : 'down'} from{' '}
            {compositeSpark[0]} to {compositeSpark[compositeSpark.length - 1]}.
          </div>
        </Card>

        <Card eyebrow="Read of the day" title="What to do with this">
          <div className="stack" style={{ gap: 'var(--sp-5)' }}>
            <div className="row" style={{ alignItems: 'flex-start', gap: 'var(--sp-4)' }}>
              <span style={{ color: 'var(--pos)' }}>
                <IconSpark width={18} height={18} />
              </span>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                <b style={{ color: 'var(--text-primary)' }}>Bright spot:</b> {best.def.name} at {best.score}.
                {' '}Keep doing whatever drove it.
              </span>
            </div>
            {worst && (
              <div className="row" style={{ alignItems: 'flex-start', gap: 'var(--sp-4)' }}>
                <span style={{ color: ds.worstPillar.def.colorVar }}>
                  <IconTarget width={18} height={18} />
                </span>
                <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-secondary)' }}>
                  <b style={{ color: 'var(--text-primary)' }}>Biggest lever:</b> {worst.def.name}.
                  {' '}{worst.def.why}
                </span>
              </div>
            )}
            {day.notes && (
              <div className="callout" style={{ fontSize: 'var(--fs-sm)' }}>
                “{day.notes}”
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
