import { Link as RouterLink } from 'react-router-dom'
import { Button, Typography } from '@mui/material'
import AuthShell from '../components/AuthShell'

export function NotFoundPage() {
  return <AuthShell title="Page not found">
    <Typography color="text.secondary" mb={3}>The page you asked for does not exist or has moved.</Typography>
    <Button component={RouterLink} to="/" variant="contained">Go to the home page</Button>
  </AuthShell>
}

export default NotFoundPage
