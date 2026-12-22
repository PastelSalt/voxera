import { Link as RouterLink } from 'react-router-dom'
import { Button, Link } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { StatusChip } from '../components/AssessmentBadges'
import { EmptyState, Row, Rows, SectionCard } from '../components/ui'
import { useResource } from '../hooks/useResource'

function EventSessions({ event }) {
  const sessions = useResource('/v1/events/' + event.id + '/sessions')
  return <SectionCard title={event.title} actions={<Link component={RouterLink} to={'/events/' + event.id} variant="body2">Manage event</Link>}>
    <ResourceState resource={sessions}>
      {sessions.data?.length === 0 ? <EmptyState title="No sessions in this event" /> :
        <Rows label={event.title + ' sessions'}>{sessions.data?.map((s) => <Row key={s.id} title={s.title} meta={<StatusChip status={s.status} />}
          actions={<Button size="small" variant="outlined" color="inherit" component={RouterLink} to={'/live/' + s.id}>Control room</Button>} />)}</Rows>}
    </ResourceState>
  </SectionCard>
}
export default function LiveSessionsPage() {
  const events = useResource('/v1/events')
  return <CreatorShell title="Live sessions" width="read">
    <ResourceState resource={events}>
      {events.data?.data?.length === 0 ? <EmptyState title="No live sessions yet" action={<Button component={RouterLink} to="/events" variant="contained">Create an event</Button>}>Sessions belong to an event.</EmptyState> :
        events.data?.data?.map((e) => <EventSessions key={e.id} event={e} />)}
    </ResourceState>
  </CreatorShell>
}
