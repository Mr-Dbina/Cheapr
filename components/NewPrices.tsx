'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

// B8 to B10: asks the server for new prices, then checks the job every 2 seconds (P-6) until the worker saves a result.
const POLL_MS = 2_000
const TOO_LONG_MS = 30_000 // NFR-2
const GIVE_UP_MS = 120_000

type State = 'starting' | 'waiting' | 'too-long' | 401 | 403 | 503 | 'failed'

const MESSAGES: Record<Exclude<State, 'starting'>, string> = {
  waiting: 'Getting new prices from the stores…',
  'too-long': 'This is taking too long. New prices will show here if they arrive.',
  401: 'Sign in to get new prices.',
  403: 'Your account is not on the invite list, so it cannot start new searches.',
  503: 'Live prices come from a checker on the owner’s computer, and it is offline right now. Try this search again later.',
  failed: 'Could not get new prices this time. Try again later.',
}

export function NewPrices({ query, hasSaved }: { query: string; hasSaved: boolean }) {
  const router = useRouter()
  const [state, setState] = useState<State>('starting')

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const started = Date.now()
    ;(async () => {
      const res = await fetch('/api/search-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) })
      if (stopped) return
      if (res.status === 401 || res.status === 403 || res.status === 503) return setState(res.status)
      if (!res.ok) return setState('failed')
      const { id } = await res.json()
      setState('waiting')
      const check = async () => {
        if (stopped) return
        const job = await fetch(`/api/search-jobs?id=${id}`).then(r => (r.ok ? r.json() : null)).catch(() => null)
        if (stopped) return
        if (job?.status === 'done' || job?.status === 'blocked') return router.refresh()
        if (job?.status === 'failed' || job?.status === 'expired' || Date.now() - started > GIVE_UP_MS) return setState('failed')
        if (Date.now() - started > TOO_LONG_MS) setState('too-long')
        timer = setTimeout(check, POLL_MS)
      }
      timer = setTimeout(check, POLL_MS)
    })().catch(() => !stopped && setState('failed'))
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [query, router])

  if (state === 'starting') return null
  const blocking = typeof state === 'number' || state === 'failed'
  return (
    <div className={hasSaved ? 'mt-2' : 'py-14 text-center'}>
      {!hasSaved && blocking && <h1 className="text-xl font-semibold break-words">No saved prices yet for “{query}”</h1>}
      <p role="status" className={`mt-1 text-sm ${blocking ? 'text-warn' : 'text-muted'}`}>{MESSAGES[state]}</p>
    </div>
  )
}
