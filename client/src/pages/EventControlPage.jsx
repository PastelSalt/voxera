import { Link as RouterLink } from 'react-router-dom'
import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
export default function EventControlPage() { return <CreatorShell title="Event control"><Stack spacing={2}>{['Keynote', 'Workshop'].map((title, index) => <Card key={title}><CardContent><Typography variant="h6">{title}</Typography><Typography>Session {index + 1} · Upcoming</Typography><Button component={RouterLink} to="/live/session-abc123">Activate / manage</Button></CardContent></Card>)}</Stack></CreatorShell> }
