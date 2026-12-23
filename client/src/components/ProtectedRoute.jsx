import { Navigate, useLocation } from 'react-router-dom'
import { Alert, Box, Button, CircularProgress } from '@mui/material'
import { useAuth } from '../context/useAuth'
export default function ProtectedRoute({ children, roles, requireVerified = false }) {
  const { user, status, refresh } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Box minHeight="100vh" display="grid" sx={{ placeItems: 'center' }}><CircularProgress aria-label="Checking sign in" /></Box>
  if (status === 'unavailable') return <Alert severity="warning" action={<Button onClick={refresh}>Retry</Button>}>The service is unavailable. Your session has not been cleared.</Alert>
  if (!user) return <Navigate to={'/login?redirect=' + encodeURIComponent(location.pathname + location.search)} replace />
  if (requireVerified && user.needs_email_verification) return <Navigate to="/verify-email" replace />
  if (roles?.length && !roles.some((role) => user.roles?.includes(role))) return <Navigate to="/forbidden" replace />
  return children
}
