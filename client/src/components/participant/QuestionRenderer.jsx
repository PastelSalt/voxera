import { useState } from 'react'
import { Box, Checkbox, FormControlLabel, MenuItem, Radio, RadioGroup, Rating, Select, Slider, Stack, TextField, Typography } from '@mui/material'

const defaultChoices = (type, options = []) => options.length ? options : type === 'True/False' ? ['True', 'False'] : type === 'Yes/No/N/A' ? ['Yes', 'No', 'N/A'] : ['Option 1', 'Option 2']
export default function QuestionRenderer({ question, value, onChange }) {
  const [files, setFiles] = useState([])
  const choices = defaultChoices(question.type, question.options)
  const text = (multiline = false, type = 'text') => <TextField fullWidth type={type} multiline={multiline} minRows={multiline ? 4 : undefined} value={value ?? ''} onChange={(event) => onChange(event.target.value)} inputProps={{ maxLength: question.maxLength || undefined }} />
  switch (question.type) {
    case 'Multiple Choice': case 'True/False': case 'Yes/No/N/A':
      return <RadioGroup value={value || ''} onChange={(event) => onChange(event.target.value)}>{choices.map((option) => <FormControlLabel key={option} value={option} control={<Radio />} label={option} />)}</RadioGroup>
    case 'Multiple Select': case 'Checkbox':
      return <Stack>{choices.map((option) => <FormControlLabel key={option} label={option} control={<Checkbox checked={(value || []).includes(option)} onChange={(event) => onChange(event.target.checked ? [...(value || []), option] : (value || []).filter((x) => x !== option))} />} />)}</Stack>
    case 'Dropdown': return <Select fullWidth value={value || ''} displayEmpty onChange={(event) => onChange(event.target.value)}><MenuItem value="" disabled>Select an option</MenuItem>{choices.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}</Select>
    case 'Rating Scale': return <Rating value={Number(value) || 0} max={question.max || 5} onChange={(_, next) => onChange(next)} />
    case 'Linear Scale': return <Box px={1}><Slider min={question.min || 1} max={question.max || 10} value={Number(value) || question.min || 1} valueLabelDisplay="auto" onChange={(_, next) => onChange(next)} /><Stack direction="row" justifyContent="space-between"><Typography variant="caption">{question.lowLabel || question.min || 1}</Typography><Typography variant="caption">{question.highLabel || question.max || 10}</Typography></Stack></Box>
    case 'Likert Scale': return <RadioGroup value={value || ''} onChange={(event) => onChange(event.target.value)}>{defaultChoices('Likert Scale', question.options?.length ? question.options : ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree']).map((option) => <FormControlLabel key={option} value={option} control={<Radio />} label={option} />)}</RadioGroup>
    case 'Date': return text(false, 'date')
    case 'File Attachment': return <><input type="file" accept={question.accept || '.pdf,image/*,.doc,.docx'} multiple onChange={(event) => { const selected = Array.from(event.target.files || []).filter((file) => file.size <= (question.maxSizeMb || 10) * 1024 * 1024); setFiles(selected); onChange(selected.map((file) => file.name)) }} /><Typography variant="caption">Maximum {question.maxSizeMb || 10} MB per file. Files stay on this device in this prototype.</Typography>{files.map((file) => <Typography key={`${file.name}-${file.size}`}>{file.name}</Typography>)}</>
    case 'Ranking': return <Stack spacing={1}>{(value || choices).map((item, index) => <Stack key={`${item}-${index}`} direction="row" alignItems="center" gap={1}><Typography flex={1}>{index + 1}. {item}</Typography><button type="button" disabled={!index} onClick={() => { const next = [...(value || choices)]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; onChange(next) }}>Move up</button><button type="button" disabled={index === (value || choices).length - 1} onClick={() => { const next = [...(value || choices)]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; onChange(next) }}>Move down</button></Stack>)}</Stack>
    case 'Short Answer': return text(false)
    case 'Long Answer': return text(true)
    default: return text(false)
  }
}
