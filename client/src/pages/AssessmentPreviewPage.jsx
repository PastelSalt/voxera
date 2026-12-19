import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import { loadDraft } from '../services/builderService'
import QuestionRenderer from '../components/participant/QuestionRenderer'
export default function AssessmentPreviewPage() {
  const { id } = useParams()
  const [mobile, setMobile] = useState(false)
  const draft = loadDraft(id)
  return (
    <CreatorShell title="Preview assessment">
      <Stack spacing={2}>
        <Stack direction="row" justifyContent="center" gap={1}>
          <Button variant={!mobile ? 'contained' : 'outlined'} onClick={() => setMobile(false)}>Desktop</Button>
          <Button variant={mobile ? 'contained' : 'outlined'} onClick={() => setMobile(true)}>Mobile (390px)</Button>
        </Stack>
        <Box sx={{ maxWidth: mobile ? 390 : 900, width: '100%', mx: 'auto', border: mobile ? '8px solid #1F1A17' : 'none', borderRadius: mobile ? 5 : 0, overflow: 'hidden' }}>
          <Alert severity="warning">Preview mode — responses are not submitted</Alert>
          <Card><CardContent>
            <Typography variant="h5" mb={1}>{draft.title}</Typography>
            <Typography color="text.secondary" mb={3}>{draft.description}</Typography>
            {draft.sections.flatMap((section) => section.questions).map((question) => (
              <Box key={question.id} mb={3}>
                <Typography fontWeight={700} mb={1}>{question.title}</Typography>
                <QuestionRenderer question={question} value={undefined} onChange={() => {}} />
              </Box>
            ))}
            <Button variant="contained">Continue (preview)</Button>
          </CardContent></Card>
        </Box>
      </Stack>
    </CreatorShell>
  )
}
