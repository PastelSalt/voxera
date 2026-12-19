import { useEffect, useState } from 'react'
import { Alert } from '@mui/material'

export default function OfflineBanner() {
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine)
  useEffect(() => {
    const on = () => setOffline(true)
    const off = () => setOffline(false)
    window.addEventListener('offline', on); window.addEventListener('online', off)
    return () => { window.removeEventListener('offline', on); window.removeEventListener('online', off) }
  }, [])
  return offline ? <Alert severity="warning" role="status" sx={{ position: 'sticky', top: 0, zIndex: 1300, borderRadius: 0 }}>You are offline. Changes that need a connection are paused.</Alert> : null
}
