import { NextResponse, type NextRequest } from 'next/server'
import { auth } from '@/lib/auth/server'

// Runs only when Google sign-in returns with a session verifier: Neon Auth swaps it for the session cookie. Every page
// stays public (FR-21); starting a search is checked in app/api/search-jobs.
const finishSignIn = auth?.middleware({ publicRoutes: ['/', '/search'] })

export function proxy(request: NextRequest) {
  return finishSignIn ? finishSignIn(request) : NextResponse.next()
}

export const config = {
  matcher: [{ source: '/:path*', has: [{ type: 'query', key: 'neon_auth_session_verifier' }] }],
}
