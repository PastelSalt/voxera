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
import { assessmentService } from '../services/assessmentService'
import CapacityMeter from '../components/CapacityMeter'

const METRICS = [
  { label: 'Active Assessments', value: '0', hint: 'Ready for Phase 1 builder' },
  { label: 'Published Templates', value: '0', hint: 'Immutable versioning planned' },
  { label: 'Accepted Responses', value: '0', hint: 'Privacy separation enforced' },
]

export function DashboardPage() {
  const assessments = assessmentService.list({}).slice(0, 5)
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
              label="Creator Workspace"
              size="small"
              sx={{ mb: 1.25, bgcolor: '#FFF9E6', color: '#7A5800' }}
            />
            <Typography variant="h4" mb={0.75}>
              Welcome to Voxera
            </Typography>
            <Typography variant="body2" color="text.secondary" maxWidth={580}>
              Create and manage assessments, review participation capacity, and share access links.
            </Typography>
          </Box>
          <Button component={RouterLink} to="/assessments" variant="contained" color="primary">
            My Assessments
          </Button>
        </Box>

        <Grid container spacing={2.5}>
          {[{ label: 'Active Assessments', value: String(assessments.filter((a) => a.status === 'published').length), hint: 'Currently published' }, { label: 'Published Templates', value: '0', hint: 'Template library' }, { label: 'Accepted Responses', value: String(assessments.reduce((sum, a) => sum + a.accepted_responses, 0)), hint: 'Across local demo records' }, { label: 'Closing Soon', value: String(assessments.filter((a) => a.closes_at && new Date(a.closes_at) - Date.now() < 7 * 86400000).length), hint: 'Within 7 days' }].map((metric) => (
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

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 7 }}><Card><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}><Typography variant="h6">Active & closing soon</Typography><Button component={RouterLink} to="/assessments">View all</Button></Stack>{assessments.filter((a) => a.status === 'published').length ? assessments.filter((a) => a.status === 'published').map((assessment) => <Box key={assessment.id} mb={2}><Typography fontWeight={700} mb={1}>{assessment.title}</Typography><CapacityMeter label="Responses" current={assessment.accepted_responses} maximum={assessment.response_capacity} /></Box>) : <Typography color="text.secondary">No active assessments yet. Create your first assessment to get started.</Typography>}</CardContent></Card></Grid>
          <Grid size={{ xs: 12, md: 5 }}><Card><CardContent><Typography variant="h6" mb={1}>Quick actions</Typography><Stack><Button component={RouterLink} to="/assessments/new" sx={{ justifyContent: 'flex-start' }}>Create Assessment</Button><Button component={RouterLink} to="/assessments" sx={{ justifyContent: 'flex-start' }}>Browse Assessments</Button><Button component={RouterLink} to="/help" sx={{ justifyContent: 'flex-start' }}>Help & quick start</Button></Stack></CardContent></Card></Grid>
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
