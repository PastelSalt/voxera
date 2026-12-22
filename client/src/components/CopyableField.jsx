import { useState } from 'react'
import { Button, Stack, TextField } from '@mui/material'

export default function CopyableField({ value, label = 'Value' }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1800) }
    catch { setCopied(false) }
  }
  return <Stack direction="row" gap={1} alignItems="center"><TextField label={label} value={value} fullWidth slotProps={{ input: { readOnly: true } }} /><Button variant="outlined" color="inherit" onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button></Stack>
}
