import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
export default function AdminPage({ section }) {
  const [pagination, setPagination] = useState({ section, page: 1 })
  const page = pagination.section === section ? pagination.page : 1
  const path = section === 'catalog' ? '/v1/templates?scope=global&page=' + page : '/v1/admin/' + section + '?page=' + page
  const resource = useResource(path)
  const [error, setError] = useState('')
  const [reason, setReason] = useState('')
  const [action, setAction] = useState('dismiss')
  const run = async (path, method, body) => {
    try { await jsonRequest(path, method, body); setError(''); resource.reload() } catch (err) { setError(err.message) }
  }
  const rows = resource.data?.data || []
  return <CreatorShell title={'Platform admin · ' + section}><Stack spacing={2}>
    <Stack direction="row" flexWrap="wrap">{['overview', 'users', 'abuse', 'catalog', 'audit-logs'].map((s) =>
      <Button key={s} component={RouterLink} to={'/admin/' + s}>{s}</Button>)}</Stack>
    {error && <Alert severity="error">{error}</Alert>}
    {['users', 'abuse'].includes(section) && <TextField label="Reason or resolution note" multiline value={reason} onChange={(e) => setReason(e.target.value)} />}
    {section === 'abuse' && <TextField select label="Resolution" value={action} onChange={(e) => setAction(e.target.value)}>{['dismiss', 'close_assessment', 'suspend_creator'].map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}</TextField>}
    <ResourceState resource={resource}>
      {section === 'overview' && <Card><CardContent>{Object.entries(resource.data || {}).map(([k, v]) => <Typography key={k}>{k.replaceAll('_', ' ')} · {String(v)}</Typography>)}</CardContent></Card>}
      {rows.map((r) => <Card key={r.id}><CardContent>
        <Typography>{r.name || r.title || r.action || r.id} · {r.status || r.created_at || ''}</Typography>
        {section === 'users' && <Button disabled={reason.length < 10} onClick={() => run('/v1/admin/users/' + r.id, 'PATCH', { status: r.status === 'active' ? 'suspended' : 'active', reason })}>Change status</Button>}
        {section === 'abuse' && r.status === 'open' && <Button disabled={reason.length < 10} onClick={() => run('/v1/admin/abuse', 'POST', { case_id: r.id, action, resolution_note: reason })}>Resolve</Button>}
      </CardContent></Card>)}
      <PageControls data={resource.data} onPage={(next) => setPagination({ section, page: next })} />
    </ResourceState>
  </Stack></CreatorShell>
}
