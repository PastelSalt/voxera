import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { AssessmentStatusChip, PrivacyModeBadge } from '../components/AssessmentBadges'
import { useResource } from '../hooks/useResource'
export default function AssessmentsPage() {
  const [params, setParams] = useSearchParams()
  const resource = useResource('/v1/assessments?' + params)
  const change = (key, value) => {
    const next = new URLSearchParams(params)
    if (value && value !== 'all') next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }
  return <CreatorShell title="My Assessments" subtitle="Search and manage your assessment workspace">
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} flexWrap="wrap" gap={1}>
        <TextField label="Search assessments" value={params.get('q') || ''} onChange={(e) => change('q', e.target.value)} />
        {[['status', ['all', 'draft', 'scheduled', 'published', 'closed', 'archived']], ['mode', ['all', 'identified', 'anonymous_visible_membership', 'fully_anonymous']], ['sort', ['newest', 'responses', 'title', 'closing']]].map(([key, values]) =>
          <TextField key={key} select label={key} sx={{ minWidth: 150 }} value={params.get(key) || values[0]} onChange={(e) => change(key, e.target.value)}>{values.map((v) => <MenuItem key={v} value={v}>{v.replaceAll('_', ' ')}</MenuItem>)}</TextField>)}
        <Button component={RouterLink} to="/assessments/new">Create assessment</Button>
      </Stack>
      <ResourceState resource={resource}>
        {resource.data?.data?.length === 0 && <Typography>No assessments match your filters.</Typography>}
        {resource.data?.data?.map((item) => <Card key={item.id}><CardContent><Stack spacing={1}>
          <Typography variant="h6">{item.title}</Typography>
          <Stack direction="row" gap={1}><AssessmentStatusChip status={item.status} /><PrivacyModeBadge mode={item.participation_mode} /></Stack>
          <Typography>Accepted responses {item.accepted_responses_count}</Typography>
          <Stack direction="row" flexWrap="wrap"><Button component={RouterLink} to={'/assessments/' + item.id}>Control Center</Button><Button component={RouterLink} to={'/assessments/' + item.id + '/share'}>Share / QR</Button><Button component={RouterLink} to={'/assessments/' + item.id + '/participants'}>Participants</Button></Stack>
        </Stack></CardContent></Card>)}
        <Stack direction="row" gap={1}><Button disabled={!resource.data?.prev_page_url} onClick={() => change('page', resource.data.current_page - 1)}>Previous</Button><Button disabled={!resource.data?.next_page_url} onClick={() => change('page', resource.data.current_page + 1)}>Next</Button></Stack>
      </ResourceState>
    </Stack>
  </CreatorShell>
}
