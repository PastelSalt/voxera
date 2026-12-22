import { useState } from 'react'
import { Alert, Button, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import OrganizationSelect from '../components/OrganizationSelect'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { EmptyState, FormDialog, Row, Rows, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
import { useToast } from '../providers/useToast'
import AddRoundedIcon from '@mui/icons-material/AddRounded'

export default function FrameworksPage() {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/frameworks?page=' + page)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [org, setOrg] = useState('')
  const [criteria, setCriteria] = useState('[]')
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const notify = useToast()
  const save = async () => {
    try {
      await jsonRequest('/v1/frameworks' + (editing ? '/' + editing : ''), editing ? 'PATCH' : 'POST',
        { name, code, organization_id: org || null, criteria_json: JSON.parse(criteria) })
      resource.reload(); setError(''); setOpen(false); notify('Framework saved.', 'success')
    }
    catch (err) { setError(err.message) }
  }
  const add = () => { setEditing(null); setName(''); setCode(''); setOrg(''); setCriteria('[]'); setError(''); setOpen(true) }
  const edit = (f) => {
    setEditing(f.id); setName(f.name); setCode(f.code); setOrg(f.organization_id || '')
    setCriteria(typeof f.criteria_json === 'string' ? f.criteria_json : JSON.stringify(f.criteria_json, null, 2)); setError(''); setOpen(true)
  }
  const addButton = <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={add}>New framework</Button>
  return <CreatorShell title="Frameworks" description="Criteria you can map questions to" width="read" actions={addButton}>
    <Alert severity="info">Framework mappings are informational aids. They do not establish certification or legal compliance.</Alert>
    <ResourceState resource={resource}>
      {resource.data?.data?.length === 0 ? <EmptyState title="No frameworks yet" action={addButton}>Add the criteria you report against.</EmptyState> :
        <Section><Rows label="Frameworks">{resource.data?.data?.map((f) => <Row key={f.id} title={f.name} meta={f.code}
          actions={<Button size="small" variant="outlined" color="inherit" onClick={() => edit(f)}>Edit</Button>} />)}</Rows></Section>}
      <PageControls data={resource.data} onPage={setPage} />
    </ResourceState>
    <FormDialog open={open} title={editing ? 'Edit framework' : 'New framework'} submitLabel="Save framework" disabled={!name || !code} onClose={() => setOpen(false)} onSubmit={save}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField autoFocus label="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <TextField label="Code" value={code} onChange={(e) => setCode(e.target.value)} />
      <OrganizationSelect label="Share with an organization" emptyLabel="Only me" value={org} onChange={setOrg} />
      <TextField label="Criteria JSON" multiline minRows={4} value={criteria} onChange={(e) => setCriteria(e.target.value)} InputProps={{ sx: { fontFamily: 'monospace', fontSize: '0.85rem' } }} />
    </FormDialog>
  </CreatorShell>
}
