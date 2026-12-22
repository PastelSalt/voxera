export const questionTypes = ['multiple_choice', 'multiple_select', 'short_answer', 'long_answer', 'true_false', 'yes_no_na', 'rating_scale', 'likert_scale', 'linear_scale', 'dropdown', 'checkbox', 'date', 'ranking', 'file_attachment', 'number', 'time', 'matrix']
export function defaultConfig(type) {
  if (['multiple_choice', 'multiple_select', 'dropdown', 'ranking'].includes(type)) return { options: ['Option 1', 'Option 2'] }
  if (type === 'likert_scale') return { scale_points: ['Disagree', 'Neutral', 'Agree'] }
  if (type === 'matrix') return { rows: ['Row 1', 'Row 2'], columns: ['Poor', 'Fair', 'Good'] }
  return {}
}

// The settings a question from the bank arrives with. Likert choices saved as `options` are still read.
export function bankConfig(type, stored) {
  const config = (typeof stored === 'string' ? JSON.parse(stored) : stored) || {}
  if (type === 'likert_scale' && !config.scale_points && config.options?.length) return { scale_points: config.options }
  return Object.keys(config).length ? config : defaultConfig(type)
}
