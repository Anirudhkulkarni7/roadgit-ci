import { memo, type ReactNode } from 'react'
import { Activity, Cable, Clock3, Truck } from 'lucide-react'
import { feedStatus, staleAfterMs, useVehicleTelemetry } from './useVehicleTelemetry'
import type { VehicleObservation } from './api'
import './telemetry.css'

const utc = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

function EventTime({ value }: { value: string }) {
  return <time dateTime={value} title={value}>{utc.format(new Date(value))}</time>
}

const FleetRow = memo(function FleetRow({ vehicle, stale }: { vehicle: VehicleObservation; stale: boolean }) {
  return <tr>
    <th scope="row"><span className="fleet-id"><Truck size={15} aria-hidden="true"/>{vehicle.asset_id}</span></th>
    <td data-label="Speed">{vehicle.speed_kmh.toLocaleString(undefined, { maximumFractionDigits: 1 })} km/h</td>
    <td data-label="GPS · lat, lon">{vehicle.location.latitude.toFixed(5)}, {vehicle.location.longitude.toFixed(5)}</td>
    <td data-label="Observed · UTC"><EventTime value={vehicle.observed_at}/>
      {stale && <small className="stale-reading">Stale</small>}</td>
    <td data-label="Road surface">Not assessed</td>
    <td data-label="Evidence"><span className="fleet-evidence">GPS &amp; speed only</span></td>
  </tr>
})

export function LiveVehicleTelemetry({ showVehicles, children }: { showVehicles: boolean; children: ReactNode }) {
  const feed = useVehicleTelemetry()
  const { summary, vehicles, now } = feed
  const status = feedStatus(feed)
  const unavailable = !['Live', 'Awaiting observations', 'Connecting'].includes(status)
  const kafkaDetail = status === 'Kafka disconnected' && summary?.kafka
  const kafka = feed.summaryState === 'ok' ? summary?.kafka : undefined
  return <><section className="panel telemetry" aria-label="Simulated fleet telemetry">
    <dl className="fleet-metrics">
      <div><dt><Truck/>Simulated vehicles</dt><dd>{summary?.active_vehicle_count ?? '—'}
        {!showVehicles && status === 'Live' && <small className="metric-stream">Live SSE</small>}</dd></div>
      <div><dt><Activity/>Session observations</dt><dd key={summary?.total_processed} className="metric-update">{summary?.total_processed.toLocaleString() ?? '—'}</dd></div>
      <div><dt><Cable/>Vehicle Kafka consumer</dt><dd className="kafka-reading" data-connected={kafka?.connected}>{kafka ? kafka.connected ? 'Connected' : 'Disconnected' : 'Unknown'}</dd></div>
      <div><dt><Clock3/>Latest event · UTC</dt><dd>{summary?.latest_event_time ? <EventTime value={summary.latest_event_time}/> : '—'}</dd></div>
    </dl>
    {(showVehicles || status !== 'Live') && <header className="telemetry-heading">
      <div><h2>Live Vehicle Telemetry</h2><p>Simulated GPS and speed · telemetry only</p></div>
      <span className="feed-status" data-tone={unavailable ? 'warning' : status === 'Live' ? 'live' : 'pending'} role="status">
        <i aria-hidden="true"/>{status}
      </span>
    </header>}
    {unavailable && <p className="feed-notice">
      {kafkaDetail && <>Consumer state: {kafkaDetail.state.replaceAll('_', ' ')}. {kafkaDetail.error && kafkaDetail.error.replaceAll('_', ' ') + '. '}</>}
      {status === 'Stale telemetry' ? 'The latest vehicle observation is at least one minute old.' :
        status === 'Polling vehicle snapshots' ? 'Refreshing vehicle readings while the live stream reconnects.' :
        vehicles.length || summary ? 'Showing last available readings while the feed recovers.' : 'Waiting for the telemetry service. Retrying automatically.'}
    </p>}
    </section>
    {children}
    {showVehicles && (vehicles.length > 0 ? <div className="panel fleet-table-wrap view-pane" role="region" tabIndex={0} aria-label="Fleet telemetry readings">
      <table className="fleet-table" aria-label="Latest simulated telemetry by vehicle">
        <thead><tr><th scope="col">Vehicle</th><th scope="col">Speed</th><th scope="col">GPS · lat, lon</th>
          <th scope="col">Observed · UTC</th><th scope="col">Road surface</th><th scope="col">Evidence</th></tr></thead>
        <tbody>{vehicles.map(v => <FleetRow key={v.asset_id} vehicle={v} stale={now - Date.parse(v.observed_at) >= staleAfterMs}/>)}</tbody>
      </table>
    </div> : <p className="empty">{status === 'Connecting' ? 'Loading vehicle observations…' :
      status === 'Awaiting observations' ? 'Waiting for the first simulated vehicle observation.' : 'No vehicle observations available.'}</p>)}
  </>
}
