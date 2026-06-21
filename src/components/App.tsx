import { useState } from 'react'
import { useStore } from '../state/store'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import type { ViewKey } from './nav'
import type { PillarKey } from '../engine/types'
import { TodayView } from '../views/TodayView'
import { LogView } from '../views/LogView'
import { PillarsView } from '../views/PillarsView'
import { TrendsView } from '../views/TrendsView'
import { ImportView } from '../views/ImportView'
import { SettingsView } from '../views/SettingsView'

export function App() {
  const { state } = useStore()
  const [view, setView] = useState<ViewKey>('today')
  const [selectedPillar, setSelectedPillar] = useState<PillarKey>('sleep')
  const [mobileOpen, setMobileOpen] = useState(false)

  const navigate = (v: ViewKey) => {
    setView(v)
    setMobileOpen(false)
  }
  const openPillar = (k: PillarKey) => {
    setSelectedPillar(k)
    setView('pillars')
  }

  return (
    <div
      className="app-shell"
      data-collapsed={state.sidebarCollapsed}
      data-mobileopen={mobileOpen}
    >
      <Sidebar view={view} onNavigate={navigate} />
      <Topbar view={view} onNavigate={navigate} onMenu={() => setMobileOpen((o) => !o)} />
      <main className="main">
        <div className="content" key={view}>
          {view === 'today' && <TodayView onNavigate={navigate} onOpenPillar={openPillar} />}
          {view === 'log' && <LogView />}
          {view === 'pillars' && (
            <PillarsView selected={selectedPillar} onSelect={setSelectedPillar} />
          )}
          {view === 'trends' && <TrendsView />}
          {view === 'import' && <ImportView />}
          {view === 'settings' && <SettingsView />}
        </div>
      </main>
    </div>
  )
}
