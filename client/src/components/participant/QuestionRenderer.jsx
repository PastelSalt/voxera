import { useState } from 'react'
import { Alert, Button, Checkbox, FormControlLabel, MenuItem, Radio, RadioGroup, Rating, Select, Stack, TextField, Typography } from '@mui/material'
export default function QuestionRenderer({ question, value, onChange, onUpload, disabled = false }) {
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const c = question.config_json || {}
  const type = question.question_type
  const options = c.options || []
  const radio = (choices, convert = (v) => v) => <RadioGroup aria-label={question.title} value={value ?? ''} onChange={(e) => onChange(convert(e.target.value))}>
    {choices.map(([v, label]) => <FormControlLabel key={v} value={v} disabled={disabled} control={<Radio />} label={label} />)}
  </RadioGroup>
  if (type === 'multiple_choice') return radio(options.map((v) => [v, v]))
  if (type === 'true_false') return radio([['true', 'True'], ['false', 'False']], (v) => v === 'true')
  if (type === 'yes_no_na') return radio([['yes', 'Yes'], ['no', 'No'], ['na', 'N/A']])
  if (type === 'likert_scale') return radio((c.scale_points || []).map((v) => [v, v]))
  if (type === 'dropdown') return <Select fullWidth disabled={disabled} inputProps={{ 'aria-label': question.title }} value={value || ''} onChange={(e) => onChange(e.target.value)}><MenuItem value="" disabled>Select an option</MenuItem>{options.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}</Select>
  if (type === 'multiple_select') return <Stack>{options.map((v) => <FormControlLabel key={v} label={v} control={<Checkbox disabled={disabled} checked={(value || []).includes(v)} onChange={(e) => onChange(e.target.checked ? [...(value || []), v] : (value || []).filter((x) => x !== v))} />} />)}</Stack>
  if (type === 'checkbox') return <FormControlLabel label="Confirm" control={<Checkbox disabled={disabled} checked={value === true} onChange={(e) => onChange(e.target.checked)} />} />
  if (type === 'rating_scale') return <Rating disabled={disabled} aria-label={question.title} value={value ?? null} max={c.max_rating || 5} onChange={(_, v) => onChange(v)} />
  if (type === 'linear_scale') return radio(Array.from({ length: (c.max ?? 10) - (c.min ?? 0) + 1 }, (_, i) => {
    const n = (c.min ?? 0) + i
    return [String(n), String(n)]
  }), Number)
  if (type === 'ranking') {
    const items = value || options
    const move = (i, j) => { const next = [...items]; [next[i], next[j]] = [next[j], next[i]]; onChange(next) }
    return <Stack>{items.map((v, i) => <Stack key={v} direction="row" alignItems="center"><Typography flex={1}>{i + 1}. {v}</Typography><Button disabled={disabled || !i} onClick={() => move(i, i - 1)}>Up</Button><Button disabled={disabled || i === items.length - 1} onClick={() => move(i, i + 1)}>Down</Button></Stack>)}
      {!value && <Button disabled={disabled} onClick={() => onChange(items)}>Confirm order</Button>}
    </Stack>
  }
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
  return <TextField fullWidth disabled={disabled} type={type === 'date' ? 'date' : 'text'} multiline={type === 'long_answer'} minRows={type === 'long_answer' ? 4 : undefined}
    value={value ?? ''} onChange={(e) => onChange(e.target.value)} inputProps={{ 'aria-label': question.title, maxLength: c.max_length, min: c.min_date, max: c.max_date }} />
}
