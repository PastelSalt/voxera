import { useParams, Link as RouterLink } from 'react-router-dom'
import { Button, Card, CardContent, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { parseJson } from '../services/templateService'
import { downloadBlob } from '../utils/download'
export default function TemplateDetailPage() {
  const { id } = useParams()
  const resource = useResource('/v1/templates/' + id)
  return <CreatorShell title={resource.data?.title || 'Template history'}><ResourceState resource={resource}>
    <Button component={RouterLink} to={'/templates/' + id + '/edit'}>Create version</Button>
    {resource.data?.versions?.map((v) => <Card key={v.id}><CardContent>
      <Typography>{v.version} · {v.change_summary}</Typography>
      <Button component={RouterLink} to={'/assessments/new?template=' + v.id}>Create assessment</Button>
      <Button onClick={() => downloadBlob(new Blob([JSON.stringify({ ...parseJson(v.snapshot_json), title: resource.data.title }, null, 2)], { type: 'application/json' }), id + '-' + v.version + '.json')}>Export JSON</Button>
    </CardContent></Card>)}
  </ResourceState></CreatorShell>
}
