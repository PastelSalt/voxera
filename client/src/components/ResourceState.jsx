import { Alert, Button, CircularProgress, Stack } from '@mui/material'
export default function ResourceState({ resource, children }) {
  if (resource.loading) return <CircularProgress aria-label="Loading" />
  if (resource.error) return <Alert severity="error" action={<Button color="inherit" onClick={resource.reload}>Retry</Button>}>
    {resource.error.message}{resource.error.requestId && <div>Request ID {resource.error.requestId}</div>}
  </Alert>
  return <Stack spacing={2}>{children}</Stack>
}
