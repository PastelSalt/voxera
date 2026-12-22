import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell, { Foot } from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import QuestionSteps from '../components/participant/QuestionSteps'
import AboutYourData from '../components/participant/AboutYourData'
import { useResource } from '../hooks/useResource'
import { clearParticipation, participation, publicAssessmentService, saveParticipation } from '../services/publicAssessmentService'
import { e2eeEnabled } from '../services/features'
function Session({ code, assessment }) {
  const session = participation('live:' + code)
  const [, redraw] = useState(0)
  const [invitation, setInvitation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (assessment.participation_mode === 'identified' || (assessment.e2ee_enabled && !e2eeEnabled)) {
    return <Alert severity="warning">This session is currently unavailable.</Alert>
  }
  const act = async (fn) => { setBusy(true); setError(''); try { await fn() } catch (err) { setError(err.message) } finally { setBusy(false) } }
  const submit = () => act(async () => { await publicAssessmentService.submit(assessment.slug, assessment, session, code); redraw((n) => n + 1) })
  const answering = !session.result && session.consent && !(assessment.requires_credential && !session.token)
  const failed = error && <Alert severity="error">{error}</Alert>
  if (answering) return <QuestionSteps assessment={assessment} session={session} busy={busy} locked={Boolean(session.payload)}
    onUpload={!assessment.e2ee_enabled ? (file) => publicAssessmentService.upload(assessment.slug, file, session.token) : undefined}
    finishLabel={session.payload ? 'Submit or retry' : 'Submit answers'} onFinish={submit}>{failed}</QuestionSteps>
  return <Stack spacing={2}><Typography variant="h4" component="h1">{assessment.title}</Typography>
    {failed}
    {session.result ? <Alert severity="success">Submitted. Reference {session.result.reference_code}</Alert> : !session.consent ?
      <><Alert severity="info">{assessment.consent_notice}</Alert><AboutYourData assessment={assessment} /><FormControlLabel control={<Checkbox />} label="I consent to participate" onChange={(_, checked) => { session.consent = checked; saveParticipation(session); redraw((n) => n + 1) }} /></> : <>
        <TextField label="Invitation code" value={invitation} onChange={(e) => setInvitation(e.target.value)} />
        <Button variant="contained" size="large" disabled={busy} onClick={() => act(async () => { session.token = (await publicAssessmentService.verify(assessment.slug, invitation)).submission_token; saveParticipation(session); redraw((n) => n + 1) })}>Verify</Button>
      </>}
  </Stack>
}
export default function LiveParticipantPage() {
  const { code } = useParams()
  const [value, setValue] = useState('')
  const navigate = useNavigate()
  const resource = useResource(code ? '/v1/public/live/' + encodeURIComponent(code) : null)
  return <MinimalParticipantShell assessment={code ? resource.data : undefined} title={code ? resource.data?.title : 'Join a live session'}>{code ? <Stack sx={{ flex: 1 }}>
    <ResourceState shape="ballot" resource={resource}>{resource.data && <Session key={code} code={code} assessment={resource.data} />}</ResourceState>
    <Button sx={{ alignSelf: 'center', my: 1 }} onClick={() => { clearParticipation('live:' + code); navigate('/live/join') }}>Leave session</Button>
  </Stack> : <Stack component="form" spacing={2.5} useFlexGap sx={{ flex: 1 }} onSubmit={(e) => { e.preventDefault(); navigate('/l/' + value.toUpperCase()) }}>
    <Typography variant="h4" component="h1">Join a live session</Typography>
    <TextField label="Session code" helperText="Six characters, shown on the presenter’s screen." required value={value} inputProps={{ maxLength: 6, minLength: 6 }} onChange={(e) => setValue(e.target.value.replace(/[^a-z0-9]/gi, ''))} />
    <Foot><Button type="submit" variant="contained" size="large">Join session</Button></Foot>
  </Stack>}</MinimalParticipantShell>
}
