import { Activity, GitPullRequest, ShieldCheck } from 'lucide-react'

export const navigation = {
  overview: { label: 'Live Road Health', Icon: Activity },
  repairs: { label: 'Repair Pull Requests', Icon: GitPullRequest },
  checks: { label: 'Road CI Checks', Icon: ShieldCheck },
}

export type View = keyof typeof navigation
export const views: View[] = ['overview', 'repairs', 'checks']
