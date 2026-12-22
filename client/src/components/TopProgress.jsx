import { useEffect, useState } from 'react'
import { Box } from '@mui/material'
import { onPageLoads } from '../services/pageLoads'

// A line along the top while the next page is on its way. The page being read stays where it is.
export default function TopProgress() {
  const [busy, setBusy] = useState(false)
  useEffect(() => onPageLoads(setBusy), [])
  if (!busy) return null
  // Hidden for the first moment, so a page that arrives at once shows nothing.
  return <Box role="progressbar" aria-label="Loading page" className="no-print" sx={{ position: 'fixed', top: 0, left: 0, height: '3px', opacity: 0, bgcolor: 'secondary.main',
    zIndex: (theme) => theme.zIndex.tooltip + 1, animation: 'page-line 6s cubic-bezier(0, 0, 0.2, 1) 150ms forwards' }} />
}
