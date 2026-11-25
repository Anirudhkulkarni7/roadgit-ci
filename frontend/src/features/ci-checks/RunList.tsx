import { GitPullRequest, List } from 'lucide-react'
import { OutcomeIcon, SampleLabel } from './CiStatus'
import { outcomes, runs } from './sampleRuns'
import type { SampleRun } from './sampleRuns'

export function RunList({ selected, onSelect }: { selected: SampleRun; onSelect: (run: SampleRun) => void }) {
  return <section className="panel ci-list" aria-labelledby="ci-list-title">
    <header className="ci-section-head"><h2 id="ci-list-title"><List size={16}/>Verification runs</h2><SampleLabel/></header>
    <ul>{runs.map(run => <li key={run.id}>
      <button type="button" className="ci-run-button" data-outcome={run.outcome} aria-pressed={selected.id === run.id}
        aria-controls="ci-inspector" onClick={() => onSelect(run)}>
        <span className="ci-list-top"><span className="ci-run-id">Run #{run.id}</span><span className="ci-mini-status"><OutcomeIcon outcome={run.outcome} size={12}/>{outcomes[run.outcome].label}</span></span>
        <strong>{run.road}</strong>
        <span className="ci-list-ref"><GitPullRequest size={12}/>{run.pr}<i/>{run.segment}</span>
        <span className="ci-list-date">{run.date} · {run.reported} IST</span>
      </button>
    </li>)}</ul>
  </section>
}
