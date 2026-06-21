import { useStore } from '../state/store'
import { PILLARS } from '../engine/pillars'
import type { PillarKey } from '../engine/types'
import { PillarGauge, Sparkline, TargetVsActualBar } from '../components/charts'
import { Card } from '../components/ui'
import { formatMetric } from '../lib/format'
import { PILLAR_ICON } from '../icons'

export function PillarsView({
  selected,
  onSelect,
}: {
  selected: PillarKey
  onSelect: (k: PillarKey) => void
}) {
  const { state, scores, currentScore } = useStore()
  const def = PILLARS.find((p) => p.key === selected) ?? PILLARS[0]
  const result = currentScore.pillars.find((p) => p.def.key === selected) ?? currentScore.pillars[0]
  const spark = scores.map((s) => s.pillars.find((p) => p.def.key === selected)?.score ?? 0)
  const Icon = PILLAR_ICON[def.key]

  return (
    <div className="stack" style={{ gap: 'var(--sp-9)' }}>
      {/* Pillar switcher */}
      <div className="row" style={{ flexWrap: 'wrap', gap: 'var(--sp-4)' }}>
        {PILLARS.map((p) => {
          const score = currentScore.pillars.find((pr) => pr.def.key === p.key)?.score ?? 0
          const active = p.key === selected
          return (
            <button
              key={p.key}
              className="pill"
              onClick={() => onSelect(p.key)}
              style={{
                cursor: 'pointer',
                background: active ? 'var(--bg-raised)' : 'var(--bg-inset)',
                borderColor: active ? p.colorVar : 'var(--border-subtle)',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <span className="dot" style={{ width: 8, height: 8, borderRadius: 999, background: p.colorVar }} />
              {p.name.split(' ')[0].replace('&', '')}
              <span className="tnum muted" style={{ marginLeft: 'var(--sp-2)' }}>
                {score}
              </span>
            </button>
          )
        })}
      </div>

      {/* Header */}
      <div className="grid-2" style={{ gridTemplateColumns: 'auto 1fr', alignItems: 'center' }}>
        <PillarGauge value={result.score} colorVar={def.colorVar} />
        <div>
          <div className="eyebrow row" style={{ color: def.colorVar, gap: 'var(--sp-3)' }}>
            <Icon width={15} height={15} />
            {state.weights[def.key]}% of your Life Score
          </div>
          <h1 className="section-title">{def.name}</h1>
          <p className="section-lead" style={{ marginBottom: 'var(--sp-5)' }}>
            {def.description}
          </p>
          <div className="row" style={{ gap: 'var(--sp-5)' }}>
            <span className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
              Trend
            </span>
            <Sparkline values={spark} colorVar={def.colorVar} width={160} height={36} />
          </div>
        </div>
      </div>

      {/* KPI list */}
      <Card eyebrow="Metrics" title={`${def.name} — actual vs target`}>
        <div className="kpi-list">
          {result.metrics.map((m) => (
            <div className="kpi" key={m.def.key}>
              <div>
                <div className="kpi-name">{m.def.name}</div>
                <div className="kpi-why">{m.def.why}</div>
              </div>
              <div>
                <div className="kpi-val tnum">{formatMetric(m.actual, m.def.format)}</div>
                <div className="kpi-target">Target {m.def.targetText}</div>
                <div style={{ marginTop: 'var(--sp-4)', maxWidth: 220 }}>
                  <TargetVsActualBar attainment={m.attainment} />
                </div>
              </div>
              <div className="kpi-att">
                <div className="att-num" style={{ color: m.gap ? 'var(--text-faint)' : def.colorVar }}>
                  {m.gap ? '—' : `${Math.round(m.attainment ?? 0)}%`}
                </div>
                <div className="kpi-target">{m.gap ? 'no data' : 'of target'}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
