import { Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
export default function ForbiddenPage() {
  return <AuthShell title="Access denied">
    <Typography color="text.secondary" mb={3}>You do not have permission to view this page.</Typography>
    <Stack direction="row" flexWrap="wrap" gap={1.5}><Button component={RouterLink} to="/dashboard" variant="contained">Back to dashboard</Button><Button component={RouterLink} to="/login" variant="outlined">Switch account</Button></Stack>
  </AuthShell>
}
