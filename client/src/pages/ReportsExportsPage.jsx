import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import AssessmentPicker from '../components/AssessmentPicker'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { apiRequest, jsonRequest } from '../services/api'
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
  return <Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}{notice && <Alert severity="info">{notice}</Alert>}
    <TextField select label="Format" value={format} onChange={(e) => setFormat(e.target.value)}>{['csv', 'xlsx', 'pdf', 'json_codebook'].map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
    <Button variant="contained" onClick={create}>Queue report</Button><Button onClick={reports.reload}>Refresh reports</Button>
    <ResourceState resource={reports}>{reports.data?.map((r) => <Card key={r.id}><CardContent>
      <Typography>{r.format} · {r.status} {r.expires_at && '· Expires ' + r.expires_at}</Typography>
      <Button disabled={r.status !== 'ready' || (r.expires_at && new Date(r.expires_at) <= new Date())} onClick={() => download(r)}>Download</Button>
    </CardContent></Card>)}</ResourceState>
  </Stack>
}
function Recent({ onOpen }) {
  const reports = useResource('/v1/reports')
  return <Stack spacing={1}><Typography variant="h6">Recent exports</Typography>
    <ResourceState resource={reports}>{reports.data && (reports.data.length === 0 ? <Typography color="text.secondary">No exports yet.</Typography>
      : reports.data.map((r) => <Card key={r.id}><CardContent>
        <Typography>{r.assessment_title} · {r.format} · {r.status}</Typography>
        <Button onClick={() => onOpen({ id: r.assessment_id, title: r.assessment_title })}>Open</Button>
      </CardContent></Card>))}</ResourceState>
  </Stack>
}
export default function ReportsExportsPage() {
  const { id } = useParams()
  const [selected, setSelected] = useState(null)
  return <CreatorShell title="Reports and exports">{id ? <Reports id={id} /> : <Stack spacing={2}>
    <AssessmentPicker label="Assessment" value={selected} onChange={setSelected} />
    {selected ? <Reports key={selected.id} id={selected.id} /> : <Recent onOpen={setSelected} />}
  </Stack>}</CreatorShell>
}
