import { Activity, AudioLines, Flag } from 'lucide-react'
import type { RoadEvidence } from './api'

export function EvidencePipeline({ evidence }: { evidence?: RoadEvidence | null }) {
  const verdict = evidence?.verification?.verification_result
  const stages = [
    { name: 'Before assessment', received: !!evidence?.before, Icon: AudioLines },
    { name: 'After assessment', received: !!evidence?.after, Icon: Activity },
    { name: 'CI verdict', received: !!verdict, Icon: Flag },
  ]
  return <ol className="evidence-pipeline" aria-label="Recorded verification stages">
    {stages.map(({ name, received, Icon }, index) =>
      <li key={name} data-received={received} data-verdict={index === 2 ? verdict : undefined}>
        <i aria-hidden="true"><Icon size={16}/></i>
        <strong>{name}</strong><small>{index === 2 && verdict ? verdict.replaceAll('_', ' ') : received ? 'Received' : 'No record'}</small>
      </li>)}
  </ol>
}
