import { Chip } from '@mui/material'
export function PrivacyModeBadge({ mode }) { const label = mode === 'identified' ? 'Identified' : mode === 'anonymous_visible_membership' ? 'Anonymous · visible membership' : 'Fully anonymous'; return <Chip size="small" label={label} sx={{ bgcolor: mode === 'identified' ? '#FFF1F1' : '#FFF9E6', color: '#1F1A17' }} /> }
export function AssessmentStatusChip({ status }) { return <Chip size="small" label={status} color={status === 'published' ? 'success' : status === 'closed' ? 'default' : 'warning'} variant="outlined"
  // The theme's orange and green are too pale for small text on white.
  sx={{ color: status === 'published' ? '#1B5E20' : status === 'closed' ? '#1F1A17' : '#8A4B00' }} /> }
