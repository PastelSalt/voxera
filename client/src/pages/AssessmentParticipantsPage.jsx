import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button, Stack, TextField, Typography } from '@mui/material'
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import AssessmentTabs from '../components/AssessmentTabs'
import PageControls from '../components/PageControls'
import { StatusChip } from '../components/AssessmentBadges'
import { EmptyState, Row, Rows, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { assessmentService } from '../services/assessmentService'
import { emailFrom, invitationMail } from '../services/invitation'

export default function AssessmentParticipantsPage() {
  const { id } = useParams()
  const item = useResource('/v1/assessments/' + id)
  const [memberPage, setMemberPage] = useState(1)
  const [invitePage, setInvitePage] = useState(1)
  const members = useResource('/v1/assessments/' + id + '/memberships?page=' + memberPage)
  const invites = useResource('/v1/assessments/' + id + '/invitations?page=' + invitePage)
  const [identifiers, setIdentifiers] = useState('')
  const [count, setCount] = useState(1)
  const [codes, setCodes] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (fn) => { setError(''); setBusy(true); try { await fn(); members.reload(); invites.reload() } catch (err) { setError(err.message) } finally { setBusy(false) } }
  const anonymous = item.data?.participation_mode === 'fully_anonymous'
  // The server answers in the order asked, so each code is matched to the person it was made for.
  const hold = (invitations, people = []) => setCodes(invitations.map((code, i) => ({ ...code, who: people[i] })))
  const issue = () => run(async () => {
    const people = anonymous ? [] : identifiers.split('\n').map((v) => v.trim()).filter(Boolean)
    const body = anonymous ? { count: Number(count) } : { memberships: people.map((v) => ({ participant_identifier: v })) }
    const result = await assessmentService.action(id, anonymous ? 'invitations' : 'memberships', body)
    hold(result.invitations, people); setIdentifiers('')
  })
  const url = item.data ? window.location.origin + '/a/' + item.data.slug : ''
  return <CreatorShell title="Participants" subtitle={item.data?.title} width="read">
    <AssessmentTabs id={id} current="participants" />
    <ResourceState resource={item}>{item.data && <>
      {error && <Alert severity="error">{error}</Alert>}
      <Section title="Invite people" description="Each code is shown once and works until its holder sends answers. Answers are kept apart from the list of members.">
        {anonymous ? <TextField label="Number of codes" type="number" value={count} onChange={(e) => setCount(e.target.value)} sx={{ maxWidth: 220 }} /> :
          <TextField label="Email addresses or other identifiers, one per line" multiline minRows={3} value={identifiers} onChange={(e) => setIdentifiers(e.target.value)} />}
        <Button variant="contained" disabled={busy || (!anonymous && !identifiers.trim())} onClick={issue} sx={{ alignSelf: 'flex-start' }}>Issue invitations</Button>
        {codes.length > 0 && <Stack spacing={1.5}>
          <Alert severity="warning">Copy or email these codes now. They cannot be retrieved again.</Alert>
          {item.data.status === 'draft' && <Alert severity="info">Publish before you send them: the link does not open yet.</Alert>}
          <Typography variant="body2" color="text.secondary">Each email button opens your own email app with the message written. Voxera sends nothing. If nothing opens, copy the code into an email yourself.</Typography>
          {codes.map((c) => {
            const to = emailFrom(c.who)
            return <Stack key={c.credential_id} direction={{ xs: 'column', sm: 'row' }} gap={1} alignItems={{ sm: 'center' }}>
              <TextField value={c.credential_code} label={c.who ? 'Invitation code for ' + c.who : 'Invitation code'} InputProps={{ readOnly: true }} sx={{ flex: 1 }} />
              <Button variant="outlined" startIcon={<MailOutlineRoundedIcon />} href={invitationMail({ to, title: item.data.title, url, code: c.credential_code })} aria-label={to ? 'Write email to ' + to : undefined} sx={{ flexShrink: 0 }}>Write email</Button>
            </Stack>
          })}
          <Button color="inherit" variant="outlined" onClick={() => setCodes([])} sx={{ alignSelf: 'flex-start' }}>Clear codes</Button>
        </Stack>}
      </Section>
      {!anonymous && <Section title="Members" description="Who has been invited and who has answered.">
        <ResourceState resource={members}>
          {members.data?.data?.length === 0 ? <EmptyState title="No one has been invited yet">Add identifiers above to create their codes.</EmptyState> :
            <Rows label="Members">{members.data?.data?.map((m) => <Row key={m.id} title={m.participant_identifier} meta={<StatusChip status={m.status} />}
              actions={m.status === 'pending' && <Button size="small" variant="outlined" color="inherit" disabled={busy} onClick={() => run(async () => hold((await assessmentService.action(id, 'memberships/' + m.id + '/reissue', {})).invitations, [m.participant_identifier]))}>New code</Button>} />)}</Rows>}
          <PageControls data={members.data} onPage={setMemberPage} />
        </ResourceState>
      </Section>}
      <Section title="Invitation codes">
        <ResourceState resource={invites}>
          {invites.data?.data?.length === 0 ? <Typography color="text.secondary">No codes have been issued.</Typography> :
            <Rows label="Invitation codes">{invites.data?.data?.map((c) => <Row key={c.id} title={'Code record ' + String(c.id).slice(-6)} meta={<StatusChip status={c.status} />}
              actions={c.status === 'active' && <Button size="small" variant="outlined" color="error" disabled={busy} onClick={() => run(() => assessmentService.action(id, 'invitations', { credential_id: c.id }, 'DELETE'))}>Revoke</Button>} />)}</Rows>}
          <PageControls data={invites.data} onPage={setInvitePage} />
        </ResourceState>
      </Section>
    </>}</ResourceState>
  </CreatorShell>
}
