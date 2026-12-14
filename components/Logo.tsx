import Image from 'next/image'
import Link from 'next/link'

export function Logo() {
  return (
    <Link href="/" aria-label="Cheapr home" className="inline-flex items-center gap-2 text-[26px] leading-none font-extrabold tracking-tighter text-wordmark">
      <Image src="/logo-icon.png" alt="" width={36} height={36} priority className="rounded-[10px] bg-white" />
      <span>
        cheap<span className="bg-wordmark-r bg-clip-text pr-0.5 text-transparent">r</span>
      </span>
    </Link>
  )
}
