// Layout pieces shared by the workspace pages, so they line up and behave alike.
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import { Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Menu, MenuItem, Stack, Tab, Tabs, Typography } from '@mui/material'

const WIDTHS = { form: 640, read: 760, data: 1100 }

export function PageBody({ width = 'data', children }) {
  return <Stack spacing={2.5} sx={{ maxWidth: WIDTHS[width], width: '100%' }}>{children}</Stack>
}

// A row of page controls: filters and links on the left, the page's actions on the right.
export function Toolbar({ children, actions }) {
  return <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1.5}>
    <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>{children}</Stack>
    {actions && <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>{actions}</Stack>}
  </Stack>
}

export function SectionCard({ title, description, actions, children }) {
  return <Card><CardContent>
    <Stack spacing={2}>
      {(title || actions) && <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
        <Box minWidth={0}>
          {title && <Typography variant="h6" component="h2" sx={{ fontSize: '1.05rem' }}>{title}</Typography>}
          {description && <Typography variant="body2" color="text.secondary">{description}</Typography>}
        </Box>
        {actions && <Stack direction="row" alignItems="center" gap={1} flexShrink={0}>{actions}</Stack>}
      </Stack>}
      {children}
    </Stack>
  </CardContent></Card>
}

export function EmptyState({ title, children, action }) {
  return <Box sx={{ border: '1px dashed', borderColor: 'brand.control', borderRadius: '16px', px: 3, py: 4, textAlign: 'center' }}>
    <Typography fontWeight={700}>{title}</Typography>
    {children && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 420, mx: 'auto' }}>{children}</Typography>}
    {action && <Box mt={2}>{action}</Box>}
  </Box>
}

// Rows inside one card, separated by hairlines rather than each in a card of its own.
export function Rows({ children, label }) {
  return <Stack component="ul" aria-label={label} sx={{ listStyle: 'none', m: 0, p: 0, '& > li + li': { borderTop: '1px solid', borderColor: 'divider' } }}>{children}</Stack>
}

export function Row({ title, meta, actions, children }) {
  return <Box component="li" sx={{ py: 1.5 }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1}>
      <Box minWidth={0}>
        <Box sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{title}</Box>
        {meta && <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1} mt={0.5} color="text.secondary" typography="body2">{meta}</Stack>}
      </Box>
      {actions && <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1} flexShrink={0}>{actions}</Stack>}
    </Stack>
    {children}
  </Box>
}

export function StatTile({ label, value }) {
  return <Card sx={{ flex: '1 1 160px' }}><CardContent role="group" aria-label={label + ': ' + value}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Typography variant="h4" component="p">{value}</Typography>
  </CardContent></Card>
}

export function Stats({ children }) {
  return <Stack direction="row" flexWrap="wrap" gap={2}>{children}</Stack>
}

// Less-used and destructive actions. Each item: { label, onClick | to, danger, disabled }.
export function ActionMenu({ label = 'More actions', items }) {
  const [anchor, setAnchor] = useState(null)
  return <>
    <IconButton aria-label={label} aria-haspopup="menu" onClick={(e) => setAnchor(e.currentTarget)} sx={{ border: '1px solid', borderColor: 'brand.control' }}>
      <MoreHorizRoundedIcon fontSize="small" />
    </IconButton>
    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
      {items.filter(Boolean).map((item) => <MenuItem key={item.label} disabled={item.disabled}
        {...(item.to ? { component: RouterLink, to: item.to } : {})}
        onClick={() => { setAnchor(null); item.onClick?.() }} sx={item.danger ? { color: 'error.dark' } : undefined}>{item.label}</MenuItem>)}
    </Menu>
  </>
}

// Create and edit forms open over the list they add to.
export function FormDialog({ open, title, onClose, onSubmit, submitLabel, disabled, children }) {
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
    <Box component="form" onSubmit={(e) => { e.preventDefault(); if (!disabled) onSubmit() }}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><Stack spacing={2} pt={1}>{children}</Stack></DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={disabled}>{submitLabel}</Button>
      </DialogActions>
    </Box>
  </Dialog>
}

// Tabs that are links: each part of a page keeps its own address. `tabs` is [key, text, to].
export function LinkTabs({ label, current, tabs, guard }) {
  return <Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
    <Tabs value={tabs.some(([key]) => key === current) ? current : false} variant="scrollable" scrollButtons={false} aria-label={label}>
      {tabs.map(([key, text, to]) => <Tab key={key} value={key} label={text} component={RouterLink} to={to} aria-current={key === current ? 'page' : undefined}
        onClick={(e) => { if (guard && !guard()) e.preventDefault() }} sx={{ textTransform: 'none', fontWeight: 700, minWidth: 0, px: 2 }} />)}
    </Tabs>
  </Box>
}
