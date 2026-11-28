import { Building2, CalendarDays, Clock3, GitBranch, MapPin, TriangleAlert } from 'lucide-react'
import { displayWindow, getSegment } from './fixtures'
import type { RepairRequest } from './fixtures'
import { RequestStatus } from './RequestStatus'

export function RequestDetails({ item }: { item: RepairRequest }) {
  const road = getSegment(item.roadId)
  return <div className="pr-detail-content" key={item.id}>
    <header className="pr-panel-head"><GitBranch size={17}/><h2>Request details</h2><span className="pr-detail-id">PR #{item.id}</span></header>
    <div className="pr-detail-body">
      <RequestStatus status={item.status}/>
      <h3>{item.title}</h3>
      <p className="pr-description">{item.description}</p>
      <dl className="pr-properties">
        <div><dt><MapPin/>Segment</dt><dd>{road.name} <small>{road.id}</small></dd></div>
        <div><dt><Building2/>Agency</dt><dd>{item.agency}</dd></div>
        <div><dt><CalendarDays/>Work window</dt><dd>{displayWindow(item.start, item.end)}</dd></div>
      </dl>
      {item.conflictNote && <section className="pr-conflict">
        <div className="pr-conflict-label"><TriangleAlert size={13}/>Static example</div>
        <h4>Roadwork merge conflict</h4><p>{item.conflictNote}</p>
      </section>}
      <section className="pr-history">
        <h4><Clock3 size={14}/>Activity timeline</h4>
        <ol>{item.activity.map(event => <li key={event.text}>
          {event.date.includes('T') ? <time dateTime={event.date}>{new Date(event.date).toLocaleString()}</time> : <span>{event.date}</span>}
          <p>{event.text}</p></li>)}</ol>
      </section>
    </div>
  </div>
}
