import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded'
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded'
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded'
import EventRoundedIcon from '@mui/icons-material/EventRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import LayersRoundedIcon from '@mui/icons-material/LayersRounded'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import QuizRoundedIcon from '@mui/icons-material/QuizRounded'
import RuleRoundedIcon from '@mui/icons-material/RuleRounded'
import SensorsRoundedIcon from '@mui/icons-material/SensorsRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import { Avatar, Box, Divider, Drawer, IconButton, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Typography } from '@mui/material'
import BrandLogo from './BrandLogo'
import { PageBody } from './ui'
import { useAuth } from '../context/useAuth'

const NAV = [
  { items: [
    { label: 'Dashboard', to: '/dashboard', Icon: DashboardRoundedIcon },
    { label: 'My assessments', to: '/assessments', Icon: AssignmentRoundedIcon },
    { label: 'Reports', to: '/reports', Icon: BarChartRoundedIcon },
  ] },
  { heading: 'Library', items: [
    { label: 'Templates', to: '/templates', Icon: LayersRoundedIcon },
    { label: 'Question bank', to: '/question-bank', Icon: QuizRoundedIcon },
    { label: 'Frameworks', to: '/frameworks', Icon: RuleRoundedIcon },
  ] },
  { heading: 'Run', items: [
    { label: 'Live sessions', to: '/live', Icon: SensorsRoundedIcon },
    { label: 'Events', to: '/events', Icon: EventRoundedIcon },
  ] },
  { heading: 'Manage', items: [
    { label: 'Organization', to: '/organization', Icon: GroupsRoundedIcon },
    { label: 'Settings', to: '/settings/profile', match: '/settings', Icon: SettingsRoundedIcon },
    { label: 'Platform admin', to: '/admin/overview', match: '/admin', Icon: AdminPanelSettingsRoundedIcon, admin: true },
  ] },
]

function SidebarContent({ pathname, onNavigate }) {
  const { user } = useAuth()
  const admin = user?.roles?.includes('platform_admin')
  return <Box component="nav" aria-label="Workspace" sx={{ p: 2 }}>
    <Box component={RouterLink} to="/" onClick={onNavigate} sx={{ textDecoration: 'none', display: 'inline-block', px: 1, mb: 1.5 }}>
      <BrandLogo showTagline />
    </Box>
    {NAV.map((group, index) => <Box key={group.heading || index} mt={group.heading ? 1.5 : 0}>
      {group.heading && <Typography variant="caption" component="h2" color="text.secondary" sx={{ display: 'block', px: 1.5, mb: 0.25, fontWeight: 700 }}>{group.heading}</Typography>}
      <List disablePadding>
        {group.items.filter((item) => !item.admin || admin).map((item) => {
          const root = item.match || item.to
          const active = pathname === root || pathname.startsWith(root + '/')
          return <ListItem key={item.to} disablePadding>
            <ListItemButton component={RouterLink} to={item.to} onClick={onNavigate} aria-current={active ? 'page' : undefined}
              sx={{ borderRadius: 3, py: 0.5, px: 1.5, color: active ? 'primary.dark' : 'text.primary', bgcolor: active ? 'brand.redSoft' : 'transparent' }}>
              <ListItemIcon sx={{ minWidth: 34, color: active ? 'primary.main' : 'text.secondary' }}><item.Icon fontSize="small" /></ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: active ? 700 : 500 }} />
            </ListItemButton>
          </ListItem>
        })}
      </List>
    </Box>)}
  </Box>
}

function AccountMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  return <>
    <IconButton aria-label="Account menu" aria-haspopup="menu" onClick={(e) => setAnchor(e.currentTarget)} sx={{ p: 0.5 }}>
      <Avatar sx={{ width: 34, height: 34, bgcolor: 'secondary.main', color: 'secondary.contrastText', fontSize: '0.95rem', fontWeight: 800 }}>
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

export function CreatorShell({ title, subtitle, back, actions, width = 'data', children }) {
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  return <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default' }}>
    <Box component="aside" sx={{ width: 248, flexShrink: 0, display: { xs: 'none', md: 'block' }, borderRight: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' }}>
      <SidebarContent pathname={pathname} />
    </Box>
    <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} PaperProps={{ sx: { width: 264, borderRadius: '0 24px 24px 0' } }}>
      <SidebarContent pathname={pathname} onNavigate={() => setMobileOpen(false)} />
    </Drawer>

    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <Box component="header" sx={{ px: { xs: 2, md: 4 }, minHeight: 64, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <IconButton aria-label="Open workspace navigation" onClick={() => setMobileOpen(true)} sx={{ display: { xs: 'inline-flex', md: 'none' }, border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          <MenuRoundedIcon />
        </IconButton>
        {back && <IconButton component={RouterLink} to={back.to} aria-label={back.label}><ArrowBackRoundedIcon /></IconButton>}
        <Box flex={1} minWidth={0} py={1}>
          <Typography variant="h5" component="h1" noWrap sx={{ fontWeight: 800, fontSize: { xs: '1.1rem', md: '1.4rem' } }}>{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary" noWrap sx={{ display: { xs: 'none', sm: 'block' } }}>{subtitle}</Typography>}
        </Box>
        <Stack direction="row" alignItems="center" gap={1}>
          {actions && <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1 }}>{actions}</Box>}
          <AccountMenu />
        </Stack>
      </Box>

      <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 4 } }}>
        <PageBody width={width}>
          {/* On phones the header has no room, so the page's main action leads the page. */}
          {actions && <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexWrap: 'wrap', gap: 1 }}>{actions}</Box>}
          {children}
        </PageBody>
      </Box>
    </Box>
  </Box>
}

export default CreatorShell
