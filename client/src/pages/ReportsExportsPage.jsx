import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material'
import AssessmentPicker from '../components/AssessmentPicker'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import AssessmentTabs from '../components/AssessmentTabs'
import { StatusChip } from '../components/AssessmentBadges'
import { EmptyState, Row, Rows, SectionCard } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { apiRequest, jsonRequest } from '../services/api'
import { label } from '../services/labels'
import { downloadBlob } from '../utils/download'

function Reports({ id }) {
  const reports = useResource('/v1/assessments/' + id + '/reports')
  const privacy = useResource('/v1/assessments/' + id + '/analytics')
  const [format, setFormat] = useState('csv')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const create = async () => {
    setError('')
    try { await jsonRequest('/v1/assessments/' + id + '/exports', 'POST', { format }); setNotice('Report queued. Refresh to check its status.'); reports.reload() }
    catch (err) { setError(err.message) }
  }
  const download = async (report) => {
    try { downloadBlob(await apiRequest('/v1/reports/' + report.id + '/download', { responseType: 'blob' }), 'report-' + report.id + '.' + report.format) }
    catch (err) { setError(err.message) }
  }
  if (privacy.loading || privacy.error) return <ResourceState resource={privacy} />
  if (privacy.data?.suppressed || privacy.data?.e2ee_locked) return <Alert severity="info">Exports open after the assessment closes, once enough people have answered. Encrypted answers are never exported by the server.</Alert>
  return <>
    {error && <Alert severity="error">{error}</Alert>}{notice && <Alert severity="info">{notice}</Alert>}
    <SectionCard title="New report">
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
        <TextField select size="small" label="Format" value={format} onChange={(e) => setFormat(e.target.value)} sx={{ minWidth: 220 }}>{['csv', 'xlsx', 'pdf', 'json_codebook'].map((v) => <MenuItem key={v} value={v}>{label(v)}</MenuItem>)}</TextField>
        <Button variant="contained" onClick={create}>Queue report</Button>
      </Stack>
    </SectionCard>
    <SectionCard title="Reports" actions={<Button size="small" color="inherit" variant="outlined" onClick={reports.reload}>Refresh reports</Button>}>
      <ResourceState resource={reports}>
        {reports.data?.length === 0 ? <EmptyState title="No reports yet">Queue one above.</EmptyState> :
          <Rows label="Reports">{reports.data?.map((r) => <Row key={r.id} title={label(r.format) + ' report'}
            meta={<><StatusChip status={r.status} />{r.expires_at && <span>Expires {new Date(r.expires_at).toLocaleString()}</span>}</>}
            actions={<Button size="small" variant="outlined" color="inherit" disabled={r.status !== 'ready' || (r.expires_at && new Date(r.expires_at) <= new Date())} onClick={() => download(r)}>Download</Button>} />)}</Rows>}
      </ResourceState>
    </SectionCard>
  </>
}
function Recent({ onOpen }) {
  const reports = useResource('/v1/reports')
  return <SectionCard title="Recent exports">
    <ResourceState resource={reports}>{reports.data && (reports.data.length === 0 ? <EmptyState title="No exports yet">Choose an assessment to queue its first report.</EmptyState>
      : <Rows label="Recent exports">{reports.data.map((r) => <Row key={r.id} title={r.assessment_title}
        meta={<><span>{label(r.format)}</span><StatusChip status={r.status} /></>}
        actions={<Button size="small" variant="outlined" color="inherit" onClick={() => onOpen({ id: r.assessment_id, title: r.assessment_title })}>Open</Button>} />)}</Rows>)}</ResourceState>
  </SectionCard>
}
export default function ReportsExportsPage() {
  const { id } = useParams()
  const [selected, setSelected] = useState(null)
  return <CreatorShell title="Reports and exports" width="read">{id ? <><AssessmentTabs id={id} current="exports" /><Reports id={id} /></> : <>
    <AssessmentPicker label="Assessment" value={selected} onChange={setSelected} />
    {selected ? <Reports key={selected.id} id={selected.id} /> : <Recent onOpen={setSelected} />}
  </>}</CreatorShell>
}
