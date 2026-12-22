import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell, { Foot } from '../components/MinimalParticipantShell'
export default function ParticipatePage() {
  const [code, setCode] = useState('')
  const navigate = useNavigate()
  return <MinimalParticipantShell title="Join an assessment"><Stack component="form" spacing={2.5} useFlexGap sx={{ flex: 1 }} onSubmit={(e) => {
    e.preventDefault()
    const slug = code.trim().split('/').filter(Boolean).pop()
    if (slug) navigate('/a/' + encodeURIComponent(slug))
  }}>
    <Typography variant="h4" component="h1">Join an assessment</Typography>
    <Typography color="text.secondary">No account is required to participate.</Typography>
    <TextField label="Assessment code or link" value={code} onChange={(e) => setCode(e.target.value)} required />
    <Foot><Button variant="contained" size="large" type="submit">Continue to assessment</Button></Foot>
  </Stack></MinimalParticipantShell>
}
