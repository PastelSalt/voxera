import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import KeyManager from '../components/KeyManager'
export default function SecurityOnboardingPage() {
  return <Box py={5} px={2}><Card sx={{ maxWidth: 680, mx: 'auto' }}><CardContent><Stack spacing={2}>
    <Typography variant="h4">Set up encryption keys</Typography><KeyManager />
    <Button component={RouterLink} to="/dashboard">Return to dashboard</Button>
  </Stack></CardContent></Card></Box>
}
