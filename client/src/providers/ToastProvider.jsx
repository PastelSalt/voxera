import { useCallback, useMemo, useState } from 'react'
import { Alert, Snackbar, Stack } from '@mui/material'
import { ToastContext } from './ToastContext'
export default function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const notify = useCallback((message, severity = 'info') => {
    const text = String(message || 'Something went wrong').slice(0, 240)
    setItems((current) => {
      const now = Date.now()
      if (severity === 'error' && current.some((item) => item.message === text && now - item.created < 3000)) return current
      return [...current, { id: `${now}-${Math.random()}`, message: text, severity, created: now }].slice(-3)
    })
  }, [])
  const context = useMemo(() => notify, [notify])
  return <ToastContext.Provider value={context}>{children}<Stack sx={{ position: 'fixed', right: 16, bottom: 16, zIndex: 1500 }} spacing={1}>{items.map((item) => <Snackbar key={item.id} open onClose={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} autoHideDuration={5000} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}><Alert role={item.severity === 'error' ? 'alert' : 'status'} aria-live={item.severity === 'error' ? 'assertive' : 'polite'} severity={item.severity} onClose={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} sx={{ maxWidth: 380, '& .MuiAlert-message': { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }}>{item.message}</Alert></Snackbar>)}</Stack></ToastContext.Provider>
}
