import { useState } from 'react'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, MenuItem, Stack, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import { Section } from '../components/ui'
import { assessmentService } from '../services/assessmentService'
import { label } from '../services/labels'
import AddRoundedIcon from '@mui/icons-material/AddRounded'

export default function NewAssessmentPage() {
  const [form, setForm] = useState({ title: '', description: '', participation_mode: 'fully_anonymous', execution_mode: 'structured' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) })
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try { const item = await assessmentService.create({ ...form, ...(params.get('template') ? { template_version_id: params.get('template') } : {}) }); navigate('/assessments/' + item.id + '/builder') }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <CreatorShell title="New assessment" width="form" back={{ to: '/assessments', label: 'Back to my assessments' }}>
    <Section description={params.get('template') ? 'The questions come from the template you chose.' : 'You add the questions next. Nothing is visible to anyone until you publish.'}>
      <Box component="form" onSubmit={submit}><Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Title" required {...field('title')} />
        <TextField label="Description" multiline minRows={3} {...field('description')} />
        <TextField select label="How it runs" helperText={form.execution_mode === 'live' ? 'You open and close it during an event.' : 'People answer any time while it is open.'} {...field('execution_mode')}>
          <MenuItem value="structured">At their own pace</MenuItem><MenuItem value="live">Live session</MenuItem>
        </TextField>
        <TextField select label="Privacy mode" helperText={form.participation_mode === 'fully_anonymous' ? 'Codes are not tied to names.' : 'You see who has answered, not what they answered.'} {...field('participation_mode')}>
          {['fully_anonymous', 'anonymous_visible_membership'].map((v) => <MenuItem key={v} value={v}>{label(v)}</MenuItem>)}
        </TextField>
        <Stack direction="row" gap={1}>
          <Button type="submit" variant="contained" startIcon={<AddRoundedIcon />} disabled={busy}>{busy ? 'Creating…' : 'Create draft'}</Button>
          <Button component={RouterLink} to="/assessments" color="inherit">Cancel</Button>
        </Stack>
      </Stack></Box>
    </Section>
  </CreatorShell>
}
