import { ExampleChips } from '@/components/ExampleChips'
import { SearchBar } from '@/components/SearchBar'
import { StoreBadge } from '@/components/StoreBadge'
import { SHIPPED_STORE_IDS } from '@/lib/stores'

const STEPS = [
  ['Search any item', 'Add a brand and model and we match the same product across stores. Stay broad and we show you a mix.'],
  ['Compare item prices', 'Sorted from lowest. Prices that look too low to be real are flagged. Shipping is not included.'],
  ['Buy where it’s cheapest', 'Go to the store to check the final price and shipping.'],
]

export default function Home() {
  return (
    <>
      <section className="pt-12 pb-12 text-center sm:pt-20 sm:pb-16">
        <p className="text-sm text-muted">Preview: live prices from Lazada and eight Philippine stores</p>
        <h1 className="mx-auto mt-4 mb-4 max-w-[780px] text-[clamp(2.25rem,6.5vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-balance">
          Stop overpaying. Find the <span className="text-accent">cheapest</span> price
        </h1>
        <p className="mx-auto mb-8 max-w-[560px] text-muted sm:text-lg">
          Type any item, plus a brand if you have one. We compare Lazada and eight Philippine stores, lowest item price first.
        </p>
        <SearchBar className="mx-auto max-w-[680px]" />
        <ExampleChips />
        <ul aria-label="Stores compared" className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2">
          {SHIPPED_STORE_IDS.map(id => (
            <li key={id}>
              <StoreBadge store={id} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="pb-16">
        <h2 id="how" className="mb-4 text-xl font-semibold">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="rounded-2xl border border-line bg-surface p-5">
              <span aria-hidden className="font-semibold text-accent">{i + 1}</span>
              <h3 className="mt-2 mb-1 font-semibold">{title}</h3>
              <p className="text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
