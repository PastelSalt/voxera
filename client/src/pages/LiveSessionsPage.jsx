import { Link as RouterLink } from 'react-router-dom'
import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
function EventSessions({ event }) {
  const sessions = useResource('/v1/events/' + event.id + '/sessions')
  return <Card><CardContent><Typography variant="h6">{event.title}</Typography><ResourceState resource={sessions}>
    {sessions.data?.map((s) => <Button key={s.id} component={RouterLink} to={'/live/' + s.id}>{s.title} · {s.status}</Button>)}
    <Button component={RouterLink} to={'/events/' + event.id}>Manage event</Button>
  </ResourceState></CardContent></Card>
}
export default function LiveSessionsPage() {
  const events = useResource('/v1/events')
  return <CreatorShell title="Live sessions"><ResourceState resource={events}>
    <Stack spacing={2}>{events.data?.data?.map((e) => <EventSessions key={e.id} event={e} />)}
      <Button component={RouterLink} to="/events">Manage events</Button></Stack>
  </ResourceState></CreatorShell>
}
