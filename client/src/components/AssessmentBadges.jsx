import { Chip } from '@mui/material'
import { label } from '../services/labels'

const TONES = {
  good: ['published', 'active', 'submitted', 'ready', 'open', 'resolved'],
  waiting: ['draft', 'scheduled', 'pending', 'queued', 'processing', 'waiting', 'paused', 'upcoming'],
  bad: ['failed', 'suspended'],
}

export function StatusChip({ status }) {
  const tone = Object.keys(TONES).find((key) => TONES[key].includes(status)) || 'neutral'
  return <Chip size="small" label={label(status)} sx={{ bgcolor: `state.${tone}.bg`, color: `state.${tone}.fg` }} />
}

export function AssessmentStatusChip({ status }) {
  return <StatusChip status={status} />
}

export function PrivacyModeBadge({ mode }) {
  return <Chip size="small" variant="outlined" label={label(mode || 'fully_anonymous')} sx={{ borderColor: 'brand.control' }} />
}
