import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Button, Stack } from '@mui/material'
import AuthShell from '../components/AuthShell'
import { authService } from '../services/authService'
import { useAuth } from '../context/useAuth'
const verifications = new Map()
export default function VerifyEmailPage() {
  const { token } = useParams()
  const { refresh } = useAuth()
  const [state, setState] = useState(token ? 'loading' : 'pending')
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!token) return undefined
    if (!verifications.has(token)) verifications.set(token, authService.verifyEmail(token))
    let active = true
    window.history.replaceState(window.history.state, '', '/verify-email')
    verifications.get(token).then(() => { if (active) { setState('success'); refresh() } }, (err) => {
      if (active) { setState('error'); setMessage(err.message) }
    }).finally(() => verifications.delete(token))
    return () => { active = false }
  }, [token, refresh])
  const resend = async () => {
    try { await authService.resendVerification(); setMessage('If verification is required, a link has been sent.') }
    catch (err) { setMessage(err.message) }
  }
  return <AuthShell title={state === 'success' ? 'Email verified' : state === 'loading' ? 'Verifying email…' : 'Verify your email'}>
    <Stack spacing={2}>
      {message && <Alert severity="info">{message}</Alert>}
      {state === 'success' ? <Button component={RouterLink} to="/dashboard" variant="contained">Continue to dashboard</Button> :
        <Button variant="contained" disabled={state === 'loading'} onClick={resend}>Resend verification email</Button>}
    </Stack>
  </AuthShell>
}
