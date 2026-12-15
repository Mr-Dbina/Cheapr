// Node cannot render .tsx here without a new dependency, so these read the page files. The live checks are in docs/TRACKER.md.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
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

const tsxFiles = (dir: string): string[] =>
  readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.tsx')).map(f => `${dir}/${f.replaceAll('\\', '/')}`)

test('A5 (FR-12): every price view says "shipping not included", and no page says "shipping included"', () => {
  // The results header covers both price views: the grouped card and the mixed grid.
  const header = read('components/SearchResults.tsx')
  assert.match(header, /'price' : 'prices'\} from .*, shipping not included`/, 'grouped card header')
  assert.match(header, /'product' : 'products'\}, shipping not included\./, 'mixed grid header')
  assert.match(read('app/layout.tsx'), /shipping not included/, 'footer on every page')
  assert.match(read('app/page.tsx'), /Shipping is not included/, 'home page')
  for (const file of [...tsxFiles('app'), ...tsxFiles('components')]) {
    assert.doesNotMatch(read(file), /shipping (is )?included/i, file)
  }
})
