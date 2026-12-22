// Answering goes one question at a time. No React, so the order can be tested alone.
import { visibleQuestions } from './visibility.js'

export function stepsOf(assessment, answers) {
  const titles = new Map((assessment?.sections || []).flatMap((s) => (s.questions || []).map((q) => [q.id, s.title])))
  const named = (assessment?.sections || []).filter((s) => s.questions?.length).length > 1
  return visibleQuestions(assessment, answers).map((q) => ({ ...q, section: named ? titles.get(q.id) : null }))
}

// Where the person is, kept as a question id so that follow-ups appearing above do not move it.
export const stepAt = (steps, id) => Math.max(0, steps.findIndex((step) => step.id === id))

// Whether an answer changed from the review revealed a question that still has to be seen.
export const waitsFor = (steps, seen) => steps.some((step) => !seen.includes(step.id))

// "1, Not at all" for the two ends of a scale, the bare number between them.
export function endLabels(question, value, low, high) {
  const { low_label: first, high_label: last } = question.config_json || {}
  const name = value === low ? first : value === high ? last : null
  return name ? value + ', ' + name : String(value)
}

// Which way a question moves on screen.
export const stepDirection = (from, to) => to < from ? 'step-back' : 'step-forward'
