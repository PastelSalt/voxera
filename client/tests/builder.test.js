import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bankConfig } from '../src/services/builderService.js'
import { cleanSections, dropRulesFor, missingForPublish, previewLines, pruneRules, ruleChoices, ruleProblem, ruleTriggers, writingHints } from '../src/services/builderRules.js'

test('a likert question saved in the bank keeps its choices', () => {
  const points = ['Disagree', 'Neutral', 'Agree']
  assert.deepEqual(bankConfig('likert_scale', { scale_points: points }), { scale_points: points })
  // Questions saved before the fix stored them as options.
  assert.deepEqual(bankConfig('likert_scale', { options: points }), { scale_points: points })
  assert.deepEqual(bankConfig('likert_scale', JSON.stringify({ options: points })), { scale_points: points })
})

test('other bank questions keep their settings, and a new one gets the defaults', () => {
  assert.deepEqual(bankConfig('rating_scale', { max_rating: 7 }), { max_rating: 7 })
  assert.deepEqual(bankConfig('multiple_choice', null), { options: ['Option 1', 'Option 2'] })
})

const question = (id, type, more = {}) => ({ id, title: id, question_type: type, config_json: {}, ...more })
const survey = (...questions) => [{ id: 's1', questions }]

test('only earlier questions with a comparable answer can show another', () => {
  const sections = survey(question('a', 'yes_no_na'), question('b', 'matrix'), question('c', 'file_attachment'), question('d', 'short_answer'))
  assert.deepEqual(ruleTriggers(sections, 'd').map((t) => [t.id, t.number]), [['a', 1]])
  assert.deepEqual(ruleTriggers(sections, 'a'), [])
})

test('the answer that shows a question keeps the type the server compares', () => {
  assert.deepEqual(ruleChoices(question('a', 'true_false')).map((c) => c.value), [true, false])
  assert.deepEqual(ruleChoices(question('a', 'rating_scale', { config_json: { max_rating: 3 } })).map((c) => c.value), [1, 2, 3])
  assert.deepEqual(ruleChoices(question('a', 'multiple_choice', { config_json: { options: ['Yes', '', 'No'] } })).map((c) => c.value), ['Yes', 'No'])
  assert.equal(ruleChoices(question('a', 'short_answer')), null)
})

test('a rule whose question moved below it or went away is removed', () => {
  const rule = { question_id: 'a', operator: 'equals', value: 'yes' }
  const moved = pruneRules(survey(question('b', 'short_answer', { visibility_rule: rule }), question('a', 'yes_no_na')))
  assert.equal(moved.removed, 1)
  assert.equal(moved.sections[0].questions[0].visibility_rule, null)
  assert.equal(pruneRules(survey(question('a', 'yes_no_na'), question('b', 'short_answer', { visibility_rule: rule }))).removed, 0)
})

test('a rule without a usable answer is reported', () => {
  const trigger = question('a', 'yes_no_na')
  const shown = (value) => survey(trigger, question('b', 'short_answer', { visibility_rule: { question_id: 'a', operator: 'equals', value } }))
  assert.equal(ruleProblem(shown(undefined)), 'Question 2: choose the answer that shows it.')
  assert.equal(ruleProblem(shown('maybe')), 'Question 2: choose the answer that shows it.')
  assert.equal(ruleProblem(shown('no')), null)
})

test('blank lines typed into choices are not saved', () => {
  const [section] = cleanSections(survey(question('a', 'matrix', { config_json: { rows: ['Pace', ''], columns: ['Poor', ' ', 'Good'] } })))
  assert.deepEqual(section.questions[0].config_json, { rows: ['Pace'], columns: ['Poor', 'Good'] })
})

test('writing hints flag double, leading and identifying questions', () => {
  const hints = (title, mode = 'fully_anonymous', config = {}) => writingHints({ title, config_json: config }, mode).map((h) => h.id)
  assert.deepEqual(hints('How clear was the talk?'), [])
  assert.deepEqual(hints('Was the talk clear and useful?'), ['double'])
  assert.deepEqual(hints("Don't you think the talk was clear?"), ['leading'])
  assert.deepEqual(hints('What is your email address?'), ['identifying'])
  assert.deepEqual(hints('Where can we reach you?', 'fully_anonymous', { pattern_preset: 'email' }), ['identifying'])
  assert.deepEqual(hints('What is your student number?', 'identified'), [])
  assert.deepEqual(hints('x'.repeat(201)), ['long'])
})

test('changing what a question asks removes the rules that waited on its old answers', () => {
  const rule = { question_id: 'a', operator: 'equals', value: 'yes' }
  const sections = survey(question('a', 'matrix'), question('b', 'short_answer', { visibility_rule: rule }), question('c', 'short_answer'))
  const changed = dropRulesFor(sections, 'a')
  assert.equal(changed.removed, 1)
  assert.equal(changed.sections[0].questions[1].visibility_rule, null)
  assert.equal(dropRulesFor(sections, 'c').removed, 0)
})

test('the builder names what participants must still be told before publishing', () => {
  assert.deepEqual(missingForPublish({}), ['who is asking', 'a contact for participants', 'how many days answers are kept', 'a consent notice'])
  assert.deepEqual(missingForPublish({ controller_name: 'Team', controller_contact: '  ', retention_days: 90, consent_notice: 'Yes' }), ['a contact for participants'])
  assert.deepEqual(missingForPublish({ controller_name: 'Team', controller_contact: 'a@b.test', retention_days: 90, consent_notice: 'Yes' }), [])
})

test('a question that is not being edited shows its answers in a line or two', () => {
  assert.deepEqual(previewLines(question('a', 'multiple_choice', { config_json: { options: ['Talks', '', 'Food'] } })), ['Talks, Food'])
  assert.deepEqual(previewLines(question('b', 'matrix', { config_json: { rows: ['Pace', 'Room'], columns: ['Poor', 'Good'] } })), ['Rows: Pace, Room', 'Columns: Poor, Good'])
  assert.deepEqual(previewLines(question('c', 'rating_scale', { config_json: { max_rating: 3, low_label: 'Poor', high_label: 'Great' } })), ['1 to 3', '1 is Poor, 3 is Great'])
  assert.deepEqual(previewLines(question('d', 'long_answer')), ['Written answer'])
  assert.deepEqual(previewLines(question('e', 'yes_no_na', { config_json: { opt_out: 'dont_know' } })), ['Yes, No, N/A', 'Can be declined'])
})
