import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Checkbox, FormControlLabel, Link, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import AboutYourData from '../components/participant/AboutYourData'
import { useResource } from '../hooks/useResource'
import { e2eeEnabled } from '../services/features'
import { label } from '../services/labels'
import { participation, saveParticipation } from '../services/publicAssessmentService'
export default function AssessmentIntroPage() {
  const { slug } = useParams()
  const resource = useResource('/v1/public/assessments/' + encodeURIComponent(slug))
  const [consent, setConsent] = useState(false)
  const navigate = useNavigate()
  const a = resource.data
  return <MinimalParticipantShell><ResourceState resource={resource}>{a && <Card><CardContent><Stack spacing={2}>
    <Typography variant="h5" component="h1">{a.title}</Typography>
    {a.description && <Typography>{a.description}</Typography>}
    {a.participation_mode === 'identified' || (a.e2ee_enabled && !e2eeEnabled) ? <Alert severity="warning">This assessment is currently unavailable.</Alert> : a.status !== 'open' ? <Alert severity="warning">This assessment is {label(a.status).toLowerCase()}.</Alert> : <>
      <Box sx={{ bgcolor: 'brand.yellowSoft', borderRadius: '12px', p: 2 }}>
        <Typography variant="body2" fontWeight={700} component="h2">Before you start</Typography>
        <Typography>{a.consent_notice}</Typography>
      </Box>
      <AboutYourData assessment={a} />
      <Typography variant="body2" color="text.secondary">Participation mode: {label(a.participation_mode).toLowerCase()}. Operational metadata can limit anonymity.</Typography>
      <FormControlLabel control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />} label="I understand and consent to participate" />
      <Button variant="contained" disabled={!consent} onClick={() => { const session = participation(slug); session.consent = true; saveParticipation(session); navigate('/a/' + slug + (a.requires_credential ? '/verify' : '/take')) }}>Continue</Button>
    </>}
    <Link component={RouterLink} to="/participate" variant="body2" sx={{ alignSelf: 'center', py: 1 }}>Use another code</Link>
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
