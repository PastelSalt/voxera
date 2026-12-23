import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Checkbox, FormControlLabel, Link, Stack, TextField, Typography } from '@mui/material'
import AuthShell from '../components/AuthShell'
import { authService } from '../services/authService'
import { useAuth } from '../context/useAuth'
import { sanitizeRedirect } from '../utils/sanitizeRedirect'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const target = sanitizeRedirect(new URLSearchParams(location.search).get('redirect'))
  const submit = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try {
      const result = await authService.login({ email, password, remember })
      auth.login(result)
      navigate((result.user || result).needs_email_verification ? '/verify-email' : target, { replace: true })
    } catch (err) {
      setError(err.status === 401 ? 'Email or password is incorrect.' : err.status === 423 ? 'This account is temporarily locked. Please try again later.'
        : err.status === 429 ? `Too many attempts. Try again in ${err.retryAfter || 'a little while'}.` : err.message)
    } finally { setBusy(false) }
  }
  return <AuthShell title="Creator sign in">
    <Stack component="form" onSubmit={submit} spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <FormControlLabel control={<Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)} />} label="Stay signed in for up to 30 days" />
      <Typography variant="body2" color="text.secondary" sx={{ mt: -1.5 }}>Closing this tab still signs you out.</Typography>
      <Link component={RouterLink} to="/forgot-password" variant="body2" sx={{ alignSelf: 'flex-start' }}>Forgot password?</Link>
      <Button type="submit" variant="contained" size="large" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</Button>
    </Stack>
    <Typography variant="body2" color="text.secondary" mt={3}>Participants do not need an account. <Link component={RouterLink} to="/participate">Join an assessment</Link></Typography>
  </AuthShell>
}
