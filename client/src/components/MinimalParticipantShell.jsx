import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, Typography } from '@mui/material'
import BrandLogo from './BrandLogo'
import AboutYourData from './participant/AboutYourData'
import { label } from '../services/labels'
import { usePageTitle } from '../hooks/usePageTitle'

// Once the answers are sent, the stub comes away at the perforation and stays where it fell.
const TORN = { transform: 'translateY(-6px) rotate(-1.2deg)', animation: 'stub-tear 500ms ease-out both' }

// The stub is the tear-off end of the ballot: who is asking and how private it is, kept apart from the answers.
function Stub({ assessment, about, torn }) {
  const [open, setOpen] = useState(false)
  const name = assessment?.about?.controller_name
  return <Box sx={{ bgcolor: 'brand.ground', px: { xs: 2.5, sm: 4 }, pt: 2, pb: 2.5, ...(torn && TORN) }}>
    <BrandLogo size={14} />
    {assessment ? <Box mt={1}>
      <Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{name ? name + ' is asking' : 'The organiser did not say who is asking'}</Typography>
      <Typography variant="body2">
        {label(assessment.participation_mode)}.{' '}
        {about && <Link component="button" type="button" variant="body2" fontWeight={700} onClick={() => setOpen(true)} sx={{ verticalAlign: 'baseline', py: 0.5 }}>About your answers</Link>}
      </Typography>
    </Box> : <Typography variant="body2" mt={1}>You do not need an account to answer.</Typography>}
    {assessment && <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs" aria-labelledby="about-your-data">
      <DialogTitle id="about-your-data" component="h2">About your data</DialogTitle>
      <DialogContent><AboutYourData assessment={assessment} bare /></DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}><Button variant="contained" onClick={() => setOpen(false)}>Close</Button></DialogActions>
    </Dialog>}
  </Box>
}

// Round holes and a dashed line, where the stub tears off.
export function Perforation() {
  return <Box aria-hidden="true" sx={{ height: 14, mt: '-7px', position: 'relative', borderBottom: '2px dashed', borderColor: 'divider',
    background: (theme) => `radial-gradient(circle, ${theme.palette.background.paper} 0 5px, transparent 5.5px) 0 0 / 18px 14px repeat-x` }} />
}

// The buttons that move on, held at the bottom of the screen where a thumb can reach them.
// `sticky={false}` leaves them at the end of the page, so that what comes before has to be passed.
export function Foot({ children, sticky = true }) {
  return <Box sx={{ mt: 'auto', position: sticky ? 'sticky' : 'static', bottom: 0, zIndex: 2, bgcolor: 'background.paper', borderTop: '1px solid', borderColor: 'divider',
    mx: { xs: -2.5, sm: -4 }, px: { xs: 2.5, sm: 4 }, py: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>{children}</Box>
}

// The sheet itself: the stub, the tear line and the answers.
export function Ballot({ children, assessment, about = true, torn = false, sx }) {
  return <Box sx={{ width: '100%', maxWidth: 560, display: 'flex', flexDirection: 'column', bgcolor: 'background.paper', overflowX: 'clip',
    border: { sm: '1px solid' }, borderColor: { sm: 'divider' }, borderRadius: { sm: 1 }, '& .MuiButton-root': { minHeight: 48 }, ...sx }}>
    <Stub assessment={assessment} about={about} torn={torn} />
    <Perforation />
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', px: { xs: 2.5, sm: 4 }, pt: 2.5, '& > *': { flex: '1 0 auto' } }}>{children}</Box>
  </Box>
}

// One ballot of the same width for every step, with controls big enough to tap.
export default function MinimalParticipantShell({ children, assessment, about = true, title, torn = false }) {
  usePageTitle(title || assessment?.title)
  return <Box component="main" sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', bgcolor: { xs: 'background.paper', sm: 'background.default' }, py: { sm: 4 }, px: { sm: 2 } }}>
    <Ballot assessment={assessment} about={about} torn={torn} sx={{ flex: { xs: 1, sm: '0 0 auto' }, minHeight: { sm: 640 } }}>{children}</Ballot>
  </Box>
}
