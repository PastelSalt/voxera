import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import QuestionRenderer from '../components/participant/QuestionRenderer'
import { useResource } from '../hooks/useResource'
import { missingRequired, participation, publicAssessmentService, saveParticipation, visibleQuestions } from '../services/publicAssessmentService'
export default function AssessmentTakePage() {
  const { slug } = useParams()
  const resource = useResource('/v1/public/assessments/' + encodeURIComponent(slug))
  const session = participation(slug)
  const [, redraw] = useState(0)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const a = resource.data
  if (!session.consent) return <Navigate to={'/a/' + slug} replace />
  if (a?.requires_credential && !session.token) return <Navigate to={'/a/' + slug + '/verify'} replace />
  const review = () => {
    const missing = missingRequired(a, session.answers)
    if (missing) { setError('Answer the required question: ' + missing.title); return }
    session.payload = null; navigate('/a/' + slug + '/review')
  }
  return <MinimalParticipantShell><ResourceState resource={resource}>{a && <Card><CardContent><Stack spacing={3}>
    <Typography variant="h5">{a.title}</Typography>
    {a.status !== 'open' && <Alert severity="warning">This assessment is {a.status}.</Alert>}
    {error && <Alert severity="error">{error}</Alert>}
    {visibleQuestions(a, session.answers).map((q) => <Box key={q.id}><Typography fontWeight={700} mb={1}>{q.title}{q.required ? ' *' : ''}</Typography>
      <QuestionRenderer question={q} value={session.answers[q.id]} disabled={a.status !== 'open' || Boolean(session.payload)}
        onUpload={!a.e2ee_enabled ? (file) => publicAssessmentService.upload(slug, file, session.token) : undefined}
        onChange={(v) => { session.answers[q.id] = v; const ids = new Set(visibleQuestions(a, session.answers).map((x) => x.id)); Object.keys(session.answers).forEach((id) => { if (!ids.has(id)) delete session.answers[id] }); saveParticipation(session); redraw((n) => n + 1) }} />
    </Box>)}
    <Button variant="contained" disabled={a.status !== 'open' || Boolean(session.payload)} onClick={review}>Review answers</Button>
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
