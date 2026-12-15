import type { SearchAllResult } from '../lib/connectors/types.ts'

/** How a finished search ends its job (P-4, FR-14): a store that blocked marks the job "blocked"; the rows are still saved. */
export const jobStatus = ({ errors }: SearchAllResult): 'done' | 'blocked' => (errors.some(e => e.blocked) ? 'blocked' : 'done')

export const WORKER = {
  pollMs: 2_000, // P-6
  heartbeatMs: 15_000, // P-5
  expireQueuedAfterMin: 5, // P-7
  failRunningAfterMin: 2, // P-7
}
