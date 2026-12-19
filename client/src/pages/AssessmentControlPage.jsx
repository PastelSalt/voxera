import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { AssessmentStatusChip, PrivacyModeBadge } from '../components/AssessmentBadges'
import { useResource } from '../hooks/useResource'
import { assessmentService } from '../services/assessmentService'
import { jsonRequest } from '../services/api'
export default function AssessmentControlPage() {
  const { id } = useParams()
  const resource = useResource('/v1/assessments/' + id)
  const [action, setAction] = useState('')
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reason, setReason] = useState('')
  const [notice, setNotice] = useState('')
  const navigate = useNavigate()
  const item = resource.data
  const confirm = async () => {
    setBusy(true); setError('')
    try {
      if (action === 'close') await assessmentService.close(id)
      if (action === 'duplicate') { const copy = await assessmentService.duplicate(id); navigate('/assessments/' + copy.id + '/builder'); return }
      if (action === 'delete') { await assessmentService.remove(id, title); navigate('/assessments'); return }
      if (action === 'report') { await jsonRequest('/v1/abuse', 'POST', { assessment_id: id, reason }); setNotice('Report submitted.') }
      setAction(''); resource.reload()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <CreatorShell title={item?.title || 'Assessment Control Center'}><ResourceState resource={resource}>
    {item && <><Stack direction="row" gap={1}><AssessmentStatusChip status={item.status} /><PrivacyModeBadge mode={item.participation_mode} /></Stack>
      {notice && <Alert severity="success">{notice}</Alert>}
      <Card><CardContent><Typography variant="h6">Capacity</Typography><Typography>Accepted responses {item.accepted_responses_count} / {item.configuration?.response_capacity ?? 'unlimited'}</Typography>
        <Typography>Issued credentials {item.issued_credentials_count} / {item.configuration?.participant_capacity ?? 'unlimited'}</Typography></CardContent></Card>
      <Stack direction="row" flexWrap="wrap">
        {['builder', 'share', 'participants', 'results', 'compare', 'exports'].map((s) => <Button key={s} component={RouterLink} to={'/assessments/' + id + '/' + s}>{s}</Button>)}
        {['published', 'scheduled'].includes(item.status) && <Button color="error" onClick={() => setAction('close')}>Close</Button>}
        <Button onClick={() => setAction('duplicate')}>Duplicate</Button><Button color="error" onClick={() => { setTitle(''); setAction('delete') }}>Delete</Button>
        {['published', 'closed'].includes(item.status) && <Button onClick={() => { setReason(''); setAction('report') }}>Report abuse</Button>}
      </Stack></>}
  </ResourceState><Dialog open={Boolean(action)} onClose={() => setAction('')}><DialogTitle>Confirm {action}</DialogTitle>
    <DialogContent><Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}
      {action === 'delete' && <TextField label="Assessment title for confirmation" value={title} onChange={(e) => setTitle(e.target.value)} />}
      {action === 'report' && <TextField label="Reason for report" multiline value={reason} onChange={(e) => setReason(e.target.value)} />}
      <Typography>This will {action} the assessment.</Typography></Stack></DialogContent>
    <DialogActions><Button onClick={() => setAction('')}>Cancel</Button><Button disabled={busy || (action === 'report' && reason.length < 10)} color="error" onClick={confirm}>Confirm</Button></DialogActions>
  </Dialog></CreatorShell>
}
