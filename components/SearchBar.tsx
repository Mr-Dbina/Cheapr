import Form from 'next/form'
import { MAX_QUERY_LENGTH } from '@/lib/query'

export function SearchBar({ defaultValue }: { defaultValue?: string }) {
  return (
    <Form
      action="/search"
      role="search"
      className="mx-auto flex max-w-[680px] gap-2 rounded-2xl border border-line bg-surface p-2 shadow-[0_10px_40px_-18px_rgba(0,0,0,.35)] focus-within:border-accent"
    >
      <input
        name="q"
        type="search"
        required
        maxLength={MAX_QUERY_LENGTH}
        defaultValue={defaultValue}
        placeholder="e.g. Logitech G304"
        aria-label="Search brand and model"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base placeholder:text-muted focus-visible:outline-none"
      />
      <button type="submit" className="cursor-pointer rounded-xl bg-brand-button px-4 font-bold text-white sm:px-6">
        Compare
      </button>
    </Form>
  )
}
