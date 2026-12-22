import { MenuItem, Stack, TextField, Typography } from '@mui/material'
import { ruleChoices } from '../../services/builderRules'

const TYPED = ['short_answer', 'long_answer', 'number', 'time', 'date']
const operators = (type) => type === 'multiple_select' ? [['contains', 'includes']]
  : TYPED.includes(type) && type !== 'number' ? [['equals', 'is'], ['not_equals', 'is not'], ['contains', 'contains']]
    : [['equals', 'is'], ['not_equals', 'is not']]
const title = (q) => q.number + '. ' + (q.title || 'Untitled question')

// "Show this question only when an earlier answer is..."
export default function RuleFields({ rule, triggers, disabled, onChange }) {
  const trigger = triggers.find((t) => t.id === rule?.question_id)
  const choices = trigger ? ruleChoices(trigger) : null
  // A typed answer is entered as text, apart from the offer to decline.
  const typed = trigger && TYPED.includes(trigger.question_type)
  const index = choices ? choices.findIndex((c) => c.value === rule.value) : -1
  const pick = (id) => {
    const next = triggers.find((t) => t.id === id)
    onChange(next ? { question_id: id, operator: operators(next.question_type)[0][0] } : null)
  }
  // Said in plain text: a greyed-out menu with a note under it is hard to read.
  if (!triggers.length) return <Typography variant="body2" color="text.secondary">To show this question only for some answers, add a question above it.</Typography>
  return <Stack spacing={1.5}>
    <TextField select size="small" label="Show this question" disabled={disabled} value={trigger?.id || ''} SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}
      onChange={(e) => pick(e.target.value)}>
      <MenuItem value="">Always</MenuItem>
      {triggers.map((t) => <MenuItem key={t.id} value={t.id}>{'Only when ' + title(t)}</MenuItem>)}
    </TextField>
    {trigger && <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5}>
      <TextField select size="small" label="Condition" disabled={disabled} sx={{ minWidth: 140 }} value={rule.operator || 'equals'} onChange={(e) => onChange({ ...rule, operator: e.target.value })}>
        {operators(trigger.question_type).map(([value, text]) => <MenuItem key={value} value={value}>{text}</MenuItem>)}
      </TextField>
      {typed ? <TextField size="small" fullWidth label="Answer" disabled={disabled} value={rule.value ?? ''}
        onChange={(e) => {
          const text = e.target.value
          // The server compares numbers as numbers.
          onChange({ ...rule, value: trigger.question_type === 'number' && text.trim() !== '' && Number.isFinite(Number(text)) ? Number(text) : text })
        }} />
        : <TextField select size="small" fullWidth label="Answer" disabled={disabled} value={index >= 0 ? index : ''} onChange={(e) => onChange({ ...rule, value: choices[e.target.value].value })}>
          {(choices || []).map((c, i) => <MenuItem key={String(c.value)} value={i}>{c.label}</MenuItem>)}
        </TextField>}
    </Stack>}
  </Stack>
}
