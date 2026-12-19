import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
export default function EventsListPage() {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/events?page=' + page)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const create = async () => {
    try { const event = await jsonRequest('/v1/events', 'POST', { title }); navigate('/events/' + event.id) }
    catch (err) { setError(err.message) }
  }
  return <CreatorShell title="Events"><Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}<TextField label="Event title" value={title} onChange={(e) => setTitle(e.target.value)} />
    <Button disabled={!title.trim()} onClick={create}>Create event</Button>
    <ResourceState resource={resource}>{resource.data?.data?.map((event) => <Card key={event.id}><CardContent>
      <Typography>{event.title}</Typography><Button component={RouterLink} to={'/events/' + event.id}>Manage event</Button>
    </CardContent></Card>)}<PageControls data={resource.data} onPage={setPage} /></ResourceState>
  </Stack></CreatorShell>
}
