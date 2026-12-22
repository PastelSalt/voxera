import { Link as RouterLink, useParams } from 'react-router-dom'
import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import { StatusChip } from '../components/AssessmentBadges'
import { Row, Rows } from '../components/ui'
import { useResource } from '../hooks/useResource'
export default function PublicEventHubPage() {
  const { eventSlug } = useParams()
  const resource = useResource('/v1/public/events/' + encodeURIComponent(eventSlug))
  return <MinimalParticipantShell><ResourceState resource={resource}>{resource.data && <Card><CardContent><Stack spacing={2}>
    <Typography variant="h5" component="h1">{resource.data.title}</Typography>
    {resource.data.description && <Typography>{resource.data.description}</Typography>}
    {resource.data.sessions?.length ? <Rows label="Sessions">{resource.data.sessions.map((s, i) => <Row key={i} title={s.title} meta={<StatusChip status={s.status} />}
      actions={s.code && <Button variant="contained" component={RouterLink} to={'/l/' + s.code}>Join session</Button>} />)}</Rows>
      : <Typography color="text.secondary">No sessions have been added yet.</Typography>}
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
