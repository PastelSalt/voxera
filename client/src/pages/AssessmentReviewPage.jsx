import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import MinimalParticipantShell, { Foot } from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { answerText } from '../services/resultsView'
import { answerProblem, participation, publicAssessmentService, saveParticipation, visibleQuestions } from '../services/publicAssessmentService'
export default function AssessmentReviewPage() {
  const { slug } = useParams()
  const resource = useResource('/v1/public/assessments/' + encodeURIComponent(slug))
  const session = participation(slug)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  if (!session.consent) return <Navigate to={'/a/' + slug} replace />
  const submit = async () => {
    setBusy(true); setError('')
    try {
      if (!session.payload) {
        const problem = answerProblem(resource.data, session.answers)
        if (problem) throw new Error(problem)
        if (resource.data.status !== 'open') throw new Error('This assessment is no longer open.')
        if (resource.data.requires_credential && !session.token) throw new Error('Verify your invitation first.')
      }
      await publicAssessmentService.submit(slug, resource.data, session); navigate('/a/' + slug + '/done')
    }
    catch (err) {
      if (err.status !== 409) setError(err.message + (session.payload ? ' Retry to send the same submission safely.' : ''))
      else setError(resource.data.requires_credential
        ? 'Not sent: your invitation check expired or was replaced, or the assessment has closed. Your answers are kept in this tab.'
        : 'Not sent: this assessment is closed or full. Your answers are kept in this tab.')
    }
    finally { setBusy(false) }
  }
  const locked = busy || Boolean(session.payload)
  // Going back to one question remembers what had been seen, to return here when nothing new appears.
  const change = (id) => {
    const seen = visibleQuestions(resource.data, session.answers).map((q) => q.id)
    session.at = id; saveParticipation(session)
    navigate('/a/' + slug + '/take', { state: { seen } })
  }
  return <MinimalParticipantShell assessment={resource.data}><ResourceState shape="ballot" resource={resource}>{resource.data && <Stack spacing={2.5} useFlexGap sx={{ flex: 1 }}>
    <Typography variant="h4" component="h1">Review your answers</Typography>
    <Stack component="dl" sx={{ m: 0, borderTop: '3px solid', borderColor: 'text.primary', '& > div + div': { borderTop: '1px solid', borderColor: 'divider' } }}>
      {visibleQuestions(resource.data, session.answers).map((q) => <Box key={q.id} py={1.25} sx={{ display: 'grid', gridTemplateColumns: '1fr auto', columnGap: 1.5, alignItems: 'center' }}>
        <Typography component="dt" variant="body2" color="text.secondary" sx={{ gridColumn: 1 }}>{q.title}</Typography>
        <Typography component="dd" sx={{ gridColumn: 1, m: 0, fontWeight: 700, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{answerText(session.answers[q.id], q)}</Typography>
        <Box component="dd" sx={{ gridColumn: 2, gridRow: '1 / span 2', m: 0 }}>
          <Button variant="text" aria-label={'Change answer: ' + q.title} disabled={locked} onClick={() => change(q.id)}>Change</Button>
        </Box>
      </Box>)}
    </Stack>
    {error && <Alert severity="error">{error}</Alert>}
    {error && resource.data.requires_credential && !session.token && <Button variant="outlined" onClick={() => navigate('/a/' + slug + '/verify')}>Verify invitation again</Button>}
    <Foot>
      <Button variant="contained" size="large" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit answers'}</Button>
      <Button variant="outlined" disabled={locked} onClick={() => navigate('/a/' + slug + '/take')}>Back to answers</Button>
    </Foot>
  </Stack>}</ResourceState></MinimalParticipantShell>
}
