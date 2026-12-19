import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import QuestionRenderer from '../components/participant/QuestionRenderer'
import { useResource } from '../hooks/useResource'
export default function AssessmentPreviewPage() {
  const { id } = useParams()
  const resource = useResource('/v1/assessments/' + id)
  const [mobile, setMobile] = useState(false)
  const [answers, setAnswers] = useState({})
  return <CreatorShell title="Preview assessment"><ResourceState resource={resource}>
    <Stack direction="row"><Button onClick={() => setMobile(false)}>Desktop</Button><Button onClick={() => setMobile(true)}>Mobile</Button></Stack>
    {resource.data && <Box sx={{ maxWidth: mobile ? 390 : 900, width: '100%', mx: 'auto' }}>
      <Alert severity="info">Preview only. Answers are not submitted.</Alert>
      <Card><CardContent><Stack spacing={2}><Typography variant="h5">{resource.data.title}</Typography>
        {resource.data.sections?.flatMap((s) => s.questions).map((q) => <Box key={q.id}><Typography fontWeight={700}>{q.title}</Typography>
          <QuestionRenderer question={q} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} /></Box>)}
      </Stack></CardContent></Card>
    </Box>}
  </ResourceState></CreatorShell>
}
