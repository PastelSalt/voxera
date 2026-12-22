import { Button, Stack, TextField } from '@mui/material'
import { useToast } from '../providers/useToast'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'

export default function CopyableField({ value, label = 'Value', onCopied }) {
  const notify = useToast()
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); onCopied?.(); notify(label + ' copied.', 'success') }
    catch { notify('Could not copy. Select the text and copy it yourself.', 'error') }
  }
  return <Stack direction="row" gap={1} alignItems="center"><TextField label={label} value={value} fullWidth slotProps={{ input: { readOnly: true } }} /><Button variant="outlined" color="inherit" startIcon={<ContentCopyRoundedIcon />} onClick={copy}>Copy</Button></Stack>
}
