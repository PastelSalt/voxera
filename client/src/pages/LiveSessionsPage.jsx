import { Link as RouterLink } from 'react-router-dom'
import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
const sessions = [{ id: 'session-abc123', title: 'CS 401 live poll', code: 'ABC123', status: 'Active', responses: 12 }]
export default function LiveSessionsPage() { return <CreatorShell title="Live sessions"><Stack spacing={2}>{sessions.map((session) => <Card key={session.id}><CardContent><Typography variant="h6">{session.title}</Typography><Typography color="text.secondary">{session.status} · {session.responses} responses · Code {session.code}</Typography><Button component={RouterLink} to={`/live/${session.id}`}>Open control room</Button></CardContent></Card>)}</Stack></CreatorShell> }
