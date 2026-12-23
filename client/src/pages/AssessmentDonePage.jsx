import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell, { Foot } from '../components/MinimalParticipantShell'
import { Stamp } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { clearParticipation, participation, publicAssessmentService } from '../services/publicAssessmentService'
import { useFeatures } from '../hooks/useFeatures'
import EmailNotice from '../components/EmailNotice'
export default function AssessmentDonePage() {
  const { slug } = useParams()
  const resource = useResource('/v1/public/assessments/' + encodeURIComponent(slug))
  const result = participation(slug).result
  const [email, setEmail] = useState('')
  const [notice, setNotice] = useState('')
  const unsendable = useFeatures()?.sends_email === false
  const receipt = async (e) => {
    e.preventDefault()
    try { await publicAssessmentService.receipt(slug, result.reference_code, email); setNotice('Receipt request queued.'); setEmail('') }
    catch (err) { setNotice(err.message) }
  }
  return <MinimalParticipantShell assessment={resource.data} torn={Boolean(result)}><Stack spacing={2.5} useFlexGap sx={{ flex: 1 }}>
    {result ? <>
      <Stamp sx={{ animation: 'stamp-land 420ms 250ms cubic-bezier(.3, .7, .4, 1.3) both' }}>Sent</Stamp>
      <Typography variant="h4" component="h1">Submission received</Typography>
      <Box sx={{ border: '2px dashed', borderColor: 'divider', borderRadius: 1, p: 2 }}>
        <Typography sx={{ overflowWrap: 'anywhere' }}>Reference: <b>{result.reference_code}</b></Typography>
      </Box>
      {result.receipt_available && unsendable && <EmailNotice>Email receipts are not available at this time. Please keep your reference code for your records.</EmailNotice>}
      {result.receipt_available && !unsendable && <Stack component="form" onSubmit={receipt} spacing={1.5}><TextField label="Optional email receipt" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /><Button type="submit" variant="outlined">Request receipt</Button></Stack>}
      {notice && <Alert severity="info">{notice}</Alert>}
    </> : <Alert severity="warning">No submission receipt is available in this session.</Alert>}
    <Foot><Button variant="contained" size="large" component={RouterLink} to="/participate" onClick={() => clearParticipation(slug)}>Finish</Button></Foot>
  </Stack></MinimalParticipantShell>
}
