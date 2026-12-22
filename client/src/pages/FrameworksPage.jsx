import { useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import OrganizationSelect from '../components/OrganizationSelect'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
export default function FrameworksPage() {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/frameworks?page=' + page)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [org, setOrg] = useState('')
  const [criteria, setCriteria] = useState('[]')
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const save = async () => {
    try {
      await jsonRequest('/v1/frameworks' + (editing ? '/' + editing : ''), editing ? 'PATCH' : 'POST',
        { name, code, organization_id: org || null, criteria_json: JSON.parse(criteria) })
      resource.reload(); setError(''); setEditing(null); setName(''); setCode(''); setCriteria('[]')
    }
    catch (err) { setError(err.message) }
  }
  return <CreatorShell title="Evaluation frameworks"><Stack spacing={2}>
    <Alert severity="info">Framework mappings are informational aids. They do not establish certification or legal compliance.</Alert>
    {error && <Alert severity="error">{error}</Alert>}
    <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
    <TextField label="Code" value={code} onChange={(e) => setCode(e.target.value)} />
    <OrganizationSelect label="Share with an organization" emptyLabel="Only me" value={org} onChange={setOrg} />
    <TextField label="Criteria JSON" multiline value={criteria} onChange={(e) => setCriteria(e.target.value)} />
    <Button disabled={!name || !code} onClick={save}>Save framework</Button>
    <ResourceState resource={resource}>{resource.data?.data?.map((f) => <Card key={f.id}><CardContent><Typography>{f.name} · {f.code}</Typography>
      <Button onClick={() => { setEditing(f.id); setName(f.name); setCode(f.code); setOrg(f.organization_id || '')
        setCriteria(typeof f.criteria_json === 'string' ? f.criteria_json : JSON.stringify(f.criteria_json, null, 2)) }}>Edit</Button>
    </CardContent></Card>)}<PageControls data={resource.data} onPage={setPage} /></ResourceState>
  </Stack></CreatorShell>
}
