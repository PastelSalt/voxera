// Which questions are shown for these answers. The server applies the same rules.
export function visibleQuestions(assessment, answers) {
  return (assessment?.sections || []).flatMap((s) => s.questions || []).filter((q) => {
    const rule = q.visibility_rule
    if (!rule?.question_id) return true
    const value = answers[rule.question_id]
    if (rule.operator === 'not_equals') return value !== rule.value
    if (rule.operator === 'contains') return Array.isArray(value) ? value.includes(rule.value) : typeof value === 'string' && value.includes(String(rule.value))
    return value === rule.value
  })
}
