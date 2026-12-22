import { useParams, Link as RouterLink } from 'react-router-dom'
import { Box, Button, Stack, Typography } from '@mui/material'
import { useLiveState } from '../hooks/useLiveState'
import { usePageTitle } from '../hooks/usePageTitle'

export default function LivePresentPage() {
  const { sessionId } = useParams()
  const { data, error } = useLiveState(sessionId)
  usePageTitle('Presentation', data?.session.title)
  return <Box component="main" minHeight="100vh" p={{ xs: 2, md: 4 }} display="flex" flexDirection="column">
    <Box><Button variant="outlined" color="inherit" component={RouterLink} to={'/live/' + sessionId}>Exit presentation</Button></Box>
    <Stack alignItems="center" justifyContent="center" flex={1} spacing={3} textAlign="center">
      <Typography variant="h4" component="h1">{data?.session.title || 'Voxera Live'}</Typography>
      {error && <Typography color="error.dark">{error}</Typography>}
      <Typography variant="h5" component="p">Join at {window.location.host}/live/join with the code</Typography>
      <Typography component="p" sx={{ fontSize: 'clamp(3.5rem, 14vw, 10rem)', typography: 'h1', fontWeight: 800, letterSpacing: '0.04em', color: 'primary.main', lineHeight: 1 }}>
        {data?.session.code || 'Loading…'}
      </Typography>
      <Typography variant="h4" component="p">Responses {data?.results.accepted_responses_count ?? '—'}</Typography>
    </Stack>
  </Box>
}
