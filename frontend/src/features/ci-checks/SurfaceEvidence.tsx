import { ChartNoAxesCombined } from 'lucide-react'
import { SampleLabel } from './CiStatus'
import type { SampleRun, Trace } from './sampleRuns'

function SurfaceChart({ label, trace, variant }: { label: string; trace: Trace; variant: 'before' | 'after' }) {
  return <figure className={'ci-chart ci-' + variant}>
    <figcaption><span><i/>{label}</span><small>{trace.coverage}</small></figcaption>
    <div className="ci-reading"><strong>{trace.peak}</strong><span>m/s² peak</span></div>
    <div className="ci-plot" role="img" aria-label={`Static sample data: ${label}, peak vertical acceleration ${trace.peak} metres per second squared, covering ${trace.coverage}.`}>
      <div className="ci-y-axis" aria-hidden="true"><span>3</span><span>2</span><span>1</span><span>0</span></div>
      <svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true">
        <path className="ci-chart-grid" d="M0 0H300 M0 30H300 M0 60H300 M0 89.5H300 M.5 0V90 M100 0V90 M200 0V90 M299.5 0V90"/>
        <path className="ci-trace" d={trace.path} vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="ci-x-axis" aria-hidden="true"><span>0 s</span><span>2 s</span><span>4 s</span><span>6 s</span></div>
    </div>
  </figure>
}

export function SurfaceEvidence({ run }: { run: SampleRun }) {
  return <section className="ci-evidence" aria-label="Surface readings, static sample data">
    <header className="ci-subhead"><h3><ChartNoAxesCombined size={16}/>Surface evidence</h3><SampleLabel/></header>
    <p>Vertical acceleration across a six-second road sample.</p>
    <div className="ci-charts">
      <SurfaceChart label="Baseline" trace={run.before} variant="before"/>
      <SurfaceChart label="Post-repair" trace={run.after} variant="after"/>
    </div>
  </section>
}
