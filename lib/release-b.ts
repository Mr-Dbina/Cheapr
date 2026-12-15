// Release B rules the site applies to saved results and search jobs (docs/PLAN.md, P-3, P-5, FR-18 to FR-22). No I/O here.

export const FRESH_MS = 6 * 3600_000 // FR-18: the 6-hour result cache
export const WORKER_OFF_MS = 60_000 // P-5: no heartbeat for 60 s means the worker is off

/** P-3: the same key for "Promatrix  WHEY" and "promatrix whey". */
export const queryKey = (q: string) => q.trim().replace(/\s+/g, ' ').toLowerCase()

export const isFresh = (createdAt: string, now = Date.now()) => now - Date.parse(createdAt) < FRESH_MS
export const workerIsOn = (lastSeenAt: string | null, now = Date.now()) => !!lastSeenAt && now - Date.parse(lastSeenAt) < WORKER_OFF_MS

export function ageText(createdAt: string, now = Date.now()): string {
  const min = Math.floor((now - Date.parse(createdAt)) / 60_000)
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'} ago`
  if (min < 1) return 'just now'
  if (min < 60) return say(min, 'minute')
  if (min < 48 * 60) return say(Math.floor(min / 60), 'hour')
  return say(Math.floor(min / 1440), 'day')
}

/** B8: why the server refuses to start a search job, as an HTTP status, or null when it may start one. */
export function jobRefusal({ signedIn, invited, workerOn }: { signedIn: boolean; invited: boolean; workerOn: boolean }): 401 | 403 | 503 | null {
  if (!signedIn) return 401
  if (!invited) return 403
  if (!workerOn) return 503
  return null
}
