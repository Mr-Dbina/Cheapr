// Node cannot render .tsx here without a new dependency, so these read the page files. The live checks are in docs/TRACKER.md.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path: string) => {
  const url = new URL(`../${path}`, import.meta.url)
  assert.ok(existsSync(url), `${path} exists`)
  return readFileSync(url, 'utf8')
}

test('A3 (FR-17): the search page has a loading message while stores are checked', () => {
  const loading = read('app/search/loading.tsx')
  assert.match(loading, /export default function/)
  assert.match(loading, /Checking stores…/)
})

test('A3 (FR-17): a search page error shows a message and a retry, not a blank page', () => {
  const error = read('app/search/error.tsx')
  assert.match(error, /^'use client'/, 'error boundaries must be Client Components')
  assert.match(error, /export default function/)
  assert.match(error, /retry: \(\) => void/, 'Next.js 16 passes retry()')
  assert.match(error, /onClick=\{\(\) => retry\(\)\}/)
  assert.match(error, /Something went wrong/)
})
