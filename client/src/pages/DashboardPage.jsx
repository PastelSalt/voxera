import { Link as RouterLink } from 'react-router-dom'
import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
export default function DashboardPage() {
  const resource = useResource('/v1/assessments?per_page=5')
  return <CreatorShell title="Creator Dashboard" subtitle="Your assessment workspace"><ResourceState resource={resource}>
    {resource.data && <><Card><CardContent><Typography variant="h5">Workspace overview</Typography>
      <Typography>Assessments {resource.data.summary?.total ?? 0}</Typography>
      <Typography>Accepted responses {resource.data.summary?.responses ?? 0}</Typography>
    </CardContent></Card><Card><CardContent><Typography variant="h6">Recent assessments</Typography>
      <Stack>{resource.data.data?.map((item) => <Button key={item.id} component={RouterLink} to={'/assessments/' + item.id}>{item.title} · {item.status}</Button>)}</Stack>
    </CardContent></Card></>}
    <Button component={RouterLink} to="/assessments/new" variant="contained">Create assessment</Button>
    <Button component={RouterLink} to="/assessments">View all assessments</Button>
  </ResourceState></CreatorShell>
}
