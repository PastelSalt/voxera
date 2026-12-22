import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Checkbox, FormControlLabel, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { e2eeEnabled } from '../services/features'
import { participation, saveParticipation } from '../services/publicAssessmentService'
export default function AssessmentIntroPage() {
  const { slug } = useParams()
  const resource = useResource('/v1/public/assessments/' + encodeURIComponent(slug))
  const [consent, setConsent] = useState(false)
  const navigate = useNavigate()
  const a = resource.data
  return <MinimalParticipantShell><ResourceState resource={resource}>{a && <Card><CardContent><Stack spacing={2}>
    <Typography variant="h4">{a.title}</Typography><Typography>{a.description}</Typography>
    {a.participation_mode === 'identified' || (a.e2ee_enabled && !e2eeEnabled) ? <Alert severity="warning">This assessment is currently unavailable.</Alert> : a.status !== 'open' ? <Alert severity="warning">This assessment is {a.status}.</Alert> : <>
      <Alert severity="info">{a.consent_notice}</Alert>
      <Typography variant="body2">Participation mode: {a.participation_mode.replaceAll('_', ' ')}. Free text can identify you. Small groups and operational metadata can limit anonymity.</Typography>
      <FormControlLabel control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />} label="I understand and consent to participate" />
      <Button variant="contained" disabled={!consent} onClick={() => { const session = participation(slug); session.consent = true; saveParticipation(session); navigate('/a/' + slug + (a.requires_credential ? '/verify' : '/take')) }}>Continue</Button>
    </>}
    <Button component={RouterLink} to="/participate">Use another code</Button>
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
