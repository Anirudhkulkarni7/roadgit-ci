import { useRef, useState } from 'react'
import { OutcomeIcon, SampleLabel } from './CiStatus'
import { RunList } from './RunList'
import { RunDetails } from './RunDetails'
import { outcomes, runs } from './sampleRuns'
import type { Outcome, SampleRun } from './sampleRuns'
import { CondenseRoadEvidence } from '../road-evidence/CondenseRoadEvidence'
import './ci-checks.css'

const overviewOrder: Outcome[] = ['passed', 'failed', 'insufficient']

function OutcomeCard({ outcome }: { outcome: Outcome }) {
  const { label, count } = outcomes[outcome]
  return <div className="panel ci-overview-card" data-outcome={outcome}>
    <div><span className="ci-overview-label">{label}</span><strong>{count}</strong></div>
    <div className="ci-outcome-glyph" aria-hidden="true"><OutcomeIcon outcome={outcome} size={23}/></div>
  </div>
}

export function RoadCiChecks() {
  const [selected, setSelected] = useState(runs[0])
  const inspector = useRef<HTMLElement>(null)

  function inspect(run: SampleRun) {
    setSelected(run)
    if (window.matchMedia('(max-width: 1020px)').matches) {
      inspector.current?.focus({ preventScroll: true })
      inspector.current?.scrollIntoView({ block: 'start' })
    }
  }

  return <div className="ci-screen">
    <header className="ci-heading"><div><h1>Road CI Checks</h1>
      <p>Review synthetic sensor verification and illustrative road CI runs.</p></div></header>
    <CondenseRoadEvidence title="Live Condense Verification" roadId="RD-012"/>
    <header className="ci-heading"><h2>Demo verification runs</h2><SampleLabel/></header>
    <section className="ci-overview" aria-label="Verification outcome counts, static sample data">
      {overviewOrder.map(outcome => <OutcomeCard key={outcome} outcome={outcome}/>)}
    </section>
    <div className="ci-columns">
      <RunList selected={selected} onSelect={inspect}/>
      <section ref={inspector} id="ci-inspector" className="panel ci-inspector" tabIndex={-1}
        aria-label={'Static sample data for verification run ' + selected.id}>
        <RunDetails key={selected.id} run={selected}/>
      </section>
    </div>
  </div>
}
