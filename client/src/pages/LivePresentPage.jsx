import { useParams, Link as RouterLink } from 'react-router-dom'
import { Box, Button, Stack, Typography } from '@mui/material'
import { useLiveState } from '../hooks/useLiveState'
export default function LivePresentPage() {
  const { sessionId } = useParams()
  const { data, error } = useLiveState(sessionId)
  return <Box minHeight="100vh" p={4}><Button component={RouterLink} to={'/live/' + sessionId}>Exit presentation</Button>
    <Stack alignItems="center" mt={8} spacing={2}><Typography variant="h3">Voxera Live</Typography>
      {error && <Typography>{error}</Typography>}
      <Typography variant="h1">{data?.session.code || 'Loading…'}</Typography>
      <Typography>Join at /live/join</Typography>
      <Typography variant="h4">{data?.results.suppressed ? 'Results suppressed' : 'Responses ' + (data?.results.accepted_responses_count ?? '—')}</Typography>
    </Stack></Box>
}
