import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AccountLink } from '@/components/AccountLink'
import { Logo } from '@/components/Logo'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Cheapr: compare prices in the Philippines', template: '%s | Cheapr' },
  description: 'Compare prices for any item across Lazada and Philippine online stores.',
}

export const viewport: Viewport = { viewportFit: 'cover' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="mx-auto flex min-h-dvh max-w-[1040px] flex-col px-4 sm:px-5">
          <header className="flex items-center justify-between gap-4 py-4">
            <Logo />
            {process.env.NEON_AUTH_BASE_URL && <AccountLink />}
          </header>
          <main className="flex-1">{children}</main>
          <footer className="border-t border-line py-6 text-center text-sm text-muted">
            Cheapr preview. Item prices from the stores, shipping not included.
          </footer>
        </div>
      </body>
    </html>
  )
}
