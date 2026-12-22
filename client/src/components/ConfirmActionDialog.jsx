import { useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material'

export default function ConfirmActionDialog({ open, onClose, onConfirm, title = 'Confirm action', children, confirmLabel = 'Confirm', variant = 'standard', requireConfirmText }) {
  const [typed, setTyped] = useState(''); const [pending, setPending] = useState(false)
  const close = () => { if (!pending) { setTyped(''); onClose?.() } }
  const confirm = async () => { if (pending || (requireConfirmText && typed !== requireConfirmText)) return; setPending(true); try { await onConfirm?.(); close() } finally { setPending(false) } }
  return <Dialog open={open} onClose={close} fullWidth maxWidth="xs"><DialogTitle>{title}</DialogTitle><DialogContent>{children}{requireConfirmText && <TextField fullWidth margin="normal" label={`Type ${requireConfirmText} to confirm`} value={typed} onChange={(event) => setTyped(event.target.value)} />}</DialogContent><DialogActions><Button color="inherit" disabled={pending} onClick={close}>Cancel</Button><Button color={variant === 'destructive' ? 'error' : 'primary'} variant="contained" disabled={pending || Boolean(requireConfirmText && typed !== requireConfirmText)} onClick={confirm}>{pending ? 'Please wait…' : confirmLabel}</Button></DialogActions></Dialog>
}
