import { Chip } from '@mui/material'
import { label } from '../services/labels'
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded'
import HowToRegRoundedIcon from '@mui/icons-material/HowToRegRounded'
import InfoRoundedIcon from '@mui/icons-material/InfoRounded'
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'

const TONES = {
  good: ['published', 'active', 'submitted', 'ready', 'open', 'resolved'],
  waiting: ['draft', 'scheduled', 'pending', 'queued', 'processing', 'waiting', 'paused', 'upcoming'],
  bad: ['failed', 'suspended'],
}

// The word carries the meaning; the mark beside it makes a list quicker to scan.
const STATUS_ICONS = { draft: EditRoundedIcon, closed: LockRoundedIcon, archived: Inventory2RoundedIcon }
const TONE_ICONS = { good: CheckCircleRoundedIcon, waiting: ScheduleRoundedIcon, bad: ErrorRoundedIcon, neutral: InfoRoundedIcon }
const MODE_ICONS = { fully_anonymous: VisibilityOffRoundedIcon, anonymous_visible_membership: HowToRegRoundedIcon, identified: BadgeRoundedIcon }
const ICON_SX = { '& .MuiChip-icon': { color: 'inherit', fontSize: '1rem' } }

export function StatusChip({ status }) {
  const tone = Object.keys(TONES).find((key) => TONES[key].includes(status)) || 'neutral'
  const Icon = STATUS_ICONS[status] || TONE_ICONS[tone]
  return <Chip size="small" icon={<Icon />} label={label(status)} sx={{ ...ICON_SX, bgcolor: `state.${tone}.bg`, color: `state.${tone}.fg` }} />
}

export function AssessmentStatusChip({ status }) {
  return <StatusChip status={status} />
}

export function PrivacyModeBadge({ mode }) {
  const Icon = MODE_ICONS[mode || 'fully_anonymous'] || InfoRoundedIcon
  return <Chip size="small" variant="outlined" icon={<Icon />} label={label(mode || 'fully_anonymous')} sx={{ ...ICON_SX, borderColor: 'divider' }} />
}
