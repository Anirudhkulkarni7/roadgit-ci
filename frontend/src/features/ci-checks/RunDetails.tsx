import { CarFront, Clock3, GitPullRequest, MapPin, Timer } from 'lucide-react'
import { OutcomeIcon, SampleLabel } from './CiStatus'
import { SurfaceEvidence } from './SurfaceEvidence'
import { VerificationPipeline } from './VerificationPipeline'
import { outcomes } from './sampleRuns'
import type { SampleRun } from './sampleRuns'

export function RunDetails({ run }: { run: SampleRun }) {
  return <div className="ci-detail-body" data-outcome={run.outcome}>
    <header className="ci-result">
      <div className="ci-result-top"><span className="ci-run-id">Verification run #{run.id}</span><SampleLabel/></div>
      <div className="ci-result-line"><OutcomeIcon outcome={run.outcome} size={20}/><strong>{outcomes[run.outcome].result}</strong></div>
      <h2>{run.repair}</h2>
      <div className="ci-location"><span><MapPin size={13}/>{run.road} · {run.segment}</span><span><GitPullRequest size={13}/>{run.pr}</span></div>
      <p>{run.note}</p>
    </header>
    <dl className="ci-metadata" aria-label="Run metrics and times, static sample data">
      <div><dt><CarFront/>Observed vehicles</dt><dd>{run.vehicles} <small>vehicles</small></dd></div>
      <div><dt><Clock3/>Started</dt><dd>{run.start} <small>IST</small></dd><dd className="ci-date">{run.date}</dd></div>
      <div><dt><Timer/>Reported</dt><dd>{run.reported} <small>IST</small></dd><dd className="ci-date">{run.date}</dd></div>
    </dl>
    <SurfaceEvidence run={run}/>
    <VerificationPipeline run={run}/>
  </div>
}
