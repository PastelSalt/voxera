import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Alert, Button, MenuItem, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import OrganizationSelect from '../components/OrganizationSelect'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { EmptyState, FormDialog, Row, Rows, Section, Toolbar } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { useResource } from '../hooks/useResource'
import { label } from '../services/labels'
import { parseJson, templateService } from '../services/templateService'
import { useToast } from '../providers/useToast'
import AddRoundedIcon from '@mui/icons-material/AddRounded'

export default function TemplatesPage() {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/templates?page=' + page)
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [scope, setScope] = useState('personal')
  const [organization, setOrganization] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const notify = useToast()
  const create = async (snapshot) => {
    setError('')
    try { const result = await templateService.create({ title: snapshot?.title || title, scope, organization_id: scope === 'organization' ? organization : null,
      snapshot_json: snapshot || { schema_version: 1, sections: [] } }); notify('Template created.', 'success'); navigate('/templates/' + result.id) }
    catch (err) { setError(err.message) }
  }
  const add = <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => { setError(''); setOpen(true) }}>New template</Button>
  return <CreatorShell title="Templates" description="Question sets you can start a new assessment from">
    <Toolbar actions={<>
      <Button component="label" variant="outlined" color="inherit">Import template JSON<input hidden type="file" accept=".json,application/json" onChange={async (e) => {
        const file = e.target.files?.[0]; if (!file) return
        try { if (file.size > 2097152) throw new Error('File is too large.'); const data = parseJson(await file.text()); await create(data) }
        catch (err) { setError(err.message) }
      }} /></Button>
      {add}
    </>} />
    {error && !open && <Alert severity="error">{error}</Alert>}
    <ResourceState resource={resource}>
      {resource.data?.data?.length === 0 ? <EmptyState title="No templates yet" action={add}>Save a set of questions once and reuse it.</EmptyState> :
        <Section><Rows label="Templates">{resource.data?.data?.map((t) => <Row key={t.id} title={t.title}
          meta={<><span>{label(t.scope)}</span><span>Version {String(t.latest_version).replace(/^v/, '')}</span></>}
          actions={<Button size="small" variant="outlined" color="inherit" component={RouterLink} to={'/templates/' + t.id}>View history</Button>} />)}</Rows></Section>}
      <PageControls data={resource.data} onPage={setPage} />
    </ResourceState>
    <FormDialog open={open} title="New template" submitLabel="Create template" onClose={() => setOpen(false)} onSubmit={() => create()}
      disabled={!title.trim() || (scope === 'organization' && !organization)}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField autoFocus label="New template title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextField select label="Template scope" value={scope} onChange={(e) => setScope(e.target.value)}>
        <MenuItem value="personal">Personal</MenuItem><MenuItem value="organization">Organization</MenuItem>
        {user?.roles?.includes('platform_admin') && <MenuItem value="global">Global</MenuItem>}
      </TextField>
      {scope === 'organization' && <OrganizationSelect value={organization} onChange={setOrganization} />}
    </FormDialog>
  </CreatorShell>
}
