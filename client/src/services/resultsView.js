// Turns the API's answer counts into chart rows, and stored answers into readable text.
const FIXED = { true_false: ['true', 'false'], checkbox: ['true', 'false'], yes_no_na: ['yes', 'no', 'na'] }
const NUMERIC = ['rating_scale', 'linear_scale']

const range = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => String(from + i))

function choiceName(value, type) {
  if (type === 'checkbox') return value === 'true' ? 'Checked' : 'Not checked'
  if (type === 'true_false') return value === 'true' ? 'True' : 'False'
  if (type === 'yes_no_na') return value === 'na' ? 'N/A' : value === 'yes' ? 'Yes' : 'No'
  if (type === 'rating_scale') return value === '1' ? '1 star' : value + ' stars'
  return value
}

export function chartFor(question, counts, answered) {
  const type = question?.question_type
  const config = question?.config_json || {}
  const scale = type === 'rating_scale' ? range(1, config.max_rating || 5)
    : type === 'linear_scale' ? range(config.min ?? 0, config.max ?? 10)
      : FIXED[type] || (type === 'likert_scale' ? config.scale_points : config.options) || []
  const values = [...new Set([...scale.map(String), ...Object.keys(counts)])]
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  // One person can tick several boxes, so each bar is a share of the people, not of the ticks.
  const base = type === 'multiple_select' ? answered : total
  const rows = values.map((value) => {
    const count = counts[value] || 0
    return { value, label: choiceName(value, type), count, percent: base ? Math.round((count / base) * 100) : 0 }
  })
  const numeric = NUMERIC.includes(type) && total > 0
  return {
    rows,
    average: numeric ? Math.round((rows.reduce((sum, r) => sum + Number(r.value) * r.count, 0) / total) * 10) / 10 : null,
    max: numeric ? Number(scale.at(-1)) : null,
  }
}

export function answerText(value, question) {
  const type = question?.question_type
  if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) return 'No answer'
  if (type === 'file_attachment') return value.length === 1 ? '1 file attached' : value.length + ' files attached'
  if (Array.isArray(value)) return value.join(', ')
  if (type === 'checkbox') return value ? 'Confirmed' : 'Not confirmed'
  if (type === 'true_false' || type === 'yes_no_na') return choiceName(String(value), type)
  if (type === 'rating_scale') return value + ' of ' + (question.config_json?.max_rating || 5)
  return String(value)
}
