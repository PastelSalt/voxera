import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded'
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded'
import LayersRoundedIcon from '@mui/icons-material/LayersRounded'
import QuizRoundedIcon from '@mui/icons-material/QuizRounded'
import SensorsRoundedIcon from '@mui/icons-material/SensorsRounded'
import EventRoundedIcon from '@mui/icons-material/EventRounded'
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import {
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material'
import BrandLogo from './BrandLogo'
import { useAuth } from '../context/useAuth'

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: <DashboardRoundedIcon />, ready: true },
  { label: 'My Assessments', to: '/assessments', icon: <AssignmentRoundedIcon />, ready: true },
  { label: 'Templates', to: '/templates', icon: <LayersRoundedIcon />, ready: true },
  { label: 'Question Bank', to: '/question-bank', icon: <QuizRoundedIcon />, ready: true },
  { label: 'Live Sessions', to: '/live', icon: <SensorsRoundedIcon />, ready: true },
  { label: 'Events', to: '/events', icon: <EventRoundedIcon />, ready: true },
  { label: 'Reports', to: '/reports', icon: <BarChartRoundedIcon />, ready: true },
  { label: 'Profile', to: '/settings/profile', icon: <SettingsRoundedIcon />, ready: true },
  { label: 'Encryption keys', to: '/settings/keys', icon: <SettingsRoundedIcon />, ready: true },
  { label: 'Sessions', to: '/settings/sessions', icon: <SettingsRoundedIcon />, ready: true },
  { label: 'Organization', to: '/organization', icon: <LayersRoundedIcon />, ready: true },
  { label: 'Frameworks', to: '/frameworks', icon: <QuizRoundedIcon />, ready: true },
  { label: 'Platform admin', to: '/admin/overview', icon: <SettingsRoundedIcon />, ready: true, admin: true },
]

function SidebarContent({ pathname, onNavigate }) {
  const { user } = useAuth()
  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        p: 2.5,
      }}
    >
      <Box>
        <Box
          component={RouterLink}
          to="/"
          onClick={onNavigate}
          sx={{ textDecoration: 'none', display: 'inline-block', mb: 3 }}
        >
          <BrandLogo showTagline />
        </Box>

        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {NAV_ITEMS.filter((item) => !item.admin || user?.roles?.includes('platform_admin')).map((item) => {
            const isActive = item.to && pathname === item.to
            return (
              <ListItem key={item.label} disablePadding>
              <ListItemButton
                component={item.ready ? RouterLink : 'div'}
                to={item.ready ? item.to : undefined}
                disabled={!item.ready}
                onClick={item.ready ? onNavigate : undefined}
                sx={{
                  borderRadius: 3.5,
                  py: 1.1,
                  px: 1.5,
                  bgcolor: isActive ? '#FFF1F1' : 'transparent',
                  color: isActive ? 'primary.main' : 'text.primary',
                  '&.Mui-disabled': { opacity: 0.52 },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 36,
                    color: isActive ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: '0.92rem', fontWeight: isActive ? 700 : 500 }}
                />
                {!item.ready && (
                  <Chip
                    label="Soon"
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.68rem',
                      bgcolor: '#FFF9E6',
                      color: '#7A5800',
                    }}
                  />
                )}
              </ListItemButton>
              </ListItem>
            )
          })}
        </List>
      </Box>

      <Box
        sx={{
          p: 2,
          borderRadius: 4,
          bgcolor: '#FFF9E6',
          border: '1px solid #F6E2A3',
        }}
      >
        <Typography variant="subtitle2" fontWeight={700} color="text.primary">
          Creator workspace
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
          Manage assessments and workspace settings.
        </Typography>
      </Box>
    </Box>
  )
}

export function CreatorShell({ title, subtitle, children }) {
  const { pathname } = useLocation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default' }}>
      <Box
        component="aside"
        sx={{
          width: 276,
          flexShrink: 0,
          display: { xs: 'none', md: 'block' },
          borderRight: '1px solid #F2E5DF',
          bgcolor: 'background.paper',
          position: 'sticky',
          top: 0,
          height: '100vh',
        }}
      >
        <SidebarContent pathname={pathname} />
      </Box>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{ sx: { width: 276, borderRadius: '0 24px 24px 0' } }}
      >
        <SidebarContent pathname={pathname} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Box
          component="header"
          sx={{
            px: { xs: 2, md: 4 },
            py: 2,
            borderBottom: '1px solid #F2E5DF',
            bgcolor: 'background.paper',
            display: 'flex',
            alignItems: { xs: 'stretch', md: 'center' },
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <IconButton
              aria-label="Open workspace navigation"
              onClick={() => setMobileOpen(true)}
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                border: '1px solid #F2E5DF',
                borderRadius: 3,
              }}
            >
              <MenuRoundedIcon />
            </IconButton>
            <Box>
              <Typography variant="h5" fontWeight={800}>
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="body2" color="text.secondary">
                  {subtitle}
                </Typography>
              )}
            </Box>
          </Stack>

          <Stack direction="row" alignItems="center" justifyContent="flex-end" gap={1}>
          <Button onClick={async () => { await logout(); navigate('/login', { replace: true }) }}>Sign out</Button>
          <Button
            component={RouterLink}
            to="/"
            startIcon={<ArrowBackRoundedIcon />}
            variant="outlined"
            sx={{ borderColor: '#F2E5DF', color: 'text.primary' }}
          >
            Landing Page
          </Button>
          </Stack>
        </Box>

        <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 4 } }}>
          {children}
        </Box>
      </Box>
    </Box>
  )
}

export default CreatorShell
