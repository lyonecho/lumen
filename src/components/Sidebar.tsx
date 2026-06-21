import { useStore } from '../state/store'
import { PILLARS } from '../engine/pillars'
import { NAV, type ViewKey } from './nav'
import { BrandMark, IconChevronLeft, IconChevronRight } from '../icons'

export function Sidebar({
  view,
  onNavigate,
}: {
  view: ViewKey
  onNavigate: (v: ViewKey) => void
}) {
  const { state, dispatch } = useStore()
  const collapsed = state.sidebarCollapsed

  return (
    <aside className="sidebar">
      <div className="brand">
        <BrandMark />
        <div className="brand-text">
          <div className="brand-name">Lumen</div>
          <span className="brand-sub">Life OS</span>
        </div>
      </div>

      <nav className="nav">
        {NAV.map((n) => (
          <button
            key={n.key}
            className={`nav-item ${view === n.key ? 'active' : ''}`}
            onClick={() => onNavigate(n.key)}
            title={n.label}
          >
            {n.icon}
            <span className="nav-label">{n.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-spacer" />

      <div className="sidebar-section">
        <div className="eyebrow">Pillar mix</div>
        <div className="mix-legend">
          {PILLARS.map((p) => (
            <div className="mix-row" key={p.key}>
              <span className="swatch" style={{ background: p.colorVar }} />
              <span>{p.name.split(' ')[0].replace('&', '')}</span>
              <span className="mix-w tnum">{state.weights[p.key]}%</span>
            </div>
          ))}
        </div>
      </div>

      <button
        className="nav-item"
        onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
        title={collapsed ? 'Expand' : 'Collapse'}
      >
        {collapsed ? <IconChevronRight /> : <IconChevronLeft />}
        <span className="nav-label">Collapse</span>
      </button>
    </aside>
  )
}
