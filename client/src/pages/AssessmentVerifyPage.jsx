import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import { invitationError, participation, publicAssessmentService, saveParticipation } from '../services/publicAssessmentService'
export default function AssessmentVerifyPage() {
  const { slug } = useParams()
  const session = participation(slug)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  if (!session.consent) return <Navigate to={'/a/' + slug} replace />
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try { session.token = (await publicAssessmentService.verify(slug, code.trim())).submission_token; saveParticipation(session); navigate('/a/' + slug + '/take') }
    catch (err) { setError(invitationError(err)) } finally { setBusy(false) }
  }
  return <MinimalParticipantShell><Card><CardContent><Stack component="form" onSubmit={submit} spacing={2}>
    <Typography variant="h5" component="h1">Verify your invitation</Typography>
    <Typography variant="body2" color="text.secondary">Enter the code the organiser sent you.</Typography>{error && <Alert severity="error">{error}</Alert>}
    <TextField label="Invitation code" value={code} onChange={(e) => setCode(e.target.value)} required autoComplete="off" />
    <Button variant="contained" type="submit" disabled={busy}>Verify and continue</Button>
  </Stack></CardContent></Card></MinimalParticipantShell>
}
