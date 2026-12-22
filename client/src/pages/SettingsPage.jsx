import { useState } from 'react'
import { Alert, Box, Button, Stack, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import KeyManager from '../components/KeyManager'
import ResourceState from '../components/ResourceState'
import ConfirmActionDialog from '../components/ConfirmActionDialog'
import { LinkTabs, Row, Rows, SectionCard } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { useAuth } from '../context/useAuth'
import { getAccessToken, jsonRequest } from '../services/api'

const TABS = [['profile', 'Profile', '/settings/profile'], ['keys', 'Encryption keys', '/settings/keys'], ['sessions', 'Sessions', '/settings/sessions']]

function Profile() {
  const { user, refresh, logout } = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [password, setPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const save = async (e) => {
    e.preventDefault(); setError(''); setNotice('')
    try { await jsonRequest('/v1/settings/profile', 'PATCH', { name, email, current_password: password }); setPassword(''); await refresh(); setNotice('Profile saved. An email change revokes sessions.') }
    catch (err) { setError(err.message) }
  }
  const remove = async () => {
    try { await jsonRequest('/v1/settings/profile', 'DELETE', { current_password: deletePassword }); await logout({ localOnly: true }) }
    catch (err) { setError(err.message) }
  }
  return <>
    {error && <Alert severity="error">{error}</Alert>}{notice && <Alert severity="success">{notice}</Alert>}
    <SectionCard title="Your details">
      <Box component="form" onSubmit={save}><Stack spacing={2}>
        <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {email !== user.email && <TextField label="Current password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        <Button variant="contained" type="submit" sx={{ alignSelf: 'flex-start' }}>Save profile</Button>
      </Stack></Box>
    </SectionCard>
    <SectionCard title="Delete account" description="This removes your account and signs you out everywhere. It cannot be undone.">
      <TextField label="Password for account deletion" type="password" autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
      <Button variant="outlined" color="error" disabled={!deletePassword} onClick={() => setConfirming(true)} sx={{ alignSelf: 'flex-start' }}>Delete account</Button>
    </SectionCard>
    <ConfirmActionDialog open={confirming} title="Delete your account?" confirmLabel="Delete account" variant="destructive" onClose={() => setConfirming(false)} onConfirm={remove}>
      Your account is removed permanently and every session is signed out.
    </ConfirmActionDialog>
  </>
}
function Sessions() {
  const { logout } = useAuth()
  const resource = useResource('/v1/settings/sessions')
  const [error, setError] = useState('')
  const current = getAccessToken()?.split('|')[0]
  const revoke = async (data) => {
    try {
      await jsonRequest('/v1/settings/sessions', 'DELETE', data)
      if (String(data.token_id) === current) { await logout({ localOnly: true }); return }
      resource.reload()
    } catch (err) { setError(err.message) }
  }
  return <>{error && <Alert severity="error">{error}</Alert>}<ResourceState resource={resource}>
    <SectionCard title="Signed-in sessions" actions={<Button size="small" variant="outlined" color="inherit" onClick={() => revoke({ others_only: true })}>Revoke other sessions</Button>}>
      <Rows label="Sessions">{resource.data?.sessions?.map((s) => <Row key={s.id} title={String(s.id) === current ? 'This browser' : s.name}
        meta={'Signed in ' + new Date(s.created_at).toLocaleString()}
        actions={<Button size="small" variant="outlined" color="error" onClick={() => revoke({ token_id: s.id })}>Revoke session</Button>} />)}</Rows>
    </SectionCard>
  </ResourceState></>
}
export default function SettingsPage({ section }) {
  return <CreatorShell title="Settings" width="form">
    <LinkTabs label="Settings pages" current={section} tabs={TABS} />
    {section === 'profile' ? <Profile /> : section === 'keys' ? <KeyManager /> : <Sessions />}
  </CreatorShell>
}
