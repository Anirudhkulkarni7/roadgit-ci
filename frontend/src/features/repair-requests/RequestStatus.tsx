import { CircleCheck, GitMerge, GitPullRequest, GitPullRequestArrow } from 'lucide-react'
import type { Status } from './fixtures'

export function StatusIcon({ status, size = 15 }: { status: Status; size?: number }) {
  const Icon = {
    Proposed: GitPullRequest, Conflict: GitPullRequestArrow, Approved: CircleCheck, Completed: GitMerge,
  }[status]
  return <Icon size={size} aria-hidden="true" />
}

export function RequestStatus({ status }: { status: Status }) {
  return <span className="pr-badge" data-status={status}><StatusIcon status={status} size={12}/>{status}</span>
}
