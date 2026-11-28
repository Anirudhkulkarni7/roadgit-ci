import { useEffect, useState, type RefObject } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { EvidencePipeline } from '../road-evidence/EvidencePipeline'
import type { Verification } from '../road-evidence/api'
import { createCompletionObserver } from './verificationCompletion'
import { VerificationResultDialog } from './VerificationResultDialog'
import { fetchVerification, retryVerification } from './api'
import type { SyntheticProfile, VerificationResponse, VerificationStatus } from './api'

const profiles: Record<SyntheticProfile, string> = {
  improved: 'Improved surface',
  unimproved: 'Unimproved surface',
  low_baseline: 'Low baseline',
}

const labels: Record<VerificationStatus, string> = {
  not_started: 'No linked verification',
  unsupported: 'Not supported for this road',
  queued: 'Queued',
  publishing: 'Publishing synthetic samples',
  running: 'Awaiting Condense result',
  awaiting_retry: 'No result yet — retry available',
  publish_failed: 'Kafka publication failed',
  unavailable: 'Evidence unavailable',
  passed: 'Passed',
  failed: 'Failed',
  insufficient_evidence: 'Insufficient evidence',
}

export function CompleteWithVerification({ busy, onComplete }: {
  busy: boolean
  onComplete: (profile: SyntheticProfile) => void
}) {
  const [profile, setProfile] = useState<SyntheticProfile>('improved')
  return <div className="pr-ci-controls">
    <label>Synthetic verification scenario
      <select value={profile} disabled={busy} onChange={e => setProfile(e.target.value as SyntheticProfile)}>
        {Object.entries(profiles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    <p className="pr-description">Completion publishes simulated before and after readings. Condense calculates the verdict; no physical road repair is verified.</p>
    <button className="pr-primary" disabled={busy} onClick={() => onComplete(profile)}>Mark demo work completed &amp; run CI</button>
  </div>
}

export function PrVerification({ id, justStartedRun }: { id: number; justStartedRun?: RefObject<string | null> }) {
  const [data, setData] = useState<VerificationResponse | null>(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [retryError, setRetryError] = useState('')
  const [revision, setRevision] = useState(0)
  const [observeCompletion] = useState(createCompletionObserver)
  const [completion, setCompletion] = useState<{ runId: string; verdict: Verification } | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    async function poll() {
      try {
        const next = await fetchVerification(id, controller.signal)
        if (!controller.signal.aborted) {
          const completed = observeCompletion(id, next, justStartedRun?.current)
          if (completed) setCompletion(completed)
          if (justStartedRun && next.run?.runId === justStartedRun.current && next.status !== 'unavailable') justStartedRun.current = null
          setData(next)
          setError(false)
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(true)
          setData(null)
        }
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 2500)
      }
    }
    void poll()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [id, revision, justStartedRun, observeCompletion])

  async function retry() {
    setBusy(true)
    setRetryError('')
    try {
      await retryVerification(id)
      setRevision(value => value + 1)
    } catch (failure) {
      setRetryError(failure instanceof Error ? failure.message : 'Retry failed.')
    } finally { setBusy(false) }
  }

  const run = data?.run
  const result = data?.evidence
  const verdict = result?.verification
  const status = data?.status
  const before = verdict?.before ?? result?.before?.metrics
  const after = verdict?.after ?? result?.after?.metrics
  const scale = Math.max(before?.mean_vibration_rms_g ?? 0, after?.mean_vibration_rms_g ?? 0)
  const retryable = status === 'queued' || status === 'publish_failed' || status === 'awaiting_retry'
  return <section className="pr-ci-result" aria-label={'Synthetic CI for repair PR ' + id}>
    <header><Activity size={17} aria-hidden="true"/><h3>PR-linked Road CI</h3><span>PR #{id}</span></header>
    <p className="pr-ci-status" data-status={status} role="status">
      {error ? 'Verification service unavailable — retrying' : status ? labels[status] : 'Loading verification…'}
    </p>
    {status === 'unsupported' && <p className="pr-description">Only RD-012 supports synthetic PR-linked verification.</p>}
    {status === 'not_started' && <p className="pr-description">No run is associated with this PR. Independent evidence is not its CI result.</p>}
    {run && <>
      <p className="pr-ci-id">Run ID: {run.runId}</p>
      <p className="pr-description">Scenario: {profiles[run.profile]} · {new Date(run.startedAt).toLocaleString()}</p>
      {status !== 'unavailable' && <EvidencePipeline evidence={result}/>}
    </>}
    {data?.kafka && !data.kafka.connected && <p className="pr-description">Assessment consumer disconnected. Stored results, if present, are shown.</p>}
    {result && <div className="pr-ci-metrics">
      {[{ name: 'Before mean', metrics: before }, { name: 'After mean', metrics: after }].map(({ name, metrics }) =>
        <div key={name}><span>{name}</span><strong>{metrics?.mean_vibration_rms_g ?? '—'} <small>g RMS</small></strong>
          {metrics && <span className="mean-track" aria-hidden="true"><i style={{ transform: 'scaleX(' + (scale ? metrics.mean_vibration_rms_g / scale : 0) + ')' }}/></span>}
        </div>)}
      <div><span>Reduction</span><strong>{verdict?.reduction_percent != null ? verdict.reduction_percent + '%' : '—'}</strong></div>
    </div>}
    {verdict && <details className="pr-history">
      <summary>Condense event provenance</summary>
      <p className="pr-ci-id">{verdict.verification_id}</p>
      <p className="pr-description">Processed: {verdict.processed_at}</p>
      <p className="pr-description">Before: {verdict.input_sources.before.topic} / partition {verdict.input_sources.before.partition} / offset {verdict.input_sources.before.offset}</p>
      <p className="pr-description">After: {verdict.input_sources.after.topic} / partition {verdict.input_sources.after.partition} / offset {verdict.input_sources.after.offset}</p>
      <p className="pr-description">Physical repair verified: {String(verdict.physical_repair_verified)}</p>
    </details>}
    {retryable && <button className="pr-secondary" disabled={busy} onClick={() => void retry()}><RefreshCw size={14}/> {busy ? 'Retrying…' : 'Retry same synthetic run'}</button>}
    {retryError && <p className="pr-feedback" role="alert">{retryError}</p>}
    <p className="pr-description">Synthetic measurements only. A Kafka acknowledgement is not a passing CI result.</p>
    {completion && <VerificationResultDialog id={id} {...completion} onClose={() => setCompletion(null)}/>}
  </section>
}
