import { ExampleChips } from '@/components/ExampleChips'
import { SearchBar } from '@/components/SearchBar'
import { StoreBadge } from '@/components/StoreBadge'
import { STORE_IDS } from '@/lib/stores'

const STEPS = [
  ['Search a brand and model', 'Be specific and we match the same product across stores. Stay broad and we show you a mix.'],
  ['Compare item prices', 'Sorted from lowest. Prices that look too low to be real are flagged. Shipping is not included.'],
  ['Buy where it’s cheapest', 'Go to the store to check the final price and shipping.'],
]

export default function Home() {
  return (
    <>
      <section className="bg-[radial-gradient(60%_50%_at_50%_0%,rgba(255,77,46,.13),transparent_70%)] pt-8 pb-7 text-center sm:pt-11">
        <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent">
          Preview with sample data
        </span>
        <h1 className="mx-auto mt-4 mb-3.5 max-w-[780px] text-[clamp(2rem,6.5vw,3.6rem)] leading-[1.08] font-bold tracking-tight text-balance">
          Stop overpaying. Find the{' '}
          <em className="bg-brand bg-clip-text text-transparent not-italic">cheapest</em> gadget price.
        </h1>
        <p className="mx-auto mb-7 max-w-[560px] text-muted sm:text-lg">
          Type a brand and model. We compare Lazada and five Philippine gadget stores, lowest item price first.
        </p>
        <SearchBar />
        <ExampleChips />
        <ul aria-label="Stores compared" className="mt-6 flex flex-wrap justify-center gap-2">
          {STORE_IDS.map(id => (
            <li key={id}>
              <StoreBadge store={id} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="pt-5 pb-14">
        <h2 id="how" className="mb-3.5 text-lg font-bold">How it works</h2>
        <ol className="grid gap-3.5 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="rounded-2xl border border-line bg-surface p-4.5">
              <span aria-hidden className="font-extrabold text-accent">{i + 1}</span>
              <h3 className="mt-1.5 mb-1 font-bold">{title}</h3>
              <p className="text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
