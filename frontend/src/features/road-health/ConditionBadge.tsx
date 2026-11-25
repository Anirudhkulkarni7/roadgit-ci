import { conditions } from './sampleRoads'
import type { Condition } from './sampleRoads'

export function ConditionBadge({ status }: { status: Condition }) {
  return <span className={'condition-badge ' + status}><i />{conditions[status].label}</span>
}
