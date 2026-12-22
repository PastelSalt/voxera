import { Button, Stack, Typography } from '@mui/material'
export default function PageControls({ data, onPage }) {
  if (!data || !data.last_page || data.last_page <= 1) return null
  return <Stack direction="row" alignItems="center" gap={1}>
    <Button size="small" color="inherit" disabled={!data.prev_page_url} onClick={() => onPage(data.current_page - 1)}>Previous</Button>
    <Typography variant="caption">Page {data.current_page} of {data.last_page}</Typography>
    <Button size="small" color="inherit" disabled={!data.next_page_url} onClick={() => onPage(data.current_page + 1)}>Next</Button>
  </Stack>
}
