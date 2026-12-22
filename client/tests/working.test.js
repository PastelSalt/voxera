import { test } from 'node:test'
import assert from 'node:assert/strict'
import { oneAtATime } from '../src/services/oneAtATime.js'

test('a second press while the first is still working does nothing', async () => {
  const shown = []
  const run = oneAtATime((name) => shown.push(name))
  let finish
  let calls = 0
  const work = () => { calls += 1; return new Promise((resolve) => { finish = resolve }) }
  const first = run('save', work)
  await run('publish', work)
  assert.equal(calls, 1)
  finish('done')
  assert.equal(await first, 'done')
  assert.deepEqual(shown, ['save', ''])
})

test('it can be pressed again once finished, even after a failure', async () => {
  const run = oneAtATime()
  await assert.rejects(run('save', async () => { throw new Error('no') }), /no/)
  assert.equal(await run('save', async () => 'ok'), 'ok')
})
