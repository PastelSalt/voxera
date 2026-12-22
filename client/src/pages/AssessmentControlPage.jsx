import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import AssessmentTabs from '../components/AssessmentTabs'
import CapacityMeter from '../components/CapacityMeter'
import { AssessmentStatusChip, PrivacyModeBadge } from '../components/AssessmentBadges'
import { ActionMenu, Section, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { assessmentService } from '../services/assessmentService'
import { useToast } from '../providers/useToast'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded'
import ShareRoundedIcon from '@mui/icons-material/ShareRounded'

const CONFIRM = {
  close: { title: 'Close this assessment?', text: 'People will no longer be able to answer it.', button: 'Close assessment', danger: true },
  duplicate: { title: 'Duplicate this assessment?', text: 'A new draft is made with the same questions and settings.', button: 'Duplicate' },
  delete: { title: 'Delete this assessment?', text: 'It and its responses will no longer be available. Type the title to confirm.', button: 'Delete assessment', danger: true },
}

export default function AssessmentControlPage() {
  const { id } = useParams()
  const resource = useResource('/v1/assessments/' + id)
  const [action, setAction] = useState('')
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const notify = useToast()
  const item = resource.data
  const confirm = async () => {
    setBusy(true); setError('')
    try {
      if (action === 'close') { await assessmentService.close(id); notify('Assessment closed.', 'success') }
      if (action === 'duplicate') { const copy = await assessmentService.duplicate(id); notify('Draft copy created.', 'success'); navigate('/assessments/' + copy.id + '/builder'); return }
      if (action === 'delete') { await assessmentService.remove(id, title); notify('Assessment deleted.', 'success'); navigate('/assessments'); return }
      setAction(''); resource.reload()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  const ask = (next) => () => { setTitle(''); setError(''); setAction(next) }
  const path = '/assessments/' + id
  const link = (to, text, main, Icon) => <Button component={RouterLink} to={path + to} variant={main ? 'contained' : 'outlined'} color={main ? 'primary' : 'inherit'} startIcon={Icon && <Icon />}>{text}</Button>
  const open = item && ['published', 'scheduled'].includes(item.status)
  return <CreatorShell title={item?.title || 'Assessment'} back={{ to: '/assessments', label: 'Back to my assessments' }}>
    <AssessmentTabs id={id} current="overview" />
    <ResourceState resource={resource}>{item && <>
      <Toolbar actions={<>
        {item.status === 'draft' && <>{link('/participants', 'Participants')}{link('/builder', 'Edit questions', true)}</>}
        {open && <>{link('/results', 'View results')}{link('/share', 'Share', true, ShareRoundedIcon)}</>}
        {!open && item.status !== 'draft' && <>{link('/exports', 'Exports', false, DownloadRoundedIcon)}{link('/results', 'View results', true)}</>}
        <ActionMenu items={[
          { label: 'Compare with earlier runs', to: path + '/compare' },
          { label: 'Reports and exports', to: path + '/exports', icon: DownloadRoundedIcon },
          { label: 'Duplicate', onClick: ask('duplicate'), icon: ContentCopyRoundedIcon },
          open && { label: 'Close', onClick: ask('close'), danger: true },
          { label: 'Delete', onClick: ask('delete'), danger: true, icon: DeleteRoundedIcon },
        ]} />
      </>}>
        <AssessmentStatusChip status={item.status} /><PrivacyModeBadge mode={item.participation_mode} />
      </Toolbar>
      <Section title="Capacity">
        <CapacityMeter label="Accepted responses" current={item.accepted_responses_count} maximum={item.configuration?.response_capacity} />
        <CapacityMeter label="Issued invitations" current={item.issued_credentials_count} maximum={item.configuration?.participant_capacity} />
      </Section>
      {item.description && <Section title="Description"><Typography>{item.description}</Typography></Section>}
    </>}</ResourceState>
    <Dialog open={Boolean(action)} onClose={() => setAction('')} fullWidth maxWidth="xs">
      <DialogTitle>{CONFIRM[action]?.title}</DialogTitle>
      <DialogContent><Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        <Typography>{CONFIRM[action]?.text}</Typography>
        {action === 'delete' && <TextField label="Assessment title for confirmation" value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={() => setAction('')}>Cancel</Button>
        <Button variant="contained" color={CONFIRM[action]?.danger ? 'error' : 'primary'} disabled={busy} onClick={confirm}>{busy ? 'Working…' : CONFIRM[action]?.button}</Button>
      </DialogActions>
    </Dialog>
  </CreatorShell>
}
