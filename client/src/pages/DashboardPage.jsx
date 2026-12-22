import { Link as RouterLink } from 'react-router-dom'
import { Button, Link, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import FirstRun from '../components/FirstRun'
import ResourceState from '../components/ResourceState'
import { AssessmentStatusChip } from '../components/AssessmentBadges'
import { EmptyState, Row, Rows, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { waiting } from '../services/dashboard'
import AddRoundedIcon from '@mui/icons-material/AddRounded'

const NEXT = { draft: ['Edit questions', '/builder'], published: ['Share', '/share'], closed: ['Read results', '/results'] }
const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')

export default function DashboardPage() {
  const resource = useResource('/v1/assessments?per_page=50')
  const create = <Button component={RouterLink} to="/assessments/new" variant="contained" startIcon={<AddRoundedIcon />}>Create assessment</Button>
  const items = resource.data?.data || []
  const summary = resource.data?.summary
  return <CreatorShell title="Creator dashboard" actions={create}>
    <ResourceState shape="stats" resource={resource}>{resource.data && <>
      <FirstRun items={items} summary={summary} />
      {items.length === 0 ? <EmptyState title="No assessments yet" action={create}>Create one, add questions, then share its link or code.</EmptyState> : <>
        <Typography color="text.secondary">{count(summary?.total ?? 0, 'assessment')}, {count(Number(summary?.responses ?? 0), 'response')} accepted.</Typography>
        {waiting(items).map((group) => <Section key={group.status} title={group.title}
          actions={<Link component={RouterLink} to={'/assessments?status=' + group.status} variant="body2" aria-label={'View all: ' + group.title}>View all</Link>}>
          <Rows label={group.title}>{group.items.map((item) => <Row key={item.id}
            title={<Link component={RouterLink} to={'/assessments/' + item.id} color="text.primary" underline="hover">{item.title}</Link>}
            meta={<><AssessmentStatusChip status={item.status} />{group.status !== 'draft' && <span>{count(item.accepted_responses_count, 'response')}</span>}</>}
            actions={<Button size="small" variant="outlined" component={RouterLink} to={'/assessments/' + item.id + NEXT[group.status][1]} aria-label={NEXT[group.status][0] + ': ' + item.title}>{NEXT[group.status][0]}</Button>} />)}</Rows>
        </Section>)}
        {waiting(items).length === 0 && <EmptyState title="Nothing is waiting for you" action={create}>Drafts, open assessments and closed ones with results appear here.</EmptyState>}
      </>}
    </>}</ResourceState>
  </CreatorShell>
}
