import type { RepairRequest } from './fixtures'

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
  id: number
  status: DemoStatus
  createdAt: string
  updatedAt: string
  history: { status: DemoStatus; at: string }[]
}

const endpoint = '/api/repair-prs'
const historyText = { Proposed: 'Demo proposal created.', Approved: 'Demo proposal approved.', Completed: 'Demo work marked completed.' }

function asRequest(item: SavedProposal): RepairRequest {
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

export async function advanceRepair(id: number, action: 'approve' | 'complete') {
  return asRequest(await request<SavedProposal>('/' + id + '/' + action, { method: 'POST' }))
}
