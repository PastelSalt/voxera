import { Link as RouterLink } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import BrandLogo from './BrandLogo'
import { Perforation } from './MinimalParticipantShell'
import { usePageTitle } from '../hooks/usePageTitle'

// Sign-in, sign-up and error pages: one sheet with the brand on its stub.
export default function AuthShell({ title, children }) {
  usePageTitle(title)
  return <Box component="main" sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: { sm: 'center' }, bgcolor: { xs: 'background.paper', sm: 'background.default' }, py: { sm: 4 }, px: { sm: 2 } }}>
    <Box sx={{ width: '100%', maxWidth: 480, bgcolor: 'background.paper', border: { sm: '1px solid' }, borderColor: { sm: 'divider' }, borderRadius: { sm: 1 } }}>
      <Box sx={{ bgcolor: 'brand.ground', px: { xs: 2.5, sm: 4 }, pt: 2, pb: 2.5 }}>
        <Box component={RouterLink} to="/" aria-label="Voxera home" sx={{ display: 'inline-flex', textDecoration: 'none' }}><BrandLogo /></Box>
      </Box>
      <Perforation />
      <Box sx={{ px: { xs: 2.5, sm: 4 }, pt: 3, pb: 4 }}>
        <Typography variant="h4" component="h1" mb={2}>{title}</Typography>
        {children}
      </Box>
    </Box>
  </Box>
}
