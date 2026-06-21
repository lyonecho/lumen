import { useState } from 'react'
import { useStore } from '../state/store'
import { PILLARS } from '../engine/pillars'
import { TrendChart, Sparkline } from '../components/charts'
import { Card, ScoreBadge, Segmented } from '../components/ui'
import { shortDate } from '../lib/format'
import type { PillarKey } from '../engine/types'

type Range = '14' | '30' | 'all'

export function TrendsView() {
  const { scores } = useStore()
  const [range, setRange] = useState<Range>('30')
  const [series, setSeries] = useState<PillarKey | 'composite'>('composite')

  const n = range === 'all' ? scores.length : Number(range)
  const view = scores.slice(Math.max(0, scores.length - n))
  const labels = view.map((s) => shortDate(s.day.date))

  const seriesColor =
    series === 'composite'
      ? 'var(--accent)'
      : PILLARS.find((p) => p.key === series)?.colorVar ?? 'var(--accent)'
  const values =
    series === 'composite'
      ? view.map((s) => s.score)
      : view.map((s) => s.pillars.find((p) => p.def.key === series)?.score ?? 0)

  return (
    <div className="stack" style={{ gap: 'var(--sp-9)' }}>
      <div>
        <h1 className="section-title">Trends</h1>
        <p className="section-lead">
          The reflection loop — how your Life Score and each pillar move over time. Read the line,
          not the dot: one rough night is noise; a two-week slide is signal.
        </p>
      </div>

      <Card
        eyebrow="Over time"
        title={series === 'composite' ? 'Life Score' : PILLARS.find((p) => p.key === series)?.name}
        actions={
          <div className="row" style={{ gap: 'var(--sp-4)' }}>
            <Segmented<Range>
              value={range}
              onChange={setRange}
              options={[
                { value: '14', label: '14d' },
                { value: '30', label: '30d' },
                { value: 'all', label: 'All' },
              ]}
            />
          </div>
        }
      >
        <TrendChart values={values} labels={labels} colorVar={seriesColor} />
        <div className="row" style={{ flexWrap: 'wrap', gap: 'var(--sp-3)', marginTop: 'var(--sp-5)' }}>
          <button
            className="pill"
            onClick={() => setSeries('composite')}
            style={{
              cursor: 'pointer',
              borderColor: series === 'composite' ? 'var(--accent)' : 'var(--border-subtle)',
              color: series === 'composite' ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <span className="dot" style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--accent)' }} />
            Life Score
          </button>
          {PILLARS.map((p) => (
            <button
              key={p.key}
              className="pill"
              onClick={() => setSeries(p.key)}
              style={{
                cursor: 'pointer',
                borderColor: series === p.key ? p.colorVar : 'var(--border-subtle)',
                color: series === p.key ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <span className="dot" style={{ width: 8, height: 8, borderRadius: 999, background: p.colorVar }} />
              {p.name.split(' ')[0].replace('&', '')}
            </button>
          ))}
        </div>
      </Card>

      {/* Per-pillar small multiples */}
      <section>
        <h2 className="section-title" style={{ fontSize: 'var(--fs-lg)', marginBottom: 'var(--sp-6)' }}>
          By pillar
        </h2>
        <div className="grid-cards">
          {PILLARS.map((p) => {
            const s = view.map((x) => x.pillars.find((pr) => pr.def.key === p.key)?.score ?? 0)
            const lastPr = view[view.length - 1]?.pillars.find((pr) => pr.def.key === p.key)
            const last = lastPr?.hasData ? lastPr.score : (s[s.length - 1] ?? 0)
            return (
              <div className="card" key={p.key} style={{ padding: 'var(--sp-6)' }}>
                <div className="pc-head" style={{ marginBottom: 'var(--sp-5)' }}>
                  <span className="pc-dot" style={{ ['--pillar' as string]: p.colorVar }} />
                  <span className="pc-name">{p.name}</span>
                  <span style={{ marginLeft: 'auto' }}>
                    <ScoreBadge score={last} />
                  </span>
                </div>
                <Sparkline values={s} colorVar={p.colorVar} width={240} height={44} />
              </div>
            )
          })}
        </div>
      </section>

      {/* Daily matrix */}
      <Card eyebrow="History" title="Score by day">
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Day</th>
                <th className="num">Life</th>
                {PILLARS.map((p) => (
                  <th key={p.key} className="num">
                    {p.name.split(' ')[0].replace('&', '')}
                  </th>
                ))}
                <th>Flag</th>
              </tr>
            </thead>
            <tbody>
              {[...view].reverse().map((s) => (
                <tr key={s.day.id}>
                  <td>{s.day.label}</td>
                  <td className="num">
                    <span style={{ color: s.band.colorVar, fontWeight: 'var(--fw-semibold)' }}>{s.score}</span>
                  </td>
                  {s.pillars.map((pr) => (
                    <td key={pr.def.key} className="num" style={{ color: pr.hasData ? undefined : 'var(--text-faint)' }}>
                      {pr.hasData ? pr.score : '—'}
                    </td>
                  ))}
                  <td>
                    {s.flagged && (
                      <span className="planned-tag" style={{ color: 'var(--band-at-risk)' }}>
                        recovery
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
