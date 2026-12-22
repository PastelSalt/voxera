import { Box, Chip, Stack } from '@mui/material'
import BrandLogo from './BrandLogo'

// One column of the same width for every step, with controls big enough to tap.
export default function MinimalParticipantShell({ children, privacyLabel = 'Participant session' }) {
  return <Box component="main" minHeight="100vh" py={{ xs: 3, md: 6 }} px={2} bgcolor="background.default">
    <Stack spacing={2.5} sx={{ width: '100%', maxWidth: 600, mx: 'auto', '& .MuiButton-root': { minHeight: 44 } }}>
      <Stack alignItems="center" spacing={1.5}>
        <BrandLogo />
        <Chip label={privacyLabel} sx={{ bgcolor: 'brand.yellowSoft', color: 'text.primary' }} />
      </Stack>
      {children}
    </Stack>
  </Box>
}
