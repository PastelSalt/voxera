import { Box, Typography } from '@mui/material'

export function BrandLogo({ size = 38, showTagline = false }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #D32F2F 0%, #B71C1C 100%)',
          display: 'grid',
          placeItems: 'center',
          position: 'relative',
          boxShadow: '0 6px 16px rgba(211, 47, 47, 0.22)',
          flexShrink: 0,
        }}
      >
        <Typography
          component="span"
          sx={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontWeight: 800,
            fontSize: size * 0.54,
            color: '#FFFFFF',
            lineHeight: 1,
          }}
        >
          V
        </Typography>
        <Box
          sx={{
            position: 'absolute',
            top: 4,
            right: 4,
            width: Math.max(7, size * 0.21),
            height: Math.max(7, size * 0.21),
            borderRadius: '50%',
            bgcolor: 'secondary.main',
            border: '2px solid #D32F2F',
          }}
        />
      </Box>
      <Box>
        <Typography
          variant="h6"
          component="span"
          sx={{
            display: 'block',
            fontWeight: 800,
            color: 'text.primary',
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
          }}
        >
          Voxera
        </Typography>
        {showTagline && (
          <Typography
            variant="caption"
            sx={{ display: 'block', color: 'text.secondary', lineHeight: 1.2 }}
          >
            Every voice matters.
          </Typography>
        )}
      </Box>
    </Box>
  )
}

export default BrandLogo
