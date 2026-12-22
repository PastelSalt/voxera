import { useCallback, useState } from 'react'
import { Alert, Snackbar, Stack } from '@mui/material'
import { ToastContext } from './ToastContext'

export default function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const notify = useCallback((message, severity = 'info') => {
    const text = String(message || 'Something went wrong').slice(0, 240)
    setItems((current) => {
      const now = Date.now()
      // The same thing said twice in a moment is said once.
      if (current.some((item) => item.message === text && now - item.created < 3000)) return current
      return [...current, { id: `${now}-${Math.random()}`, message: text, severity, created: now }].slice(-3)
    })
  }, [])
  const dismiss = (id) => setItems((current) => current.filter((item) => item.id !== id))
  return <ToastContext.Provider value={notify}>{children}
    {/* One column in the corner; each message takes its own place in it. */}
    <Stack className="no-print" spacing={1} alignItems="flex-end" sx={{ position: 'fixed', right: 16, bottom: 16, left: { xs: 16, sm: 'auto' }, zIndex: 1500, pointerEvents: 'none' }}>
      {items.map((item) => <Snackbar key={item.id} open autoHideDuration={5000} onClose={(_, reason) => { if (reason !== 'clickaway') dismiss(item.id) }} sx={{ position: 'static', pointerEvents: 'auto' }}>
        <Alert role={item.severity === 'error' ? 'alert' : 'status'} severity={item.severity} onClose={() => dismiss(item.id)}
          sx={{ maxWidth: 380, border: '2px solid', borderColor: 'text.primary', '& .MuiAlert-message': { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }}>{item.message}</Alert>
      </Snackbar>)}
    </Stack>
  </ToastContext.Provider>
}
