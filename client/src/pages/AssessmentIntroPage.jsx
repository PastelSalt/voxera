import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Checkbox, FormControlLabel, Link, Stack, Typography } from '@mui/material'
import MinimalParticipantShell, { Foot } from '../components/MinimalParticipantShell'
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
  const unavailable = a && (a.participation_mode === 'identified' || (a.e2ee_enabled && !e2eeEnabled)) ? 'This assessment is currently unavailable.'
    : a && a.status !== 'open' ? 'This assessment is ' + label(a.status).toLowerCase() + '.' : ''
  const start = () => { const session = participation(slug); session.consent = true; saveParticipation(session); navigate('/a/' + slug + (a.requires_credential ? '/verify' : '/take')) }
  const another = <Link component={RouterLink} to="/participate" variant="body2" sx={{ alignSelf: 'center', py: 0.5 }}>Use another code</Link>
  return <MinimalParticipantShell assessment={a} about={false}><ResourceState shape="ballot" resource={resource}>{a && <Stack spacing={2.5} useFlexGap sx={{ flex: 1 }}>
    <Typography variant="h4" component="h1" sx={{ overflowWrap: 'anywhere' }}>{a.title}</Typography>
    {a.description && <Typography>{a.description}</Typography>}
    {unavailable ? <><Alert severity="warning">{unavailable}</Alert><Foot>{another}</Foot></> : <>
      <Box sx={{ borderLeft: '4px solid', borderColor: 'text.primary', pl: 2 }}>
        <Typography variant="h6" component="h2">Before you start</Typography>
        <Typography>{a.consent_notice}</Typography>
      </Box>
      <AboutYourData assessment={a} />
      <Typography variant="body2" color="text.secondary">Operational metadata can limit anonymity.</Typography>
      <Foot sticky={false}>
        <FormControlLabel control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />} label="I understand and consent to participate" />
        <Button variant="contained" size="large" disabled={!consent} onClick={start}>Continue</Button>
        {another}
      </Foot>
    </>}
  </Stack>}</ResourceState></MinimalParticipantShell>
}
