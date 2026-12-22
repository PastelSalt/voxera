import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
export default function ParticipatePage() {
  const [code, setCode] = useState('')
  const navigate = useNavigate()
  return <MinimalParticipantShell><Card><CardContent><Stack component="form" spacing={2} onSubmit={(e) => {
    e.preventDefault()
    const slug = code.trim().split('/').filter(Boolean).pop()
    if (slug) navigate('/a/' + encodeURIComponent(slug))
  }}>
    <Typography variant="h5" component="h1">Join an assessment</Typography>
    <Typography variant="body2" color="text.secondary">No account is required to participate.</Typography>
    <TextField label="Assessment code or link" value={code} onChange={(e) => setCode(e.target.value)} required />
    <Button variant="contained" type="submit">Continue to assessment</Button>
  </Stack></CardContent></Card></MinimalParticipantShell>
}
