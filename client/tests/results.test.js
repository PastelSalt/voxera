import test from 'node:test'
import assert from 'node:assert/strict'
import { label } from '../src/services/labels.js'
import { answerText, chartFor } from '../src/services/resultsView.js'

test('stored values read as plain words', () => {
  assert.equal(label('fully_anonymous'), 'Fully anonymous')
  assert.equal(label('anonymous_visible_membership'), 'Anonymous, visible membership')
  assert.equal(label('rating_scale'), 'Rating scale')
  assert.equal(label('yes_no_na'), 'Yes, no or N/A')
  assert.equal(label('csv'), 'CSV')
  assert.equal(label('something_new'), 'Something new')
  assert.equal(label(undefined), '')
})

test('a rating chart shows the whole scale in order, with an average', () => {
  const chart = chartFor({ question_type: 'rating_scale', config_json: { max_rating: 5 } }, { 5: 2, 3: 1, 4: 3 }, 6)
  assert.deepEqual(chart.rows.map((r) => [r.label, r.count]), [['1 star', 0], ['2 stars', 0], ['3 stars', 1], ['4 stars', 3], ['5 stars', 2]])
  assert.equal(chart.rows[3].percent, 50)
  assert.equal(chart.average, 4.2)
  assert.equal(chart.max, 5)
})

test('choices keep their defined order and a multi-select counts against everyone who answered', () => {
  const chart = chartFor({ question_type: 'multiple_select', config_json: { options: ['Talks', 'Food', 'Venue'] } }, { Venue: 4, Talks: 2 }, 4)
  assert.deepEqual(chart.rows.map((r) => [r.label, r.count, r.percent]), [['Talks', 2, 50], ['Food', 0, 0], ['Venue', 4, 100]])
  assert.equal(chart.average, null)
})

test('yes/no and true/false keys read as words', () => {
  assert.deepEqual(chartFor({ question_type: 'yes_no_na' }, { yes: 1, na: 1 }, 2).rows.map((r) => r.label), ['Yes', 'No', 'N/A'])
  assert.deepEqual(chartFor({ question_type: 'true_false' }, { true: 3 }, 3).rows.map((r) => [r.label, r.count]), [['True', 3], ['False', 0]])
})

test('an answer is written the way it was chosen', () => {
  assert.equal(answerText(true, { question_type: 'true_false' }), 'True')
  assert.equal(answerText(true, { question_type: 'checkbox' }), 'Confirmed')
  assert.equal(answerText('na', { question_type: 'yes_no_na' }), 'N/A')
  assert.equal(answerText(['A', 'B'], { question_type: 'multiple_select' }), 'A, B')
  assert.equal(answerText(['id-1'], { question_type: 'file_attachment' }), '1 file attached')
  assert.equal(answerText(undefined, {}), 'No answer')
  assert.equal(answerText(4, { question_type: 'rating_scale', config_json: {} }), '4 of 5')
})
