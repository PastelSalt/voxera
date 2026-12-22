import { useState } from 'react'
import { Alert, Box, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material'
import { jsonRequest } from '../services/api'
import { createKeyBackup, keyVault, unlockBackup } from '../services/cryptoService'
import { useResource } from '../hooks/useResource'
import ResourceState from './ResourceState'
import { StatusChip } from './AssessmentBadges'
import { EmptyState, Row, Rows, Section } from './ui'
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded'

export default function KeyManager() {
  const resource = useResource('/v1/settings/keys')
  const [pass, setPass] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(null)
  const [saved, setSaved] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (fn) => {
    setBusy(true); setError(''); setMessage('')
    try { await fn() } catch (err) { setError(err.message || 'Key operation failed.') } finally { setBusy(false) }
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(pending.encrypted_private_key_blob)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = 'voxera-encrypted-key-backup.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <Stack spacing={2.5}>
    <Alert severity="warning">Keep the encrypted backup and passphrase securely. Losing both the backup and the passphrase can make historical responses unrecoverable.</Alert>
    {error && <Alert severity="error">{error}</Alert>}{message && <Alert severity="success">{message}</Alert>}
    <Section title="Your keys" description="Enter the backup passphrase to unlock or recover a key, or to make a new one.">
      <TextField label="Backup passphrase" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} helperText="At least 12 characters for a new key." />
      <ResourceState resource={resource}>
        {resource.data?.keys?.length === 0 ? <EmptyState title="No keys yet">Generate a backup below to start using encryption.</EmptyState> :
          <Rows label="Keys">{resource.data?.keys?.map((key) => <Row key={key.id} title={'Version ' + key.key_version}
            meta={<><StatusChip status={key.is_active ? 'active' : 'historical'} /><Box component="span" sx={{ overflowWrap: 'anywhere' }}>Fingerprint {key.fingerprint}</Box></>}
            actions={<Button size="small" variant="outlined" color="inherit" disabled={busy || !pass || !key.encrypted_private_key_blob} onClick={() => run(async () => {
              const privateKey = await unlockBackup(key.encrypted_private_key_blob, pass, key.public_key_b64)
              keyVault.set(key.key_version, privateKey); setPass(''); setMessage('Key unlocked for this tab.')
            })}>Unlock key</Button>}>
            <Typography component="label" variant="body2" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Recover from encrypted backup <input type="file" accept="application/json,.json" disabled={busy || !pass} onChange={(e) => {
              const file = e.target.files?.[0]; if (!file) return
              run(async () => { const privateKey = await unlockBackup(JSON.parse(await file.text()), pass, key.public_key_b64); keyVault.set(key.key_version, privateKey); setPass(''); setMessage('Historical key recovered for this tab.') })
            }} /></Typography>
          </Row>)}</Rows>}
      </ResourceState>
    </Section>
    <Section title="New key">
      {!pending ? <Button variant="contained" sx={{ alignSelf: 'flex-start' }} disabled={busy || pass.length < 12} onClick={() => run(async () => {
        const next = await createKeyBackup(pass)
        await unlockBackup(next.encrypted_private_key_blob, pass, next.public_key_b64)
        setPending(next); setSaved(false)
      })}>Generate and verify encrypted backup</Button> : <>
        <Button variant="outlined" color="inherit" startIcon={<DownloadRoundedIcon />} onClick={download} sx={{ alignSelf: 'flex-start' }}>Download encrypted backup</Button>
        <FormControlLabel control={<Checkbox checked={saved} onChange={(e) => setSaved(e.target.checked)} />} label="I have securely saved the backup and passphrase" />
        <TextField type="password" label="Account password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Stack direction="row" gap={1}>
          <Button variant="contained" disabled={!saved || !password || busy} onClick={() => run(async () => {
            await jsonRequest('/v1/settings/keys', 'POST', { ...pending, current_password: password })
            setPending(null); setPass(''); setPassword(''); resource.reload(); setMessage('New key activated. Historical keys remain available.')
          })}>Activate key</Button>
          <Button color="inherit" onClick={() => { setPending(null); setSaved(false) }}>Discard</Button>
        </Stack>
      </>}
    </Section>
  </Stack>
}
