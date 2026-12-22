import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import { Box, Button, Drawer, IconButton, Stack } from '@mui/material'
import BrandLogo from './BrandLogo'

const LINKS = [['How privacy works', '/privacy-architecture'], ['Help', '/help']]
const ACTIONS = [['Join an assessment', '/participate', 'text'], ['Sign In', '/login', 'outlined'], ['Open workspace', '/dashboard', 'contained']]

export function PublicNavbar() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return <>
    <Box component="header" sx={{ bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider', px: { xs: 2, md: 4 } }}>
      <Stack direction="row" alignItems="center" gap={3} sx={{ maxWidth: 1100, mx: 'auto', height: 64 }}>
        <Box component={RouterLink} to="/" aria-label="Voxera home" sx={{ display: 'inline-flex', textDecoration: 'none' }}><BrandLogo /></Box>
        <Stack component="nav" aria-label="Site" direction="row" gap={1} sx={{ display: { xs: 'none', md: 'flex' } }}>
          {LINKS.map(([text, to]) => <Button key={to} component={RouterLink} to={to}>{text}</Button>)}
        </Stack>
        <Stack direction="row" gap={1.5} sx={{ ml: 'auto', display: { xs: 'none', md: 'flex' } }}>
          {ACTIONS.map(([text, to, variant]) => <Button key={to} component={RouterLink} to={to} variant={variant}>{text}</Button>)}
        </Stack>
        <IconButton aria-label="Open navigation menu" onClick={() => setOpen(true)} sx={{ ml: 'auto', display: { xs: 'inline-flex', md: 'none' } }}><MenuRoundedIcon /></IconButton>
      </Stack>
    </Box>
    <Drawer anchor="right" open={open} onClose={close} PaperProps={{ sx: { width: 290, p: 2.5 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <BrandLogo />
        <IconButton aria-label="Close navigation menu" onClick={close}><CloseRoundedIcon /></IconButton>
      </Stack>
      <Stack component="nav" aria-label="Site" spacing={1.5}>
        {[...ACTIONS.map(([text, to, variant]) => [text, to, variant === 'text' ? 'outlined' : variant]), ...LINKS.map(([text, to]) => [text, to, 'text'])]
          .map(([text, to, variant]) => <Button key={to} component={RouterLink} to={to} variant={variant} fullWidth onClick={close}>{text}</Button>)}
      </Stack>
    </Drawer>
  </>
}

export default PublicNavbar
