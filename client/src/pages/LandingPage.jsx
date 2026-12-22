import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Box, Button, Link, Stack, TextField, Typography } from '@mui/material'
import PublicNavbar from '../components/PublicNavbar'
import PublicFooter from '../components/PublicFooter'
import { Perforation } from '../components/MinimalParticipantShell'
import { usePageTitle } from '../hooks/usePageTitle'

const PROMISES = [
  ['No account to answer', 'People open a link or type a code. They are told who is asking, what is kept and for how long before they begin.'],
  ['Results wait until it closes', 'While answering is open, totals stay hidden, so a number that changes cannot point to the person who just sent theirs.'],
  ['Small groups stay hidden', 'Results appear only once enough people have answered. Written answers can be held to a higher number.'],
]

const MODES = [
  ['Fully anonymous', 'Answers, and how many came in. No name, account or invitation is stored with them.'],
  ['Anonymous, visible membership', 'Who has answered and who has not, but not which answers belong to whom.'],
  ['Identified (not available yet)', 'Each answer with the name of the person who gave it, said plainly before they start.'],
]

const column = { maxWidth: 1100, mx: 'auto', px: { xs: 2.5, md: 4 } }

// A picture of what a participant sees. Nothing in it can be pressed.
function Example() {
  return <Box role="img" aria-label="Example of a question as a participant sees it" sx={{ width: '100%', maxWidth: 380, mx: 'auto', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
    <Box sx={{ bgcolor: 'brand.ground', px: 3, pt: 2, pb: 2.5 }}>
      <Typography fontWeight={700}>Student Affairs Office is asking</Typography>
      <Typography variant="body2">Fully anonymous.</Typography>
    </Box>
    <Perforation />
    <Box sx={{ px: 3, pt: 2.5, pb: 3 }}>
      <Typography variant="body2" color="text.secondary">Question 2 of 5</Typography>
      <Typography variant="h6" component="p" mb={1.5}>Was the venue clean and quiet?</Typography>
      {['1, Not at all', '2', '3', '4', '5, Completely'].map((text) => <Box key={text} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1, mt: 1, border: '2px solid', borderRadius: 1, fontWeight: 600,
        borderColor: text === '4' ? 'primary.main' : 'brand.control', bgcolor: text === '4' ? 'brand.actionSoft' : 'transparent' }}>
        <Box sx={{ width: 16, height: 16, borderRadius: '50%', border: text === '4' ? '5px solid' : '2px solid', borderColor: text === '4' ? 'primary.main' : 'brand.control' }} />{text}
      </Box>)}
    </Box>
  </Box>
}

export function LandingPage() {
  usePageTitle()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const join = (event) => {
    event.preventDefault()
    const raw = code.trim()
    let candidate = raw
    try { if (/^https?:\/\//i.test(raw)) candidate = new URL(raw).pathname.split('/').filter(Boolean).at(-1) || '' } catch { candidate = '' }
    const slug = candidate.replace(/^\/a\//, '').trim()
    if (!/^[a-zA-Z0-9_-]+$/.test(slug)) { setError('Enter a valid assessment code or link.'); return }
    navigate(`/a/${encodeURIComponent(slug)}`)
  }
  return <Box sx={{ minHeight: '100vh', bgcolor: 'background.paper' }}>
    <PublicNavbar />
    <Box component="main">
      <Box sx={{ bgcolor: 'background.default', py: { xs: 4, md: 8 } }}>
        <Box sx={{ ...column, display: 'grid', gap: 6, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 380px' }, alignItems: 'center' }}>
          <Box>
            <Typography variant="h1" sx={{ fontSize: { xs: '2.1rem', sm: '2.8rem', md: '3.2rem' }, mb: 2 }}>Ask your group, without putting names on the answers</Typography>
            <Typography sx={{ fontSize: '1.15rem', maxWidth: 560, mb: 3 }}>Write the questions, share a link or a code, and read the results after it closes.</Typography>
            <Stack component="form" onSubmit={join} direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'flex-start' }} sx={{ maxWidth: 680, mb: 3 }}>
              <TextField label="Have a code? Paste it or the link" value={code} onChange={(e) => { setCode(e.target.value); setError('') }} error={Boolean(error)} helperText={error}
                sx={{ flex: 1, width: '100%', '& .MuiInputBase-root': { bgcolor: 'background.paper' } }} />
              <Button type="submit" variant="contained" size="large" sx={{ mt: { sm: '24px' }, width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}>Join assessment</Button>
              <Button component={RouterLink} to="/demo" variant="outlined" size="large" sx={{ mt: { sm: '24px' }, width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}>Try the demo</Button>
            </Stack>
            <Typography variant="body2">Asking the questions? <Link component={RouterLink} to="/register">Create a creator account</Link></Typography>
          </Box>
          <Example />
        </Box>
      </Box>

      <Box sx={{ ...column, py: { xs: 5, md: 7 }, display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {PROMISES.map(([title, text]) => <Box key={title} sx={{ borderTop: '3px solid', borderColor: 'text.primary', pt: 2 }}>
          <Typography variant="h6" component="h2" mb={1}>{title}</Typography>
          <Typography>{text}</Typography>
        </Box>)}
      </Box>

      <Box sx={{ ...column, pb: { xs: 5, md: 8 } }}>
        <Typography variant="h4" component="h2" mb={2}>What the organiser can see</Typography>
        <Box component="dl" sx={{ m: 0, borderTop: '1px solid', borderColor: 'divider' }}>
          {MODES.map(([name, sees]) => <Box key={name} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '320px 1fr' }, gap: { xs: 0.5, md: 3 }, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography component="dt" fontWeight={700}>{name}</Typography>
            <Typography component="dd" sx={{ m: 0 }}>{sees}</Typography>
          </Box>)}
        </Box>
        <Typography mt={2} sx={{ maxWidth: 720 }}>
          No mode can promise that nobody will ever be recognised. Small groups, what people write and network records can still point to someone. <Link component={RouterLink} to="/privacy-architecture">Read what is and is not protected</Link>
        </Typography>
      </Box>
    </Box>
    <PublicFooter />
  </Box>
}

export default LandingPage
