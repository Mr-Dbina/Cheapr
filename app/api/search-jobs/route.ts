import { currentUser } from '@/lib/auth/server'
import { isInvited, jobState, openJob, releaseB, workerLastSeen } from '@/lib/db'
import { MAX_QUERY_LENGTH } from '@/lib/query'
import { jobRefusal, queryKey, workerIsOn } from '@/lib/release-b'

// B8: the server, not the page, decides who may start a search (FR-20). The database login can only insert queued jobs.
export async function POST(request: Request) {
  if (!releaseB()) return Response.json({ error: 'not available' }, { status: 404 })
  const body = await request.json().catch(() => null)
  const query = typeof body?.query === 'string' ? body.query.trim().replace(/\s+/g, ' ') : ''
  if (!query || query.length > MAX_QUERY_LENGTH) return Response.json({ error: 'query must be 1 to 80 characters' }, { status: 400 })

  const user = await currentUser()
  const refusal = jobRefusal({
    signedIn: !!user,
    invited: !!user && (await isInvited(user.email)),
    workerOn: workerIsOn(await workerLastSeen()),
  })
  if (refusal) return Response.json({ error: refusal }, { status: refusal })
  return Response.json({ id: await openJob(query, queryKey(query), user!.id) })
}

// B9: the page checks its job every 2 seconds. A job id is a random UUID and its status says nothing private.
export async function GET(request: Request) {
  if (!releaseB()) return Response.json({ error: 'not available' }, { status: 404 })
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 })
  const status = await jobState(id)
  return status ? Response.json({ status }) : Response.json({ error: 'no such job' }, { status: 404 })
}
