import { Box, Chip, Container, Stack } from '@mui/material'
import BrandLogo from './BrandLogo'

export default function MinimalParticipantShell({ children, privacyLabel = 'Participant session' }) {
  return <Box minHeight="100vh" py={{ xs: 3, md: 6 }} bgcolor="background.default"><Container maxWidth="sm"><Stack alignItems="center" spacing={3}><BrandLogo /><Chip label={privacyLabel} sx={{ bgcolor: '#FFF9E6', color: '#1F1A17' }} />{children}</Stack></Container></Box>
}
