import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { answerText } from '../services/resultsView'
import { missingRequired, participation, publicAssessmentService, visibleQuestions } from '../services/publicAssessmentService'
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
        const missing = missingRequired(resource.data, session.answers)
        if (missing) throw new Error('Answer the required question: ' + missing.title)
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
  return <MinimalParticipantShell><ResourceState resource={resource}>{resource.data && <Card><CardContent><Stack spacing={2}>
    <Typography variant="h5" component="h1">Review your answers</Typography>
    <Stack component="dl" sx={{ m: 0, '& > div + div': { borderTop: '1px solid', borderColor: 'divider' } }}>
      {visibleQuestions(resource.data, session.answers).map((q) => <Box key={q.id} py={1.25}>
        <Typography component="dt" variant="body2" color="text.secondary">{q.title}</Typography>
        <Typography component="dd" sx={{ m: 0, fontWeight: 600, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{answerText(session.answers[q.id], q)}</Typography>
      </Box>)}
    </Stack>
    {error && <Alert severity="error">{error}</Alert>}
    {error && resource.data.requires_credential && !session.token && <Button variant="outlined" color="inherit" onClick={() => navigate('/a/' + slug + '/verify')}>Verify invitation again</Button>}
    <Button variant="contained" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit answers'}</Button>
    <Button color="inherit" disabled={busy || Boolean(session.payload)} onClick={() => navigate('/a/' + slug + '/take')}>Back to answers</Button>
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
