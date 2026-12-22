import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import OrganizationSelect from '../components/OrganizationSelect'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useAuth } from '../context/useAuth'
import { useResource } from '../hooks/useResource'
import { parseJson, templateService } from '../services/templateService'
export default function TemplatesPage() {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/templates?page=' + page)
  const { user } = useAuth()
  const [title, setTitle] = useState('')
  const [scope, setScope] = useState('personal')
  const [organization, setOrganization] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const create = async (snapshot) => {
    setError('')
    try { const result = await templateService.create({ title: snapshot?.title || title, scope, organization_id: scope === 'organization' ? organization : null,
      snapshot_json: snapshot || { schema_version: 1, sections: [] } }); navigate('/templates/' + result.id) }
    catch (err) { setError(err.message) }
  }
  return <CreatorShell title="Templates"><Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}
    <TextField label="New template title" value={title} onChange={(e) => setTitle(e.target.value)} />
    <TextField select label="Template scope" value={scope} onChange={(e) => setScope(e.target.value)}>
      <MenuItem value="personal">Personal</MenuItem><MenuItem value="organization">Organization</MenuItem>
      {user?.roles?.includes('platform_admin') && <MenuItem value="global">Global</MenuItem>}
    </TextField>
    {scope === 'organization' && <OrganizationSelect value={organization} onChange={setOrganization} />}
    <Button disabled={!title.trim() || (scope === 'organization' && !organization)} onClick={() => create()}>Create template</Button>
    <Button component="label">Import template JSON<input hidden type="file" accept=".json,application/json" onChange={async (e) => {
      const file = e.target.files?.[0]; if (!file) return
      try { if (file.size > 2097152) throw new Error('File is too large.'); const data = parseJson(await file.text()); await create(data) }
      catch (err) { setError(err.message) }
    }} /></Button>
    <ResourceState resource={resource}>{resource.data?.data?.map((t) => <Card key={t.id}><CardContent>
      <Typography variant="h6">{t.title}</Typography><Typography>{t.scope} · {t.latest_version}</Typography>
      <Button component={RouterLink} to={'/templates/' + t.id}>View history</Button>
    </CardContent></Card>)}<PageControls data={resource.data} onPage={setPage} /></ResourceState>
  </Stack></CreatorShell>
}
