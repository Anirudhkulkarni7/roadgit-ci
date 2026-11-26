import { useRef, useState } from 'react'
import { MapPin, Plus } from 'lucide-react'
import { requests, statuses } from './fixtures'
import type { Status, RepairRequest, Segment } from './fixtures'
import { RequestQueue } from './RequestQueue'
import { RequestDetails } from './RequestDetails'
import { RequestForm } from './RequestForm'
import { StatusIcon } from './RequestStatus'
import './repair-requests.css'

export function RepairRequests({ initialRoad }: { initialRoad?: Segment }) {
  const [selected, setSelected] = useState(() =>
    initialRoad ? requests.find(item => item.roadId === initialRoad.id) : requests[0]
  )
  const [filter, setFilter] = useState<Status | null>(null)
  const [creating, setCreating] = useState(false)
  const details = useRef<HTMLElement>(null)
  const items = requests.filter(item => !filter || item.status === filter)

  function toggleFilter(status: Status) {
    const next = filter === status ? null : status
    setFilter(next)
    if (next && selected?.status !== next) {
      const first = requests.find(item => item.status === next)
      if (first) setSelected(first)
    }
  }

  function inspect(item: RepairRequest) {
    setSelected(item)
    if (window.matchMedia('(max-width: 1050px)').matches) {
      details.current?.focus({ preventScroll: true })
      details.current?.scrollIntoView({ block: 'start' })
    }
  }

  return <div className="pr-screen">
    <header className="pr-hero">
      <div className="pr-hero-copy">
        <div className="pr-context"><MapPin size={13}/>Bengaluru Central<span> / </span>Static preview data</div>
        <h1>Repair Pull Requests</h1>
        <p>Review roadwork proposals, agency plans, and repair windows.</p>
        <button className="pr-primary" onClick={() => setCreating(true)}><Plus size={16}/>Create Repair PR</button>
      </div>
    </header>
    <div className="pr-filters" role="group" aria-label="Filter repair requests by status">
      {statuses.map(status => <button key={status} className="pr-filter" data-status={status} aria-pressed={filter === status}
        aria-label={'Filter by ' + status} onClick={() => toggleFilter(status)}>
        <span className="pr-filter-icon"><StatusIcon status={status} size={19}/></span>
        <span>{status}</span><strong>{requests.filter(item => item.status === status).length}</strong>
      </button>)}
    </div>
    <div className="pr-columns">
      <RequestQueue items={items} selected={selected} filter={filter} onSelect={inspect} onClear={() => setFilter(null)}/>
      <aside ref={details} id="pr-details" tabIndex={-1} className="panel pr-details" aria-label={selected ? 'Details of repair PR ' + selected.id : 'Request details'}>
        {selected ? <RequestDetails item={selected}/> : <div className="pr-detail-body">
          <h2>No repair requests{initialRoad && ' for ' + initialRoad.name}</h2>
          <p className="pr-description">This static preview includes no repair PRs{initialRoad && ' for ' + initialRoad.id}.</p>
        </div>}
      </aside>
    </div>
    {creating && <RequestForm onDismiss={() => setCreating(false)}/>}
  </div>
}
