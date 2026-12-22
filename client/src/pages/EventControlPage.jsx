import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Button, Stack, TextField } from '@mui/material'
import AssessmentPicker from '../components/AssessmentPicker'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { StatusChip } from '../components/AssessmentBadges'
import { EmptyState, FormDialog, Row, Rows, Section, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
import { useWorking } from '../hooks/useWorking'
import { useToast } from '../providers/useToast'
import AddRoundedIcon from '@mui/icons-material/AddRounded'

export default function EventControlPage() {
  const { eventId } = useParams()
  const event = useResource('/v1/events/' + eventId)
  const sessions = useResource('/v1/events/' + eventId + '/sessions')
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [assessment, setAssessment] = useState(null)
  const [error, setError] = useState('')
  const [eventTitle, setEventTitle] = useState(null)
  const notify = useToast()
  const [working, run] = useWorking()
  const saveEvent = async () => {
    try { await jsonRequest('/v1/events/' + eventId, 'PATCH', { title: eventTitle }); event.reload(); setEventTitle(null); setError(''); notify('Event saved.', 'success') }
    catch (err) { setError(err.message) }
  }
  const create = async () => {
    try { await jsonRequest('/v1/events/' + eventId + '/sessions', 'POST', { title, assessment_id: assessment.id }); sessions.reload(); setTitle(''); setAssessment(null); setOpen(false); setError(''); notify('Session created.', 'success') }
    catch (err) { setError(err.message) }
  }
  const add = <Button size="small" variant="contained" startIcon={<AddRoundedIcon />} onClick={() => { setError(''); setOpen(true) }}>New session</Button>
  return <CreatorShell title={event.data?.title || 'Event'} width="read" back={{ to: '/events', label: 'Back to events' }}>
    <ResourceState resource={event}>{event.data && <>
      <Toolbar actions={<Button variant="outlined" color="inherit" component={RouterLink} to={'/e/' + event.data.slug}>Public event page</Button>} />
      {error && !open && <Alert severity="error">{error}</Alert>}
      <Section title="Sessions" actions={add}>
        <ResourceState resource={sessions}>
          {sessions.data?.length === 0 ? <EmptyState title="No sessions yet" action={add}>Add one with a live assessment.</EmptyState> :
            <Rows label="Sessions">{sessions.data?.map((s) => <Row key={s.id} title={s.title} meta={<StatusChip status={s.status} />}
              actions={<Button size="small" variant="outlined" color="inherit" component={RouterLink} to={'/live/' + s.id}>Control room</Button>} />)}</Rows>}
        </ResourceState>
      </Section>
      <Section title="Event details">
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
          <TextField size="small" fullWidth label="Event title" value={eventTitle ?? event.data.title} onChange={(e) => setEventTitle(e.target.value)} />
          <Button variant="outlined" color="inherit" disabled={!eventTitle || Boolean(working)} onClick={() => run('save', saveEvent)} sx={{ flexShrink: 0 }}>{working ? 'Saving…' : 'Save event'}</Button>
        </Stack>
      </Section>
    </>}</ResourceState>
    <FormDialog open={open} title="New session" submitLabel="Create session" disabled={!title || !assessment} onClose={() => setOpen(false)} onSubmit={create}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField autoFocus label="Session title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <AssessmentPicker label="Live assessment" executionMode="live" value={assessment} onChange={setAssessment} />
    </FormDialog>
  </CreatorShell>
}
