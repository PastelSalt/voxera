import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell, { Foot } from '../components/MinimalParticipantShell'
import { useResource } from '../hooks/useResource'
import { invitationError, participation, publicAssessmentService, saveParticipation } from '../services/publicAssessmentService'
export default function AssessmentVerifyPage() {
  const { slug } = useParams()
  const resource = useResource('/v1/public/assessments/' + encodeURIComponent(slug))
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
  return <MinimalParticipantShell assessment={resource.data}><Stack component="form" onSubmit={submit} spacing={2.5} useFlexGap sx={{ flex: 1 }}>
    <Typography variant="h4" component="h1">Verify your invitation</Typography>
    <Typography color="text.secondary">Enter the code the organiser sent you.</Typography>{error && <Alert severity="error">{error}</Alert>}
    <TextField label="Invitation code" value={code} onChange={(e) => setCode(e.target.value)} required autoComplete="off" />
    <Foot><Button variant="contained" size="large" type="submit" disabled={busy}>Verify and continue</Button></Foot>
  </Stack></MinimalParticipantShell>
}
