import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { roads } from './sampleRoads'
import type { Road } from './sampleRoads'
import { NetworkSummary } from './NetworkSummary'
import { CityMap } from './CityMap'
import { RoadDetails } from './RoadDetails'
import { RoadDirectory } from './RoadDirectory'
import './road-health.css'

export function LiveRoadHealth({ onOpenRepairs }: { onOpenRepairs: (road: Road) => void }) {
  const [selected, select] = useState(roads[0])

  return (
    <div className="health-screen">
      <div className="page-heading">
        <div><h1>Live Road Health</h1><p>Road conditions and surface observations across the city network.</p></div>
        <span className="location"><MapPin size={15}/> Bengaluru, IN</span>
      </div>
      <NetworkSummary />
      <div className="map-layout">
        <CityMap selected={selected} onSelect={select} />
        <RoadDetails road={selected} onOpenRepairs={() => onOpenRepairs(selected)} />
      </div>
      <RoadDirectory selected={selected} onSelect={select} />
    </div>
  )
}
