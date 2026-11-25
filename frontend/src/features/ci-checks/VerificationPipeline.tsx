import { Check, CircleMinus, Flag, Minus, Workflow, X } from 'lucide-react'
import { SampleLabel } from './CiStatus'
import { stageNames } from './sampleRuns'
import type { SampleRun, StageState } from './sampleRuns'

const icons = { Done: Check, Passed: Check, Failed: X, Partial: CircleMinus, Skipped: Minus, Reported: Flag }

function Stage({ name, state }: { name: string; state: StageState }) {
  const Icon = icons[state]
  return <li data-stage-state={state}><span className="ci-stage-node"><Icon size={15}/></span>
    <span className="ci-stage-name">{name}</span><small>{state}</small>
  </li>
}

export function VerificationPipeline({ run }: { run: SampleRun }) {
  return <section className="ci-pipeline" aria-label="Verification stages, static sample data">
    <header className="ci-subhead"><h3><Workflow size={16}/>Verification pipeline</h3><SampleLabel/></header>
    <ol>{stageNames.map((name, index) => <Stage key={name} name={name} state={run.stages[index]}/>)}</ol>
  </section>
}
