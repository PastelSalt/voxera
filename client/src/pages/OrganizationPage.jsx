import { useState } from 'react'
import { Alert, Box, Button, MenuItem, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import OrganizationSelect from '../components/OrganizationSelect'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import ConfirmActionDialog from '../components/ConfirmActionDialog'
import { StatusChip } from '../components/AssessmentBadges'
import { ActionMenu, EmptyState, FormDialog, Row, Rows, Section, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
import { label } from '../services/labels'
import { useToast } from '../providers/useToast'

const ROLES = ['viewer', 'creator', 'org_admin']

function Members({ id }) {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/organizations/' + id + '/members?page=' + page)
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('viewer')
  const [removing, setRemoving] = useState(null)
  const [error, setError] = useState('')
  const notify = useToast()
  const run = async (method, body) => {
    try { await jsonRequest('/v1/organizations/' + id + '/members', method, body); resource.reload(); setError(''); setEmail(''); setOpen(false); notify(method === 'POST' ? 'Member added.' : body.status === 'revoked' ? 'Access revoked.' : 'Role changed.', 'success') }
    catch (err) { setError(err.message) }
  }
  return <Section title="Members" actions={<Button size="small" variant="contained" onClick={() => { setError(''); setOpen(true) }}>Add member</Button>}>
    {error && !open && <Alert severity="error">{error}</Alert>}
    <ResourceState resource={resource}>
      {resource.data?.data?.length === 0 ? <EmptyState title="No members yet" /> :
        <Rows label="Members">{resource.data?.data?.map((m) => <Row key={m.id} title={m.name}
          meta={<><span>{m.email}</span><span>{label(m.org_role)}</span><StatusChip status={m.status} /></>}
          actions={<ActionMenu label={'Manage ' + m.name} items={[
            ...ROLES.filter((r) => r !== m.org_role).map((r) => ({ label: 'Change role to ' + label(r).toLowerCase(), onClick: () => run('PATCH', { member_id: m.id, org_role: r }) })),
            { label: 'Revoke access', danger: true, onClick: () => setRemoving(m) },
          ]} />} />)}</Rows>}
      <PageControls data={resource.data} onPage={setPage} />
    </ResourceState>
    <FormDialog open={open} title="Add member" submitLabel="Add member" disabled={!email} onClose={() => setOpen(false)} onSubmit={() => run('POST', { email, org_role: role })}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField autoFocus label="Existing user email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} helperText="They need a Voxera account already." />
      <TextField select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>{ROLES.map((r) => <MenuItem key={r} value={r}>{label(r)}</MenuItem>)}</TextField>
    </FormDialog>
    <ConfirmActionDialog open={Boolean(removing)} title="Revoke access?" confirmLabel="Revoke access" variant="destructive" onClose={() => setRemoving(null)}
      onConfirm={() => run('PATCH', { member_id: removing.id, status: 'revoked' })}>
      {removing?.name} can no longer see this organization’s work.
    </ConfirmActionDialog>
  </Section>
}

export default function OrganizationPage() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [active, setActive] = useState('')
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const notify = useToast()
  const create = async () => {
    try { const result = await jsonRequest('/v1/organizations', 'POST', { name }); setName(''); setRevision((n) => n + 1); setActive(result.id); setError(''); setOpen(false); notify('Organization created.', 'success') }
    catch (err) { setError(err.message) }
  }
  return <CreatorShell title="Organization" description="Share templates and frameworks with colleagues" width="read">
    <Toolbar actions={<Button variant="outlined" color="inherit" onClick={() => { setError(''); setOpen(true) }}>New organization</Button>}>
      <Box sx={{ width: { xs: 260, sm: 320 } }}><OrganizationSelect label="Your organizations" value={active} onChange={setActive} revision={revision} /></Box>
    </Toolbar>
    {active ? <Members key={active} id={active} /> : <EmptyState title="No organization selected">Choose one to see its members, or create a new one.</EmptyState>}
    <FormDialog open={open} title="New organization" submitLabel="Create organization" disabled={!name} onClose={() => setOpen(false)} onSubmit={create}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField autoFocus label="New organization name" value={name} onChange={(e) => setName(e.target.value)} />
    </FormDialog>
  </CreatorShell>
}
