import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import { assessmentService } from '../services/assessmentService'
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
  return <CreatorShell title="New assessment"><Card sx={{ maxWidth: 720 }}><CardContent><Stack component="form" onSubmit={submit} spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}
    <TextField label="Title" required {...field('title')} /><TextField label="Description" multiline minRows={3} {...field('description')} />
    <TextField select label="Execution mode" {...field('execution_mode')}><MenuItem value="structured">Structured</MenuItem><MenuItem value="live">Live</MenuItem></TextField>
    <TextField select label="Privacy mode" {...field('participation_mode')}>{['fully_anonymous', 'anonymous_visible_membership'].map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
    <Button type="submit" variant="contained" disabled={busy}>Create draft</Button>
  </Stack></CardContent></Card></CreatorShell>
}
