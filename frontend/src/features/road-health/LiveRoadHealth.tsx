import { useRef, useState } from 'react'
import { ArrowUpRight, GitPullRequest, List, Map, MapPin, Route, Truck, X } from 'lucide-react'
import { roads } from './sampleRoads'
import type { Road } from './sampleRoads'
import { NetworkSummary } from './NetworkSummary'
import { CityMap } from './CityMap'
import { RoadDetails } from './RoadDetails'
import { RoadDirectory } from './RoadDirectory'
import { ConditionBadge } from './ConditionBadge'
import { LiveVehicleTelemetry } from '../telemetry/LiveVehicleTelemetry'
import { RoadEvidencePanel } from '../road-evidence/CondenseRoadEvidence'
import { useRoadEvidence } from '../road-evidence/useRoadEvidence'
import './road-health.css'

const views = [{ name: 'Network map', Icon: Map }, { name: 'Fleet telemetry', Icon: Truck }, { name: 'Road directory', Icon: List }] as const

export function LiveRoadHealth({ active, routeRoad, onSelectRoad, onOpenRepairs, onCreate }: {
  active: boolean; routeRoad?: Road; onSelectRoad: (id: string) => void; onOpenRepairs: (road: Road) => void; onCreate: (road: Road) => void
}) {
  const [view, setView] = useState<typeof views[number]['name']>('Network map')
  const selected = routeRoad ?? roads[0]
  const mapView = view === 'Network map'
  const response = useRoadEvidence(active && mapView ? selected.id : undefined)
  const evidence = response.status === 'ready' ? response.road : null
  const evidenceKey = [evidence?.before?.assessment_id, evidence?.after?.assessment_id, evidence?.verification?.verification_id].filter(Boolean).join('/')
  const details = useRef<HTMLDialogElement>(null)
  function select(road: Road) { onSelectRoad(road.id) }

  const picker = <label className="segment-picker">Road segment<select value={selected.id}
    onChange={e => { const road = roads.find(r => r.id === e.target.value); if (road) select(road) }}>
    {roads.map(r => <option key={r.id} value={r.id}>{r.name} · {r.id}</option>)}
  </select></label>
  return <div className="health-screen" data-map={mapView}>
    <header className="intelligence-head">
      <div><div className="kicker"><MapPin size={12}/> Bengaluru Central</div>
        <h1 className="page-title">Road intelligence</h1>
        <p>Live simulated fleet telemetry and synthetic road evidence.</p></div>
      <button className="action-primary" onClick={() => onCreate(selected)}><GitPullRequest size={16}/>Create demo PR<ArrowUpRight size={14}/></button>
    </header>
    <LiveVehicleTelemetry showVehicles={view === 'Fleet telemetry'}>
    <div className="intelligence-tools">
      <div className="view-switch" role="group" aria-label="Intelligence view">
        {views.map(({ name, Icon }) => <button key={name} aria-pressed={view === name} onClick={() => setView(name)}><Icon size={15}/>{name}</button>)}
      </div>
      {!mapView && picker}
    </div>
    </LiveVehicleTelemetry>
    {view === 'Network map' && <div className="intelligence-split view-pane">
      <div className="map-stack"><CityMap selected={selected} onSelect={select} evidenceKey={evidenceKey}
        onDetails={() => details.current?.showModal()}/>
      </div>
      <aside className="map-insights" aria-label="Road segments and selected evidence">
        {picker}
        {active && <RoadEvidencePanel roadId={selected.id} response={response}/>}
        <section className="panel segment-index">
          <header className="panel-heading"><Route size={17}/><h2>Road segments</h2><span className="map-demo">Illustrative</span></header>
          {roads.map(road => <button key={road.id} aria-pressed={selected.id === road.id} onClick={() => select(road)}>
            <span className="mono">{road.id}</span><strong>{road.name}</strong><ConditionBadge status={road.status}/>
          </button>)}
        </section>
      </aside>
      {active && <dialog ref={details} className="road-drawer" aria-label={'Illustrative road details for ' + selected.name}>
        <button className="drawer-close" aria-label="Close road details" onClick={() => details.current?.close()}><X size={18}/></button>
        <RoadDetails road={selected} onOpenRepairs={() => { details.current?.close(); onOpenRepairs(selected) }}/>
        <button className="segment-link" onClick={() => { details.current?.close(); setView('Road directory') }}>
          <List size={15}/>Open road directory<ArrowUpRight size={14}/>
        </button>
      </dialog>}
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
