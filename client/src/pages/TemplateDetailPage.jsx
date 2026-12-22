import { useParams, Link as RouterLink } from 'react-router-dom'
import { Button } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { Row, Rows, Section, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { parseJson } from '../services/templateService'
import { downloadBlob } from '../utils/download'
import AddRoundedIcon from '@mui/icons-material/AddRounded'

export default function TemplateDetailPage() {
  const { id } = useParams()
  const resource = useResource('/v1/templates/' + id)
  return <CreatorShell title={resource.data?.title || 'Template history'} width="read" back={{ to: '/templates', label: 'Back to templates' }}>
    <ResourceState resource={resource}>
      <Toolbar actions={<Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to={'/templates/' + id + '/edit'}>Create version</Button>} />
      <Section title="Versions"><Rows label="Versions">{resource.data?.versions?.map((v) => <Row key={v.id} title={'Version ' + String(v.version).replace(/^v/, '')} meta={v.change_summary}
        actions={<>
          <Button size="small" variant="outlined" color="inherit" component={RouterLink} to={'/assessments/new?template=' + v.id}>Create assessment</Button>
          <Button size="small" color="inherit" onClick={() => downloadBlob(new Blob([JSON.stringify({ ...parseJson(v.snapshot_json), title: resource.data.title }, null, 2)], { type: 'application/json' }), id + '-' + v.version + '.json')}>Export JSON</Button>
        </>} />)}</Rows></Section>
    </ResourceState>
  </CreatorShell>
}
