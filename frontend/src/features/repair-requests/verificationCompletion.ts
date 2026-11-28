import type { VerificationResponse } from './api'

const pending = new Set(['queued', 'publishing', 'running', 'awaiting_retry', 'publish_failed'])

// One observer per mounted PR view. A terminal first read is a historical result
// unless this view has just received the run ID from its own completion request.
export function createCompletionObserver() {
  let runId: string | undefined
  let watched = false
  let settled = false
  return (prId: number, data: VerificationResponse, justStarted?: string | null) => {
    const { run, evidence, status } = data
    if (!run || run.repairPrId !== prId) return
    if (run.runId !== runId) {
      runId = run.runId
      watched = false
      settled = false
    }
    if (settled) return
    if (pending.has(status)) watched = true
    const verdict = evidence?.verification
    if (!verdict || status !== verdict.verification_result || evidence.run_id !== runId ||
        evidence.repair_pr_id !== prId || verdict.road_id !== run.roadId) return
    settled = true
    if (watched || justStarted === runId) return { runId, verdict }
  }
}
