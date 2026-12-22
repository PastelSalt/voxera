import { Link as RouterLink } from 'react-router-dom'
import { Box, Link, Stack, Typography } from '@mui/material'
import BrandLogo from './BrandLogo'
import makerLogo from '../assets/moekoworks-logo.png'

const MAKER_URL = 'https://moekoworks.vercel.app'

const links = [['Privacy architecture', '/privacy-architecture'], ['Help', '/help'], ['Privacy', '/privacy'], ['Terms', '/terms']]
export default function PublicFooter() {
  return <Box component="footer" className="public-footer" sx={{ bgcolor: 'text.primary', color: 'brand.onInk', py: 4, px: { xs: 2.5, md: 4 } }}>
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
        <BrandLogo inverse />
        <Stack component="nav" aria-label="Footer" direction="row" flexWrap="wrap" columnGap={3} rowGap={1}>
          {links.map(([label, to]) => <Link key={to} component={RouterLink} to={to} variant="body2" sx={{ color: 'brand.onInk', py: 0.5, '&:focus-visible': { outline: '3px solid', outlineColor: 'secondary.main' } }}>{label}</Link>)}
        </Stack>
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} justifyContent="space-between" mt={2}>
        <Typography variant="body2">Voxera helps teams collect assessment feedback with clearly explained privacy modes.</Typography>
        <Stack direction="row" alignItems="center" gap={1.5} flexShrink={0}>
          <Typography variant="body2">Made by</Typography>
          {/* The logo has dark lettering, so it sits on a light plate. */}
          <Link href={MAKER_URL} rel="noopener" sx={{ display: 'flex', bgcolor: 'background.paper', borderRadius: 1, px: 1.25, py: 0.75, '&:focus-visible': { outline: '3px solid', outlineColor: 'secondary.main' } }}>
            <Box component="img" src={makerLogo} alt="Moeko Works" width={160} height={34} sx={{ display: 'block' }} />
          </Link>
        </Stack>
      </Stack>
    </Box>
  </Box>
}
