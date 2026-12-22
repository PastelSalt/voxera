import { Box, Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import KeyManager from '../components/KeyManager'
export default function SecurityOnboardingPage() {
  return <Box component="main" py={5} px={2}><Stack spacing={2.5} sx={{ maxWidth: 640, mx: 'auto' }}>
    <Typography variant="h4" component="h1">Set up encryption keys</Typography>
    <KeyManager />
    <Button component={RouterLink} to="/dashboard" color="inherit" sx={{ alignSelf: 'flex-start' }}>Return to dashboard</Button>
  </Stack></Box>
}
