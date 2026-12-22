import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Box, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import QuestionRenderer from '../components/participant/QuestionRenderer'
import { SectionCard, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'

export default function AssessmentPreviewPage() {
  const { id } = useParams()
  const resource = useResource('/v1/assessments/' + id)
  const [mobile, setMobile] = useState(false)
  const [answers, setAnswers] = useState({})
  return <CreatorShell title="Preview" subtitle={resource.data?.title} width="read" back={{ to: '/assessments/' + id + '/builder', label: 'Back to the builder' }}>
    <ResourceState resource={resource}>
      <Toolbar actions={<ToggleButtonGroup size="small" exclusive value={mobile ? 'mobile' : 'desktop'} onChange={(_, v) => v && setMobile(v === 'mobile')} aria-label="Preview width">
        <ToggleButton value="desktop">Desktop</ToggleButton><ToggleButton value="mobile">Mobile</ToggleButton>
      </ToggleButtonGroup>} />
      {resource.data && <Stack spacing={2} sx={{ maxWidth: mobile ? 390 : 600, width: '100%', mx: 'auto' }}>
        <Alert severity="info">Preview only. Answers are not submitted.</Alert>
        <SectionCard title={resource.data.title}>
          {resource.data.sections?.flatMap((s) => s.questions).map((q) => <Box key={q.id}><Typography fontWeight={700} mb={1}>{q.title}{!q.required && <Typography component="span" color="text.secondary"> (optional)</Typography>}</Typography>
            <QuestionRenderer question={q} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} /></Box>)}
        </SectionCard>
      </Stack>}
    </ResourceState>
  </CreatorShell>
}
