import { Box, LinearProgress, Stack, Typography } from '@mui/material'
export default function CapacityMeter({ label, current = 0, maximum }) {
  const ratio = maximum > 0 ? Math.min(100, (current / maximum) * 100) : 0
  return <Box>
    <Stack direction="row" justifyContent="space-between" gap={2} mb={0.75}>
      <Typography variant="body2" fontWeight={700}>{label}</Typography>
      <Typography variant="body2" color="text.secondary">{maximum > 0 ? current + ' of ' + maximum : current + ', no limit'}</Typography>
    </Stack>
    {maximum > 0 && <LinearProgress variant="determinate" value={ratio} aria-label={label} color={ratio >= 90 ? 'error' : 'primary'}
      sx={{ height: 8, borderRadius: 999, bgcolor: 'brand.redSoft' }} />}
  </Box>
}
