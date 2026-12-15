import { createNeonAuth } from '@neon/auth/next/server'

// Neon Auth (managed Better Auth, Google sign-in). Off when its settings are missing, as in `npm run dev` (Release A).
export const auth = process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET
  ? createNeonAuth({ baseUrl: process.env.NEON_AUTH_BASE_URL, cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET } })
  : null

/** The signed-in user, read on the server from the session cookie, or null. */
export async function currentUser(): Promise<{ id: string; email: string } | null> {
  if (!auth) return null
  const { data } = await auth.getSession()
  return data?.user?.email ? { id: data.user.id, email: data.user.email } : null
}
