import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import { useLiveState } from '../hooks/useLiveState'
import { jsonRequest } from '../services/api'
export default function LiveHostControlPage() {
  const { sessionId } = useParams()
  const state = useLiveState(sessionId)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const action = async (name) => {
    setBusy(true); setError('')
    try { await jsonRequest('/v1/sessions/' + sessionId + '/' + name, 'POST') }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  const session = state.data?.session
  return <CreatorShell title="Live control room"><Stack spacing={2}>
    {(error || state.error) && <Alert severity="warning">{error || state.error}</Alert>}
    {!session ? <Typography>Loading session state…</Typography> : <Card><CardContent><Stack spacing={2}>
      <Typography variant="h4">{session.title}</Typography><Typography>Code {session.code} · {session.status}</Typography>
      <Typography>Responses {state.data.results.accepted_responses_count}</Typography>
      {state.data.results.suppressed && <Typography color="text.secondary">{state.data.results.withheld === 'open' ? 'Answers appear on the results page after the session closes.' : 'Too few people answered to show results.'}</Typography>}
      <Typography>{state.connected ? 'Connected to live updates' : 'Polling for updates'}</Typography>
      {['waiting', 'paused'].includes(session.status) && <Button disabled={busy} onClick={() => action('activate')}>Activate</Button>}
      {session.status !== 'closed' && <Button color="error" disabled={busy} onClick={() => action('close')}>Close session</Button>}
      <Button component={RouterLink} to={'/live/' + sessionId + '/present'}>Presentation mode</Button>
    </Stack></CardContent></Card>}
  </Stack></CreatorShell>
}
