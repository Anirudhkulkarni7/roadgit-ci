import { useState } from 'react'
import { ArrowUpRight, GitPullRequest, List, Map, MapPin, Truck } from 'lucide-react'
import { roads } from './sampleRoads'
import type { Road } from './sampleRoads'
import { NetworkSummary } from './NetworkSummary'
import { CityMap } from './CityMap'
import { RoadDetails } from './RoadDetails'
import { RoadDirectory } from './RoadDirectory'
import { LiveVehicleTelemetry } from '../telemetry/LiveVehicleTelemetry'
import { CondenseRoadEvidence } from '../road-evidence/CondenseRoadEvidence'
import './road-health.css'

const views = [{ name: 'Network map', Icon: Map }, { name: 'Fleet telemetry', Icon: Truck }, { name: 'Road directory', Icon: List }] as const

export function LiveRoadHealth({ active, routeRoad, onSelectRoad, onOpenRepairs, onCreate }: {
  active: boolean; routeRoad?: Road; onSelectRoad: (id: string) => void; onOpenRepairs: (road: Road) => void; onCreate: (road: Road) => void
}) {
  const [view, setView] = useState<typeof views[number]['name']>('Network map')
  const selected = routeRoad ?? roads[0]
  function select(road: Road) { onSelectRoad(road.id) }

  return <div className="health-screen">
    <header className="intelligence-head">
      <div><div className="kicker"><MapPin size={12}/> Bengaluru · FleetGuard Labs</div>
        <h1 className="page-title">Road intelligence</h1>
        <p>Live simulated fleet telemetry and synthetic road evidence.</p></div>
      <button className="action-primary" onClick={() => onCreate(selected)}><GitPullRequest size={16}/>Create demo PR<ArrowUpRight size={14}/></button>
    </header>
    <LiveVehicleTelemetry showVehicles={view === 'Fleet telemetry'}>
    <div className="intelligence-tools">
      <div className="view-switch" role="group" aria-label="Intelligence view">
        {views.map(({ name, Icon }) => <button key={name} aria-pressed={view === name} onClick={() => setView(name)}><Icon size={15}/>{name}</button>)}
      </div>
      <label className="segment-picker">Road segment<select value={selected.id}
        onChange={e => { const road = roads.find(r => r.id === e.target.value); if (road) select(road) }}>
        {roads.map(r => <option key={r.id} value={r.id}>{r.name} · {r.id}</option>)}
      </select></label>
    </div>
    </LiveVehicleTelemetry>
    {view === 'Network map' && <div className="intelligence-split view-pane">
      <div className="map-stack"><CityMap selected={selected} onSelect={select}/>
        <button className="segment-link" onClick={() => setView('Road directory')}>
          <MapPin size={16}/><strong>{selected.name}</strong><span>{selected.area} · {selected.id}</span><b>Road details <ArrowUpRight size={14}/></b>
        </button>
      </div>
      {active && <CondenseRoadEvidence roadId={selected.id}/>}
    </div>}
    {view === 'Road directory' && <div className="view-pane directory-workspace">
      <h2 className="kicker">Illustrative road scenarios</h2>
      <NetworkSummary/><RoadDirectory selected={selected} onSelect={select}/>
      <div><RoadDetails road={selected} onOpenRepairs={() => onOpenRepairs(selected)}/>
        <button className="segment-link directory-evidence" onClick={() => setView('Network map')}>Inspect {selected.id} evidence <ArrowUpRight size={15}/></button>
      </div>
    </div>}
  </div>
}
