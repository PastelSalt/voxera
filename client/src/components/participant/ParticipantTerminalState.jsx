import { Alert, Button, Card, CardContent, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
export default function ParticipantTerminalState({ title, message, severity = 'info', action = '/' }) { return <Card sx={{ width: '100%' }}><CardContent><Alert severity={severity} sx={{ mb: 2 }}>{title}</Alert><Typography color="text.secondary" mb={3}>{message}</Typography><Button component={RouterLink} to={action} variant="contained">Continue</Button></CardContent></Card> }
