// Layout pieces shared by the workspace pages, so they line up and behave alike.
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Menu, MenuItem, Stack, Tab, Tabs, Typography } from '@mui/material'
import { useWorking } from '../hooks/useWorking'
import InboxRoundedIcon from '@mui/icons-material/InboxRounded'

const WIDTHS = { form: 640, read: 760, data: 1100 }

export function PageBody({ width = 'data', children }) {
  return <Stack spacing={3} sx={{ maxWidth: WIDTHS[width], width: '100%' }}>{children}</Stack>
}

// A row of page controls: filters and links on the left, the page's actions on the right.
export function Toolbar({ children, actions }) {
  return <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1.5}>
    <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>{children}</Stack>
    {actions && <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>{actions}</Stack>}
  </Stack>
}

// A part of a sheet: a heading and what belongs to it, set off by a rule rather than boxed.
export function Section({ title, description, actions, children }) {
  return <Box component="section" sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 2.5 }}>
    <Stack spacing={2}>
      {(title || actions) && <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
        <Box minWidth={0}>
          {title && <Typography variant="h6" component="h2" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>}
          {description && <Typography variant="body2" color="text.secondary">{description}</Typography>}
        </Box>
        {actions && <Stack direction="row" alignItems="center" gap={1} flexShrink={0}>{actions}</Stack>}
      </Stack>}
      {children}
    </Stack>
  </Box>
}

// The sheet of paper a page is printed on.
export function Sheet({ children, sx }) {
  return <Box sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 1, ...sx }}>{children}</Box>
}

// Where something stands, stamped on its heading.
export function Stamp({ children, sx }) {
  return <Box component="span" sx={{ display: 'inline-block', alignSelf: 'flex-start', px: 1.25, py: 0.25, border: '2px solid', borderColor: 'error.main', borderRadius: 1, color: 'error.main', typography: 'h6', fontSize: '0.9rem', transform: 'rotate(-3deg)', ...sx }}>{children}</Box>
}

export function EmptyState({ title, children, action, icon = InboxRoundedIcon }) {
  const Icon = icon
  return <Box sx={{ border: '2px dashed', borderColor: 'divider', borderRadius: 1, px: 3, py: 4, textAlign: 'center' }}>
    <Icon sx={{ fontSize: 36, color: 'text.secondary', mb: 1 }} />
    <Typography fontWeight={700}>{title}</Typography>
    {children && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 420, mx: 'auto' }}>{children}</Typography>}
    {action && <Box mt={2}>{action}</Box>}
  </Box>
}

// Entries separated by hairlines rather than each in a box of its own.
export function Rows({ children, label }) {
  return <Stack component="ul" aria-label={label} sx={{ listStyle: 'none', m: 0, p: 0, '& > li + li': { borderTop: '1px solid', borderColor: 'divider' } }}>{children}</Stack>
}

export function Row({ title, meta, actions, children }) {
  return <Box component="li" sx={{ py: 1.5 }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1}>
      <Box minWidth={0}>
        <Box sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{title}</Box>
        {meta && <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1} mt={0.5} color="text.secondary" typography="body2">{meta}</Stack>}
      </Box>
      {actions && <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1} flexShrink={0}>{actions}</Stack>}
    </Stack>
    {children}
  </Box>
}

// A count with its name, read as one thing.
export function StatTile({ label, value }) {
  return <Box role="group" aria-label={label + ': ' + value} sx={{ flex: '1 1 180px', minWidth: 0, py: 1.5, pr: 2 }}>
    <Typography variant="h4" component="p">{value}</Typography>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
  </Box>
}

export function Stats({ children }) {
  return <Stack direction="row" flexWrap="wrap" columnGap={3} useFlexGap>{children}</Stack>
}

// Less-used and destructive actions. Each item: { label, onClick | to, icon, danger, disabled }.
export function ActionMenu({ label = 'More actions', items }) {
  const [anchor, setAnchor] = useState(null)
  return <>
    <IconButton aria-label={label} aria-haspopup="menu" onClick={(e) => setAnchor(e.currentTarget)} sx={{ border: '2px solid', borderColor: 'text.primary', borderRadius: 1 }}>
      <MoreHorizRoundedIcon fontSize="small" />
    </IconButton>
    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
      {items.filter(Boolean).map((item) => <MenuItem key={item.label} disabled={item.disabled}
        {...(item.to ? { component: RouterLink, to: item.to } : {})}
        onClick={() => { setAnchor(null); item.onClick?.() }} sx={{ gap: 1.5, ...(item.danger && { color: 'error.dark' }) }}>{item.icon && <item.icon fontSize="small" />}{item.label}</MenuItem>)}
    </Menu>
  </>
}

// Create and edit forms open over the list they add to.
export function FormDialog({ open, title, onClose, onSubmit, submitLabel, disabled, children }) {
  const [working, run] = useWorking()
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
    <Box component="form" onSubmit={(e) => { e.preventDefault(); if (!disabled) run('submit', onSubmit) }}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><Stack spacing={2} pt={1}>{children}</Stack></DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={disabled || Boolean(working)}>{working ? 'Saving…' : submitLabel}</Button>
      </DialogActions>
    </Box>
  </Dialog>
}

// Tabs that are links: each part of a page keeps its own address. `tabs` is [key, text, to].
export function LinkTabs({ label, current, tabs, guard }) {
  return <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', mt: -1 }}>
    <Tabs value={tabs.some(([key]) => key === current) ? current : false} variant="scrollable" scrollButtons={false} aria-label={label}>
      {tabs.map(([key, text, to]) => <Tab key={key} value={key} label={text} component={RouterLink} to={to} aria-current={key === current ? 'page' : undefined}
        onClick={(e) => { if (guard && !guard()) e.preventDefault() }} />)}
    </Tabs>
  </Box>
}
