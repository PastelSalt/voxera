import assert from 'node:assert/strict'
import { test } from 'node:test'
import { OPT_OUT, isAnswered, problemWith } from '../src/services/answers.js'
import { answerText, chartFor, gridStack } from '../src/services/resultsView.js'

const grid = { question_type: 'matrix', config_json: { rows: ['Pace', 'Room'], columns: ['Poor', 'Good'] } }

test('zero is an answer and an unticked box is not', () => {
  assert.equal(isAnswered({ question_type: 'number' }, 0), true)
  for (const empty of [undefined, null, '', []]) assert.equal(isAnswered({ question_type: 'short_answer' }, empty), false)
  assert.equal(isAnswered({ question_type: 'checkbox' }, false), false)
  assert.equal(isAnswered({ question_type: 'true_false' }, false), true)
})

test('a grid is answered when every row is', () => {
  assert.equal(isAnswered(grid, { Pace: 'Good' }), false)
  assert.equal(isAnswered(grid, { Pace: 'Good', Room: 'Poor' }), true)
})

test('a grid answer reads row by row in the order asked', () => {
  assert.equal(answerText({ Room: 'Poor', Pace: 'Good' }, grid), 'Pace: Good; Room: Poor')
  assert.equal(answerText({}, grid), 'No answer')
})

test('grid results are one chart, a bar for each row with every column listed', () => {
  const stack = gridStack(grid, { Pace: { Good: 3, Poor: 1 } })
  assert.deepEqual(stack.columns.map((c) => [c.label, c.optOut]), [['Poor', false], ['Good', false]])
  assert.deepEqual(stack.rows.map((r) => [r.title, r.total]), [['Pace', 4], ['Room', 0]])
  assert.deepEqual(stack.rows[0].segments.map((c) => [c.label, c.count, c.percent]), [['Poor', 1, 25], ['Good', 3, 75]])
})

test('declined grid answers are kept apart from the columns', () => {
  const stack = gridStack({ ...grid, config_json: { ...grid.config_json, opt_out: 'dont_know' } }, { Pace: { Good: 1, [OPT_OUT]: 1 } })
  assert.deepEqual(stack.columns.map((c) => [c.label, c.optOut]), [['Poor', false], ['Good', false], ["I don't know", true]])
  assert.equal(stack.rows[0].segments[2].percent, 50)
})

test('a number is checked before it is sent', () => {
  const question = { title: 'Age', question_type: 'number', required: true, config_json: { min: 18, max: 99, integer: true } }
  assert.equal(problemWith(question, 30), null)
  assert.equal(problemWith(question, undefined), 'Answer the required question: Age')
  assert.equal(problemWith(question, '3o'), 'Age: enter a number.')
  assert.equal(problemWith(question, 17), 'Age: enter a number from 18 to 99.')
  assert.equal(problemWith(question, 20.5), 'Age: enter a whole number.')
  assert.equal(problemWith({ ...question, required: false }, ''), null)
  assert.equal(problemWith({ title: 'Count', question_type: 'number', config_json: { min: 0 } }, -1), 'Count: enter a number of at least 0.')
})

test('a declined answer reads in words and is left out of the average', () => {
  const rating = { question_type: 'rating_scale', config_json: { max_rating: 5, opt_out: 'dont_know' } }
  assert.equal(answerText(OPT_OUT, rating), "I don't know")
  assert.equal(answerText({ Pace: OPT_OUT, Room: 'Good' }, { ...grid, config_json: { ...grid.config_json, opt_out: 'prefer_not' } }), 'Pace: I prefer not to answer; Room: Good')
  const chart = chartFor(rating, { 4: 2, [OPT_OUT]: 2 }, 4)
  assert.equal(chart.average, 4)
  assert.deepEqual(chart.rows.at(-1), { value: OPT_OUT, label: "I don't know", count: 2, percent: 50 })
  assert.equal(problemWith({ title: 'Age', question_type: 'number', required: true, config_json: {} }, OPT_OUT), null)
})
