import { useState } from 'react'
import { Workspace } from './components/Workspace'
import type { View } from './components/navigation'
import { LiveRoadHealth } from './features/road-health/LiveRoadHealth'
import { PlaceholderScreen } from './features/placeholders/PlaceholderScreen'
import { RepairRequests } from './features/repair-requests/RepairRequests'

export default function App() {
  const [view, setView] = useState<View>('overview')

  return (
    <Workspace view={view} onNavigate={setView}>
      <div hidden={view !== 'overview'}>
        <LiveRoadHealth onOpenRepairs={() => setView('repairs')} />
      </div>
      {view === 'repairs' && <RepairRequests />}
      {view === 'checks' && (
        <PlaceholderScreen view={view} onBack={() => setView('overview')} />
      )}
    </Workspace>
  )
}
