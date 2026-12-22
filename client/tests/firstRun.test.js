import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstRunSteps, showFirstRun } from '../src/services/firstRun.js'

const done = (items, responses = 0, shared = false) => firstRunSteps(items, { total: items.length, responses }, shared).map((step) => step.done)

test('a new account has all four steps still to do', () => {
  assert.deepEqual(done([]), [false, false, false, false])
})

test('each step ticks itself off from what is there', () => {
  assert.deepEqual(done([{ id: 'a', status: 'draft', questions_count: 0 }]), [true, false, false, false])
  assert.deepEqual(done([{ id: 'a', status: 'draft', questions_count: 2 }]), [true, true, false, false])
  assert.deepEqual(done([{ id: 'a', status: 'published', questions_count: 2 }]), [true, true, true, false])
})

test('sharing is done once a link was copied or an answer arrived', () => {
  const items = [{ id: 'a', status: 'published', questions_count: 1 }]
  assert.equal(done(items, 0, true)[3], true)
  assert.equal(done(items, 1)[3], true)
})

test('each step leads to where it is done', () => {
  const steps = firstRunSteps([{ id: 'a', status: 'draft', questions_count: 1 }], { total: 1, responses: 0 }, false)
  assert.deepEqual(steps.map((step) => step.to), ['/assessments/new', '/assessments/a/builder', '/assessments/a/builder', '/assessments'])
})

test('the list goes away once dismissed or finished', () => {
  const steps = firstRunSteps([], { total: 0, responses: 0 }, false)
  assert.equal(showFirstRun(steps, false), true)
  assert.equal(showFirstRun(steps, true), false)
  assert.equal(showFirstRun(steps.map((step) => ({ ...step, done: true })), false), false)
})
