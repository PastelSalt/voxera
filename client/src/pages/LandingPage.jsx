import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded'
import PersonOffRoundedIcon from '@mui/icons-material/PersonOffRounded'
import ViewQuiltRoundedIcon from '@mui/icons-material/ViewQuiltRounded'
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded'
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded'
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid2 as Grid,
  Stack,
  TextField,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tabs,
  Tab,
  Typography,
} from '@mui/material'
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded'
import PublicNavbar from '../components/PublicNavbar'
import PublicFooter from '../components/PublicFooter'

const FEATURES = [
  {
    icon: <PersonOffRoundedIcon />,
    tone: 'red',
    title: 'Accountless Participation',
    description:
      'Respondents open a link or scan a QR code and submit answers without registering an account.',
  },
  {
    icon: <ShieldRoundedIcon />,
    tone: 'yellow',
    title: 'Architectural Anonymity',
    description:
      'Membership tracking and response storage are designed without direct identity-response foreign keys.',
  },
  {
    icon: <ViewQuiltRoundedIcon />,
    tone: 'red',
    title: 'Modular Builder & Templates',
    description:
      'Build multi-section questionnaires, configure weighted scales, and pin immutable template versions.',
  },
  {
    icon: <VerifiedUserRoundedIcon />,
    tone: 'yellow',
    title: 'Capacity & Duplicate Integrity',
    description:
      'Enforce participant limits, response caps, and idempotent one-time credential redemption atomically.',
  },
  {
    icon: <QrCode2RoundedIcon />,
    tone: 'red',
    title: 'Live & Event Mode',
    description:
      'Run synchronous classroom polls or multi-session conference feedback with per-session QR access.',
  },
  {
    icon: <InsightsRoundedIcon />,
    tone: 'yellow',
    title: 'Privacy-Conscious Analytics',
    description:
      'Deliver aggregate distributions and exports while protecting small participant groups from disclosure.',
  },
]

const PRIVACY_MODES = [
  {
    name: 'Identified Participation',
    badge: 'Attributed',
    featured: false,
    summary:
      'Participant identity is explicitly associated with the submission for formal evaluations and graded reviews.',
    points: [
      'Clear disclosure before starting',
      'Direct attribution to participant record',
      'Audit-ready completion tracking',
    ],
  },
  {
    name: 'Anonymous + Visible Membership',
    badge: 'Signature Mode',
    featured: true,
    summary:
      'Creators see who has submitted (e.g., Student A: Submitted, Student B: Pending) without linking any response.',
    points: [
      'Separate membership and response tables',
      'Unlinkable participation credential flow',
      'Small-group statistical safeguards',
    ],
  },
  {
    name: 'Fully Anonymous',
    badge: 'Open or Credentialed',
    featured: false,
    summary:
      'No participant identity is collected. Share via public link, QR code, or anonymous one-time tokens.',
    points: [
      'Zero account friction for respondents',
      'Time and response capacity controls',
      'Optional isolated submission receipt',
    ],
  },
]

const STEPS = [
  {
    step: '01',
    title: 'Design & Pick Privacy Mode',
    description:
      'Author questions, select Identified, Visible-Membership Anonymous, or Fully Anonymous rules, and set response caps.',
  },
  {
    step: '02',
    title: 'Share Link or Session QR',
    description:
      'Publish an assessment link or event session QR code so eligible participants can respond immediately on mobile or desktop.',
  },
  {
    step: '03',
    title: 'Collect & Review Safely',
    description:
      'Enforce eligibility and duplicate protection on the server while keeping anonymous responses separated from participant identities.',
  },
]

export function LandingPage() {
  const navigate = useNavigate()
  const [joinCode, setJoinCode] = useState('')
  const [useCase, setUseCase] = useState(0)
  const [joinError, setJoinError] = useState('')
  const useCases = [
    ['Professor & Peer Reviews', 'Collect structured peer feedback while keeping completion tracking separate from anonymous answers.'],
    ['Organizations & Audits', 'Coordinate internal assessments with clear participation rules and aggregate reporting.'],
    ['Live Classrooms & Events', 'Share a session QR code for quick mobile participation during a class or event.'],
    ['Research Surveys', 'Gather survey responses with explicit consent, retention, and privacy expectations.'],
  ]
  const joinAssessment = (event) => {
    event.preventDefault()
    const raw = joinCode.trim()
    let candidate = raw
    try { if (/^https?:\/\//i.test(raw)) candidate = new URL(raw).pathname.split('/').filter(Boolean).at(-1) || '' } catch { candidate = '' }
    const slug = candidate.replace(/^\/a\//, '').trim()
    if (!/^[a-zA-Z0-9_-]+$/.test(slug)) { setJoinError('Enter a valid assessment code or link.'); return }
    navigate(`/a/${encodeURIComponent(slug)}`)
  }
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <PublicNavbar />

      {/* Hero Section */}
      <Box
        sx={{
          pt: { xs: 6, md: 10 },
          pb: { xs: 7, md: 10 },
          background:
            'radial-gradient(circle at 85% 15%, rgba(245, 183, 0, 0.16), transparent 42%), radial-gradient(circle at 12% 20%, rgba(211, 47, 47, 0.10), transparent 38%)',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={{ xs: 4, md: 6 }} alignItems="center">
            <Grid size={{ xs: 12, md: 7 }}>
              <Chip
                icon={<LockRoundedIcon sx={{ fontSize: 16 }} />}
                label="Privacy-First Assessment Infrastructure"
                sx={{
                  mb: 2.5,
                  bgcolor: '#FFF1F1',
                  color: 'primary.dark',
                  border: '1px solid #FAD1D1',
                  px: 0.75,
                }}
              />
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.35rem', sm: '3.1rem', md: '3.6rem' },
                  color: 'text.primary',
                  mb: 2.5,
                }}
              >
                Every voice matters.{' '}
                <Box component="span" sx={{ color: 'primary.main' }}>
                  Verify eligibility without exposing identity.
                </Box>
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  fontSize: { xs: '1.05rem', md: '1.15rem' },
                  color: 'text.secondary',
                  lineHeight: 1.7,
                  maxWidth: 600,
                  mb: 4,
                }}
              >
                Voxera is a modular assessment and surveying platform built so participants can
                respond without creating accounts—while keeping anonymous answers architecturally
                separated from participation status.
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.75}>
                <Button
                  component={RouterLink}
                  to="/dashboard"
                  variant="contained"
                  color="primary"
                  size="large"
                  endIcon={<ArrowForwardRoundedIcon />}
                >
                  Open Creator Workspace
                </Button>
                <Button
                  component={RouterLink}
                  to="/participate"
                  variant="contained"
                  color="secondary"
                  size="large"
                >
                  Join an Assessment
                </Button>
              </Stack>

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2.5}
                mt={4}
                sx={{ color: 'text.secondary' }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <CheckCircleRoundedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                  <Typography variant="body2" fontWeight={600}>
                    No participant sign-up required
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <CheckCircleRoundedIcon sx={{ fontSize: 18, color: 'secondary.dark' }} />
                  <Typography variant="body2" fontWeight={600}>
                    Built with React, MUI, Laravel & Neon
                  </Typography>
                </Stack>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Card
                sx={{
                  p: { xs: 1, sm: 1.5 },
                  bgcolor: '#FFFFFF',
                  boxShadow: '0 24px 60px rgba(31, 26, 23, 0.08)',
                }}
              >
                <CardContent>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={2.5}
                  >
                    <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
                      PEER EVALUATION PREVIEW
                    </Typography>
                    <Chip
                      label="Anonymous Mode"
                      size="small"
                      sx={{ bgcolor: '#FFF9E6', color: '#7A5800' }}
                    />
                  </Stack>

                  <Typography variant="h6" mb={0.75}>
                    CS 401 — Group Peer Review
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={2.5}>
                    Visible membership confirms who submitted while keeping individual ratings
                    unlinkable.
                  </Typography>

                  <Stack spacing={1.25}>
                    {[
                      { name: 'Participant A', status: 'Submitted', done: true },
                      { name: 'Participant B', status: 'Submitted', done: true },
                      { name: 'Participant C', status: 'Pending', done: false },
                    ].map((row) => (
                      <Box
                        key={row.name}
                        sx={{
                          px: 2,
                          py: 1.4,
                          borderRadius: 3.5,
                          bgcolor: row.done ? '#FFF9E6' : '#FFFDF9',
                          border: '1px solid',
                          borderColor: row.done ? '#F6E2A3' : '#F2E5DF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Typography variant="body2" fontWeight={600}>
                          {row.name}
                        </Typography>
                        <Chip
                          label={row.status}
                          size="small"
                          sx={{
                            bgcolor: row.done ? '#D32F2F' : '#F4ECE8',
                            color: row.done ? '#FFFFFF' : '#5E534F',
                          }}
                        />
                      </Box>
                    ))}
                  </Stack>

                  <Box
                    sx={{
                      mt: 2.5,
                      p: 1.75,
                      borderRadius: 3.5,
                      bgcolor: '#FFF1F1',
                      border: '1px solid #FAD1D1',
                    }}
                  >
                    <Typography variant="caption" fontWeight={700} color="primary.dark">
                      ARCHITECTURAL GUARANTEE
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mt={0.25}>
                      Zero direct foreign key between membership status and stored responses.
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Box sx={{ py: 3, bgcolor: '#FFF9E6' }}><Container maxWidth="lg"><Stack component="form" direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }} onSubmit={joinAssessment}><Typography fontWeight={700} sx={{ flexShrink: 0 }}>Have an assessment code?</Typography><TextField size="small" label="Paste a link or enter a code" value={joinCode} onChange={(event) => { setJoinCode(event.target.value); setJoinError('') }} error={Boolean(joinError)} helperText={joinError} sx={{ flex: 1, minWidth: 0 }} /><Button type="submit" variant="contained" color="secondary" sx={{ color: '#1F1A17' }}>Join assessment</Button></Stack></Container></Box>

      {/* Features Section */}
      <Box id="features" sx={{ py: { xs: 7, md: 10 }, bgcolor: '#FFFFFF' }}>
        <Container maxWidth="lg">
          <Box sx={{ maxWidth: 660, mb: 5 }}>
            <Chip
              label="Platform Capabilities"
              size="small"
              sx={{ mb: 1.5, bgcolor: '#FFF9E6', color: '#7A5800' }}
            />
            <Typography variant="h2" sx={{ fontSize: { xs: '1.85rem', md: '2.4rem' }, mb: 1.5 }}>
              Designed around participation, trust, and privacy.
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Everything needed for instructor evaluations, institutional feedback, research
              questionnaires, and live event sessions.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {FEATURES.map((feature) => {
              const isRed = feature.tone === 'red'
              return (
                <Grid key={feature.title} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Card
                    sx={{
                      height: '100%',
                      transition: 'transform 160ms ease, box-shadow 160ms ease',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        boxShadow: '0 14px 32px rgba(31, 26, 23, 0.06)',
                      },
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: '16px',
                          display: 'grid',
                          placeItems: 'center',
                          mb: 2.25,
                          bgcolor: isRed ? '#FFF1F1' : '#FFF9E6',
                          color: isRed ? 'primary.main' : 'secondary.dark',
                        }}
                      >
                        {feature.icon}
                      </Box>
                      <Typography variant="h6" mb={1}>
                        {feature.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" lineHeight={1.65}>
                        {feature.description}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              )
            })}
          </Grid>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#FFFFFF' }}><Container maxWidth="md"><Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.3rem' }, mb: 2 }}>Built for different kinds of feedback</Typography><Tabs value={useCase} onChange={(_, value) => setUseCase(value)} variant="scrollable" scrollButtons="auto" aria-label="Voxera use cases">{useCases.map(([label]) => <Tab key={label} label={label} />)}</Tabs><Card variant="outlined" sx={{ mt: 2, bgcolor: '#FFFDF9' }}><CardContent><Typography variant="h5" mb={1}>{useCases[useCase][0]}</Typography><Typography color="text.secondary">{useCases[useCase][1]}</Typography></CardContent></Card></Container></Box>

      {/* Privacy Modes Section */}
      <Box id="privacy" sx={{ py: { xs: 7, md: 10 }, bgcolor: 'background.default' }}>
        <Container maxWidth="lg">
          <Box sx={{ maxWidth: 680, mb: 5 }}>
            <Chip
              label="Participation Modes"
              size="small"
              sx={{ mb: 1.5, bgcolor: '#FFF1F1', color: 'primary.dark' }}
            />
            <Typography variant="h2" sx={{ fontSize: { xs: '1.85rem', md: '2.4rem' }, mb: 1.5 }}>
              Three clear privacy levels—never ambiguous.
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Participants always see what is attributed and what is protected before submitting.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {PRIVACY_MODES.map((mode) => (
              <Grid key={mode.name} size={{ xs: 12, md: 4 }}>
                <Card
                  sx={{
                    height: '100%',
                    borderColor: mode.featured ? 'primary.main' : '#F2E5DF',
                    borderWidth: mode.featured ? 2 : 1,
                    bgcolor: mode.featured ? '#FFFFFF' : 'background.paper',
                    boxShadow: mode.featured
                      ? '0 20px 44px rgba(211, 47, 47, 0.08)'
                      : 'none',
                  }}
                >
                  <CardContent sx={{ p: 3.25 }}>
                    <Chip
                      label={mode.badge}
                      size="small"
                      sx={{
                        mb: 2,
                        bgcolor: mode.featured ? 'secondary.main' : '#FFF1F1',
                        color: mode.featured ? 'secondary.contrastText' : 'primary.dark',
                      }}
                    />
                    <Typography variant="h5" mb={1.25}>
                      {mode.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" lineHeight={1.65} mb={2.5}>
                      {mode.summary}
                    </Typography>
                    <Stack spacing={1.1}>
                      {mode.points.map((pt) => (
                        <Stack key={pt} direction="row" spacing={1} alignItems="flex-start">
                          <CheckCircleRoundedIcon
                            sx={{ fontSize: 18, color: 'primary.main', mt: '2px', flexShrink: 0 }}
                          />
                          <Typography variant="body2" color="text.primary">
                            {pt}
                          </Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Alert
            icon={<InfoOutlinedIcon />}
            severity="warning"
            sx={{
              mt: 4,
              borderRadius: 4,
              bgcolor: '#FFF9E6',
              color: 'text.primary',
              border: '1px solid #F6E2A3',
              '& .MuiAlert-icon': { color: 'secondary.dark' },
            }}
          >
            <strong>Honest privacy posture:</strong> Voxera separates participant identity from
            anonymous response storage at the data architecture level, and clearly warns users when
            free-text responses or small group sizes could reveal context.
          </Alert>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: 'background.default' }}><Container maxWidth="md"><Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.3rem' }, mb: 3 }}>Frequently asked questions</Typography>{[
        ['Is an anonymous response impossible to identify?', 'No. Separation controls reduce direct linkage, but network metadata, small groups, compromised devices, or identifiable free-text details can still reveal identity.'],
        ['Can organizers see who has submitted?', 'In visible-membership anonymous mode, organizers may see completion status without a response link.'],
        ['How do participants join?', 'Use the shared link, scan a QR code, or enter a short code above. An account is not required for many assessments.'],
      ].map(([question, answer]) => <Accordion key={question} variant="outlined" sx={{ mb: 1 }}><AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}><Typography fontWeight={700}>{question}</Typography></AccordionSummary><AccordionDetails><Typography color="text.secondary">{answer}</Typography></AccordionDetails></Accordion>)}</Container></Box>

      {/* How It Works Section */}
      <Box id="how-it-works" sx={{ py: { xs: 7, md: 10 }, bgcolor: '#FFFFFF' }}>
        <Container maxWidth="lg">
          <Box sx={{ maxWidth: 620, mb: 5 }}>
            <Chip
              label="Workflow"
              size="small"
              sx={{ mb: 1.5, bgcolor: '#FFF9E6', color: '#7A5800' }}
            />
            <Typography variant="h2" sx={{ fontSize: { xs: '1.85rem', md: '2.4rem' }, mb: 1.5 }}>
              From creation to verified insight in three steps.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {STEPS.map((item) => (
              <Grid key={item.step} size={{ xs: 12, md: 4 }}>
                <Card sx={{ height: '100%', bgcolor: '#FFFDF9' }}>
                  <CardContent sx={{ p: 3.25 }}>
                    <Box
                      sx={{
                        display: 'inline-flex',
                        px: 1.75,
                        py: 0.6,
                        borderRadius: 999,
                        bgcolor: 'primary.main',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        mb: 2,
                      }}
                    >
                      Step {item.step}
                    </Box>
                    <Typography variant="h6" mb={1}>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" lineHeight={1.65}>
                      {item.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Bottom CTA Banner */}
      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: 'background.default' }}>
        <Container maxWidth="lg">
          <Box
            sx={{
              p: { xs: 4, md: 6 },
              borderRadius: 6,
              background: 'linear-gradient(135deg, #D32F2F 0%, #A31F1F 100%)',
              color: '#FFFFFF',
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: { xs: 'flex-start', md: 'center' },
              justifyContent: 'space-between',
              gap: 3,
              boxShadow: '0 22px 50px rgba(211, 47, 47, 0.22)',
            }}
          >
            <Box sx={{ maxWidth: 620 }}>
              <Typography variant="h3" sx={{ fontSize: { xs: '1.65rem', md: '2.1rem' }, mb: 1 }}>
                Ready to build privacy-first assessments?
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.88)' }}>
                Explore the Creator Workspace scaffold or test the participant entry flow while the
                API modules are developed.
              </Typography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flexShrink: 0 }}>
              <Button
                component={RouterLink}
                to="/dashboard"
                variant="contained"
                color="secondary"
                size="large"
              >
                Open Workspace
              </Button>
              <Button
                component={RouterLink}
                to="/register"
                variant="outlined"
                size="large"
                sx={{
                  borderColor: 'rgba(255,255,255,0.55)',
                  color: '#FFFFFF',
                  '&:hover': {
                    borderColor: '#FFFFFF',
                    bgcolor: 'rgba(255,255,255,0.12)',
                  },
                }}
              >
                Creator Sign Up
              </Button>
            </Stack>
          </Box>
        </Container>
      </Box>

      <PublicFooter />
    </Box>
  )
}

export default LandingPage
