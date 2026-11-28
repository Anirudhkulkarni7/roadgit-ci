import { useRef, useState } from 'react'
import { ArrowUpRight, GitPullRequest, Workflow } from 'lucide-react'
import { OutcomeIcon, SampleLabel } from './CiStatus'
import { RunList } from './RunList'
import { RunDetails } from './RunDetails'
import { outcomes, runs } from './sampleRuns'
import type { Outcome, SampleRun } from './sampleRuns'
import { CondenseRoadEvidence } from '../road-evidence/CondenseRoadEvidence'
import { PrVerification } from '../repair-requests/PrVerification'
import '../repair-requests/repair-requests.css'
import './ci-checks.css'

const overviewOrder: Outcome[] = ['passed', 'failed', 'insufficient']

function OutcomeCard({ outcome }: { outcome: Outcome }) {
  const { label, count } = outcomes[outcome]
  return <div className="panel ci-overview-card" data-outcome={outcome}>
    <div><span className="ci-overview-label">{label}</span><strong>{count}</strong></div>
    <div className="ci-outcome-glyph" aria-hidden="true"><OutcomeIcon outcome={outcome} size={23}/></div>
  </div>
}

export function RoadCiChecks({ roadId = 'RD-012', repairId }: { roadId?: string; repairId?: number }) {
  const [selected, setSelected] = useState(runs[0])
  const [samples, setSamples] = useState(false)
  const inspector = useRef<HTMLElement>(null)

  function inspect(run: SampleRun) {
    setSelected(run)
    if (window.matchMedia('(max-width: 1020px)').matches) {
      inspector.current?.focus({ preventScroll: true })
      inspector.current?.scrollIntoView({ block: 'start' })
    }
  }

  return <div className="ci-screen">
    <header className="ci-heading"><div><div className="kicker"><Workflow size={13}/>Surface verification</div><h1 className="page-title">Road CI Checks</h1>
      <p>Inspect PR-linked synthetic verification or independent evidence from Condense.</p></div>
      <div className="pr-actions">
        <a className="pr-secondary" href={repairId !== undefined ? '#repairs/' + repairId : '#repairs/RD-012'}>
          <GitPullRequest size={14}/>{repairId !== undefined ? 'Back to repair PR #' + repairId : 'Saved repair PRs'}<ArrowUpRight size={13}/>
        </a>
        {repairId !== undefined && <a className="pr-secondary" href="#checks/RD-012">Independent road evidence</a>}
      </div>
    </header>
    {repairId !== undefined ? <>
      <PrVerification key={repairId} id={repairId}/>
    </> : <>
    <div className="view-switch" role="group" aria-label="Verification source">
      <button aria-pressed={!samples} onClick={() => setSamples(false)}>Independent Condense evidence</button>
      <button aria-pressed={samples} onClick={() => setSamples(true)}>Illustrative runs</button>
    </div>
    {!samples ? <CondenseRoadEvidence title="Independent Condense Verification" roadId={roadId} showCriteria/> : <>
    <header className="ci-heading"><h2>Demo verification runs</h2><SampleLabel/></header>
    <section className="ci-overview" aria-label="Verification outcome counts, static sample data">
      {overviewOrder.map(outcome => <OutcomeCard key={outcome} outcome={outcome}/>)}
    </section>
    <div className="ci-columns">
      <RunList selected={selected} onSelect={inspect}/>
      <section ref={inspector} id="ci-inspector" className="panel ci-inspector" tabIndex={0}
        aria-label={'Static sample data for verification run ' + selected.id}>
        <RunDetails key={selected.id} run={selected}/>
      </section>
    </div></>}
    </>}
  </div>
}
