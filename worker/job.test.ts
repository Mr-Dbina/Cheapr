import assert from 'node:assert/strict'
import { test } from 'node:test'
import { jobStatus } from './job.ts'

test('B4: a search with a blocked store ends its job "blocked"; failures or none end it "done"', () => {
  assert.equal(jobStatus({ listings: [], errors: [] }), 'done')
  assert.equal(jobStatus({ listings: [], errors: [{ storeId: 'pcworx', reason: 'timeout' }] }), 'done')
  assert.equal(jobStatus({ listings: [], errors: [{ storeId: 'lazada', reason: 'captcha', blocked: true }] }), 'blocked')
})
