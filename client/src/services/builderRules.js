// What the builder needs to know about branching, tidying and wording. No React, so it can be tested alone.
import { OPT_OUT, optOutLabel } from './answers.js'

const all = (sections) => sections.flatMap((section) => section.questions || [])
const filled = (list) => (list || []).map((item) => String(item).trim()).filter(Boolean)
const range = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)

// A grid, a ranking or an upload has no single answer to compare with.
const NOT_TRIGGERS = ['matrix', 'ranking', 'file_attachment']

// The questions above this one whose answer can decide whether it is shown, with their numbers.
export function ruleTriggers(sections, id) {
  const questions = all(sections)
  const at = questions.findIndex((q) => q.id === id)
  return questions.slice(0, Math.max(0, at)).map((q, i) => ({ ...q, number: i + 1 })).filter((q) => !NOT_TRIGGERS.includes(q.question_type))
}

// The answers a question can give, with the value the API compares. Null when the answer is typed.
export function ruleChoices(question) {
  const { question_type: type, config_json: config = {} } = question
  const named = (values) => values.map((value) => ({ value, label: String(value) }))
  const choices = type === 'yes_no_na' ? [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'na', label: 'N/A' }]
    : type === 'true_false' ? [{ value: true, label: 'True' }, { value: false, label: 'False' }]
      : type === 'checkbox' ? [{ value: true, label: 'Confirmed' }, { value: false, label: 'Not confirmed' }]
        : type === 'rating_scale' ? named(range(1, config.max_rating || 5))
          : type === 'linear_scale' ? named(range(config.min ?? 0, config.max ?? 10))
            : type === 'likert_scale' ? named(filled(config.scale_points))
              : ['multiple_choice', 'multiple_select', 'dropdown'].includes(type) ? named(filled(config.options)) : null
  if (!config.opt_out) return choices
  return [...(choices || []), { value: OPT_OUT, label: optOutLabel(config) }]
}

// Drops rules whose question is no longer above them.
export function pruneRules(sections) {
  let removed = 0
  const next = sections.map((section) => ({ ...section, questions: section.questions.map((q) => {
    const rule = q.visibility_rule
    if (!rule?.question_id || ruleTriggers(sections, q.id).some((t) => t.id === rule.question_id)) return q
    removed += 1
    return { ...q, visibility_rule: null }
  }) }))
  return { sections: next, removed }
}

// A new type gives different answers, so rules that waited on the old ones no longer mean anything.
export function dropRulesFor(sections, id) {
  let removed = 0
  const next = sections.map((section) => ({ ...section, questions: section.questions.map((q) => {
    if (q.visibility_rule?.question_id !== id) return q
    removed += 1
    return { ...q, visibility_rule: null }
  }) }))
  return { sections: next, removed }
}

export function ruleProblem(sections) {
  const questions = all(sections)
  for (const [index, q] of questions.entries()) {
    const rule = q.visibility_rule
    if (!rule?.question_id) continue
    const trigger = questions.find((other) => other.id === rule.question_id)
    // A typed answer is free; a chosen one must still be on the list.
    const choices = trigger && !['short_answer', 'long_answer', 'number', 'time', 'date'].includes(trigger.question_type) ? ruleChoices(trigger) : null
    const usable = rule.value !== undefined && rule.value !== null && rule.value !== ''
    if (!usable || (choices && !choices.some((c) => c.value === rule.value))) return 'Question ' + (index + 1) + ': choose the answer that shows it.'
  }
  return null
}

export function cleanConfig(config = {}) {
  const next = { ...config }
  for (const key of ['options', 'scale_points', 'rows', 'columns']) if (next[key]) next[key] = filled(next[key])
  return next
}

export const cleanSections = (sections) => sections.map((section) => ({ ...section,
  questions: section.questions.map((q) => ({ ...q, config_json: cleanConfig(q.config_json) })) }))

const IDENTIFYING = /\b(your (full |first |last )?name|e-?mail|phone|mobile number|home address|(student|employee) (id|number)|id number|date of birth|birthday)\b|^\s*(full )?name\b/i
const LEADING = /^\s*(don['’]t|doesn['’]t|wouldn['’]t|isn['’]t|aren['’]t|do you agree|would you agree)\b|\bhow (great|good|excellent|amazing)\b/i

// Advice about wording. None of it stops a question from being saved or published.
export function writingHints(question, mode) {
  const title = question.title || ''
  const hints = []
  const add = (id, text) => hints.push({ id, text })
  if (/\s(and|and\/or)\s/i.test(title)) add('double', 'This may ask two things at once. If someone could answer them differently, make two questions.')
  if (LEADING.test(title)) add('leading', 'This wording leans towards an answer. Ask it neutrally.')
  if (title.length > 200) add('long', 'This is long to read. Put the background in the section or description.')
  if (mode !== 'identified' && (IDENTIFYING.test(title) || question.config_json?.pattern_preset === 'email')) {
    add('identifying', 'This asks for something that identifies a person, so their other answers would no longer be anonymous.')
  }
  return hints
}

// The same four the API asks for before a form can go out.
const BEFORE_PUBLISHING = [['controller_name', 'who is asking'], ['controller_contact', 'a contact for participants'],
  ['retention_days', 'how many days answers are kept'], ['consent_notice', 'a consent notice']]

export const missingForPublish = (configuration = {}) => BEFORE_PUBLISHING
  .filter(([key]) => !String(configuration[key] ?? '').trim()).map(([, name]) => name)

const TYPED = { short_answer: 'Written answer', long_answer: 'Written answer', number: 'A number', date: 'A date', time: 'A time', file_attachment: 'A file upload' }

// What a question that is not being edited says about its answers.
export function previewLines(question) {
  const { question_type: type, config_json: config = {} } = question
  const lines = []
  if (type === 'matrix') lines.push('Rows: ' + filled(config.rows).join(', '), 'Columns: ' + filled(config.columns).join(', '))
  else if (type === 'ranking') lines.push('Put in order: ' + filled(config.options).join(', '))
  else if (TYPED[type]) lines.push(TYPED[type])
  else if (type === 'rating_scale' || type === 'linear_scale') {
    const low = type === 'rating_scale' ? 1 : config.min ?? 0
    const high = type === 'rating_scale' ? config.max_rating || 5 : config.max ?? 10
    lines.push(low + ' to ' + high)
    const ends = [config.low_label && low + ' is ' + config.low_label, config.high_label && high + ' is ' + config.high_label].filter(Boolean)
    if (ends.length) lines.push(ends.join(', '))
  } else lines.push(ruleChoices({ question_type: type, config_json: { ...config, opt_out: undefined } })?.map((c) => c.label).join(', ') || 'No answers set up')
  if (config.opt_out) lines.push('Can be declined')
  return lines
}
