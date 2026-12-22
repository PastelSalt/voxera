import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Button, Chip, Skeleton, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ConfirmActionDialog from '../components/ConfirmActionDialog'
import { StatusChip } from '../components/AssessmentBadges'
import { Section, Stats, StatTile, Toolbar } from '../components/ui'
import { useLiveState } from '../hooks/useLiveState'
import { jsonRequest } from '../services/api'
import { useToast } from '../providers/useToast'

export default function LiveHostControlPage() {
  const { sessionId } = useParams()
  const state = useLiveState(sessionId)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)
  const notify = useToast()
  const action = async (name) => {
    setBusy(true); setError('')
    try { await jsonRequest('/v1/sessions/' + sessionId + '/' + name, 'POST'); if (name === 'close') notify('Session closed.', 'success') }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  const session = state.data?.session
  const results = state.data?.results
  return <CreatorShell title="Live control room" subtitle={session?.title} width="read" back={{ to: '/live', label: 'Back to live sessions' }}>
    {(error || state.error) && <Alert severity="warning">{error || state.error}</Alert>}
    {!session ? <Skeleton variant="rounded" height={180} role="status" aria-label="Loading" /> : <>
      <Toolbar actions={<>
        {session.status !== 'closed' && <Button variant="outlined" color="error" disabled={busy} onClick={() => setClosing(true)}>Close session</Button>}
        <Button variant="outlined" color="inherit" component={RouterLink} to={'/live/' + sessionId + '/present'}>Presentation mode</Button>
        {['waiting', 'paused'].includes(session.status) && <Button variant="contained" disabled={busy} onClick={() => action('activate')}>Activate</Button>}
      </>}>
        <StatusChip status={session.status} />
        <Chip size="small" variant="outlined" label={state.connected ? 'Connected to live updates' : 'Polling for updates'} />
      </Toolbar>
      <Stats>
        <StatTile label="Join code" value={session.code} />
        <StatTile label="Responses" value={results.accepted_responses_count} />
      </Stats>
      {results.suppressed && <Section><Typography color="text.secondary">{results.withheld === 'open' ? 'Answers appear on the results page after the session closes.' : 'Too few people answered to show results.'}</Typography></Section>}
    </>}
    <ConfirmActionDialog open={closing} title="Close this session?" confirmLabel="Close session" variant="destructive" onClose={() => setClosing(false)} onConfirm={() => action('close')}>
      No more answers are accepted, and it cannot be reopened.
    </ConfirmActionDialog>
  </CreatorShell>
}
