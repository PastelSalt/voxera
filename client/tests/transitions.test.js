import { test } from 'node:test'
import assert from 'node:assert/strict'
import { onPageLoads, trackPageLoad } from '../src/services/pageLoads.js'
import { stepDirection } from '../src/services/steps.js'

const soon = () => new Promise((resolve) => setTimeout(resolve, 0))

test('the page is busy while a page file is on its way, and idle after', async () => {
  const seen = []
  const stop = onPageLoads((busy) => seen.push(busy))
  let arrive
  const loading = trackPageLoad(new Promise((resolve) => { arrive = resolve }))
  await soon()
  assert.deepEqual(seen, [true])
  arrive('page')
  assert.equal(await loading, 'page')
  await soon()
  assert.deepEqual(seen, [true, false])
  stop()
})

test('a page file that fails to arrive does not leave the page busy', async () => {
  const seen = []
  const stop = onPageLoads((busy) => seen.push(busy))
  await assert.rejects(trackPageLoad(Promise.reject(new Error('gone'))), /gone/)
  await soon()
  assert.equal(seen.at(-1) ?? false, false)
  stop()
})

test('a question moves the way the person is going', () => {
  assert.equal(stepDirection(0, 1), 'step-forward')
  assert.equal(stepDirection(3, 1), 'step-back')
})
