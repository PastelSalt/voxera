import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { authService } from '../services/authService'
export default function ResetPasswordPage() {
  const { token: routeToken } = useParams()
  const [params] = useSearchParams()
  const [link] = useState(() => ({ token: routeToken, email: params.get('email') || '' }))
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { window.history.replaceState(window.history.state, '', '/reset-password') }, [])
  const submit = async (e) => {
    e.preventDefault()
    if (password.length < 10 || password !== confirm) { setError('Use at least 10 characters and make both passwords match.'); return }
    setBusy(true); setError('')
    try { await authService.resetPassword({ ...link, password, password_confirmation: confirm }); setDone(true); setPassword(''); setConfirm('') }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <Box minHeight="100vh" display="grid" sx={{ placeItems: 'center', p: 2 }}><Card sx={{ maxWidth: 440, width: '100%' }}><CardContent>
    <Stack component="form" onSubmit={submit} spacing={2}><Typography variant="h5">Choose a new password</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {done ? <><Alert severity="success">Password updated.</Alert><Button component={RouterLink} to="/login">Sign in</Button></> :
        !link.token || !link.email ? <Button component={RouterLink} to="/forgot-password">Request a new reset link</Button> : <>
          <TextField label="New password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <TextField label="Confirm password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <Button type="submit" variant="contained" disabled={busy}>Update password</Button></>}
    </Stack>
  </CardContent></Card></Box>
}
