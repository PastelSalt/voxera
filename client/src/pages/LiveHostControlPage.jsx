import { Link as RouterLink, useParams } from 'react-router-dom'
import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
export default function LiveHostControlPage() { const { sessionId } = useParams(); return <CreatorShell title="Live control room"><Stack spacing={2}><Card><CardContent><Typography variant="h4">ABC123</Typography><Typography>Active · 12 responses · polling fallback</Typography><Button>Pause session</Button><Button>Close session</Button><Button component={RouterLink} to={`/live/${sessionId}/present`}>Presentation mode</Button></CardContent></Card></Stack></CreatorShell> }
