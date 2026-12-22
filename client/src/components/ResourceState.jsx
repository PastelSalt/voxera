import { Alert, Box, Button, Skeleton, Stack } from '@mui/material'

const bar = (width, height = 16) => <Skeleton variant="rounded" width={width} height={height} />

// What stands in while loading has the shape of what is coming.
const SHAPES = {
  rows: <>{bar('35%', 24)}{[0, 1, 2].map((i) => <Box key={i} sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>{bar('55%')}{bar('30%', 12)}</Box>)}</>,
  stats: <><Box sx={{ display: 'flex', gap: 2 }}>{[0, 1, 2].map((i) => <Box key={i} sx={{ flex: 1 }}>{bar('100%', 72)}</Box>)}</Box>{bar('35%', 24)}{bar('100%', 56)}{bar('100%', 56)}</>,
  chart: <>{bar('45%', 24)}{['85%', '60%', '40%', '20%'].map((width) => <Box key={width}>{bar(width, 28)}</Box>)}</>,
  form: <>{[0, 1, 2].map((i) => <Box key={i} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>{bar('25%', 14)}{bar('100%', 44)}</Box>)}</>,
  ballot: <>{bar('70%', 32)}{[0, 1, 2, 3].map((i) => <Box key={i}>{bar('100%', 52)}</Box>)}</>,
}

export default function ResourceState({ resource, shape = 'rows', children }) {
  if (resource.loading) return <Box role="status" aria-label="Loading" width="100%">
    <Stack spacing={2}>{SHAPES[shape]}</Stack>
  </Box>
  if (resource.error) return <Alert severity="error" action={<Button color="inherit" onClick={resource.reload}>Retry</Button>}>
    {resource.error.message}{resource.error.requestId && <div>Request ID {resource.error.requestId}</div>}
  </Alert>
  return <Stack spacing={2}>{children}</Stack>
}
