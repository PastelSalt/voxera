import { Alert, Box, Button, Skeleton, Stack } from '@mui/material'
export default function ResourceState({ resource, children }) {
  // The placeholder has the shape of what is coming: a heading and two cards.
  if (resource.loading) return <Box role="status" aria-label="Loading" width="100%">
    <Stack spacing={2}>
      <Skeleton variant="text" width="35%" height={32} />
      <Skeleton variant="rounded" height={96} />
      <Skeleton variant="rounded" height={96} />
    </Stack>
  </Box>
  if (resource.error) return <Alert severity="error" action={<Button color="inherit" onClick={resource.reload}>Retry</Button>}>
    {resource.error.message}{resource.error.requestId && <div>Request ID {resource.error.requestId}</div>}
  </Alert>
  return <Stack spacing={2}>{children}</Stack>
}
