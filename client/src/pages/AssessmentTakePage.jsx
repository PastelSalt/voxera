import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, LinearProgress, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import QuestionRenderer from '../components/participant/QuestionRenderer'
import { useResource } from '../hooks/useResource'
import { missingRequired, participation, publicAssessmentService, saveParticipation, visibleQuestions } from '../services/publicAssessmentService'
const given = (value) => value != null && value !== '' && value !== false && !(Array.isArray(value) && !value.length)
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
  const questions = a ? visibleQuestions(a, session.answers) : []
  const answered = questions.filter((q) => given(session.answers[q.id])).length
  const sections = (a?.sections || []).map((s) => ({ ...s, questions: (s.questions || []).filter((q) => questions.includes(q)) })).filter((s) => s.questions.length)
  return <MinimalParticipantShell><ResourceState resource={resource}>{a && <Card><CardContent><Stack spacing={3}>
    <Box>
      <Typography variant="h5" component="h1">{a.title}</Typography>
      {questions.some((q) => q.required) && <Typography variant="body2" color="text.secondary">Questions marked * need an answer.</Typography>}
    </Box>
    {(questions.length > 3 || sections.length > 1) && <Box>
      <Typography variant="body2" color="text.secondary" mb={0.5}>{answered} of {questions.length} answered</Typography>
      <LinearProgress variant="determinate" value={(answered / questions.length) * 100} aria-label="Questions answered" sx={{ height: 8, borderRadius: 999 }} />
    </Box>}
    {a.status !== 'open' && <Alert severity="warning">This assessment is {a.status}.</Alert>}
    {error && <Alert severity="error">{error}</Alert>}
    {sections.map((section) => <Stack key={section.id} spacing={3}>
      {sections.length > 1 && <Typography variant="h6" component="h2" sx={{ borderBottom: '1px solid', borderColor: 'divider', pb: 0.5 }}>{section.title}</Typography>}
      {section.questions.map((q) => <Box key={q.id}><Typography fontWeight={700} mb={1}>{q.title}{q.required ? ' *' : ''}</Typography>
        <QuestionRenderer question={q} value={session.answers[q.id]} disabled={a.status !== 'open' || Boolean(session.payload)}
          onUpload={!a.e2ee_enabled ? (file) => publicAssessmentService.upload(slug, file, session.token) : undefined}
          onChange={(v) => { session.answers[q.id] = v; const ids = new Set(visibleQuestions(a, session.answers).map((x) => x.id)); Object.keys(session.answers).forEach((id) => { if (!ids.has(id)) delete session.answers[id] }); saveParticipation(session); redraw((n) => n + 1) }} />
      </Box>)}
    </Stack>)}
    <Button variant="contained" disabled={a.status !== 'open' || Boolean(session.payload)} onClick={review}>Review answers</Button>
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
