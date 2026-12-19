import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../services/api'
export function useResource(path) {
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState({ path: null, data: null, error: null })
  const reload = useCallback(() => { setState({ path: null, data: null, error: null }); setRevision((n) => n + 1) }, [])
  useEffect(() => {
    if (!path) return undefined
    const controller = new AbortController()
    apiRequest(path, { signal: controller.signal, auth: !path.startsWith('/v1/public/') }).then(
      (data) => { if (!controller.signal.aborted) setState({ path, data, error: null }) },
      (error) => { if (!controller.signal.aborted) setState({ path, data: null, error }) },
    )
    return () => controller.abort()
  }, [path, revision])
  const current = state.path === path ? state : { data: null, error: null }
  return { ...current, loading: Boolean(path) && !current.data && !current.error, reload }
}
