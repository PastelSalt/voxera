import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Button, Link, MenuItem, Stack, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { AssessmentStatusChip, PrivacyModeBadge } from '../components/AssessmentBadges'
import { EmptyState, Row, Rows, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { label } from '../services/labels'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ShareRoundedIcon from '@mui/icons-material/ShareRounded'

const FILTERS = [
  ['status', 'Status', ['all', 'draft', 'scheduled', 'published', 'closed', 'archived']],
  ['mode', 'Privacy', ['all', 'identified', 'anonymous_visible_membership', 'fully_anonymous']],
  ['sort', 'Sort by', ['newest', 'responses', 'title', 'closing']],
]
const SORTS = { closing: 'Closing soonest', responses: 'Most responses' }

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
  const create = <Button component={RouterLink} to="/assessments/new" variant="contained" startIcon={<AddRoundedIcon />}>Create assessment</Button>
  const filtered = ['q', 'status', 'mode'].some((key) => params.get(key))
  return <CreatorShell title="My assessments" actions={create}>
    <Stack direction={{ xs: 'column', sm: 'row' }} flexWrap="wrap" gap={1.5}>
      <TextField size="small" label="Search assessments" value={params.get('q') || ''} onChange={(e) => change('q', e.target.value)} sx={{ flex: { sm: '1 1 220px' } }} />
      {FILTERS.map(([key, name, values]) => <TextField key={key} size="small" select label={name} sx={{ minWidth: 160 }} value={params.get(key) || values[0]} onChange={(e) => change(key, e.target.value)}>
        {values.map((v) => <MenuItem key={v} value={v}>{SORTS[v] || label(v)}</MenuItem>)}
      </TextField>)}
    </Stack>
    <ResourceState resource={resource}>
      {resource.data?.data?.length === 0 ? (filtered
        ? <EmptyState title="No assessments match your filters" action={<Button variant="outlined" color="inherit" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
        : <EmptyState title="No assessments yet" action={create}>Create one, add questions, then share its link or code.</EmptyState>) :
        <Section><Rows label="Assessments">{resource.data?.data?.map((item) => <Row key={item.id}
          title={<Link component={RouterLink} to={'/assessments/' + item.id} color="text.primary" underline="hover">{item.title}</Link>}
          meta={<><AssessmentStatusChip status={item.status} /><PrivacyModeBadge mode={item.participation_mode} /><span>{item.accepted_responses_count} {item.accepted_responses_count === 1 ? 'response' : 'responses'}</span></>}
          actions={<>
            <Button size="small" variant="outlined" color="inherit" component={RouterLink} to={'/assessments/' + item.id}>Open</Button>
            <Button size="small" variant="outlined" color="inherit" startIcon={<ShareRoundedIcon />} component={RouterLink} to={'/assessments/' + item.id + '/share'}>Share</Button>
          </>} />)}</Rows></Section>}
      <PageControls data={resource.data} onPage={(page) => change('page', page)} />
    </ResourceState>
  </CreatorShell>
}
