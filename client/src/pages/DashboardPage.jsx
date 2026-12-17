import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid2 as Grid,
  Stack,
  Typography,
} from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import { fetchApiHealth } from '../services/api'

const METRICS = [
  { label: 'Active Assessments', value: '0', hint: 'Ready for Phase 1 builder' },
  { label: 'Published Templates', value: '0', hint: 'Immutable versioning planned' },
  { label: 'Accepted Responses', value: '0', hint: 'Privacy separation enforced' },
]

export function DashboardPage() {
  const [healthState, setHealthState] = useState({
    status: 'loading',
    data: null,
    error: null,
  })

  const checkHealth = async (signal) => {
    setHealthState({ status: 'loading', data: null, error: null })
    try {
      const data = await fetchApiHealth(signal)
      setHealthState({ status: 'ok', data, error: null })
    } catch (err) {
      if (err.name === 'AbortError') return
      setHealthState({ status: 'error', data: null, error: err.message })
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    checkHealth(controller.signal)
    return () => controller.abort()
  }, [])

  return (
    <CreatorShell
      title="Creator Dashboard"
      subtitle="Overview of your Voxera workspace and backend API connectivity"
    >
      <Stack spacing={3}>
        <Box
          sx={{
            p: { xs: 3, md: 4 },
            borderRadius: 6,
            bgcolor: '#FFF1F1',
            border: '1px solid #FAD1D1',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'flex-start', md: 'center' },
            justifyContent: 'space-between',
            gap: 2.5,
          }}
        >
          <Box>
            <Chip
              label="Phase 0 Scaffold"
              size="small"
              sx={{ mb: 1.25, bgcolor: '#FFF9E6', color: '#7A5800' }}
            />
            <Typography variant="h4" mb={0.75}>
              Welcome to Voxera
            </Typography>
            <Typography variant="body2" color="text.secondary" maxWidth={580}>
              Your React + Material UI frontend and Laravel modular-monolith backend are wired and
              ready. Next milestones are defined in <code>docs/plan/frontend/PLAN-F-00.md</code> and{' '}
              <code>docs/plan/backend/PLAN-B-00.md</code>.
            </Typography>
          </Box>
          <Button component={RouterLink} to="/participate" variant="contained" color="primary">
            Test Participant Entry
          </Button>
        </Box>

        <Grid container spacing={2.5}>
          {METRICS.map((metric) => (
            <Grid key={metric.label} size={{ xs: 12, sm: 4 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={600}>
                    {metric.label}
                  </Typography>
                  <Typography variant="h3" sx={{ my: 1, color: 'primary.main' }}>
                    {metric.value}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {metric.hint}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={2}
            >
              <Box>
                <Typography variant="h6" mb={0.5}>
                  Laravel API Connectivity
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Checks <code>GET /api/v1/health</code> against the local or deployed Laravel API.
                </Typography>
              </Box>
              <Button
                variant="outlined"
                startIcon={<RefreshRoundedIcon />}
                onClick={() => checkHealth()}
                sx={{ borderColor: '#F2E5DF', color: 'text.primary' }}
              >
                Re-check API
              </Button>
            </Stack>

            <Box
              sx={{
                mt: 2.5,
                p: 2.25,
                borderRadius: 4,
                bgcolor:
                  healthState.status === 'ok'
                    ? '#FFF9E6'
                    : healthState.status === 'error'
                      ? '#FFF1F1'
                      : '#FFFDF9',
                border: '1px solid',
                borderColor:
                  healthState.status === 'ok'
                    ? '#F6E2A3'
                    : healthState.status === 'error'
                      ? '#FAD1D1'
                      : '#F2E5DF',
              }}
            >
              {healthState.status === 'loading' && (
                <Typography variant="body2" color="text.secondary">
                  Checking Laravel health endpoint...
                </Typography>
              )}

              {healthState.status === 'ok' && healthState.data && (
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                  <CheckCircleRoundedIcon sx={{ color: 'secondary.dark' }} />
                  <Typography variant="body2" fontWeight={700}>
                    Connected to {healthState.data.service} v{healthState.data.version}
                  </Typography>
                  <Chip
                    label={`DB driver: ${healthState.data.database}`}
                    size="small"
                    sx={{ bgcolor: '#FFFFFF', border: '1px solid #F2E5DF' }}
                  />
                </Stack>
              )}

              {healthState.status === 'error' && (
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <ErrorOutlineRoundedIcon sx={{ color: 'primary.main', mt: '2px' }} />
                  <Box>
                    <Typography variant="body2" fontWeight={700} color="primary.dark">
                      Backend not reachable ({healthState.error})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Start the Laravel API server on port 8000 (see <code>GUIDE.md</code>) to
                      verify live API health.
                    </Typography>
                  </Box>
                </Stack>
              )}
            </Box>
          </CardContent>
        </Card>
      </Stack>
    </CreatorShell>
  )
}

export default DashboardPage
