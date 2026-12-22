import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import { clearParticipation, participation, publicAssessmentService } from '../services/publicAssessmentService'
export default function AssessmentDonePage() {
  const { slug } = useParams()
  const result = participation(slug).result
  const [email, setEmail] = useState('')
  const [notice, setNotice] = useState('')
  const receipt = async (e) => {
    e.preventDefault()
    try { await publicAssessmentService.receipt(slug, result.reference_code, email); setNotice('Receipt request queued.'); setEmail('') }
    catch (err) { setNotice(err.message) }
  }
  return <MinimalParticipantShell><Card><CardContent><Stack spacing={2}>
    {result ? <><CheckCircleRoundedIcon aria-hidden="true" sx={{ fontSize: 56, color: 'state.good.fg', alignSelf: 'center' }} /><Typography variant="h5" component="h1" textAlign="center">Submission received</Typography><Alert severity="success">Reference: {result.reference_code}</Alert>
      {result.receipt_available && <Stack component="form" onSubmit={receipt} spacing={1}><TextField label="Optional email receipt" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /><Button type="submit" variant="outlined" color="inherit">Request receipt</Button></Stack>}
      {notice && <Alert severity="info">{notice}</Alert>}</> : <Alert severity="warning">No submission receipt is available in this session.</Alert>}
    <Button variant="contained" component={RouterLink} to="/participate" onClick={() => clearParticipation(slug)}>Finish</Button>
  </Stack></CardContent></Card></MinimalParticipantShell>
}
