import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import AssessmentTabs from '../components/AssessmentTabs'
import CapacityMeter from '../components/CapacityMeter'
import { AssessmentStatusChip, PrivacyModeBadge } from '../components/AssessmentBadges'
import { ActionMenu, SectionCard, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { assessmentService } from '../services/assessmentService'
import { jsonRequest } from '../services/api'

const CONFIRM = {
  close: { title: 'Close this assessment?', text: 'People will no longer be able to answer it.', button: 'Close assessment', danger: true },
  duplicate: { title: 'Duplicate this assessment?', text: 'A new draft is made with the same questions and settings.', button: 'Duplicate' },
  delete: { title: 'Delete this assessment?', text: 'It and its responses will no longer be available. Type the title to confirm.', button: 'Delete assessment', danger: true },
  report: { title: 'Report abuse', text: 'A platform administrator reviews the report. Give at least 10 characters.', button: 'Send report' },
}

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
  const ask = (next) => () => { setTitle(''); setReason(''); setError(''); setAction(next) }
  const path = '/assessments/' + id
  const link = (to, text, main) => <Button component={RouterLink} to={path + to} variant={main ? 'contained' : 'outlined'} color={main ? 'primary' : 'inherit'}>{text}</Button>
  const open = item && ['published', 'scheduled'].includes(item.status)
  return <CreatorShell title={item?.title || 'Assessment'} back={{ to: '/assessments', label: 'Back to my assessments' }}>
    <AssessmentTabs id={id} current="overview" />
    <ResourceState resource={resource}>{item && <>
      <Toolbar actions={<>
        {item.status === 'draft' && <>{link('/participants', 'Participants')}{link('/builder', 'Edit questions', true)}</>}
        {open && <>{link('/results', 'View results')}{link('/share', 'Share', true)}</>}
        {!open && item.status !== 'draft' && <>{link('/exports', 'Exports')}{link('/results', 'View results', true)}</>}
        <ActionMenu items={[
          { label: 'Compare with earlier runs', to: path + '/compare' },
          { label: 'Reports and exports', to: path + '/exports' },
          { label: 'Duplicate', onClick: ask('duplicate') },
          open && { label: 'Close', onClick: ask('close'), danger: true },
          ['published', 'closed'].includes(item.status) && { label: 'Report abuse', onClick: ask('report') },
          { label: 'Delete', onClick: ask('delete'), danger: true },
        ]} />
      </>}>
        <AssessmentStatusChip status={item.status} /><PrivacyModeBadge mode={item.participation_mode} />
      </Toolbar>
      {notice && <Alert severity="success">{notice}</Alert>}
      <SectionCard title="Capacity">
        <CapacityMeter label="Accepted responses" current={item.accepted_responses_count} maximum={item.configuration?.response_capacity} />
        <CapacityMeter label="Issued invitations" current={item.issued_credentials_count} maximum={item.configuration?.participant_capacity} />
      </SectionCard>
      {item.description && <SectionCard title="Description"><Typography>{item.description}</Typography></SectionCard>}
    </>}</ResourceState>
    <Dialog open={Boolean(action)} onClose={() => setAction('')} fullWidth maxWidth="xs">
      <DialogTitle>{CONFIRM[action]?.title}</DialogTitle>
      <DialogContent><Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        <Typography>{CONFIRM[action]?.text}</Typography>
        {action === 'delete' && <TextField label="Assessment title for confirmation" value={title} onChange={(e) => setTitle(e.target.value)} />}
        {action === 'report' && <TextField label="Reason for report" multiline minRows={3} value={reason} onChange={(e) => setReason(e.target.value)} />}
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={() => setAction('')}>Cancel</Button>
        <Button variant="contained" color={CONFIRM[action]?.danger ? 'error' : 'primary'} disabled={busy || (action === 'report' && reason.length < 10)} onClick={confirm}>{CONFIRM[action]?.button}</Button>
      </DialogActions>
    </Dialog>
  </CreatorShell>
}
