import { Box, Stack, TextField, Typography } from '@mui/material'
import { OPT_OUT } from '../../services/answers'
import { ruleChoices } from '../../services/builderRules'

const POINTED = ['multiple_choice', 'dropdown', 'likert_scale', 'yes_no_na', 'true_false', 'checkbox']
const SCALES = ['rating_scale', 'linear_scale']

// Points from 0 to 100 for each choice, and how much the question counts in the average.
export default function ScoreFields({ question: q, disabled, onChange }) {
  const scores = q.config_json?.scores || {}
  if (!POINTED.includes(q.question_type) && !SCALES.includes(q.question_type)) {
    return <Typography variant="body2" color="text.secondary">This type of question is not scored.</Typography>
  }
  const points = (label, text) => onChange((x) => {
    const next = { ...x.config_json?.scores }
    if (text === '') delete next[label]
    else next[label] = Math.min(100, Math.max(0, Number(text)))
    x.config_json = { ...x.config_json, scores: next }
  })
  return <Stack spacing={1.5}>
    <TextField type="number" size="small" label="Weight in the score" helperText="0 leaves this question out." disabled={disabled} inputProps={{ min: 0, max: 100, step: 'any' }}
      value={q.weight ?? 1} onChange={(e) => onChange((x) => { x.weight = e.target.value === '' ? 0 : Math.min(100, Math.max(0, Number(e.target.value))) })} />
    {SCALES.includes(q.question_type)
      ? <Typography variant="body2" color="text.secondary">Scored from the lowest answer (0) to the highest (100).</Typography>
      : <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
        {ruleChoices(q).filter((c) => c.value !== OPT_OUT).map((c) => <TextField key={String(c.value)} type="number" size="small" label={'Points: ' + c.label} disabled={disabled}
          inputProps={{ min: 0, max: 100 }} value={scores[String(c.value)] ?? ''} onChange={(e) => points(String(c.value), e.target.value)} />)}
      </Box>}
  </Stack>
}
