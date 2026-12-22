import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, MenuItem, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { parseJson, templateService } from '../services/templateService'
import { useWorking } from '../hooks/useWorking'
import { useToast } from '../providers/useToast'
import PublishRoundedIcon from '@mui/icons-material/PublishRounded'
function Editor({ template }) {
  const latest = template.versions.at(-1)
  const [snapshot, setSnapshot] = useState(() => JSON.stringify(parseJson(latest.snapshot_json), null, 2))
  const [summary, setSummary] = useState('')
  const [bump, setBump] = useState('minor')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const notify = useToast()
  const [working, run] = useWorking()
  const save = async () => {
    try { await templateService.version(template.id, { version_bump: bump, change_summary: summary, snapshot_json: JSON.parse(snapshot) }); notify('Template version published.', 'success'); navigate('/templates/' + template.id) }
    catch (err) { setError(err.message) }
  }
  return <Section description="A published version cannot be changed. Publish another one to correct it.">
    {error && <Alert severity="error">{error}</Alert>}
    <TextField select label="Version bump" value={bump} onChange={(e) => setBump(e.target.value)}><MenuItem value="minor">Minor</MenuItem><MenuItem value="major">Major</MenuItem></TextField>
    <TextField label="Snapshot JSON" multiline minRows={12} maxRows={24} value={snapshot} onChange={(e) => setSnapshot(e.target.value)} InputProps={{ sx: { fontFamily: 'monospace', fontSize: '0.85rem' } }} />
    <TextField label="Change summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
    <Button variant="contained" startIcon={<PublishRoundedIcon />} sx={{ alignSelf: 'flex-start' }} disabled={!summary.trim() || Boolean(working)} onClick={() => run('publish', save)}>{working ? 'Publishing…' : 'Publish version'}</Button>
  </Section>
}
export default function TemplateEditorPage() {
  const { id } = useParams()
  const resource = useResource('/v1/templates/' + id)
  return <CreatorShell title="Template editor" subtitle={resource.data?.title} width="read" back={{ to: '/templates/' + id, label: 'Back to version history' }}><ResourceState resource={resource}>{resource.data && <Editor key={id} template={resource.data} />}</ResourceState></CreatorShell>
}
