import { useId } from 'react'
import { Activity } from 'lucide-react'
import { useRoadEvidence } from './useRoadEvidence'
import type { Assessment, RoadEvidence, SourceOffset } from './api'
import './road-evidence.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
})
const readable = (value: string) => value.replaceAll('_', ' ')

function PhaseReading({ label, event }: { label: string; event: Assessment | null }) {
  return <div className="evidence-cell">
    <h3>{label} assessment</h3>
    {event ? <>
      <p className="evidence-status-text">{readable(event.assessment_status)}</p>
      <div className="evidence-value" aria-label="Mean vibration">
        {event.metrics.mean_vibration_rms_g} <small>g RMS mean</small>
      </div>
      <p className="evidence-caption">{event.metrics.sample_count} samples · {event.metrics.simulated_vehicle_count} simulated vehicles</p>
    </> : <p className="evidence-caption">No {label.toLowerCase()} assessment received.</p>}
  </div>
}

function Offset({ source }: { source: SourceOffset }) {
  return <span>{source.topic} · partition {source.partition} · offset {source.offset}</span>
}

function Provenance({ road }: { road: RoadEvidence }) {
  const events = [road.before, road.after, road.verification].filter(event => event !== null)
  return <details className="evidence-sources">
    <summary>Event sources and timestamps</summary>
    <dl>{events.map(event => {
      const assessment = event.event_type === 'road_assessment'
      const id = assessment ? event.assessment_id : event.verification_id
      return <div key={id}>
        <dt>{id}</dt>
        <dd>{event.evidence_source} · {event.evidence_quality}</dd>
        <dd>Processed <time dateTime={event.processed_at} title={event.processed_at}>{dateFormat.format(new Date(event.processed_at))} UTC</time></dd>
        {assessment ? <dd><Offset source={event.source}/></dd> : <>
          <dd>Before input · <Offset source={event.input_sources.before}/></dd>
          <dd>After input · <Offset source={event.input_sources.after}/></dd>
          <dd>Physical repair verified · {String(event.physical_repair_verified)}</dd>
        </>}
      </div>
    })}</dl>
  </details>
}

export function CondenseRoadEvidence({ roadId, title = 'Condense Road Evidence' }: { roadId: string; title?: string }) {
  const response = useRoadEvidence(roadId)
  const headingId = useId()
  const kafka = response.status === 'loading' ? undefined : response.kafka
  const road = response.status === 'ready' ? response.road : null
  const hasEvents = road && (road.before || road.after || road.verification)
  const verification = road?.verification
  const connection = kafka ? (kafka.connected ? 'Kafka connected' : 'Kafka disconnected') :
    response.status === 'loading' ? 'Checking Kafka' : 'Kafka status unknown'

  return <section className="panel road-evidence" aria-labelledby={headingId}>
    <header className="evidence-heading">
      <div><Activity size={18} aria-hidden="true"/><h2 id={headingId}>{title}</h2><span className="evidence-road">{roadId}</span></div>
      <span className="feed-status" data-tone={kafka ? (kafka.connected ? 'live' : 'warning') : 'pending'} role="status">
        <i aria-hidden="true"/>{connection}
      </span>
    </header>
    {kafka && !kafka.connected && <p className="evidence-notice">
      Consumer state · {readable(kafka.state)}{kafka.error && ' · ' + readable(kafka.error)}.
      {hasEvents && ' Showing stored Condense events.'}
    </p>}
    {road && hasEvents ? <>
      <div className="evidence-grid">
        <PhaseReading label="Before" event={road.before}/>
        <PhaseReading label="After" event={road.after}/>
        <div className="evidence-cell evidence-verdict">
          <h3>CI verification</h3>
          {verification ? <>
            <p className="evidence-result" data-verdict={verification.verification_result}>{readable(verification.verification_result)}</p>
            {verification.reduction_percent !== null ? <>
              <div className="evidence-value">{verification.reduction_percent}<small>%</small></div>
              <p className="evidence-caption">Vibration reduction</p>
            </> : <p className="evidence-caption">Reduction unavailable</p>}
          </> : <p className="evidence-caption">No verification received.</p>}
        </div>
      </div>
      <Provenance road={road}/>
    </> : <p className="evidence-empty" role="status">
      {response.status === 'loading' ? 'Loading road evidence…' : response.status === 'unavailable' ?
        'Road evidence is unavailable. Retrying automatically.' : 'No Condense evidence stored for this road.'}
    </p>}
    <footer>Synthetic sensor evidence processed by Condense. This does not verify a physical road repair.</footer>
  </section>
}
