import { Box, Typography } from '@mui/material'

// A filled square beside the name, like the mark made on a ballot. `inverse` is for dark bars.
export function BrandLogo({ size = 18, showTagline = false, inverse = false }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      <Box aria-hidden="true" sx={{ width: size, height: size, bgcolor: 'error.main', borderRadius: '2px', flexShrink: 0 }} />
      <Box>
        <Typography variant="h6" component="span" sx={{ display: 'block', fontSize: '1.2rem', color: inverse ? 'background.paper' : 'text.primary', lineHeight: 1.1 }}>
          Voxera
        </Typography>
        {showTagline && <Typography variant="caption" sx={{ display: 'block', color: inverse ? 'brand.onInk' : 'text.secondary', lineHeight: 1.2 }}>
          Every voice matters.
        </Typography>}
      </Box>
    </Box>
  )
}

export default BrandLogo
