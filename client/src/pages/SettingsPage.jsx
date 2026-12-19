import { useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import KeyManager from '../components/KeyManager'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { useAuth } from '../context/useAuth'
import { getAccessToken, jsonRequest } from '../services/api'
function Profile() {
  const { user, refresh, logout } = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [password, setPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const save = async (e) => {
    e.preventDefault(); setError(''); setNotice('')
    try { await jsonRequest('/v1/settings/profile', 'PATCH', { name, email, current_password: password }); setPassword(''); await refresh(); setNotice('Profile saved. An email change revokes sessions.') }
    catch (err) { setError(err.message) }
  }
  const remove = async () => {
    if (!deletePassword || !window.confirm('Permanently delete your account and revoke its sessions?')) return
    try { await jsonRequest('/v1/settings/profile', 'DELETE', { current_password: deletePassword }); await logout({ localOnly: true }) }
    catch (err) { setError(err.message) }
  }
  return <Stack component="form" onSubmit={save} spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}{notice && <Alert severity="success">{notice}</Alert>}
    <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
    <TextField label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
    {email !== user.email && <TextField label="Current password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
    <Button variant="contained" type="submit">Save profile</Button>
    <TextField label="Password for account deletion" type="password" autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
    <Button type="button" color="error" disabled={!deletePassword} onClick={remove}>Delete account</Button>
  </Stack>
}
function Sessions() {
  const { logout } = useAuth()
  const resource = useResource('/v1/settings/sessions')
  const [error, setError] = useState('')
  const revoke = async (data) => {
    try {
      await jsonRequest('/v1/settings/sessions', 'DELETE', data)
      if (String(data.token_id) === getAccessToken()?.split('|')[0]) { await logout({ localOnly: true }); return }
      resource.reload()
    } catch (err) { setError(err.message) }
  }
  return <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}<ResourceState resource={resource}>
    {resource.data?.sessions?.map((s) => <Card key={s.id}><CardContent><Typography>{s.name} · {s.created_at}</Typography><Button color="error" onClick={() => revoke({ token_id: s.id })}>Revoke session</Button></CardContent></Card>)}
    <Button onClick={() => revoke({ others_only: true })}>Revoke other sessions</Button>
  </ResourceState></Stack>
}
export default function SettingsPage({ section }) {
  return <CreatorShell title={section === 'profile' ? 'Profile settings' : section === 'keys' ? 'Encryption keys' : 'Active sessions'}>
    {section === 'profile' ? <Profile /> : section === 'keys' ? <KeyManager /> : <Sessions />}
  </CreatorShell>
}
