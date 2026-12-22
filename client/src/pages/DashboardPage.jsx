import { Link as RouterLink } from 'react-router-dom'
import { Button, Link } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { AssessmentStatusChip } from '../components/AssessmentBadges'
import { EmptyState, Row, Rows, SectionCard, Stats, StatTile } from '../components/ui'
import { useResource } from '../hooks/useResource'

export default function DashboardPage() {
  const resource = useResource('/v1/assessments?per_page=5')
  const create = <Button component={RouterLink} to="/assessments/new" variant="contained">Create assessment</Button>
  const items = resource.data?.data || []
  return <CreatorShell title="Creator dashboard" actions={create}>
    <ResourceState resource={resource}>{resource.data && <>
      <Stats>
        <StatTile label="Assessments" value={resource.data.summary?.total ?? 0} />
        <StatTile label="Accepted responses" value={resource.data.summary?.responses ?? 0} />
      </Stats>
      {items.length === 0 ? <EmptyState title="No assessments yet" action={create}>Create one, add questions, then share its link or code.</EmptyState> :
        <SectionCard title="Recent assessments" actions={<Link component={RouterLink} to="/assessments" variant="body2">View all</Link>}>
          <Rows>{items.map((item) => <Row key={item.id}
            title={<Link component={RouterLink} to={'/assessments/' + item.id} color="text.primary" underline="hover">{item.title}</Link>}
            meta={<><AssessmentStatusChip status={item.status} /><span>{item.accepted_responses_count} {item.accepted_responses_count === 1 ? 'response' : 'responses'}</span></>} />)}</Rows>
        </SectionCard>}
    </>}</ResourceState>
  </CreatorShell>
}
