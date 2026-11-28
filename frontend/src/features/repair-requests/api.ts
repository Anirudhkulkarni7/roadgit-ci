import type { RepairRequest } from './fixtures'
import type { RoadEvidence } from '../road-evidence/api'

export type SyntheticProfile = 'improved' | 'unimproved' | 'low_baseline'
export type VerificationRun = {
  runId: string; repairPrId: number; roadId: string; startedAt: string;
  profile: SyntheticProfile; publication: 'queued' | 'published' | 'publish_failed';
}
export type VerificationStatus = 'not_started' | 'unsupported' | 'queued' | 'publishing' | 'running' | 'awaiting_retry' | 'publish_failed' | 'unavailable' | 'passed' | 'failed' | 'insufficient_evidence'
export interface VerificationResponse {
  status: VerificationStatus
  run: VerificationRun | null
  evidence: (RoadEvidence & { run_id: string; repair_pr_id: number }) | null
  kafka: { connected: boolean; state: string; error: string | null } | null
}

export interface Proposal {
  roadId: string
  title: string
  description: string
  agency: string
  start: string
  end: string
}

type DemoStatus = 'Proposed' | 'Approved' | 'Completed'
interface SavedProposal extends Proposal {
  verificationRun?: VerificationRun
  id: number
  status: DemoStatus
  createdAt: string
  updatedAt: string
  history: { status: DemoStatus; at: string }[]
}

const endpoint = '/api/repair-prs'
const historyText = { Proposed: 'Demo proposal created.', Approved: 'Demo proposal approved.', Completed: 'Demo work marked completed.' }

function asRequest(item: SavedProposal): RepairRequest & Pick<SavedProposal, 'verificationRun'> {
  return { ...item, activity: item.history.map(entry => ({ date: entry.at, text: historyText[entry.status] })) }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(endpoint + path, { cache: 'no-store', ...options })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.error || 'The repair PR service is unavailable.')
  }
  return response.json()
}

export async function listRepairs(signal: AbortSignal) {
  return (await request<SavedProposal[]>('', { signal })).map(asRequest)
}

export async function createRepair(draft: Proposal) {
  return asRequest(await request<SavedProposal>('', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
  }))
}

export async function advanceRepair(id: number, action: 'approve' | 'complete', profile?: SyntheticProfile) {
  const options: RequestInit = { method: 'POST' }
  if (action === 'complete' && profile) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify({ profile })
  }
  return asRequest(await request<SavedProposal>('/' + id + '/' + action, options))
}

export async function fetchVerification(id: number, signal: AbortSignal) {
  return request<VerificationResponse>('/' + id + '/verification', { signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]) })
}

export async function retryVerification(id: number) {
  await request<SavedProposal>('/' + id + '/verification/retry', { method: 'POST' })
}
