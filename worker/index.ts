// Release B worker (B4, B5): runs on the PC, never on Vercel. Takes queued search jobs from Postgres one at a time,
// searches the stores (Lazada through Playwright, the shipped Shopify stores), saves the rows and closes the job.
// Start: npm run worker   Reads DATABASE_URL (owner role) from .env.neon, which is git-ignored.
import { existsSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { neon } from '@neondatabase/serverless'
import { searchAll } from '../lib/connectors/index.ts'
import { selectStores } from '../lib/routing.ts'
import { shippedOnly } from '../lib/search.ts'
import { SHIPPED_STORE_IDS } from '../lib/stores.ts'
import { jobStatus, WORKER } from './job.ts'

if (existsSync('.env.neon')) process.loadEnvFile('.env.neon')
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing: run `neon env pull --file .env.neon` in the project folder')
const sql = neon(process.env.DATABASE_URL)

type Job = { id: string; query: string; query_key: string }

async function heartbeat() {
  await sql`update worker_status set last_seen_at = now() where id = 1`
}

// P-7: a job queued while the worker was off is stale; a running one was cut off by a crash.
async function clearStaleJobs() {
  const expired = await sql`update search_jobs set status = 'expired', finished_at = now()
    where status = 'queued' and created_at < now() - make_interval(mins => ${WORKER.expireQueuedAfterMin}) returning id`
  const failed = await sql`update search_jobs set status = 'failed', finished_at = now(), error = 'worker stopped during the search'
    where status = 'running' and started_at < now() - make_interval(mins => ${WORKER.failRunningAfterMin}) returning id`
  console.log(`start: ${expired.length} stale queued job(s) expired, ${failed.length} cut-off job(s) failed`)
}

async function runJob(job: Job) {
  const started = Date.now()
  // Same routing call searchAll makes; every shipped store has a connector, so this is the exact list asked.
  const asked = `asked=[${selectStores(job.query, SHIPPED_STORE_IDS).join(',')}]`
  try {
    const result = shippedOnly(await searchAll(job.query))
    const [saved] = await sql`insert into search_results (query_key, query, listings, errors)
      values (${job.query_key}, ${job.query}, ${JSON.stringify(result.listings)}, ${JSON.stringify(result.errors)}) returning id`
    const status = jobStatus(result)
    await sql`update search_jobs set status = ${status}, finished_at = now(), result_id = ${saved.id} where id = ${job.id}`
    console.log(`${status} "${job.query}": ${result.listings.length} rows, ${result.errors.length} store error(s), ${asked}, ${((Date.now() - started) / 1000).toFixed(1)} s`)
  } catch (e) {
    const reason = e instanceof Error ? e.message.split('\n')[0] : String(e)
    await sql`update search_jobs set status = 'failed', finished_at = now(), error = ${reason.slice(0, 300)} where id = ${job.id}`
    console.log(`failed "${job.query}": ${asked}: ${reason}`)
  }
}

await clearStaleJobs()
await heartbeat()
setInterval(() => heartbeat().catch(e => console.log(`heartbeat failed: ${e instanceof Error ? e.message : e}`)), WORKER.heartbeatMs)
console.log('worker on: waiting for search jobs (Ctrl+C to stop)')

// One job at a time, so the per-store rate limits in the connectors are the only scraper's limits (P-8, NFR-4).
for (;;) {
  const [job] = (await sql`select id, query, query_key from claim_job()`) as Job[]
  if (job) await runJob(job)
  else await sleep(WORKER.pollMs)
}
