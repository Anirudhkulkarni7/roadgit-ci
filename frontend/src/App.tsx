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
  const [page, selection, action] = hash.slice(1).split('/')
  const view = page === 'repairs' || page === 'checks' ? page : 'overview'
  const road = roads.find(item => item.id === selection)

  return (
    <Workspace view={view}>
      <div hidden={view !== 'overview'}>
        <LiveRoadHealth active={view === 'overview'} routeRoad={view === 'overview' ? road : undefined}
          onSelectRoad={id => navigate('overview', id)} onOpenRepairs={road => navigate('repairs', road.id)}
          onCreate={road => navigate('repairs', road.id + '/new')}/>
      </div>
      {view === 'repairs' && <RepairRequests initialRoad={road} creating={action === 'new'}
        onCreate={() => navigate('repairs', (selection || 'RD-012') + '/new')} onDismiss={() => navigate('repairs', selection)}
        requestId={selection && /^\d+$/.test(selection) ? Number(selection) : undefined}
        onSelectSaved={id => navigate('repairs', id)} onOpenChecks={id => navigate('checks', id)}/>}
      {view === 'checks' && <RoadCiChecks roadId={road?.id} repairId={selection && /^\d+$/.test(selection) ? Number(selection) : undefined}/>}
    </Workspace>
  )
}
