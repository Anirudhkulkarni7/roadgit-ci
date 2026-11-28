import { useSyncExternalStore } from 'react'
import { Workspace } from './components/Workspace'
import type { View } from './components/navigation'
import { LiveRoadHealth } from './features/road-health/LiveRoadHealth'
import { roads } from './features/road-health/sampleRoads'
import { RoadCiChecks } from './features/ci-checks/RoadCiChecks'
import { RepairRequests } from './features/repair-requests/RepairRequests'

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

function navigate(view: View, selection?: string | number) {
  window.location.hash = selection === undefined ? view : view + '/' + selection
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const [page, selection] = hash.slice(1).split('/')
  const view = page === 'repairs' || page === 'checks' ? page : 'overview'
  const road = roads.find(item => item.id === selection)

  return (
    <Workspace view={view} onNavigate={next => { if (next !== view) navigate(next) }}>
      <div hidden={view !== 'overview'}>
        <LiveRoadHealth active={view === 'overview'} onOpenRepairs={road => navigate('repairs', road.id)} />
      </div>
      {view === 'repairs' && <RepairRequests initialRoad={road} requestId={selection && /^\d+$/.test(selection) ? Number(selection) : undefined}
        onSelectSaved={id => navigate('repairs', id)} onOpenChecks={id => navigate('checks', id)}/>}
      {view === 'checks' && <RoadCiChecks roadId={road?.id}/>}
    </Workspace>
  )
}
