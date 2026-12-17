import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import MenuIcon from '@mui/icons-material/Menu'
import CloseIcon from '@mui/icons-material/Close'
import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  Stack,
  Toolbar,
} from '@mui/material'
import BrandLogo from './BrandLogo'

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Privacy', href: '#privacy' },
  { label: 'How It Works', href: '#how-it-works' },
]

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          backdropFilter: 'blur(12px)',
          backgroundColor: 'rgba(255, 253, 249, 0.88)',
          borderBottom: '1px solid #F2E5DF',
          borderRadius: 0,
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: 74, justifyContent: 'space-between', gap: 2 }}>
            <Box
              component={RouterLink}
              to="/"
              sx={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              <BrandLogo />
            </Box>

            <Stack
              direction="row"
              spacing={3}
              sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}
            >
              {NAV_LINKS.map((item) => (
                <Button
                  key={item.href}
                  component="a"
                  href={item.href}
                  color="inherit"
                  sx={{
                    color: 'text.secondary',
                    px: 1.5,
                    '&:hover': { color: 'primary.main', backgroundColor: '#FFF1F1' },
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Stack>

            <Stack
              direction="row"
              spacing={1.25}
              sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}
            >
              <Button
                component={RouterLink}
                to="/participate"
                variant="outlined"
                color="primary"
                sx={{ borderColor: '#F2E5DF', color: 'text.primary' }}
              >
                Participate
              </Button>
              <Button component={RouterLink} to="/login" color="inherit">
                Sign In
              </Button>
              <Button component={RouterLink} to="/dashboard" variant="contained" color="primary">
                Get Started
              </Button>
            </Stack>

            <IconButton
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                border: '1px solid #F2E5DF',
                borderRadius: 3,
              }}
            >
              <MenuIcon />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{
          sx: {
            width: 290,
            p: 3,
            borderRadius: '24px 0 0 24px',
            bgcolor: 'background.default',
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
          <BrandLogo size={34} />
          <IconButton aria-label="Close navigation menu" onClick={() => setMobileOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Stack>

        <Stack spacing={1} mb={3}>
          {NAV_LINKS.map((item) => (
            <Button
              key={item.href}
              component="a"
              href={item.href}
              onClick={() => setMobileOpen(false)}
              sx={{ justifyContent: 'flex-start', color: 'text.primary' }}
            >
              {item.label}
            </Button>
          ))}
        </Stack>

        <Stack spacing={1.5}>
          <Button
            component={RouterLink}
            to="/participate"
            variant="outlined"
            color="primary"
            fullWidth
            onClick={() => setMobileOpen(false)}
          >
            Join an Assessment
          </Button>
          <Button
            component={RouterLink}
            to="/login"
            variant="outlined"
            fullWidth
            sx={{ borderColor: '#F2E5DF', color: 'text.primary' }}
            onClick={() => setMobileOpen(false)}
          >
            Sign In
          </Button>
          <Button
            component={RouterLink}
            to="/dashboard"
            variant="contained"
            color="primary"
            fullWidth
            onClick={() => setMobileOpen(false)}
          >
            Open Workspace
          </Button>
        </Stack>
      </Drawer>
    </>
  )
}

export default PublicNavbar
