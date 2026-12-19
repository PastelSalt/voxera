import { Alert, Box, Button, Card, CardContent, Skeleton, Stack, Typography } from '@mui/material'

export default function PageStateWrapper({ isLoading, isError, error, isEmpty, isFilteredEmpty, onRetry, onClearFilters, skeleton, emptyState, children }) {
  if (isLoading) return skeleton || <Stack spacing={2} aria-label="Loading"><Skeleton variant="rounded" height={72} /><Skeleton variant="rounded" height={180} /></Stack>
  if (isError) return <Alert severity="error" action={onRetry && <Button color="inherit" onClick={onRetry}>Retry</Button>}>{error?.message || 'We could not load this content.'}</Alert>
  if (isFilteredEmpty) return <Card><CardContent><Typography variant="h6">No results match these filters</Typography><Button onClick={onClearFilters}>Clear filters</Button></CardContent></Card>
  if (isEmpty) return emptyState || <Card><CardContent><Typography variant="h6">Nothing here yet</Typography></CardContent></Card>
  return children ?? <Box />
}
