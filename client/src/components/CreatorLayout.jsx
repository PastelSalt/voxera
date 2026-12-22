import { Suspense, ViewTransition, useState } from 'react'
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import { Avatar, Box, Divider, Drawer, IconButton, Menu, MenuItem, Skeleton, Stack, Typography } from '@mui/material'
import BrandLogo from './BrandLogo'
import { SheetFrame } from './CreatorShell'
import { useAuth } from '../context/useAuth'
import BallotRoundedIcon from '@mui/icons-material/BallotRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import LibraryBooksRoundedIcon from '@mui/icons-material/LibraryBooksRounded'
import SensorsRoundedIcon from '@mui/icons-material/SensorsRounded'

// Four sections across the top; each has its own second row. `match` is what counts as being there.
const SECTIONS = [
  { label: 'Assessments', Icon: BallotRoundedIcon, links: [
    { label: 'Overview', to: '/dashboard' },
    { label: 'My assessments', to: '/assessments' },
    { label: 'Reports', to: '/reports' },
  ] },
  { label: 'Library', Icon: LibraryBooksRoundedIcon, links: [
    { label: 'Templates', to: '/templates' },
    { label: 'Question bank', to: '/question-bank' },
    { label: 'Frameworks', to: '/frameworks' },
  ] },
  { label: 'Live', Icon: SensorsRoundedIcon, links: [
    { label: 'Live sessions', to: '/live' },
    { label: 'Events', to: '/events' },
  ] },
  { label: 'Organization', Icon: GroupsRoundedIcon, links: [
    { label: 'Members', to: '/organization' },
    { label: 'Settings', to: '/settings/profile', match: '/settings' },
    { label: 'Platform admin', to: '/admin/overview', match: '/admin', admin: true },
  ] },
]

const within = (pathname, link) => {
  const root = link.match || link.to
  return pathname === root || pathname.startsWith(root + '/')
}

// A link in a bar, underlined when it is where you are.
function BarLink({ to, current, onDark, children, ...props }) {
  return <Box component={RouterLink} to={to} aria-current={current ? 'page' : undefined} {...props}
    sx={{ display: 'flex', alignItems: 'center', gap: 0.75, px: 1.5, whiteSpace: 'nowrap', textDecoration: 'none', fontWeight: 700, borderBottom: '3px solid',
      borderTop: '3px solid transparent', borderBottomColor: current ? (onDark ? 'secondary.main' : 'text.primary') : 'transparent',
      color: onDark ? (current ? 'background.paper' : 'brand.onInk') : (current ? 'text.primary' : 'text.secondary'),
      '&:hover': { color: onDark ? 'background.paper' : 'text.primary' },
      '&:focus-visible': { outline: '3px solid', outlineColor: onDark ? 'secondary.main' : 'primary.main', outlineOffset: -3 } }}>{children}</Box>
}

function AccountMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  return <>
    <IconButton aria-label="Account menu" aria-haspopup="menu" onClick={(e) => setAnchor(e.currentTarget)} sx={{ p: 0.5, '&.Mui-focusVisible': { outlineColor: 'secondary.main' } }}>
      <Avatar variant="rounded" sx={{ width: 32, height: 32, bgcolor: 'secondary.main', color: 'secondary.contrastText', fontSize: '0.95rem', fontWeight: 700 }}>
        {(user?.name || '?').trim().charAt(0).toUpperCase()}
      </Avatar>
    </IconButton>
    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
      <Box component="li" role="none" sx={{ px: 2, py: 1, maxWidth: 260 }}>
        <Typography fontWeight={700} noWrap>{user?.name}</Typography>
        <Typography variant="body2" color="text.secondary" noWrap>{user?.email}</Typography>
      </Box>
      <Divider />
      <MenuItem component={RouterLink} to="/settings/profile" onClick={close}>Profile</MenuItem>
      <MenuItem component={RouterLink} to="/" onClick={close}>Home page</MenuItem>
      <MenuItem onClick={async () => { close(); await logout(); navigate('/login', { replace: true }) }}>Sign out</MenuItem>
    </Menu>
  </>
}

// `subtitle` names what the page is about and goes in the browser tab; `description` only explains the page.
// What stands in while a page file is still on its way: the same sheet, not yet printed.
function SheetPlaceholder() {
  return <SheetFrame head={<Box sx={{ flex: 1 }}><Skeleton width="40%" height={40} /></Box>}>
    <Box role="status" aria-label="Loading"><Stack spacing={2}>
      <Skeleton variant="rounded" height={44} />
      <Skeleton variant="rounded" height={96} />
      <Skeleton variant="rounded" height={96} />
    </Stack></Box>
  </SheetFrame>
}

// The bar and menus stay put while the pages under them change.
export default function CreatorLayout() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const admin = user?.roles?.includes('platform_admin')
  const sections = SECTIONS.map((section) => ({ ...section, links: section.links.filter((link) => !link.admin || admin) }))
  const here = sections.find((section) => section.links.some((link) => within(pathname, link)))

  return <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
    <Box component="header" sx={{ display: 'flex', alignItems: 'stretch', gap: { xs: 1, md: 3 }, height: 56, px: { xs: 1, md: 3 }, bgcolor: 'text.primary' }}>
      <IconButton aria-label="Open workspace navigation" onClick={() => setMenuOpen(true)} sx={{ display: { xs: 'inline-flex', md: 'none' }, alignSelf: 'center', color: 'background.paper' }}>
        <MenuRoundedIcon />
      </IconButton>
      <Box component={RouterLink} to="/dashboard" aria-label="Voxera dashboard" sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
        <BrandLogo size={14} inverse />
      </Box>
      <Box component="nav" aria-label="Workspace" sx={{ display: { xs: 'none', md: 'flex' } }}>
        {sections.map((section) => <BarLink key={section.label} to={section.links[0].to} current={section === here} onDark><section.Icon fontSize="small" />{section.label}</BarLink>)}
      </Box>
      <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }}><AccountMenu /></Box>
    </Box>

    {here && <Box component="nav" aria-label={here.label + ' pages'} sx={{ display: { xs: 'none', md: 'flex' }, height: 44, px: 3, bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider' }}>
      {here.links.map((link) => <BarLink key={link.to} to={link.to} current={within(pathname, link)}>{link.label}</BarLink>)}
    </Box>}

    <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} PaperProps={{ sx: { width: 280 } }}>
      <Box component="nav" aria-label="Workspace" sx={{ py: 2 }}>
        {sections.map((section) => <Box key={section.label} mb={1.5}>
          <Typography variant="h6" component="h2" sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, mb: 0.5 }}><section.Icon fontSize="small" />{section.label}</Typography>
          {section.links.map((link) => <Box key={link.to} component={RouterLink} to={link.to} onClick={() => setMenuOpen(false)} aria-current={within(pathname, link) ? 'page' : undefined}
            sx={{ display: 'flex', alignItems: 'center', minHeight: 44, px: 2, textDecoration: 'none', color: 'text.primary', borderLeft: '4px solid',
              borderColor: within(pathname, link) ? 'secondary.main' : 'transparent', fontWeight: within(pathname, link) ? 700 : 400 }}>{link.label}</Box>)}
        </Box>)}
      </Box>
    </Drawer>

    <Suspense fallback={<SheetPlaceholder />}>
      <ViewTransition key={pathname} default="none" enter="page" exit="page">
        <Outlet />
      </ViewTransition>
    </Suspense>
  </Box>
}
