import { CircleCheck, CircleDashed, CircleX, FlaskConical } from 'lucide-react'
import type { Outcome } from './sampleRuns'

export function OutcomeIcon({ outcome, size = 15 }: { outcome: Outcome; size?: number }) {
  const Icon = { passed: CircleCheck, failed: CircleX, insufficient: CircleDashed }[outcome]
  return <Icon size={size} aria-hidden="true"/>
}

export function SampleLabel() {
  return <span className="ci-sample"><FlaskConical size={12} aria-hidden="true"/>STATIC SAMPLE DATA</span>
}
