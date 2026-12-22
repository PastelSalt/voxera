import { useState } from 'react'
import { Button, Typography } from '@mui/material'
import AuthShell from '../components/AuthShell'
export default function MaintenancePage() {
  const [checking, setChecking] = useState(false)
  const retry = () => { setChecking(true); window.location.reload() }
  return <AuthShell title="Voxera is temporarily unavailable">
    <Typography color="text.secondary" mb={3}>The service is having trouble. Try again shortly; it is safe to refresh this page.</Typography>
    <Button variant="contained" onClick={retry} disabled={checking}>{checking ? 'Checking…' : 'Retry connection'}</Button>
  </AuthShell>
}
