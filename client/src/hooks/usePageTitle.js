import { useEffect } from 'react'
import { pageTitle } from '../services/pageTitle'

export function usePageTitle(...parts) {
  const title = pageTitle(...parts)
  useEffect(() => { document.title = title }, [title])
}
