import { useState } from 'react'
import { ChevronRight, List, Route, Search } from 'lucide-react'
import { roads } from './sampleRoads'
import type { Road } from './sampleRoads'
import { ConditionBadge } from './ConditionBadge'

export function RoadDirectory({ selected, onSelect }: { selected: Road; onSelect: (r: Road) => void }) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const matches = roads.filter(r => [r.name, r.id, r.area].some(field => field.toLowerCase().includes(query)))

  return <section className="panel directory">
    <header className="panel-heading"><List size={18}/><h2>Road directory</h2><span className="count">{roads.length}</span>
      <label className="search"><Search size={14}/><input aria-label="Search roads by name, ID, or ward" type="search" placeholder="Search roads..." value={search} onChange={e => setSearch(e.target.value)}/></label>
    </header>
    <table>
      <thead><tr><th>Road name</th><th>Segment ID</th><th className="ward-col">Zone</th><th>Condition</th><th className="obs-col">Observations</th><th aria-label="Select road"/></tr></thead>
      <tbody>{matches.map(road => <tr key={road.id} className={selected.id === road.id ? 'selected-row' : undefined} onClick={() => onSelect(road)}>
        <td><button type="button" aria-pressed={selected.id === road.id} onClick={e => { e.stopPropagation(); onSelect(road) }}><Route size={15}/>{road.name}</button></td>
        <td className="mono id-col">{road.id}</td><td className="ward-col">{road.area}</td>
        <td><ConditionBadge status={road.status}/></td><td className="mono obs-col">{road.observations}</td><td><ChevronRight size={14}/></td>
      </tr>)}</tbody>
    </table>
    {matches.length === 0 && <p className="empty" role="status">No matching roads in this preview.</p>}
  </section>
}
