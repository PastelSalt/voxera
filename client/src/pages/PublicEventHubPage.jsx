import { Link as RouterLink, useParams } from 'react-router-dom'
import { Button, Card, CardContent, Typography } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
export default function PublicEventHubPage() { const { eventSlug } = useParams(); return <MinimalParticipantShell><Card sx={{ width: '100%' }}><CardContent><Typography variant="h5" mb={2}>{eventSlug === 'demo-event' ? 'University Technology Conference' : 'Event sessions'}</Typography><Typography>Live Now</Typography><Button component={RouterLink} to="/l/ABC123">Join CS 401 live poll · ABC123</Button><Typography mt={2}>Upcoming · Workshop</Typography></CardContent></Card></MinimalParticipantShell> }
