import { useEffect, useRef, useState } from 'react'
import { MapPin, Plus } from 'lucide-react'
import { requests, statuses } from './fixtures'
import type { Status, RepairRequest, Segment } from './fixtures'
import { RequestQueue } from './RequestQueue'
import { RequestDetails } from './RequestDetails'
import { RequestForm } from './RequestForm'
import { StatusIcon } from './RequestStatus'
import { advanceRepair, listRepairs } from './api'
import type { SyntheticProfile } from './api'
import { CompleteWithVerification, PrVerification } from './PrVerification'
import './repair-requests.css'

export function RepairRequests({ initialRoad, requestId, onSelectSaved, onOpenChecks, creating, onCreate, onDismiss }: {
  initialRoad?: Segment; requestId?: number; onSelectSaved: (id: number) => void; onOpenChecks: (selection: string | number) => void
  creating: boolean; onCreate: () => void; onDismiss: () => void
}) {
  const [sample, setSample] = useState(() =>
    initialRoad ? requests.find(item => item.roadId === initialRoad.id) : requests[0]
  )
  const [filter, setFilter] = useState<Status | null>(null)
  const [illustrative, showIllustrative] = useState(false)
  const [saved, setSaved] = useState<RepairRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const details = useRef<HTMLElement>(null)
  const justStartedRun = useRef<string | null>(null)
  const queue = illustrative ? requests : saved
  const items = queue.filter(item => !filter || item.status === filter)
  const selectedSaved = requestId !== undefined ? items.find(item => item.id === requestId) :
    items.find(item => item.roadId === initialRoad?.id) ?? items[0]
  const selected = illustrative ? items.find(item => item.id === sample?.id) ?? items[0] : selectedSaved

  useEffect(() => {
    const controller = new AbortController()
    listRepairs(controller.signal).then(items => {
      if (!controller.signal.aborted) { setSaved(items); setLoadError(false) }
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError(true)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [revision])

  function reload() { setLoading(true); setRevision(n => n + 1) }

  function created(item: RepairRequest) {
    setSaved(rows => [item, ...rows])
    showIllustrative(false)
    setFilter(null)
    setActionError('')
    onSelectSaved(item.id)
  }

  async function advance(action: 'approve' | 'complete', profile?: SyntheticProfile) {
    if (!selectedSaved || busy || illustrative) return
    onSelectSaved(selectedSaved.id)
    setBusy(true)
    setActionError('')
    try {
      const next = await advanceRepair(selectedSaved.id, action, profile)
      if (action === 'complete') justStartedRun.current = next.verificationRun?.runId ?? null
      setSaved(rows => rows.map(item => item.id === next.id ? next : item))
      setFilter(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update the demo PR.')
      reload()
    } finally { setBusy(false) }
  }

  function toggleFilter(status: Status) {
    const next = filter === status ? null : status
    setFilter(next)
    if (next && selected?.status !== next) {
      const first = queue.find(item => item.status === next)
      if (first) { if (illustrative) setSample(first); else onSelectSaved(first.id) }
    }
  }

  function inspect(item: RepairRequest) {
    if (item.id !== selected?.id) justStartedRun.current = null
    setActionError('')
    if (illustrative) setSample(item)
    else onSelectSaved(item.id)
    if (window.matchMedia('(max-width: 1050px)').matches) {
      details.current?.focus({ preventScroll: true })
      details.current?.scrollIntoView({ block: 'start' })
    }
  }

  return <div className="pr-screen">
    <header className="pr-hero">
      <div className="pr-hero-copy">
        <div className="pr-context"><MapPin size={13}/>Bengaluru Central<span> / </span>Demo repair workflow</div>
        <h1 className="page-title">Repair Pull Requests</h1>
        <p>Review roadwork proposals, agency plans, and repair windows.</p>
      </div>
      <button className="pr-primary" disabled={loading || loadError || busy} onClick={onCreate}><Plus size={16}/>Create demo PR</button>
    </header>
    <div className="pr-sources view-switch" role="group" aria-label="Request source">
      {[{ label: 'Saved demo PRs', samples: false }, { label: 'Illustrative sample PRs', samples: true }].map(({ label, samples }) => <button key={label} className="pr-secondary"
        disabled={busy} aria-pressed={illustrative === samples} onClick={() => {
          justStartedRun.current = null
          showIllustrative(samples); setFilter(null); setActionError('')
        }}>{label}</button>)}
    </div>
    {!illustrative && loadError && <p className="pr-feedback" role="alert">Saved PRs are unavailable. <button className="pr-secondary" onClick={reload}>Retry</button></p>}
    {!illustrative && loading && <p role="status">Loading saved demo PRs…</p>}
    {!illustrative && actionError && <p className="pr-feedback" role="alert">{actionError}</p>}
    {(illustrative || (!loading && !loadError)) && <>
    <div className="pr-filters" role="group" aria-label="Filter repair requests by status">
      {statuses.filter(status => illustrative || status !== 'Conflict').map(status => <button key={status} disabled={busy} className="pr-filter" data-status={status} aria-pressed={filter === status}
        aria-label={'Filter by ' + status} onClick={() => toggleFilter(status)}>
        <span className="pr-filter-icon"><StatusIcon status={status} size={19}/></span>
        <span>{status}</span><strong>{queue.filter(item => item.status === status).length}</strong>
      </button>)}
    </div>
    <div className="pr-columns">
      <RequestQueue items={items} selected={selected} filter={filter} onSelect={inspect} onClear={() => setFilter(null)}/>
      <aside ref={details} id="pr-details" tabIndex={-1} className="panel pr-details" aria-label={selected ? 'Details of repair PR ' + selected.id : 'Request details'}>
        {selected ? <RequestDetails item={selected} demo={!illustrative}>
          {!illustrative && <div className="pr-actions">
            {selected.status === 'Proposed' && <button className="pr-primary" disabled={busy} onClick={() => advance('approve')}>Approve proposal</button>}
            {selected.status === 'Approved' && (selected.roadId === 'RD-012'
              ? <CompleteWithVerification key={selected.id} busy={busy} onComplete={profile => void advance('complete', profile)}/>
              : <button className="pr-primary" disabled={busy} onClick={() => advance('complete')}>Mark demo work completed</button>)}
            {selected.status === 'Completed' && <>
              <PrVerification key={selected.id} id={selected.id} justStartedRun={justStartedRun}/>
              {selected.roadId === 'RD-012' && <button className="pr-secondary" onClick={() => onOpenChecks(selected.id)}>Open PR-linked Road CI</button>}
              <button className="pr-secondary" onClick={() => onOpenChecks(selected.roadId)}>View independent road evidence</button>
            </>}
          </div>}
        </RequestDetails> : <div className="pr-detail-body">
          <h2>{items.length ? 'Select a repair PR' : !illustrative && !queue.length ? 'Your first demo proposal' : 'No matching repair PRs'}</h2>
          {!illustrative && !queue.length && <p className="pr-description">Create a proposal to start the demo workflow.</p>}
        </div>}
      </aside>
    </div></>}
    {creating && <RequestForm roadId={initialRoad?.id ?? selected?.roadId ?? 'RD-012'} onSaved={created} onDismiss={onDismiss}/>}
  </div>
}
