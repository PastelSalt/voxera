import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import BrandLogo from '../components/BrandLogo'

export function RegisterPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    navigate('/dashboard')
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 5 }}>
      <Container maxWidth="xs">
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
          <Box component={RouterLink} to="/" sx={{ textDecoration: 'none' }}>
            <BrandLogo />
          </Box>
          <Button
            component={RouterLink}
            to="/"
            startIcon={<ArrowBackRoundedIcon />}
            color="inherit"
            size="small"
          >
            Home
          </Button>
        </Stack>

        <Card sx={{ p: 1.5 }}>
          <CardContent>
            <Typography variant="h4" mb={0.75}>
              Create Creator Account
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Set up your Voxera workspace for questionnaires and evaluations.
            </Typography>

            <Alert
              severity="warning"
              sx={{
                mb: 2.5,
                borderRadius: 3.5,
                bgcolor: '#FFF9E6',
                border: '1px solid #F6E2A3',
                color: 'text.primary',
              }}
            >
              UI scaffold only — registration connects to <code>POST /api/v1/auth/register</code>{' '}
              in Phase 1.
            </Alert>

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                <TextField
                  label="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  fullWidth
                  required
                />
                <TextField
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  fullWidth
                  required
                />
                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  fullWidth
                  required
                />
                <Button type="submit" variant="contained" color="primary" size="large" fullWidth>
                  Create Workspace
                </Button>
              </Stack>
            </Box>

            <Typography variant="body2" color="text.secondary" textAlign="center" mt={3}>
              Already registered?{' '}
              <Box
                component={RouterLink}
                to="/login"
                sx={{ color: 'primary.main', fontWeight: 700, textDecoration: 'none' }}
              >
                Sign in
              </Box>
            </Typography>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}

export default RegisterPage
