import { useState } from 'react'
import { Alert, Box, Button, Stack, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import KeyManager from '../components/KeyManager'
import ResourceState from '../components/ResourceState'
import ConfirmActionDialog from '../components/ConfirmActionDialog'
import { LinkTabs, Row, Rows, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { useAuth } from '../context/useAuth'
import { apiRequest, getAccessToken, jsonRequest } from '../services/api'
import { downloadBlob } from '../utils/download'
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded'
import { useWorking } from '../hooks/useWorking'
import { useToast } from '../providers/useToast'

const TABS = [['profile', 'Profile', '/settings/profile'], ['keys', 'Encryption keys', '/settings/keys'], ['sessions', 'Sessions', '/settings/sessions']]

function Profile() {
  const { user, refresh, logout } = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [password, setPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [confirming, setConfirming] = useState(false)
  const notify = useToast()
  const [working, run] = useWorking()
  const [error, setError] = useState('')
  const save = async (e) => {
    e.preventDefault(); setError('')
    try { await jsonRequest('/v1/settings/profile', 'PATCH', { name, email, current_password: password }); setPassword(''); await refresh(); notify('Profile saved. An email change revokes sessions.', 'success') }
    catch (err) { setError(err.message) }
  }
  const download = async () => {
    setError('')
    try {
      downloadBlob(await apiRequest('/v1/settings/export', { responseType: 'blob' }), 'voxera-account-' + new Date().toISOString().slice(0, 10) + '.json')
      notify('Your data was downloaded.', 'success')
    } catch (err) { setError(err.message) }
  }
  const remove = async () => {
    try { await jsonRequest('/v1/settings/profile', 'DELETE', { current_password: deletePassword }); await logout({ localOnly: true }) }
    catch (err) { setError(err.message) }
  }
  return <>
    {error && <Alert severity="error">{error}</Alert>}
    <Section title="Your details">
      <Box component="form" onSubmit={(e) => { e.preventDefault(); run('save', () => save(e)) }}><Stack spacing={2}>
        <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {email !== user.email && <TextField label="Current password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        <Button variant="contained" type="submit" disabled={Boolean(working)} sx={{ alignSelf: 'flex-start' }}>{working === 'save' ? 'Saving…' : 'Save profile'}</Button>
      </Stack></Box>
    </Section>
    <Section title="Your data" description="A file (JSON) with your account, assessments and questions, invited members, templates, question bank, events and activity. Answers are not in it: download those from each assessment’s reports once its results can be shown.">
      <Button variant="outlined" color="inherit" startIcon={<DownloadRoundedIcon />} disabled={Boolean(working)} onClick={() => run('export', download)} sx={{ alignSelf: 'flex-start' }}>{working === 'export' ? 'Preparing…' : 'Download my data'}</Button>
    </Section>
    <Section title="Delete account" description="This removes your account and signs you out everywhere. It cannot be undone.">
      <TextField label="Password for account deletion" type="password" autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
      <Button variant="outlined" color="error" disabled={!deletePassword} onClick={() => setConfirming(true)} sx={{ alignSelf: 'flex-start' }}>Delete account</Button>
    </Section>
    <ConfirmActionDialog open={confirming} title="Delete your account?" confirmLabel="Delete account" variant="destructive" onClose={() => setConfirming(false)} onConfirm={remove}>
      Your account is removed permanently and every session is signed out.
    </ConfirmActionDialog>
  </>
}
function Sessions() {
  const notify = useToast()
  const { logout } = useAuth()
  const resource = useResource('/v1/settings/sessions')
  const [error, setError] = useState('')
  const current = getAccessToken()?.split('|')[0]
  const revoke = async (data) => {
    try {
      await jsonRequest('/v1/settings/sessions', 'DELETE', data)
      if (String(data.token_id) === current) { await logout({ localOnly: true }); return }
      resource.reload()
      notify(data.others_only ? 'Other sessions revoked.' : 'Session revoked.', 'success')
    } catch (err) { setError(err.message) }
  }
  return <>{error && <Alert severity="error">{error}</Alert>}<ResourceState resource={resource}>
    <Section title="Signed-in sessions" actions={<Button size="small" variant="outlined" color="inherit" onClick={() => revoke({ others_only: true })}>Revoke other sessions</Button>}>
      <Rows label="Sessions">{resource.data?.sessions?.map((s) => <Row key={s.id} title={String(s.id) === current ? 'This browser' : s.name}
        meta={'Signed in ' + new Date(s.created_at).toLocaleString()}
        actions={<Button size="small" variant="outlined" color="error" onClick={() => revoke({ token_id: s.id })}>Revoke session</Button>} />)}</Rows>
    </Section>
  </ResourceState></>
}
export default function SettingsPage({ section }) {
  return <CreatorShell title="Settings" width="form">
    <LinkTabs label="Settings pages" current={section} tabs={TABS} />
    {section === 'profile' ? <Profile /> : section === 'keys' ? <KeyManager /> : <Sessions />}
  </CreatorShell>
}
