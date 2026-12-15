import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ageText, isFresh, jobRefusal, queryKey, workerIsOn } from './release-b.ts'

const now = Date.parse('2026-12-16T12:00:00Z')
const ago = (ms: number) => new Date(now - ms).toISOString()

test('P-3: the query key is trimmed, single-spaced and lower case', () => {
  assert.equal(queryKey('  Promatrix   WHEY protein '), 'promatrix whey protein')
})

test('FR-18: a saved result under 6 hours old is fresh, 6 hours or more is not', () => {
  assert.equal(isFresh(ago(6 * 3600_000 - 1000), now), true)
  assert.equal(isFresh(ago(6 * 3600_000), now), false)
})

test('P-5: the worker is on when its last heartbeat is under 60 seconds old', () => {
  assert.equal(workerIsOn(ago(59_000), now), true)
  assert.equal(workerIsOn(ago(60_000), now), false)
  assert.equal(workerIsOn(null, now), false)
})

test('FR-19: the age of a saved result reads in plain words', () => {
  assert.equal(ageText(ago(30_000), now), 'just now')
  assert.equal(ageText(ago(5 * 60_000), now), '5 minutes ago')
  assert.equal(ageText(ago(60_000), now), '1 minute ago')
  assert.equal(ageText(ago(3 * 3600_000), now), '3 hours ago')
  assert.equal(ageText(ago(2 * 86400_000), now), '2 days ago')
})

test('B8 (FR-20, FR-22): no session 401, not invited 403, worker off 503, else allowed', () => {
  assert.equal(jobRefusal({ signedIn: false, invited: false, workerOn: true }), 401)
  assert.equal(jobRefusal({ signedIn: true, invited: false, workerOn: true }), 403)
  assert.equal(jobRefusal({ signedIn: true, invited: true, workerOn: false }), 503)
  assert.equal(jobRefusal({ signedIn: true, invited: true, workerOn: true }), null)
})
