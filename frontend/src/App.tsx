import { useState } from 'react'
import { Workspace } from './components/Workspace'
import type { View } from './components/navigation'
import { LiveRoadHealth } from './features/road-health/LiveRoadHealth'
import type { Road } from './features/road-health/sampleRoads'
import { RoadCiChecks } from './features/ci-checks/RoadCiChecks'
import { RepairRequests } from './features/repair-requests/RepairRequests'

export default function App() {
  const [{ view, road }, navigate] = useState<{ view: View; road?: Road }>({ view: 'overview' })

  return (
    <Workspace view={view} onNavigate={next => { if (next !== view) navigate({ view: next }) }}>
      <div hidden={view !== 'overview'}>
        <LiveRoadHealth active={view === 'overview'} onOpenRepairs={road => navigate({ view: 'repairs', road })} />
      </div>
      {view === 'repairs' && <RepairRequests initialRoad={road} />}
      {view === 'checks' && <RoadCiChecks />}
    </Workspace>
  )
}
