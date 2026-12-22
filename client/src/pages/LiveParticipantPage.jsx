import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import QuestionRenderer from '../components/participant/QuestionRenderer'
import AboutYourData from '../components/participant/AboutYourData'
import { useResource } from '../hooks/useResource'
import { answerProblem, clearParticipation, participation, publicAssessmentService, saveParticipation, visibleQuestions } from '../services/publicAssessmentService'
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
  const submit = () => act(async () => {
    const problem = answerProblem(assessment, session.answers)
    if (problem) throw new Error(problem)
    await publicAssessmentService.submit(assessment.slug, assessment, session, code); redraw((n) => n + 1)
  })
  return <Stack spacing={2}><Typography variant="h5" component="h1">{assessment.title}</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    {session.result ? <Alert severity="success">Submitted. Reference {session.result.reference_code}</Alert> : !session.consent ?
      <><Alert severity="info">{assessment.consent_notice}</Alert><AboutYourData assessment={assessment} /><FormControlLabel control={<Checkbox />} label="I consent to participate" onChange={(_, checked) => { session.consent = checked; saveParticipation(session); redraw((n) => n + 1) }} /></> :
      assessment.requires_credential && !session.token ? <>
        <TextField label="Invitation code" value={invitation} onChange={(e) => setInvitation(e.target.value)} />
        <Button variant="contained" disabled={busy} onClick={() => act(async () => { session.token = (await publicAssessmentService.verify(assessment.slug, invitation)).submission_token; saveParticipation(session); redraw((n) => n + 1) })}>Verify</Button>
      </> : <>
        {visibleQuestions(assessment, session.answers).map((q) => <Stack key={q.id}><Typography fontWeight={700}>{q.title}{!q.required && <Typography component="span" color="text.secondary"> (optional)</Typography>}</Typography>
          <QuestionRenderer question={q} value={session.answers[q.id]} disabled={Boolean(session.payload)}
            onUpload={!assessment.e2ee_enabled ? (file) => publicAssessmentService.upload(assessment.slug, file, session.token) : undefined}
            onChange={(v) => { session.answers[q.id] = v; const ids = new Set(visibleQuestions(assessment, session.answers).map((x) => x.id)); Object.keys(session.answers).forEach((id) => { if (!ids.has(id)) delete session.answers[id] }); saveParticipation(session); redraw((n) => n + 1) }} />
        </Stack>)}
        <Button variant="contained" disabled={busy} onClick={submit}>Submit or retry</Button>
      </>}
  </Stack>
}
export default function LiveParticipantPage() {
  const { code } = useParams()
  const [value, setValue] = useState('')
  const navigate = useNavigate()
  const resource = useResource(code ? '/v1/public/live/' + encodeURIComponent(code) : null)
  return <MinimalParticipantShell><Card><CardContent>{code ? <ResourceState resource={resource}>
    {resource.data && <Session key={code} code={code} assessment={resource.data} />}
    <Button color="inherit" sx={{ mt: 1 }} onClick={() => { clearParticipation('live:' + code); navigate('/live/join') }}>Leave session</Button>
  </ResourceState> : <Stack component="form" spacing={2} onSubmit={(e) => { e.preventDefault(); navigate('/l/' + value.toUpperCase()) }}>
    <Typography variant="h5" component="h1">Join a live session</Typography>
    <TextField label="Session code" helperText="Six characters, shown on the presenter’s screen." required value={value} inputProps={{ maxLength: 6, minLength: 6 }} onChange={(e) => setValue(e.target.value.replace(/[^a-z0-9]/gi, ''))} />
    <Button type="submit" variant="contained">Join session</Button>
  </Stack>}</CardContent></Card></MinimalParticipantShell>
}
