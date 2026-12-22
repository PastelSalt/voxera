import { useState } from 'react'
import { Alert, Button, MenuItem, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { StatusChip } from '../components/AssessmentBadges'
import { EmptyState, FormDialog, LinkTabs, Row, Rows, Section, Stats, StatTile } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
import { label } from '../services/labels'

const TABS = [['overview', 'Overview'], ['users', 'Users'], ['abuse', 'Abuse reports'], ['catalog', 'Global templates'], ['audit-logs', 'Audit log']]
  .map(([key, text]) => [key, text, '/admin/' + key])
const when = (value) => value ? new Date(value).toLocaleString() : ''

export default function AdminPage({ section }) {
  const [pagination, setPagination] = useState({ section, page: 1 })
  const page = pagination.section === section ? pagination.page : 1
  const path = section === 'catalog' ? '/v1/templates?scope=global&page=' + page : '/v1/admin/' + section + '?page=' + page
  const resource = useResource(path)
  const [error, setError] = useState('')
  const [reason, setReason] = useState('')
  const [action, setAction] = useState('dismiss')
  // The user or report being acted on; the reason is asked for at that point.
  const [target, setTarget] = useState(null)
  const open = (row) => { setTarget(row); setReason(''); setAction('dismiss'); setError('') }
  const run = async () => {
    const [url, method, body] = section === 'users'
      ? ['/v1/admin/users/' + target.id, 'PATCH', { status: target.status === 'active' ? 'suspended' : 'active', reason }]
      : ['/v1/admin/abuse', 'POST', { case_id: target.id, action, resolution_note: reason }]
    try { await jsonRequest(url, method, body); setTarget(null); setError(''); resource.reload() } catch (err) { setError(err.message) }
  }
  const rows = resource.data?.data || []
  const verb = target?.status === 'active' ? 'Suspend' : 'Reactivate'
  const row = (r) => {
    if (section === 'users') return <Row key={r.id} title={r.name} meta={<><span>{r.email}</span><span>{label(r.role)}</span><StatusChip status={r.status} /></>}
      actions={<Button size="small" variant="outlined" color={r.status === 'active' ? 'error' : 'inherit'} onClick={() => open(r)}>{r.status === 'active' ? 'Suspend' : 'Reactivate'}</Button>} />
    if (section === 'abuse') return <Row key={r.id} title={r.reason} meta={<><StatusChip status={r.status} /><span>{when(r.created_at)}</span></>}
      actions={r.status === 'open' && <Button size="small" variant="outlined" color="inherit" onClick={() => open(r)}>Resolve</Button>} />
    if (section === 'audit-logs') return <Row key={r.id} title={label(String(r.action).replaceAll('.', ' '))} meta={<><span>{when(r.created_at)}</span>{r.reason && <span>{r.reason}</span>}</>} />
    return <Row key={r.id} title={r.title} meta={r.latest_version && 'Version ' + String(r.latest_version).replace(/^v/, '')} />
  }
  return <CreatorShell title="Platform admin" width="read">
    <LinkTabs label="Admin pages" current={section} tabs={TABS} />
    {error && !target && <Alert severity="error">{error}</Alert>}
    <ResourceState resource={resource}>
      {section === 'overview' ? <Stats>{Object.entries(resource.data || {}).map(([key, value]) => <StatTile key={key} label={label(key)} value={typeof value === 'number' ? value : label(value)} />)}</Stats>
        : rows.length === 0 ? <EmptyState title="Nothing here yet">Records appear here as the platform is used.</EmptyState>
          : <Section><Rows label={TABS.find(([key]) => key === section)?.[1]}>{rows.map(row)}</Rows></Section>}
      <PageControls data={resource.data} onPage={(next) => setPagination({ section, page: next })} />
    </ResourceState>
    <FormDialog open={Boolean(target)} title={section === 'users' ? verb + ' ' + (target?.name || '') : 'Resolve report'}
      submitLabel={section === 'users' ? verb : 'Resolve'} disabled={reason.length < 10} onClose={() => setTarget(null)} onSubmit={run}>
      {error && <Alert severity="error">{error}</Alert>}
      {section === 'abuse' && <TextField select label="Resolution" value={action} onChange={(e) => setAction(e.target.value)}>{['dismiss', 'close_assessment', 'suspend_creator'].map((a) => <MenuItem key={a} value={a}>{label(a)}</MenuItem>)}</TextField>}
      <TextField autoFocus label="Reason or resolution note" multiline minRows={3} value={reason} onChange={(e) => setReason(e.target.value)} helperText="At least 10 characters. It is kept in the audit log." />
    </FormDialog>
  </CreatorShell>
}
