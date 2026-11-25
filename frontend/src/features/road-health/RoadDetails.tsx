import { Activity, ArrowUpRight, Crosshair, GitPullRequest, MapPin } from 'lucide-react'
import { ConditionBadge } from './ConditionBadge'
import type { Road } from './sampleRoads'

export function RoadDetails({ road, onOpenRepairs }: { road: Road; onOpenRepairs: () => void }) {
  return <aside className="panel inspector" aria-label="Road details">
    <header className="panel-heading"><Crosshair size={17}/><h2>Road details</h2></header>
    <div className={'inspector-body ' + road.status} key={road.id} aria-live="polite">
      <div className="inspector-id">{road.id}</div>
      <h3>{road.name}</h3>
      <div className="ward"><MapPin size={13}/>{road.area}<span>·</span>Bengaluru</div>
      <ConditionBadge status={road.status}/>
      <section className="profile">
        <div className="profile-head"><span><Activity size={13}/> Surface profile</span><small>Sample</small></div>
        <svg viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={'0,50 ' + road.profile + ' 200,50'} fill="currentColor" opacity=".07"/>
          <polyline points={road.profile} stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" fill="none"/>
        </svg>
      </section>
      <dl className="observation"><dt>Observations</dt><dd>{road.observations} <small>samples</small></dd></dl>
      <div className="road-note"><h4>Road notes</h4><p>{road.description}</p></div>
    </div>
    <button type="button" className="repairs-link" onClick={onOpenRepairs}><GitPullRequest size={14}/>Preview repair PRs<ArrowUpRight size={14}/></button>
  </aside>
}
