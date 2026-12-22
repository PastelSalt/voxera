import test from 'node:test'
import assert from 'node:assert/strict'
import { colors, contrast, rampFor, states } from '../src/tokens.js'

test('contrast follows the WCAG formula', () => {
  assert.equal(Math.round(contrast('#000000', '#FFFFFF')), 21)
  assert.equal(contrast('#777777', '#777777'), 1)
})

test('every text colour reaches 4.5:1 on the surfaces it is used on', () => {
  const pairs = [
    ['ink', 'paper'], ['ink', 'ground'], ['ink', 'actionSoft'], ['ink', 'current'],
    ['soft', 'paper'], ['soft', 'ground'], ['soft', 'actionSoft'],
    ['paper', 'action'], ['paper', 'actionDeep'], ['paper', 'danger'], ['paper', 'ink'],
    ['action', 'paper'], ['action', 'ground'], ['action', 'actionSoft'], ['danger', 'paper'], ['onInk', 'ink'],
  ]
  const weak = pairs.filter(([fg, bg]) => contrast(colors[fg], colors[bg]) < 4.5)
  assert.deepEqual(weak, [])
})

test('control borders and the current-item marker reach 3:1', () => {
  assert.ok(contrast(colors.control, colors.paper) >= 3)
  assert.ok(contrast(colors.current, colors.ink) >= 3)
})

test('state chips are readable', () => {
  for (const [name, { bg, fg }] of Object.entries(states)) assert.ok(contrast(fg, bg) >= 4.5, name)
})

test('a chart ramp has one step per column, each with a readable label', () => {
  for (let steps = 2; steps <= 5; steps += 1) {
    const ramp = rampFor(steps)
    assert.equal(ramp.length, steps)
    assert.equal(new Set(ramp.map((s) => s.bg)).size, steps)
    for (const step of ramp) assert.ok(contrast(step.fg, step.bg) >= 4.5, `${steps} steps: ${step.fg} on ${step.bg}`)
  }
})

test('the ramp runs from light to dark', () => {
  const ramp = rampFor(4)
  const light = ramp.map((s) => contrast(s.bg, '#000000'))
  assert.deepEqual(light, [...light].sort((a, b) => b - a))
})
