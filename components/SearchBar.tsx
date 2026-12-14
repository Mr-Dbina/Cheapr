import Form from 'next/form'
import { MAX_QUERY_LENGTH } from '@/lib/query'

export function SearchBar({ defaultValue, className = '' }: { defaultValue?: string; className?: string }) {
  return (
    <Form
      action="/search"
      role="search"
      className={`flex gap-2 rounded-2xl border border-line bg-surface p-1.5 transition-colors focus-within:border-accent ${className}`}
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
      <button type="submit" className="min-h-11 cursor-pointer rounded-[10px] bg-accent px-4 font-semibold text-accent-ink transition-opacity hover:opacity-90 sm:px-6">
        Compare
      </button>
    </Form>
  )
}
