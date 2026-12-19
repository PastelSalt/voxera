import { useEffect, useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { useLocation, useNavigate } from 'react-router-dom'
import { safeStorageRemove } from '../utils/safeStorage'
import { sanitizeRedirect } from '../utils/sanitizeRedirect'

export default function SessionExpiredModal() {
  const [open, setOpen] = useState(false)
  const location = useLocation(); const navigate = useNavigate()
  useEffect(() => {
    const expired = () => { setOpen(true); safeStorageRemove('voxera.auth-hint') }
    window.addEventListener('voxera:session-expired', expired)
    return () => window.removeEventListener('voxera:session-expired', expired)
  }, [])
  const redirect = sanitizeRedirect(`${location.pathname}${location.search}${location.hash}`, '/dashboard')
  return <Dialog open={open} onClose={() => {}} aria-labelledby="session-expired-title"><DialogTitle id="session-expired-title">Your session has expired</DialogTitle><DialogContent><Typography color="text.secondary">Sign in again to continue. Drafts are only preserved when the page has registered draft recovery.</Typography></DialogContent><DialogActions><Button variant="contained" onClick={() => { setOpen(false); navigate(`/login?redirect=${encodeURIComponent(redirect)}` ) }}>Sign In Again</Button></DialogActions></Dialog>
}
