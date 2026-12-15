import { neon } from '@neondatabase/serverless'
import type { Listing, StoreError } from './connectors/types'

// Release B is on when the site has its database login (cheapr_site, read-only plus starting jobs). Without it,
// as in `npm run dev` on the PC, the site searches the stores itself (Release A).
export const releaseB = () => !!process.env.SITE_DATABASE_URL
const sql = () => neon(process.env.SITE_DATABASE_URL!)

export type SavedResult = { listings: Listing[]; errors: StoreError[]; createdAt: string }

export async function newestResult(key: string): Promise<SavedResult | null> {
  const [row] = await sql()`select listings, errors, created_at from search_results where query_key = ${key} order by created_at desc limit 1`
  return row ? { listings: row.listings, errors: row.errors, createdAt: new Date(row.created_at).toISOString() } : null
}

export async function workerLastSeen(): Promise<string | null> {
  const [row] = await sql()`select last_seen_at from worker_status where id = 1`
  return row?.last_seen_at ? new Date(row.last_seen_at).toISOString() : null
}

export async function isInvited(email: string): Promise<boolean> {
  const [row] = await sql()`select public.is_invited(${email}) as ok`
  return row?.ok === true
}

/** Starts a job, or returns the queued or running one for the same query, so two people share one search. */
export async function openJob(query: string, key: string, userId: string): Promise<string> {
  for (let i = 0; i < 2; i++) {
    const [made] = await sql()`insert into search_jobs (query, query_key, created_by) values (${query}, ${key}, ${userId})
      on conflict (query_key) where status in ('queued', 'running') do nothing returning id`
    if (made) return made.id
    const [open] = await sql()`select id from search_jobs where query_key = ${key} and status in ('queued', 'running') limit 1`
    if (open) return open.id
  }
  throw new Error('could not start a search job')
}

export async function jobState(id: string): Promise<string | null> {
  const [row] = await sql()`select status from search_jobs where id = ${id}`
  return row?.status ?? null
}
