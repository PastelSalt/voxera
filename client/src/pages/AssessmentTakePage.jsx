import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ParticipantTerminalState from '../components/participant/ParticipantTerminalState'
import { publicAssessmentService } from '../services/publicAssessmentService'
import { safeStorageGet, safeStorageSet } from '../utils/safeStorage'
import QuestionRenderer from '../components/participant/QuestionRenderer'

export default function AssessmentTakePage() {
  const { slug } = useParams()
  const assessment = publicAssessmentService.get(slug)
  const keyName = `voxera:submission-key:${slug}`
  const [idempotencyKey] = useState(() => safeStorageGet(keyName, 'session') || crypto.randomUUID())
  const [answers, setAnswers] = useState(() => safeStorageGet(`voxera:answers:${slug}`, 'session') || {})
  const [error, setError] = useState('')
  const navigate = useNavigate()
  if (!assessment) return <MinimalParticipantShell><ParticipantTerminalState title="Assessment unavailable" message="Check the shared link and try again." /></MinimalParticipantShell>
  const change = (id, value) => { const next = { ...answers, [id]: value }; setAnswers(next); safeStorageSet(`voxera:answers:${slug}`, next, 'session') }
  return <MinimalParticipantShell><Card sx={{ width: '100%' }}><CardContent><Typography variant="h5" mb={2}>{assessment.title}</Typography>{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}<Stack spacing={3}>{assessment.sections.flatMap((section) => section.questions).map((question) => <Box key={question.id}><Typography fontWeight={700} mb={1}>{question.title}{question.required ? ' *' : ''}</Typography><QuestionRenderer question={question} value={answers[question.id]} onChange={(value) => change(question.id, value)} /></Box>)}</Stack><Button sx={{ mt: 3 }} variant="contained" onClick={() => { if (assessment.e2ee && !crypto?.subtle) { setError('Secure encryption unavailable in this browser. Your answers were not sent.'); return } safeStorageSet(keyName, idempotencyKey, 'session'); navigate(`/a/${slug}/review`) }}>Review answers</Button></CardContent></Card></MinimalParticipantShell>
}
