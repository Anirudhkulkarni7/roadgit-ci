import { useState } from 'react'
import { ArrowUpRight, Check, Crosshair, Layers3, Minus, Plus, Tags } from 'lucide-react'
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

function RoadMarker({ road, selected, onSelect, labels, evidenceKey }: {
  road: Road; selected: boolean; onSelect: (road: Road) => void; labels: boolean; evidenceKey?: string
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
    {evidenceKey && <g key={evidenceKey} fill="none" stroke={color} aria-label="Stored synthetic evidence">
      <circle r="26" opacity=".28" strokeWidth=".8"/><circle r="39" opacity=".18" strokeDasharray="18 5 1 5"/>
      <circle r="33" className="evidence-radar"/>
    </g>}
    <circle className="marker-halo" r="16" fill={color} fillOpacity=".09" stroke={color} strokeOpacity=".55"/>
    <circle r="8" fill="#101416" stroke={color} strokeWidth="2"/>
    {road.status === 'healthy' ? <Check x="-5" y="-5" width="10" height="10" stroke={color} strokeWidth="3"/>
      : <path d="M0 -3v3m0 2.8v.2" stroke={color} strokeWidth="2" strokeLinecap="round"/>}
    {(labels || selected) && <g className="marker-label" pointerEvents="none">
      <path d="M8 -8l14 -14h10" fill="none" stroke={color} strokeOpacity=".7" strokeWidth=".8"/>
      <rect x="30" y="-34" width={selected ? 99 : 55} height="21" rx="3" fill="#0b1011" stroke={selected ? color : '#3c4646'} strokeWidth=".8"/>
      <text x="38" y="-20" fill={selected ? '#f1f5fa' : '#becac9'} fontSize="11" fontWeight="600">{selected ? road.name : road.id}</text>
    </g>}
  </g>
}

export function CityMap({ selected, onSelect, onDetails, evidenceKey }: {
  selected: Road; onSelect: (r: Road) => void; onDetails: () => void; evidenceKey: string
}) {
  const [zoom, setZoom] = useState(1)
  const [labels, setLabels] = useState(true)
  const [x, y] = selected.point
  const factor = 1 + (zoom - 1) * .35
  const offsetX = Math.max(800 * (1 - factor), Math.min(0, 400 - x * factor))
  const offsetY = Math.max(420 * (1 - factor), Math.min(0, 210 - y * factor))
  return <section className="panel map-panel">
    <header className="panel-heading"><Layers3 size={16}/><h2>Road network map</h2><span className="map-demo">Illustrative</span>
      <button className="map-labels" aria-pressed={labels} onClick={() => setLabels(!labels)}><Tags size={14}/>Labels</button>
    </header>
    <div className="map-stage">
      <svg className="map-art" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Fictional Bengaluru road network. Select a highlighted road.">
        <defs><filter id="road-light" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
          <radialGradient id="selection-light"><stop stopColor={conditions[selected.status].color} stopOpacity=".12"/>
            <stop offset="1" stopColor={conditions[selected.status].color} stopOpacity="0"/></radialGradient></defs>
        <g className="map-camera" style={{ transform: `translate(${offsetX}px, ${offsetY}px) scale(${factor})` }}>
          <image href={district} width="800" height="420" aria-hidden="true"/>
          <circle cx={x} cy={y} r="112" fill="url(#selection-light)" aria-hidden="true"/>
          {labels && <g className="place-labels" aria-hidden="true">{places.map(p => <text key={p.label} x={p.x} y={p.y} textAnchor="middle">{p.label}</text>)}
            <text className="water-label" transform="translate(703 218) rotate(53)">LAKE INLET</text>
          </g>}
          {roads.map(r => <g key={r.id} className="route-light" data-selected={r.id === selected.id} stroke={conditions[r.status].color} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {r.id === selected.id && <path d={r.segment} strokeWidth="7" opacity=".58" filter="url(#road-light)"/>}
            <path d={r.segment} strokeWidth="6" opacity=".12"/><path d={r.segment} strokeWidth="2.4"/>
            {r.id === selected.id && <path className="selected-trace" d={r.segment} pathLength="1" strokeWidth=".95" stroke="#fff0ea"/>}
          </g>)}
          {roads.map(r => <RoadMarker key={r.id} road={r} selected={r.id === selected.id} onSelect={onSelect} labels={labels}
            evidenceKey={r.id === selected.id ? evidenceKey : undefined}/>)}
        </g>
      </svg>
      <div className="compass" aria-label="North"><span>N</span><svg viewBox="0 0 20 24" width="14" height="17" aria-hidden="true"><path d="m10 1 7 19-7-5-7 5z" fill="#9daebb"/><path d="m10 1 7 19-7-5z" fill="#58697a"/></svg></div>
      <div className="map-controls">
        <button aria-label="Zoom in on selected road" title="Zoom in" disabled={zoom === 3} onClick={() => setZoom(zoom + 1)}><Plus size={16}/></button>
        <button aria-label="Zoom out" title="Zoom out" disabled={zoom === 1} onClick={() => setZoom(zoom - 1)}><Minus size={16}/></button>
        <button aria-label="Reset map view" title="Reset map view" onClick={() => setZoom(1)}><Crosshair size={15}/></button>
      </div>
    </div>
    <button className="map-selection" onClick={onDetails} aria-haspopup="dialog">
      <span>{selected.id} · {selected.area}</span><strong>{selected.name}</strong>
      <svg className="selection-profile" viewBox="0 0 200 50" aria-label="Illustrative surface profile" role="img">
        <polyline points={selected.profile} fill="none" stroke={conditions[selected.status].color} strokeWidth="2"/>
      </svg>
      <small>Road details <ArrowUpRight size={13}/></small>
    </button>
    <footer className="map-legend"><div>
      <span className="healthy"><i/>Healthy</span><span className="review"><i/>Review</span><span className="defect"><i/>Defect</span>
    </div><small>Illustrative map</small></footer>
  </section>
}
