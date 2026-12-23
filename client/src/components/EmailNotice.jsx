import { Alert } from '@mui/material'

// A standing explanation, so it is a note and is not announced as an alert.
export default function EmailNotice({ children, sx }) {
  return <Alert severity="info" role="note" sx={sx}>{children}</Alert>
}
