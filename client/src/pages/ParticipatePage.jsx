import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import BrandLogo from '../components/BrandLogo'

export function ParticipatePage() {
  const { slug } = useParams()
  const [code, setCode] = useState(slug || '')
  const [submittedCode, setSubmittedCode] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmittedCode(code.trim())
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        display: 'flex',
        flexDirection: 'column',
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
          <Box component={RouterLink} to="/" sx={{ textDecoration: 'none' }}>
            <BrandLogo />
          </Box>
          <Button
            component={RouterLink}
            to="/"
            startIcon={<ArrowBackRoundedIcon />}
            color="inherit"
          >
            Back Home
          </Button>
        </Stack>

        <Card sx={{ p: { xs: 1, sm: 2 } }}>
          <CardContent>
            <Chip
              icon={<LockOpenRoundedIcon sx={{ fontSize: 16 }} />}
              label="Accountless Participation"
              size="small"
              sx={{ mb: 2, bgcolor: '#FFF9E6', color: '#7A5800' }}
            />
            <Typography variant="h4" mb={1}>
              Join an Assessment
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Enter an assessment link code or slug shared by your instructor or organizer. No
              Voxera account is required to participate.
            </Typography>

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                <TextField
                  label="Assessment Code or Slug"
                  placeholder="e.g. cs401-peer-eval"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  fullWidth
                  required
                />
                <Button type="submit" variant="contained" color="primary" size="large">
                  Continue to Assessment
                </Button>
              </Stack>
            </Box>

            {submittedCode && (
              <Alert severity="info" sx={{ mt: 3, borderRadius: 3.5 }}>
                Scaffold ready for slug <strong>{submittedCode}</strong>. Live participant
                rendering will connect to <code>GET /api/v1/public/assessments/:slug</code> in
                Phase 1.
              </Alert>
            )}
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}

export default ParticipatePage
