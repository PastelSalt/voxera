import { useState } from 'react'
import { Alert, Button, Card, CardContent, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material'
import { jsonRequest } from '../services/api'
import { createKeyBackup, keyVault, unlockBackup } from '../services/cryptoService'
import { useResource } from '../hooks/useResource'
import ResourceState from './ResourceState'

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
  return <Stack spacing={2}>
    <Alert severity="warning">Keep the encrypted backup and passphrase securely. Losing both the backup and the passphrase can make historical responses unrecoverable.</Alert>
    {error && <Alert severity="error">{error}</Alert>}{message && <Alert severity="success">{message}</Alert>}
    <TextField label="Backup passphrase" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} />
    <ResourceState resource={resource}>
      {resource.data?.keys?.map((key) => <Card key={key.id}><CardContent><Stack spacing={1}>
        <Typography>Version {key.key_version} · {key.is_active ? 'Active' : 'Historical'}</Typography>
        <Typography variant="caption">Fingerprint {key.fingerprint}</Typography>
        <Button disabled={busy || !pass || !key.encrypted_private_key_blob} onClick={() => run(async () => {
          const privateKey = await unlockBackup(key.encrypted_private_key_blob, pass, key.public_key_b64)
          keyVault.set(key.key_version, privateKey); setPass(''); setMessage('Key unlocked for this tab.')
        })}>Unlock key</Button>
        <label>Recover from encrypted backup <input type="file" accept="application/json,.json" disabled={busy || !pass} onChange={(e) => {
          const file = e.target.files?.[0]; if (!file) return
          run(async () => { const privateKey = await unlockBackup(JSON.parse(await file.text()), pass, key.public_key_b64); keyVault.set(key.key_version, privateKey); setPass(''); setMessage('Historical key recovered for this tab.') })
        }} /></label>
      </Stack></CardContent></Card>)}
    </ResourceState>
    {!pending ? <Button variant="contained" disabled={busy || pass.length < 12} onClick={() => run(async () => {
      const next = await createKeyBackup(pass)
      await unlockBackup(next.encrypted_private_key_blob, pass, next.public_key_b64)
      setPending(next); setSaved(false)
    })}>Generate and verify encrypted backup</Button> : <>
      <Button onClick={download}>Download encrypted backup</Button>
      <FormControlLabel control={<Checkbox checked={saved} onChange={(e) => setSaved(e.target.checked)} />} label="I have securely saved the backup and passphrase" />
      <TextField type="password" label="Account password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <Button variant="contained" disabled={!saved || !password || busy} onClick={() => run(async () => {
        await jsonRequest('/v1/settings/keys', 'POST', { ...pending, current_password: password })
        setPending(null); setPass(''); setPassword(''); resource.reload(); setMessage('New key activated. Historical keys remain available.')
      })}>Activate key</Button>
      <Button onClick={() => { setPending(null); setSaved(false) }}>Discard</Button>
    </>}
  </Stack>
}
