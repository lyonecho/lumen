import { useStore } from '../state/store'
import { Segmented } from './ui'
import { VIEW_TITLE, type ViewKey } from './nav'
import { IconChevronLeft, IconChevronRight, IconMenu, IconMoon, IconSun, IconLog } from '../icons'

export function Topbar({
  view,
  onNavigate,
  onMenu,
}: {
  view: ViewKey
  onNavigate: (v: ViewKey) => void
  onMenu: () => void
}) {
  const { state, dispatch, currentIndex } = useStore()
  const days = state.days
  const current = days[currentIndex]

  const go = (delta: number) => {
    const next = days[currentIndex + delta]
    if (next) dispatch({ type: 'SET_CURRENT_DAY', dayId: next.id })
  }

  return (
    <header className="topbar">
      <button className="btn-icon mobile-only" onClick={onMenu} title="Menu" aria-label="Menu">
        <IconMenu />
      </button>
      <span className="view-title">{VIEW_TITLE[view]}</span>

      <div className="topbar-actions">
        <div className="week-pager">
          <button
            className="btn-icon"
            onClick={() => go(-1)}
            disabled={currentIndex <= 0}
            title="Previous day"
            aria-label="Previous day"
          >
            <IconChevronLeft />
          </button>
          <span style={{ fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-sm)', minWidth: 92, textAlign: 'center' }}>
            {current?.label ?? '—'}
          </span>
          <button
            className="btn-icon"
            onClick={() => go(1)}
            disabled={currentIndex >= days.length - 1}
            title="Next day"
            aria-label="Next day"
          >
            <IconChevronRight />
          </button>
        </div>

        <Segmented<'dark' | 'light'>
          value={state.theme}
          onChange={(t) => dispatch({ type: 'SET_THEME', theme: t })}
          options={[
            { value: 'dark', icon: <IconMoon />, title: 'Dark' },
            { value: 'light', icon: <IconSun />, title: 'Light' },
          ]}
        />

        <button className="btn btn-primary" onClick={() => onNavigate('log')}>
          <IconLog />
          <span className="log-label">Log day</span>
        </button>
      </div>
    </header>
  )
}
