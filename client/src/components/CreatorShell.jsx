import { Link as RouterLink } from 'react-router-dom'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import { Box, IconButton, Typography } from '@mui/material'
import { PageBody } from './ui'
import { usePageTitle } from '../hooks/usePageTitle'

// The white sheet every signed-in page is printed on: a heading over a firm rule, then the page.
export function SheetFrame({ width = 'data', head, children }) {
  return <Box component="main" sx={{ p: { xs: 0, md: 3 } }}>
    <Box sx={{ maxWidth: width === 'data' ? 1100 : width === 'read' ? 840 : 720, mx: 'auto', bgcolor: 'background.paper', border: { md: '1px solid' }, borderColor: { md: 'divider' }, borderRadius: { md: 1 }, minHeight: { xs: 'calc(100vh - 56px)', md: 0 } }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 1.5, px: { xs: 2, md: 4 }, pt: { xs: 2, md: 3 }, pb: 2, borderBottom: '3px solid', borderColor: 'text.primary' }}>{head}</Box>
      <Box sx={{ px: { xs: 2, md: 4 }, py: 3 }}>
        <PageBody width="data">{children}</PageBody>
      </Box>
    </Box>
  </Box>
}

// `subtitle` names what the page is about and goes in the browser tab; `description` only explains the page.
export function CreatorShell({ title, subtitle, description, back, actions, width = 'data', children }) {
  usePageTitle(title, subtitle)
  return <SheetFrame width={width} head={<>
    {back && <IconButton component={RouterLink} to={back.to} aria-label={back.label} sx={{ ml: -1 }}><ArrowBackRoundedIcon /></IconButton>}
    <Box sx={{ flex: '1 1 240px', minWidth: 0 }}>
      <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.5rem', md: '1.9rem' }, overflowWrap: 'anywhere' }}>{title}</Typography>
      {(subtitle || description) && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{subtitle || description}</Typography>}
    </Box>
    {actions && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{actions}</Box>}
  </>}>{children}</SheetFrame>
}

export default CreatorShell
