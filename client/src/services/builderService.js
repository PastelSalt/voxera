export const questionTypes = ['multiple_choice', 'multiple_select', 'short_answer', 'long_answer', 'true_false', 'yes_no_na', 'rating_scale', 'likert_scale', 'linear_scale', 'dropdown', 'checkbox', 'date', 'ranking', 'file_attachment']
export function defaultConfig(type) {
  if (['multiple_choice', 'multiple_select', 'dropdown', 'ranking'].includes(type)) return { options: ['Option 1', 'Option 2'] }
  if (type === 'likert_scale') return { scale_points: ['Disagree', 'Neutral', 'Agree'] }
  return {}
}
