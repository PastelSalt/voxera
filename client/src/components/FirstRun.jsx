import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { Box, Button } from '@mui/material'
import { Row, Rows, Section } from './ui'
import { useAuth } from '../context/useAuth'
import { firstRunSteps, showFirstRun } from '../services/firstRun'
import { flag, setFlag } from '../services/flags'

// What to do first, for a new account. It ticks itself off and can be put away.
export default function FirstRun({ items, summary }) {
  const { user } = useAuth()
  const [hidden, setHidden] = useState(() => flag('first-run-hidden', user?.id))
  const steps = firstRunSteps(items, summary, flag('link-shared', user?.id))
  if (!showFirstRun(steps, hidden)) return null
  return <Section title="Getting started" actions={<Button size="small" color="inherit" onClick={() => { setFlag('first-run-hidden', user?.id); setHidden(true) }}>Hide these steps</Button>}>
    <Rows label="Getting started">{steps.map((step) => <Row key={step.key} title={step.label}
      actions={step.done
        ? <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontWeight: 700, color: 'state.good.fg' }}><CheckCircleRoundedIcon fontSize="small" />Done</Box>
        : <Button size="small" variant="outlined" component={RouterLink} to={step.to} aria-label={'Start: ' + step.label}>Start</Button>} />)}</Rows>
  </Section>
}
