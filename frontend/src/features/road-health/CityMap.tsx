import { useState } from 'react'
import { Check, Crosshair, Map as MapIcon, MapPin, Minus, Plus, Tags } from 'lucide-react'
import district from './assets/district.svg'
import { conditions, roads } from './sampleRoads'
import type { Road } from './sampleRoads'

const places = [
  { x: 184, y: 63, label: 'STATION QUARTER' },
  { x: 476, y: 78, label: 'CIVIC CENTRE' },
  { x: 308, y: 181, label: 'CENTRAL MARKET' },
  { x: 102, y: 278, label: 'WEST PARK' },
  { x: 422, y: 329, label: 'RICHMOND' },
  { x: 596, y: 383, label: 'LAKESIDE' },
]

function RoadMarker({ road, selected, onSelect, labels }: {
  road: Road; selected: boolean; onSelect: (road: Road) => void; labels: boolean
}) {
  const [x, y] = road.point
  const color = conditions[road.status].color
  return <g className={'road-marker' + (selected ? ' is-selected' : '')}
    role="button" tabIndex={0} aria-label={'Select ' + road.name + ', ' + conditions[road.status].label}
    aria-pressed={selected} transform={`translate(${x} ${y})`}
    onClick={() => onSelect(road)} onKeyDown={e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(road) }
    }}>
    <title>{road.name} · {road.id}</title>
    <circle r="24" fill="transparent"/>
    <circle className="marker-halo" r="19" fill={color} fillOpacity=".13" stroke={color} strokeOpacity=".4"/>
    <circle r="11" fill={color} stroke="#0f1a25" strokeWidth="2"/>
    {road.status === 'healthy' ? <Check x="-6" y="-6" width="12" height="12" stroke="#102d26" strokeWidth="3"/>
      : <path d="M0 -4v5m0 3v.2" stroke="#271d20" strokeWidth="2.4" strokeLinecap="round"/>}
    {(labels || selected) && <g transform="translate(0 -24)">
      <rect x={selected ? -55 : -32} y="-20" width={selected ? 110 : 64} height="21" rx="4" fill="#111c28" stroke={selected ? color : '#536373'}/>
      <text textAnchor="middle" y="-5" fill={selected ? '#f1f5fa' : '#bcc8d4'} fontSize="12" fontWeight="600">{selected ? road.name : road.id}</text>
    </g>}
  </g>
}

export function CityMap({ selected, onSelect }: { selected: Road; onSelect: (r: Road) => void }) {
  const [zoom, setZoom] = useState(1)
  const [labels, setLabels] = useState(true)
  const [x, y] = selected.point
  const factor = 1 + (zoom - 1) * .35
  const offsetX = Math.max(800 * (1 - factor), Math.min(0, 400 - x * factor))
  const offsetY = Math.max(420 * (1 - factor), Math.min(0, 210 - y * factor))
  return <section className="panel map-panel">
    <header className="panel-heading"><MapIcon size={18}/><h2>Road network map</h2><span className="map-demo">Illustrative</span>
      <button className="map-labels" aria-pressed={labels} onClick={() => setLabels(!labels)}><Tags size={14}/>Labels</button>
    </header>
    <div className="map-stage">
      <svg className="map-art" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Fictional Bengaluru road network. Select a highlighted road.">
        <g className="map-camera" style={{ transform: `translate(${offsetX}px, ${offsetY}px) scale(${factor})` }}>
          <image href={district} width="800" height="420" aria-hidden="true"/>
          {labels && <g className="place-labels" aria-hidden="true">{places.map(p => <text key={p.label} x={p.x} y={p.y} textAnchor="middle">{p.label}</text>)}
            <text className="water-label" transform="translate(703 218) rotate(53)">LAKE INLET</text>
          </g>}
          {roads.map(r => <g key={r.id} stroke={conditions[r.status].color} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={r.segment} strokeWidth="14" opacity=".14"/><path d={r.segment} strokeWidth="7" opacity=".34"/><path d={r.segment} strokeWidth="3.8"/>
            <path d={r.segment} stroke="white" strokeWidth="1" opacity=".35"/>
          </g>)}
          {roads.map(r => <RoadMarker key={r.id} road={r} selected={r.id === selected.id} onSelect={onSelect} labels={labels}/>)}
        </g>
      </svg>
      <span className="map-location"><MapPin size={13}/> Bengaluru Central</span>
      <div className="compass" aria-label="North"><span>N</span><svg viewBox="0 0 20 24" width="14" height="17" aria-hidden="true"><path d="m10 1 7 19-7-5-7 5z" fill="#9daebb"/><path d="m10 1 7 19-7-5z" fill="#58697a"/></svg></div>
      <div className="map-controls">
        <button aria-label="Zoom in on selected road" title="Zoom in" disabled={zoom === 3} onClick={() => setZoom(zoom + 1)}><Plus size={16}/></button>
        <button aria-label="Zoom out" title="Zoom out" disabled={zoom === 1} onClick={() => setZoom(zoom - 1)}><Minus size={16}/></button>
        <button aria-label="Reset map view" title="Reset map view" onClick={() => setZoom(1)}><Crosshair size={15}/></button>
      </div>
    </div>
    <footer className="map-legend"><div>
      <span className="healthy"><i/>Healthy</span><span className="review"><i/>Review</span><span className="defect"><i/>Defect</span>
    </div><small>Illustrative map</small></footer>
  </section>
}
