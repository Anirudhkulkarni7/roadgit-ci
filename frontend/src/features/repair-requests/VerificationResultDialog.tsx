import { useEffect, useId, useRef } from 'react'
import { ArrowDownRight, Check, CircleDashed, GitPullRequest, X } from 'lucide-react'
import type { Verification } from '../road-evidence/api'

const outcomes = {
  passed: { label: 'Verification passed', Icon: Check },
  failed: { label: 'Verification failed', Icon: X },
  insufficient_evidence: { label: 'Insufficient evidence', Icon: CircleDashed },
}

export function VerificationResultDialog({ id, runId, verdict, onClose }: {
  id: number; runId: string; verdict: Verification; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const { label, Icon } = outcomes[verdict.verification_result]
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} className="verification-dialog" data-verdict={verdict.verification_result}
    aria-labelledby={title} onClose={onClose}>
    <header><span><GitPullRequest size={14}/>Repair PR #{id}</span>
      <button type="button" aria-label="Dismiss result" onClick={() => dialog.current?.close()}><X size={18}/></button></header>
    <div className="verdict-stage">
      <div className="verdict-emblem" aria-hidden="true"><Icon size={40} strokeWidth={1.7}/></div>
      <h2 id={title}>{label}</h2><p>Condense · synthetic road verification</p>
    </div>
    <dl className="verdict-comparison">
      <div><dt>Before mean</dt><dd>{verdict.before.mean_vibration_rms_g} <small>g RMS</small></dd></div>
      <div><dt>After mean</dt><dd>{verdict.after.mean_vibration_rms_g} <small>g RMS</small></dd></div>
      <div><dt>Vibration reduction</dt><dd>{verdict.reduction_percent === null ? 'Unavailable' : verdict.reduction_percent + '%'}</dd></div>
    </dl>
    <p className="verdict-run">Run {runId}</p>
    <p className="verdict-disclosure">Synthetic measurements only. Physical road repair is unverified.</p>
    <details className="verdict-proof"><summary>View evidence <ArrowDownRight size={15}/></summary>
      <p>{verdict.verification_id}</p><p>Processed {verdict.processed_at}</p>
      {(['before', 'after'] as const).map(phase => {
        const input = verdict.input_sources[phase]
        return <p key={phase}>{phase === 'before' ? 'Before' : 'After'} · {input.topic} · partition {input.partition} · offset {input.offset}</p>
      })}
    </details>
  </dialog>
}
