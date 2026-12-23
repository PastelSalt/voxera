import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Button, Link, Stack, TextField } from '@mui/material'
import AuthShell from '../components/AuthShell'
import { authService } from '../services/authService'
import { useFeatures } from '../hooks/useFeatures'
import EmailNotice from '../components/EmailNotice'
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const unavailable = useFeatures()?.sends_email === false
  const submit = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try { await authService.forgotPassword(email); setDone(true) }
    catch (err) { if ([200, 202].includes(err.status)) setDone(true); else setError(err.message) }
    finally { setBusy(false) }
  }
  return <AuthShell title="Reset your password">
    {unavailable ? <EmailNotice>Password reset is not available. Voxera is an independently developed prototype and does not currently send email, to avoid operating costs.</EmailNotice>
    : done ? <Alert severity="success">If an account exists for that email, reset instructions have been sent.</Alert> : <Stack component="form" onSubmit={submit} spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Button type="submit" variant="contained" size="large" disabled={busy}>{busy ? 'Sending…' : 'Send reset instructions'}</Button>
    </Stack>}
    <Link component={RouterLink} to="/login" variant="body2" sx={{ display: 'inline-block', mt: 3 }}>Back to sign in</Link>
  </AuthShell>
}
