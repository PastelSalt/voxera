import { test } from 'node:test'
import assert from 'node:assert/strict'
import { COMMENTS, COUNTS, GRID_COUNTS, RESPONDENTS, SAMPLE } from '../src/services/sampleSurvey.js'
import { chartFor, gridStack } from '../src/services/resultsView.js'

const questions = SAMPLE.sections.flatMap((section) => section.questions)
const byId = Object.fromEntries(questions.map((question) => [question.id, question]))
const total = (counts) => Object.values(counts).reduce((sum, count) => sum + count, 0)

test('the sample survey says who is asking and that answers are anonymous', () => {
  assert.equal(SAMPLE.participation_mode, 'fully_anonymous')
  assert.match(SAMPLE.about.controller_name, /sample/i)
})

test('every sample result adds up to the people who answered', () => {
  for (const [id, counts] of Object.entries(COUNTS)) {
    assert.equal(total(counts), RESPONDENTS, id)
  }
  for (const [id, rows] of Object.entries(GRID_COUNTS)) {
    assert.deepEqual(Object.keys(rows), byId[id].config_json.rows, id)
    for (const row of gridStack(byId[id], rows).rows) assert.equal(row.total, RESPONDENTS, row.title)
  }
})

test('sample results hold to the release rules the app applies', () => {
  assert.ok(RESPONDENTS >= SAMPLE.about.min_group_size)
  // Written answers are held to a higher number.
  assert.ok(RESPONDENTS >= 10)
  assert.ok(COMMENTS.length > 0 && COMMENTS.length <= RESPONDENTS)
})

test('counted answers are answers the question offers', () => {
  for (const [id, counts] of Object.entries(COUNTS)) {
    const offered = chartFor(byId[id], {}, 0).rows.map((row) => row.value)
    for (const value of Object.keys(counts)) assert.ok(offered.includes(value), `${id}: ${value}`)
  }
})
