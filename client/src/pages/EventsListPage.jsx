import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Alert, Button, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { EmptyState, FormDialog, Row, Rows, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { jsonRequest } from '../services/api'
import { useToast } from '../providers/useToast'
import AddRoundedIcon from '@mui/icons-material/AddRounded'

export default function EventsListPage() {
  const [page, setPage] = useState(1)
  const resource = useResource('/v1/events?page=' + page)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const notify = useToast()
  const create = async () => {
    try { const event = await jsonRequest('/v1/events', 'POST', { title }); notify('Event created.', 'success'); setOpen(false); navigate('/events/' + event.id) }
    catch (err) { setError(err.message) }
  }
  const add = <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => { setError(''); setOpen(true) }}>New event</Button>
  return <CreatorShell title="Events" description="Group live sessions under one public page" width="read" actions={add}>
    <ResourceState resource={resource}>
      {resource.data?.data?.length === 0 ? <EmptyState title="No events yet" action={add}>Create one to run live sessions.</EmptyState> :
        <Section><Rows label="Events">{resource.data?.data?.map((event) => <Row key={event.id} title={event.title}
          actions={<Button size="small" variant="outlined" color="inherit" component={RouterLink} to={'/events/' + event.id}>Manage event</Button>} />)}</Rows></Section>}
      <PageControls data={resource.data} onPage={setPage} />
    </ResourceState>
    <FormDialog open={open} title="New event" submitLabel="Create event" disabled={!title.trim()} onClose={() => setOpen(false)} onSubmit={create}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField autoFocus label="Event title" value={title} onChange={(e) => setTitle(e.target.value)} />
    </FormDialog>
  </CreatorShell>
}
