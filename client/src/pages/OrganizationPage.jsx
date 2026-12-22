import { useState } from 'react'
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import OrganizationSelect from '../components/OrganizationSelect'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
function Members({ id }) {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/organizations/' + id + '/members?page=' + page)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('viewer')
  const [error, setError] = useState('')
  const run = async (method, body) => {
    try { await jsonRequest('/v1/organizations/' + id + '/members', method, body); resource.reload(); setError(''); setEmail('') }
    catch (err) { setError(err.message) }
  }
  const roles = ['viewer', 'creator', 'org_admin']
  return <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
    <TextField label="Existing user email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
    <TextField select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>{roles.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}</TextField>
    <Button disabled={!email} onClick={() => run('POST', { email, org_role: role })}>Add member</Button>
    <ResourceState resource={resource}>{resource.data?.data?.map((m) => <Card key={m.id}><CardContent>
      <Typography>{m.name} · {m.email} · {m.org_role} · {m.status}</Typography>
      <Button onClick={() => run('PATCH', { member_id: m.id, org_role: role })}>Set selected role</Button>
      <Button color="error" onClick={() => run('PATCH', { member_id: m.id, status: 'revoked' })}>Revoke access</Button>
    </CardContent></Card>)}<PageControls data={resource.data} onPage={setPage} /></ResourceState>
  </Stack>
}
export default function OrganizationPage() {
  const [name, setName] = useState('')
  const [active, setActive] = useState('')
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const create = async () => {
    try { const result = await jsonRequest('/v1/organizations', 'POST', { name }); setName(''); setRevision((n) => n + 1); setActive(result.id); setError('') }
    catch (err) { setError(err.message) }
  }
  return <CreatorShell title="Organization workspace"><Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}
    <TextField label="New organization name" value={name} onChange={(e) => setName(e.target.value)} />
    <Button disabled={!name} onClick={create}>Create organization</Button>
    <OrganizationSelect label="Your organizations" value={active} onChange={setActive} revision={revision} />
    {active && <Members key={active} id={active} />}
  </Stack></CreatorShell>
}
