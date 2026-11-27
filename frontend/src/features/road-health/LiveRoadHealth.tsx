import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { roads } from './sampleRoads'
import type { Road } from './sampleRoads'
import { NetworkSummary } from './NetworkSummary'
import { CityMap } from './CityMap'
import { RoadDetails } from './RoadDetails'
import { RoadDirectory } from './RoadDirectory'
import { LiveVehicleTelemetry } from '../telemetry/LiveVehicleTelemetry'
import { CondenseRoadEvidence } from '../road-evidence/CondenseRoadEvidence'
import './road-health.css'

export function LiveRoadHealth({ active, onOpenRepairs }: { active: boolean; onOpenRepairs: (road: Road) => void }) {
  const [selected, select] = useState(roads[0])

  return (
    <div className="health-screen">
      <div className="page-heading">
        <div><h1>Live Road Health</h1></div>
      </div>
      <LiveVehicleTelemetry />
      <div className="page-heading">
        <div><h2>Demo road scenarios</h2><p>The map, road conditions and observation counts are hand-authored examples.</p></div>
        <span className="location"><MapPin size={15}/> Bengaluru, IN</span>
      </div>
      <NetworkSummary />
      <div className="map-layout">
        <CityMap selected={selected} onSelect={select} />
        <RoadDetails road={selected} onOpenRepairs={() => onOpenRepairs(selected)} />
      </div>
      <RoadDirectory selected={selected} onSelect={select} />
      {active && <CondenseRoadEvidence roadId={selected.id}/>}
    </div>
  )
}
