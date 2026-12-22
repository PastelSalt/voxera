import { useState } from 'react'
import { OPT_OUT, optOutLabel } from '../../services/answers'
import { endLabels } from '../../services/steps'
import { Alert, Box, Button, Checkbox, FormControlLabel, MenuItem, Radio, RadioGroup, Select, Stack, TextField, Typography } from '@mui/material'
// Each choice is a whole row to tap, and the chosen one is marked by border and background, which fill in from the mark.
const choice = { m: 0, px: 0.5, minHeight: 52, border: '2px solid', borderColor: 'brand.control', borderRadius: '4px',
  backgroundImage: (theme) => `linear-gradient(${theme.palette.brand.actionSoft}, ${theme.palette.brand.actionSoft})`,
  backgroundRepeat: 'no-repeat', backgroundSize: '0% 100%', transition: 'background-size 180ms ease-out, border-color 180ms ease-out',
  '& .MuiFormControlLabel-label': { fontWeight: 600, fontSize: '1.05rem', overflowWrap: 'anywhere' },
  '& .Mui-checked svg': { animation: 'mark-draw 220ms ease-out' },
  '&:has(:checked)': { borderColor: 'primary.main', backgroundSize: '100% 100%' } }

// Keeps what was typed, so that "1." or "-" can be finished, and sends a number once it reads as one.
function NumberInput({ question, value, onChange, disabled }) {
  const { min, max, integer } = question.config_json || {}
  const [text, setText] = useState(value === undefined ? '' : String(value))
  const hint = [integer && 'Whole numbers only.', min !== undefined && 'At least ' + min + '.', max !== undefined && 'At most ' + max + '.'].filter(Boolean).join(' ')
  return <TextField fullWidth disabled={disabled} value={value === undefined ? '' : text} helperText={hint || undefined}
    inputProps={{ 'aria-label': question.title, inputMode: min >= 0 ? (integer ? 'numeric' : 'decimal') : 'text' }}
    onChange={(e) => {
      const typed = e.target.value
      setText(typed)
      const number = Number(typed)
      onChange(typed.trim() === '' ? '' : Number.isFinite(number) ? number : typed)
    }} />
}

// A grid offers the same per row, and confirmations and uploads cannot be declined.
const declinable = (question) => question.config_json?.opt_out && !['matrix', 'checkbox', 'file_attachment'].includes(question.question_type)

export default function QuestionRenderer(props) {
  const { question, value, onChange, disabled = false } = props
  if (!declinable(question)) return <Answer {...props} />
  const declined = value === OPT_OUT
  return <Stack spacing={1}>
    <Answer {...props} value={declined ? undefined : value} disabled={disabled || declined} />
    <FormControlLabel label={optOutLabel(question.config_json)} sx={choice}
      control={<Checkbox disabled={disabled} checked={declined} onChange={(e) => onChange(e.target.checked ? OPT_OUT : undefined)} />} />
  </Stack>
}

function Answer({ question, value, onChange, onUpload, disabled = false }) {
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const c = question.config_json || {}
  const type = question.question_type
  const options = c.options || []
  const radio = (choices, convert = (v) => v, row = false) => <RadioGroup row={row} aria-label={question.title} value={value ?? ''} onChange={(e) => onChange(convert(e.target.value))} sx={{ gap: 1 }}>
    {choices.map(([v, label]) => <FormControlLabel key={v} value={v} disabled={disabled} control={<Radio />} label={label} sx={row ? { ...choice, pr: 1.5 } : choice} />)}
  </RadioGroup>
  if (type === 'multiple_choice') return radio(options.map((v) => [v, v]))
  if (type === 'true_false') return radio([['true', 'True'], ['false', 'False']], (v) => v === 'true')
  if (type === 'yes_no_na') return radio([['yes', 'Yes'], ['no', 'No'], ['na', 'N/A']])
  if (type === 'likert_scale') return radio((c.scale_points || []).map((v) => [v, v]))
  if (type === 'dropdown') return <Select fullWidth disabled={disabled} inputProps={{ 'aria-label': question.title }} value={value || ''} onChange={(e) => onChange(e.target.value)}><MenuItem value="" disabled>Select an option</MenuItem>{options.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}</Select>
  if (type === 'multiple_select') return <Stack gap={1}>{options.map((v) => <FormControlLabel key={v} label={v} sx={choice} control={<Checkbox disabled={disabled} checked={(value || []).includes(v)} onChange={(e) => onChange(e.target.checked ? [...(value || []), v] : (value || []).filter((x) => x !== v))} />} />)}</Stack>
  if (type === 'checkbox') return <FormControlLabel label="Confirm" sx={choice} control={<Checkbox disabled={disabled} checked={value === true} onChange={(e) => onChange(e.target.checked)} />} />
  if (type === 'rating_scale' || type === 'linear_scale') {
    const low = type === 'rating_scale' ? 1 : c.min ?? 0
    const high = type === 'rating_scale' ? c.max_rating || 5 : c.max ?? 10
    const numbers = Array.from({ length: high - low + 1 }, (_, i) => low + i)
    if (numbers.length <= 5) return radio(numbers.map((n) => [String(n), endLabels(question, n, low, high)]), Number)
    return <Box>
      {radio(numbers.map((n) => [String(n), String(n)]), Number, true)}
      {(c.low_label || c.high_label) && <Typography variant="body2" color="text.secondary" mt={1}>
        {[c.low_label && low + ' means ' + c.low_label, c.high_label && high + ' means ' + c.high_label].filter(Boolean).join('. ') + '.'}
      </Typography>}
    </Box>
  }
  if (type === 'ranking') {
    const items = value || options
    const move = (i, j) => { const next = [...items]; [next[i], next[j]] = [next[j], next[i]]; onChange(next) }
    return <Stack gap={1}>{items.map((v, i) => <Stack key={v} direction="row" alignItems="center" gap={1} sx={{ minHeight: 52, pl: 1.5, pr: 0.5, border: '2px solid', borderColor: 'brand.control', borderRadius: '4px' }}><Typography flex={1}>{i + 1}. {v}</Typography><Button color="inherit" aria-label={'Move ' + v + ' up'} disabled={disabled || !i} onClick={() => move(i, i - 1)}>Up</Button><Button color="inherit" aria-label={'Move ' + v + ' down'} disabled={disabled || i === items.length - 1} onClick={() => move(i, i + 1)}>Down</Button></Stack>)}
      {!value && <Button variant="outlined" color="inherit" disabled={disabled} onClick={() => onChange(items)}>Confirm order</Button>}
    </Stack>
  }
  if (type === 'number') return <NumberInput question={question} value={value} onChange={onChange} disabled={disabled} />
  if (type === 'matrix') return <Stack gap={2}>{(c.rows || []).map((row) => <Box component="fieldset" key={row} sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}>
    <Typography component="legend" variant="body2" sx={{ mb: 0.75, p: 0 }}>{row}</Typography>
    <RadioGroup row aria-label={question.title + ': ' + row} value={value?.[row] ?? ''} onChange={(e) => onChange({ ...value, [row]: e.target.value })} sx={{ gap: 1 }}>
      {[...(c.columns || []), ...(c.opt_out ? [OPT_OUT] : [])].map((column) => <FormControlLabel key={column} value={column} disabled={disabled} control={<Radio />} label={column === OPT_OUT ? optOutLabel(c) : column} sx={{ ...choice, pr: 1.5 }} />)}
    </RadioGroup>
  </Box>)}</Stack>
  if (type === 'file_attachment') return <Stack gap={1}>
    {(!c.mime_categories || c.mime_categories.includes('pdf')) && <Typography variant="body2" color="text.secondary">A PDF can carry your name in its document properties or pages. Check before uploading.</Typography>}
    {onUpload ? <input aria-label={question.title} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={disabled || uploading} onChange={async (e) => {
      const file = e.target.files?.[0]; if (!file) return
      setError(''); setUploading(true)
      try {
        if (file.size > Math.min(10, c.max_mb || 10) * 1048576) throw new Error('File exceeds the upload limit.')
        if ((value || []).length >= (c.max_files || 1)) throw new Error('Maximum file count reached.')
        const result = await onUpload(file); onChange([...(value || []), result.attachment_id])
      } catch (err) { setError(err.message) } finally { setUploading(false); e.target.value = '' }
    }} /> : <Typography>Uploads are unavailable in preview.</Typography>}
    {(value || []).map((id, i) => <Button key={id} disabled={disabled} onClick={() => onChange(value.filter((x) => x !== id))}>Remove file {i + 1}</Button>)}
    {error && <Alert severity="error">{error}</Alert>}
  </Stack>
  return <TextField fullWidth disabled={disabled} type={type === 'date' || type === 'time' ? type : 'text'} multiline={type === 'long_answer'} minRows={type === 'long_answer' ? 4 : undefined}
    value={value ?? ''} onChange={(e) => onChange(e.target.value)} inputProps={{ 'aria-label': question.title, maxLength: c.max_length, min: c.min_date, max: c.max_date }} />
}
