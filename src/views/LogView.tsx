import { useStore } from '../state/store'
import { PILLARS } from '../engine/pillars'
import { compositeDelta } from '../engine/score'
import type { MetricDef } from '../engine/types'
import { Card, ScoreBadge } from '../components/ui'
import { IconAlert, PILLAR_ICON } from '../icons'

const SOURCE_TAG: Record<MetricDef['source'], string> = {
  apple_health: 'Apple Health',
  screen_time: 'Screen Time',
  manual: 'Manual',
}

function MetricInput({
  def,
  value,
  onChange,
}: {
  def: MetricDef
  value: number | null
  onChange: (v: number | null) => void
}) {
  if (def.format === 'rating10') {
    return (
      <div className="row" style={{ gap: 'var(--sp-5)', minWidth: 0 }}>
        <input
          className="slider"
          type="range"
          min={0}
          max={10}
          step={1}
          value={value ?? 0}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={def.name}
        />
        <span className="tnum" style={{ width: 28, textAlign: 'right', fontWeight: 'var(--fw-semibold)' }}>
          {value ?? '—'}
        </span>
      </div>
    )
  }
  return (
    <input
      className="input tnum"
      type="number"
      inputMode="decimal"
      value={value ?? ''}
      placeholder="—"
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      aria-label={def.name}
    />
  )
}

export function LogView() {
  const { dispatch, scores, currentIndex, currentScore } = useStore()
  const day = currentScore.day
  const delta = compositeDelta(scores, currentIndex)

  const setMetric = (key: string, v: number | null) =>
    dispatch({ type: 'UPDATE_METRIC', dayId: day.id, metricKey: key, value: v })

  return (
    <div>
      <div style={{ marginBottom: 'var(--sp-8)' }}>
        <h1 className="section-title">Daily Log — {day.label}</h1>
        <p className="section-lead">
          Most of this fills in automatically once you import from Apple Health and Screen Time.
          This is for the things only you know — the energy/mood dial, bedtime regularity — and for
          fixing anything by hand. The Life Score recomputes live as you type.
        </p>
      </div>

      <div className="checkin-grid">
        <div className="stack">
          {PILLARS.map((p) => {
            const Icon = PILLAR_ICON[p.key]
            return (
              <Card
                key={p.key}
                eyebrow={
                  <span className="row" style={{ gap: 'var(--sp-3)' }}>
                    <span style={{ color: p.colorVar, display: 'inline-flex' }}>
                      <Icon width={15} height={15} />
                    </span>
                    {p.name}
                  </span>
                }
              >
                <div style={{ marginTop: 'calc(var(--sp-6) * -1)' }}>
                  {p.metrics.map((m) => {
                    const att = currentScore.pillars
                      .find((pr) => pr.def.key === p.key)
                      ?.metrics.find((mr) => mr.def.key === m.key)?.attainment
                    return (
                      <div className="metric-row" key={m.key}>
                        <div className="metric-meta">
                          <div className="metric-name">
                            {m.name}
                            <span
                              className={`src-tag src-${m.source}`}
                              title={`Source: ${SOURCE_TAG[m.source]}`}
                            >
                              {SOURCE_TAG[m.source]}
                            </span>
                          </div>
                          <div className="metric-target">
                            Target {m.targetText} · {m.unit}
                          </div>
                        </div>
                        <MetricInput
                          def={m}
                          value={day.metrics[m.key] ?? null}
                          onChange={(v) => setMetric(m.key, v)}
                        />
                        <div className="kpi-att">
                          <span className="att-num">{att == null ? '—' : `${Math.round(att)}%`}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            )
          })}

          <Card eyebrow="Reflection" title="Notes for the day">
            <textarea
              className="input"
              value={day.notes}
              rows={4}
              placeholder="What happened today? Anything that explains the numbers — travel, a hard workout, a late night…"
              onChange={(e) => dispatch({ type: 'UPDATE_NOTES', dayId: day.id, value: e.target.value })}
            />
          </Card>
        </div>

        {/* Live summary */}
        <div className="checkin-summary">
          <Card eyebrow="Live result" title="Life Score">
            <div className="row" style={{ gap: 'var(--sp-6)', alignItems: 'flex-end' }}>
              <span className="bignum tnum" style={{ color: currentScore.band.colorVar }}>
                {currentScore.score}
              </span>
              <span
                className="band-label"
                style={{ color: currentScore.band.colorVar, background: 'var(--bg-inset)' }}
              >
                {currentScore.band.label}
              </span>
            </div>
            <div className="muted" style={{ fontSize: 'var(--fs-sm)', marginTop: 'var(--sp-3)' }}>
              {delta == null ? 'First tracked day' : `${delta >= 0 ? '+' : '−'}${Math.abs(delta)} vs prev day`}
              {currentScore.flagged ? '' : ` · raw ${currentScore.rawScore}`}
            </div>

            {currentScore.flagged && (
              <div className="veto-flag" style={{ marginTop: 'var(--sp-5)' }}>
                <IconAlert width={16} height={16} />
                <span>{currentScore.flagReason}</span>
              </div>
            )}

            <div className="divider" />

            <div className="stack" style={{ gap: 'var(--sp-4)' }}>
              {currentScore.pillars.map((pr) => (
                <div className="row" key={pr.def.key} style={{ gap: 'var(--sp-4)' }}>
                  <span className="pc-dot" style={{ ['--pillar' as string]: pr.def.colorVar }} />
                  <span style={{ fontSize: 'var(--fs-sm)' }}>
                    {pr.def.name.split(' ')[0].replace('&', '')}
                  </span>
                  <span style={{ marginLeft: 'auto' }}>
                    {pr.hasData ? (
                      <ScoreBadge score={pr.score} />
                    ) : (
                      <span className="score-badge tnum" style={{ color: 'var(--text-faint)', background: 'var(--bg-inset)' }}>
                        —
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
