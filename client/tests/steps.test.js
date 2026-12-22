import test from 'node:test'
import assert from 'node:assert/strict'
import { endLabels, stepAt, stepsOf, waitsFor } from '../src/services/steps.js'

const assessment = {
  sections: [
    { id: 's1', title: 'First', questions: [{ id: 'a', question_type: 'yes_no_na' }, { id: 'b', question_type: 'short_answer', visibility_rule: { question_id: 'a', operator: 'equals', value: 'no' } }] },
    { id: 's2', title: 'Second', questions: [{ id: 'c', question_type: 'rating_scale', config_json: { max_rating: 5, low_label: 'Not at all', high_label: 'Completely' } }] },
  ],
}

test('steps are the visible questions in order, each knowing its section', () => {
  assert.deepEqual(stepsOf(assessment, {}).map((s) => s.id), ['a', 'c'])
  assert.deepEqual(stepsOf(assessment, { a: 'no' }).map((s) => [s.id, s.section]), [['a', 'First'], ['b', 'First'], ['c', 'Second']])
})

test('a form of one section names no sections', () => {
  const one = { sections: [assessment.sections[0]] }
  assert.equal(stepsOf(one, {})[0].section, null)
})

test('the place is kept by question, so an earlier one appearing does not move it', () => {
  assert.equal(stepAt(stepsOf(assessment, {}), 'c'), 1)
  assert.equal(stepAt(stepsOf(assessment, { a: 'no' }), 'c'), 2)
})

test('an unknown or missing place starts at the beginning', () => {
  assert.equal(stepAt(stepsOf(assessment, {}), 'b'), 0)
  assert.equal(stepAt(stepsOf(assessment, {}), undefined), 0)
})

test('a change from review only goes on to questions that were not there before', () => {
  const before = stepsOf(assessment, { a: 'yes' }).map((s) => s.id)
  assert.equal(waitsFor(stepsOf(assessment, { a: 'yes' }), before), false)
  assert.equal(waitsFor(stepsOf(assessment, { a: 'no' }), before), true)
})

test('end labels are read from the lowest and highest answers', () => {
  assert.equal(endLabels(assessment.sections[1].questions[0], 1, 1, 5), '1, Not at all')
  assert.equal(endLabels(assessment.sections[1].questions[0], 5, 1, 5), '5, Completely')
  assert.equal(endLabels(assessment.sections[1].questions[0], 3, 1, 5), '3')
  assert.equal(endLabels({ config_json: {} }, 1, 1, 5), '1')
})
