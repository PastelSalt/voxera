import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import AssessmentPicker from '../components/AssessmentPicker'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
export default function EventControlPage() {
  const { eventId } = useParams()
  const event = useResource('/v1/events/' + eventId)
  const sessions = useResource('/v1/events/' + eventId + '/sessions')
  const [title, setTitle] = useState('')
  const [assessment, setAssessment] = useState(null)
  const [error, setError] = useState('')
  const [eventTitle, setEventTitle] = useState(null)
  const saveEvent = async () => {
    try { await jsonRequest('/v1/events/' + eventId, 'PATCH', { title: eventTitle }); event.reload(); setEventTitle(null); setError('') }
    catch (err) { setError(err.message) }
  }
  const create = async () => {
    try { await jsonRequest('/v1/events/' + eventId + '/sessions', 'POST', { title, assessment_id: assessment.id }); sessions.reload(); setTitle(''); setAssessment(null) }
    catch (err) { setError(err.message) }
  }
  return <CreatorShell title={event.data?.title || 'Event control'}><Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}
    <ResourceState resource={event}>{event.data && <Button component={RouterLink} to={'/e/' + event.data.slug}>Public event page</Button>}</ResourceState>
    {event.data && <><TextField label="Event title" value={eventTitle ?? event.data.title} onChange={(e) => setEventTitle(e.target.value)} />
      <Button disabled={!eventTitle} onClick={saveEvent}>Save event</Button></>}
    <TextField label="Session title" value={title} onChange={(e) => setTitle(e.target.value)} />
    <AssessmentPicker label="Live assessment" executionMode="live" value={assessment} onChange={setAssessment} />
    <Button disabled={!title || !assessment} onClick={create}>Create session</Button>
    <ResourceState resource={sessions}>{sessions.data?.map((s) => <Card key={s.id}><CardContent>
      <Typography>{s.title} · {s.status}</Typography><Button component={RouterLink} to={'/live/' + s.id}>Control room</Button>
    </CardContent></Card>)}</ResourceState>
  </Stack></CreatorShell>
}
