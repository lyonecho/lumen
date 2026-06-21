import { useStore } from '../state/store'
import { PILLARS, DEFAULT_WEIGHTS } from '../engine/pillars'
import { Card, Segmented } from '../components/ui'
import { IconReset } from '../icons'

export function SettingsView() {
  const { state, dispatch } = useStore()
  const total = PILLARS.reduce((s, p) => s + (state.weights[p.key] ?? 0), 0)

  const setWeight = (key: string, value: number) =>
    dispatch({ type: 'SET_WEIGHTS', weights: { ...state.weights, [key]: value } })

  const normalize = () => {
    if (total === 0) return
    const scaled: Record<string, number> = {}
    for (const p of PILLARS) {
      scaled[p.key] = Math.round(((state.weights[p.key] ?? 0) / total) * 100)
    }
    const sum = PILLARS.reduce((s, p) => s + scaled[p.key], 0)
    const diff = 100 - sum
    if (diff !== 0) {
      const largest = [...PILLARS].sort((a, b) => scaled[b.key] - scaled[a.key])[0]
      scaled[largest.key] += diff
    }
    dispatch({ type: 'SET_WEIGHTS', weights: scaled })
  }

  return (
    <div className="stack" style={{ gap: 'var(--sp-9)' }}>
      <div>
        <h1 className="section-title">Settings</h1>
        <p className="section-lead">
          Tune the mix — how much each pillar counts toward your Life Score. "Good" is judged against
          the balance you choose, not a universal benchmark: weight Sleep heavily if recovery is your
          focus, or Activity if you're in a training block. The score always normalizes to 100%.
        </p>
      </div>

      <Card
        eyebrow="Your mix"
        title="Pillar weights"
        actions={
          <div className="row" style={{ gap: 'var(--sp-4)' }}>
            <span
              className="pill tnum"
              style={{ color: total === 100 ? 'var(--pos)' : 'var(--band-on-track)' }}
            >
              Total {total}%
            </span>
            <button className="btn btn-ghost btn-sm" onClick={normalize}>
              Normalize to 100
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => dispatch({ type: 'SET_WEIGHTS', weights: { ...DEFAULT_WEIGHTS } })}
            >
              Reset
            </button>
          </div>
        }
      >
        <div className="stack" style={{ gap: 'var(--sp-6)' }}>
          {PILLARS.map((p) => (
            <div className="row" key={p.key} style={{ gap: 'var(--sp-6)' }}>
              <span className="pc-dot" style={{ ['--pillar' as string]: p.colorVar }} />
              <span style={{ width: 180, fontWeight: 'var(--fw-medium)' }}>{p.name}</span>
              <input
                className="slider"
                style={{ flex: 1 }}
                type="range"
                min={0}
                max={40}
                step={1}
                value={state.weights[p.key] ?? 0}
                onChange={(e) => setWeight(p.key, Number(e.target.value))}
              />
              <span className="tnum" style={{ width: 44, textAlign: 'right', fontWeight: 'var(--fw-semibold)' }}>
                {state.weights[p.key] ?? 0}%
              </span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid-2">
        <Card eyebrow="Appearance" title="Theme & density">
          <div className="stack" style={{ gap: 'var(--sp-6)' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>Theme</span>
              <Segmented<'dark' | 'light'>
                value={state.theme}
                onChange={(t) => dispatch({ type: 'SET_THEME', theme: t })}
                options={[
                  { value: 'dark', label: 'Dark' },
                  { value: 'light', label: 'Light' },
                ]}
              />
            </div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>Density</span>
              <Segmented<'comfortable' | 'compact'>
                value={state.density}
                onChange={(d) => dispatch({ type: 'SET_DENSITY', density: d })}
                options={[
                  { value: 'comfortable', label: 'Comfortable' },
                  { value: 'compact', label: 'Compact' },
                ]}
              />
            </div>
          </div>
        </Card>

        <Card eyebrow="Profile & data" title="Workspace">
          <div className="stack" style={{ gap: 'var(--sp-5)' }}>
            <label className="field">
              <span>Name</span>
              <input
                className="input"
                value={state.profile.name}
                onChange={(e) => dispatch({ type: 'SET_PROFILE', profile: { name: e.target.value } })}
              />
            </label>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">Days tracked</span>
              <span className="tnum">{state.days.length}</span>
            </div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">First day</span>
              <span className="tnum">{state.days[0]?.date ?? '—'}</span>
            </div>
            <div className="divider" />
            <button
              className="btn btn-ghost"
              onClick={() => {
                if (confirm('Reset all data and preferences to the seeded demo? Your imports will be cleared.')) {
                  dispatch({ type: 'RESET' })
                }
              }}
            >
              <IconReset />
              Reset to demo data
            </button>
          </div>
        </Card>
      </div>
    </div>
  )
}
