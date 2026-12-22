import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useResource } from '../hooks/useResource'
import { assessmentService } from '../services/assessmentService'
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
  const issue = () => run(async () => {
    const anonymous = item.data.participation_mode === 'fully_anonymous'
    const body = anonymous ? { count: Number(count) } : { memberships: identifiers.split('\n').map((v) => v.trim()).filter(Boolean).map((v) => ({ participant_identifier: v })) }
    const result = await assessmentService.action(id, anonymous ? 'invitations' : 'memberships', body)
    setCodes(result.invitations); setIdentifiers('')
  })
  return <CreatorShell title="Participants"><ResourceState resource={item}>{item.data && <>
    <Alert severity="info">Invitation codes are shown once, and each stays usable until its holder sends answers. Anonymous response content is kept separate from membership records.</Alert>
    {error && <Alert severity="error">{error}</Alert>}
    <Card><CardContent><Stack spacing={2}>
      {item.data.participation_mode === 'fully_anonymous' ? <TextField label="Number of codes" type="number" value={count} onChange={(e) => setCount(e.target.value)} /> :
        <TextField label="Participant identifiers, one per line" multiline value={identifiers} onChange={(e) => setIdentifiers(e.target.value)} />}
      <Button variant="contained" disabled={busy} onClick={issue}>Issue invitations</Button>
      {codes.length > 0 && <><Alert severity="warning">Copy these codes now. They cannot be retrieved again.</Alert>
        {codes.map((c) => <TextField key={c.credential_id} value={c.credential_code} label="Invitation code" InputProps={{ readOnly: true }} />)}
        <Button onClick={() => setCodes([])}>Clear codes</Button></>}
    </Stack></CardContent></Card>
    <Typography variant="h6">Membership roster</Typography>
    <ResourceState resource={members}>{members.data?.data?.map((m) => <Stack key={m.id} direction="row" spacing={2} alignItems="center"><Typography>{m.participant_identifier} · {m.status}</Typography>
      {m.status === 'pending' && <Button size="small" disabled={busy} onClick={() => run(async () => setCodes((await assessmentService.action(id, 'memberships/' + m.id + '/reissue', {})).invitations))}>New code</Button>}</Stack>)}<PageControls data={members.data} onPage={setMemberPage} /></ResourceState>
    <Typography variant="h6">Invitations</Typography>
    <ResourceState resource={invites}>{invites.data?.data?.map((c) => <Stack key={c.id} direction="row"><Typography>{c.id} · {c.status}</Typography>
      {c.status === 'active' && <Button disabled={busy} onClick={() => run(() => assessmentService.action(id, 'invitations', { credential_id: c.id }, 'DELETE'))}>Revoke</Button>}</Stack>)}<PageControls data={invites.data} onPage={setInvitePage} /></ResourceState>
  </>}</ResourceState></CreatorShell>
}
