import { Checkbox, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material'
import { OPT_OUT_LABELS } from '../../services/answers'

// Each editor changes a copy of the question's settings through `onChange((config) => { ... })`.
const lines = (value) => (value || []).join('\n')
const set = (onChange, key, value) => onChange((config) => {
  if (value === undefined || value === '' || value === false) delete config[key]
  else config[key] = value
})

function List({ label, name, config, disabled, onChange }) {
  return <TextField multiline size="small" label={label} disabled={disabled} value={lines(config[name])}
    onChange={(e) => onChange((next) => { next[name] = e.target.value.split('\n') })} />
}

export function ChoiceFields({ type, config, disabled, onChange }) {
  const list = { config, disabled, onChange }
  if (['multiple_choice', 'multiple_select', 'dropdown', 'ranking'].includes(type)) return <List label="Options, one per line" name="options" {...list} />
  if (type === 'likert_scale') return <List label="Options, one per line" name="scale_points" {...list} />
  if (type === 'matrix') return <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} sx={{ '& > *': { flex: 1 } }}>
    <List label="Rows, one per line" name="rows" {...list} />
    <List label="Columns, one per line" name="columns" {...list} />
  </Stack>
  return null
}

export function AnswerSettings({ type, config, disabled, onChange }) {
  const number = (key, label, props) => <TextField type="number" size="small" label={label} disabled={disabled} inputProps={props} value={config[key] ?? ''}
    onChange={(e) => set(onChange, key, e.target.value === '' ? '' : Number(e.target.value))} />
  const words = (key, label) => <TextField size="small" label={label} disabled={disabled} inputProps={{ maxLength: 60 }} value={config[key] ?? ''}
    onChange={(e) => set(onChange, key, e.target.value)} />
  const date = (key, label) => <TextField type="date" size="small" label={label} disabled={disabled} InputLabelProps={{ shrink: true }} value={config[key] || ''}
    onChange={(e) => set(onChange, key, e.target.value)} />
  const select = (key, label, options) => <TextField select size="small" label={label} disabled={disabled} value={config[key] || ''} SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}
    onChange={(e) => set(onChange, key, e.target.value)}>
    {options.map(([value, text]) => <MenuItem key={value} value={value}>{text}</MenuItem>)}
  </TextField>
  const pair = (a, b) => <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} sx={{ '& > *': { flex: 1 } }}>{a}{b}</Stack>
  const kinds = config.mime_categories || ['image', 'pdf']
  const kind = (value, label) => <FormControlLabel label={label} disabled={disabled} control={<Checkbox checked={kinds.includes(value)}
    disabled={kinds.length === 1 && kinds[0] === value}
    onChange={(e) => onChange((next) => { next.mime_categories = e.target.checked ? [...kinds, value] : kinds.filter((k) => k !== value) })} />} />
  return <Stack spacing={1.5}>
    {(type === 'short_answer' || type === 'long_answer') && <>
      {select('pattern_preset', 'Answer format', [['', 'Any text'], ['email', 'Email address'], ['number', 'Number']])}
      {pair(number('min_length', 'Fewest characters', { min: 0 }), number('max_length', 'Most characters', { min: 1 }))}
    </>}
    {type === 'rating_scale' && number('max_rating', 'Highest number (3 to 10, 5 if empty)', { min: 3, max: 10 })}
    {type === 'linear_scale' && pair(number('min', 'Lowest (0 if empty)'), number('max', 'Highest (10 if empty)'))}
    {(type === 'rating_scale' || type === 'linear_scale') && pair(words('low_label', 'What the lowest means'), words('high_label', 'What the highest means'))}
    {type === 'number' && <>
      {pair(number('min', 'Lowest allowed'), number('max', 'Highest allowed'))}
      <FormControlLabel label="Whole numbers only" disabled={disabled} control={<Switch checked={Boolean(config.integer)} onChange={(e) => set(onChange, 'integer', e.target.checked)} />} />
    </>}
    {type === 'date' && pair(date('min_date', 'Earliest date'), date('max_date', 'Latest date'))}
    {type === 'multiple_select' && pair(number('min_select', 'Fewest choices', { min: 1 }), number('max_select', 'Most choices', { min: 1 }))}
    {type === 'file_attachment' && <>
      {pair(number('max_files', 'Most files (1 to 5)', { min: 1, max: 5 }), number('max_mb', 'Largest file in MB (up to 10)', { min: 1, max: 10 }))}
      <Stack direction="row" gap={2}>{kind('image', 'Images')}{kind('pdf', 'PDF')}</Stack>
    </>}
    {type !== 'checkbox' && type !== 'file_attachment' && select('opt_out', 'Let people decline', [['', 'No'], ...Object.entries(OPT_OUT_LABELS).map(([value, text]) => [value, 'Offer "' + text + '"'])])}
    {type === 'checkbox' && <Typography variant="body2" color="text.secondary">A confirmation box has no other settings.</Typography>}
  </Stack>
}
