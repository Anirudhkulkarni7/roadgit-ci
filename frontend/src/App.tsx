import { useState } from 'react'
import { Workspace } from './components/Workspace'
import type { View } from './components/navigation'
import { LiveRoadHealth } from './features/road-health/LiveRoadHealth'
import { PlaceholderScreen } from './features/placeholders/PlaceholderScreen'

export default function App() {
  const [view, setView] = useState<View>('overview')

  return (
    <Workspace view={view} onNavigate={setView}>
      <div hidden={view !== 'overview'}>
        <LiveRoadHealth onOpenRepairs={() => setView('repairs')} />
      </div>
      {view !== 'overview' && (
        <PlaceholderScreen view={view} onBack={() => setView('overview')} />
      )}
    </Workspace>
  )
}
