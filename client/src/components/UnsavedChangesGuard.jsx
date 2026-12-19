import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import ConfirmActionDialog from './ConfirmActionDialog'

export default function UnsavedChangesGuard({ when, message = 'You have unsaved changes. Leave this page?' }) {
  const blocker = useBlocker(Boolean(when))
  useEffect(() => {
    if (!when) return undefined
    const listener = (event) => { event.preventDefault(); event.returnValue = message }
    window.addEventListener('beforeunload', listener)
    return () => window.removeEventListener('beforeunload', listener)
  }, [when, message])
  return <ConfirmActionDialog open={blocker.state === 'blocked'} title="Leave without saving?" onClose={() => blocker.reset?.()} onConfirm={() => blocker.proceed?.()} confirmLabel="Leave">{message}</ConfirmActionDialog>
}
