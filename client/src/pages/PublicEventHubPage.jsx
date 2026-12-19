import { Link as RouterLink, useParams } from 'react-router-dom'
import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
export default function PublicEventHubPage() {
  const { eventSlug } = useParams()
  const resource = useResource('/v1/public/events/' + encodeURIComponent(eventSlug))
  return <MinimalParticipantShell><ResourceState resource={resource}>{resource.data && <Card><CardContent><Stack spacing={2}>
    <Typography variant="h4">{resource.data.title}</Typography><Typography>{resource.data.description}</Typography>
    {resource.data.sessions?.map((s, i) => <Stack key={i}><Typography>{s.title} · {s.status}</Typography>
      {s.code && <Button component={RouterLink} to={'/l/' + s.code}>Join session</Button>}</Stack>)}
  </Stack></CardContent></Card>}</ResourceState></MinimalParticipantShell>
}
