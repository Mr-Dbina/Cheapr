'use client'

import { authClient } from '@/lib/auth/client'

// P-15: a text link in the existing header. Sign-in only gives the right to start new searches; prices show to everyone.
export function AccountLink() {
  const { data, isPending } = authClient.useSession()
  if (isPending) return null
  const linkClass = 'text-sm text-muted underline underline-offset-4 hover:text-text'
  if (!data?.user) {
    return (
      <button type="button" className={linkClass} onClick={() => authClient.signIn.social({ provider: 'google', callbackURL: window.location.href })}>
        Sign in with Google
      </button>
    )
  }
  return (
    <span className="flex items-center gap-3 text-sm text-muted">
      <span className="hidden max-w-[200px] truncate sm:inline">{data.user.email}</span>
      <button type="button" className={linkClass} onClick={() => authClient.signOut().then(() => window.location.reload())}>
        Sign out
      </button>
    </span>
  )
}
