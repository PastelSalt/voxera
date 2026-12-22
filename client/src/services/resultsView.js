// Turns the API's answer counts into chart rows, and stored answers into readable text.
import { OPT_OUT, optOutLabel } from './answers.js'
import { endLabels } from './steps.js'

const FIXED = { true_false: ['true', 'false'], checkbox: ['true', 'false'], yes_no_na: ['yes', 'no', 'na'] }
const NUMERIC = ['rating_scale', 'linear_scale']

const range = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => String(from + i))

function choiceName(value, type) {
  if (type === 'checkbox') return value === 'true' ? 'Checked' : 'Not checked'
  if (type === 'true_false') return value === 'true' ? 'True' : 'False'
  if (type === 'yes_no_na') return value === 'na' ? 'N/A' : value === 'yes' ? 'Yes' : 'No'
  return value
}

export function chartFor(question, counts, answered) {
  const type = question?.question_type
  const config = question?.config_json || {}
  const scale = type === 'rating_scale' ? range(1, config.max_rating || 5)
    : type === 'linear_scale' ? range(config.min ?? 0, config.max ?? 10)
      : FIXED[type] || (type === 'likert_scale' ? config.scale_points : config.options) || []
  const values = [...new Set([...scale.map(String), ...Object.keys(counts).filter((v) => v !== OPT_OUT), ...(OPT_OUT in counts ? [OPT_OUT] : [])])]
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  // One person can tick several boxes, so each bar is a share of the people, not of the ticks.
  const base = type === 'multiple_select' ? answered : total
  const name = (value) => value === OPT_OUT ? optOutLabel(config)
    : NUMERIC.includes(type) ? endLabels(question, Number(value), Number(scale[0]), Number(scale.at(-1))) : choiceName(value, type)
  const rows = values.map((value) => {
    const count = counts[value] || 0
    return { value, label: name(value), count, percent: base ? Math.round((count / base) * 100) : 0 }
  })
  // Someone who declined gave no number to average.
  const scored = rows.filter((r) => r.value !== OPT_OUT)
  const answers = scored.reduce((sum, r) => sum + r.count, 0)
  const numeric = NUMERIC.includes(type) && answers > 0
  return {
    rows,
    average: numeric ? Math.round((scored.reduce((sum, r) => sum + Number(r.value) * r.count, 0) / answers) * 10) / 10 : null,
    max: numeric ? Number(scale.at(-1)) : null,
  }
}

// A grid is one chart: a bar for each row, split by column, so the rows can be compared.
export function gridStack(question, rowCounts) {
  const { rows = [], columns = [], opt_out: optOut } = question?.config_json || {}
  const row = { question_type: 'multiple_choice', config_json: { options: columns, opt_out: optOut } }
  const declined = rows.some((title) => rowCounts?.[title]?.[OPT_OUT])
  const heads = [...columns.map((value) => ({ value, label: value, optOut: false })),
    ...(declined || optOut ? [{ value: OPT_OUT, label: optOutLabel(question.config_json), optOut: true }] : [])]
  return {
    columns: heads,
    rows: rows.map((title) => {
      const counts = rowCounts?.[title] || {}
      const chart = chartFor(row, counts, 0)
      const segments = heads.map((head) => chart.rows.find((r) => r.value === head.value) || { value: head.value, label: head.label, count: 0, percent: 0 })
      return { title, total: segments.reduce((sum, c) => sum + c.count, 0), segments }
    }),
  }
}

// The few numbers worth reading first. While answers are held back, only how many there are.
export function tally(data, questions, issued) {
  const figures = [{ label: 'Accepted responses', value: String(data.accepted_responses_count) }]
  if (data.weighted_score_avg !== null && data.weighted_score_avg !== undefined) figures.push({ label: 'Average score', value: data.weighted_score_avg + '%' })
  if (data.suppressed) return figures
  const rating = questions.find((q) => q.question_type === 'rating_scale' && data.distributions?.[q.id])
  const chart = rating && chartFor(rating, data.distributions[rating.id], data.accepted_responses_count)
  if (chart?.average != null) figures.push({ label: 'Average: ' + rating.title, value: chart.average + ' of ' + chart.max })
  if (issued > 0 && data.accepted_responses_count <= issued) {
    figures.push({ label: 'Of ' + issued + ' invitations answered', value: Math.round((data.accepted_responses_count / issued) * 100) + '%' })
  }
  return figures
}

export function answerText(value, question) {
  const type = question?.question_type
  if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) return 'No answer'
  const said = (answer) => answer === OPT_OUT ? optOutLabel(question?.config_json) : answer
  if (value === OPT_OUT) return said(value)
  if (type === 'matrix') {
    const given = (question.config_json?.rows || []).filter((row) => value[row])
    return given.length ? given.map((row) => row + ': ' + said(value[row])).join('; ') : 'No answer'
  }
  if (type === 'file_attachment') return value.length === 1 ? '1 file attached' : value.length + ' files attached'
  if (Array.isArray(value)) return value.join(', ')
  if (type === 'checkbox') return value ? 'Confirmed' : 'Not confirmed'
  if (type === 'true_false' || type === 'yes_no_na') return choiceName(String(value), type)
  if (type === 'rating_scale') {
    const high = question.config_json?.max_rating || 5
    const named = endLabels(question, value, 1, high).slice(String(value).length)
    return value + ' of ' + high + named
  }
  return String(value)
}
