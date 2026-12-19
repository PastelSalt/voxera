import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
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
    catch (err) { setError(err.message + (session.payload ? ' Retry to send the same submission safely.' : '')) }
    finally { setBusy(false) }
  }
  return <MinimalParticipantShell><ResourceState resource={resource}>{resource.data && <Card><CardContent><Stack spacing={2}>
    <Typography variant="h5">Review your answers</Typography>
    {visibleQuestions(resource.data, session.answers).map((q) => <Alert key={q.id} severity="info">{q.title}: {String(session.answers[q.id] ?? 'No answer')}</Alert>)}
    {error && <Alert severity="error">{error}</Alert>}
    <Button disabled={busy || Boolean(session.payload)} onClick={() => navigate('/a/' + slug + '/take')}>Back to answers</Button>
    <Button variant="contained" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit answers'}</Button>
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
