import { ArrowDown, Building2, CalendarDays, GitPullRequest, Route, X } from 'lucide-react'
import { displayWindow, getSegment } from './fixtures'
import type { RepairRequest, Status } from './fixtures'
import { RequestStatus, StatusIcon } from './RequestStatus'

interface QueueProps {
  items: RepairRequest[]
  selected: RepairRequest | undefined
  filter: Status | null
  onSelect: (request: RepairRequest) => void
  onClear: () => void
}

export function RequestQueue({ items, selected, filter, onSelect, onClear }: QueueProps) {
  return <section className="panel pr-queue" aria-labelledby="pr-queue-heading">
    <header className="pr-panel-head">
      <GitPullRequest size={17}/><h2 id="pr-queue-heading">Review queue</h2>
      <span className="pr-count">{items.length}</span>
      {filter
        ? <button className="pr-clear" onClick={onClear} aria-label="Clear status filter">{filter}<X size={12}/></button>
        : <span className="pr-sort"><ArrowDown size={12}/>Newest first</span>}
    </header>
    <ul className="pr-list">
      {items.map(item => {
        const segment = getSegment(item.roadId)
        return <li key={item.id}>
          <button className="pr-row" data-status={item.status} aria-pressed={item.id === selected?.id}
            aria-controls="pr-details" onClick={() => onSelect(item)}>
            <span className="pr-row-icon"><StatusIcon status={item.status} size={18}/></span>
            <span className="pr-row-body">
              <span className="pr-row-heading"><strong>{item.title}</strong><RequestStatus status={item.status}/></span>
              <span className="pr-segment"><span className="pr-number">#{item.id}</span><i/><Route size={13}/>{segment.id} · {segment.name}</span>
              <span className="pr-row-meta"><span><Building2/>{item.agency}</span><span><CalendarDays/>{displayWindow(item.start, item.end)}</span></span>
            </span>
          </button>
        </li>
      })}
    </ul>
  </section>
}
