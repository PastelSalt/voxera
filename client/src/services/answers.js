// The stored answer of someone who says they do not know, or prefer not to say.
export const OPT_OUT = '__opt_out__'

export const OPT_OUT_LABELS = { dont_know: "I don't know", prefer_not: 'I prefer not to answer' }
export const optOutLabel = (config) => OPT_OUT_LABELS[config?.opt_out] || OPT_OUT_LABELS.prefer_not

// Whether a question has been answered. Zero is an answer; an unticked confirmation box is not.
export function isAnswered(question, value) {
  if (value === undefined || value === null || value === '') return false
  if (question.question_type === 'checkbox') return value === true
  if (Array.isArray(value)) return value.length > 0
  if (question.question_type === 'matrix') return (question.config_json?.rows || []).every((row) => value[row])
  return true
}

function numberProblem({ min, max, integer } = {}, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'enter a number.'
  const low = min ?? null
  const high = max ?? null
  if ((low !== null && value < low) || (high !== null && value > high)) {
    if (low !== null && high !== null) return 'enter a number from ' + low + ' to ' + high + '.'
    return low !== null ? 'enter a number of at least ' + low + '.' : 'enter a number of at most ' + high + '.'
  }
  return integer && !Number.isInteger(value) ? 'enter a whole number.' : null
}

// What stops these answers from being sent, or null. The server checks the same rules again.
export function problemWith(question, value) {
  if (!isAnswered(question, value)) return question.required ? 'Answer the required question: ' + question.title : null
  const problem = question.question_type === 'number' && value !== OPT_OUT ? numberProblem(question.config_json, value) : null
  return problem ? question.title + ': ' + problem : null
}
