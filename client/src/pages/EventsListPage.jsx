import { Link as RouterLink } from 'react-router-dom'
import { Button, Card, CardContent, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
export default function EventsListPage() { return <CreatorShell title="Events"><Card><CardContent><Typography variant="h6">University Technology Conference</Typography><Typography color="text.secondary">Local demo event · 2 sessions</Typography><Button component={RouterLink} to="/events/demo-event">Manage event</Button></CardContent></Card></CreatorShell> }
