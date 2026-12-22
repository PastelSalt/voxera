import { Link as RouterLink } from 'react-router-dom'
import { Box, Link, Stack, Typography } from '@mui/material'

function Entry({ term, children }) {
  return <Box>
    <Typography component="dt" variant="body2" color="text.secondary">{term}</Typography>
    <Typography component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>{children}</Typography>
  </Box>
}

const people = (n) => n + (n === 1 ? ' person has' : ' people have')

// What someone should know before answering: who is asking, what is kept, and what they can do about it.
export default function AboutYourData({ assessment }) {
  const about = assessment.about || {}
  const released = about.min_group_size ? 'Results appear after answering closes, once at least ' + people(about.min_group_size) + ' answered.' : null
  return <Box component="section" aria-labelledby="about-your-data" sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', p: 2 }}>
    <Typography id="about-your-data" variant="body2" fontWeight={700} component="h2" gutterBottom>About your data</Typography>
    <Stack component="dl" spacing={1.25} sx={{ m: 0 }}>
      {about.controller_name
        ? <Entry term="Who is asking">{about.controller_name}</Entry>
        : <Entry term="Who is asking">Not stated. Ask whoever sent you this before answering.</Entry>}
      {about.controller_contact && <Entry term="Contact">{about.controller_contact}</Entry>}
      <Entry term="What is kept">
        {assessment.participation_mode === 'anonymous_visible_membership'
          ? 'The organiser can see that you took part, but not which answers are yours.'
          : 'No name, account or invitation is stored with your answers.'}
        {' '}What you write or upload can still identify you, especially in a small group.
      </Entry>
      {(released || assessment.e2ee_enabled) && <Entry term="Who sees it">
        The organiser. {released}{assessment.e2ee_enabled && ' Answers are encrypted in your browser.'}
      </Entry>}
      <Entry term="How long">
        {about.retention_days
          ? 'Answers are deleted ' + about.retention_days + (about.retention_days === 1 ? ' day' : ' days') + ' after answering closes.'
          : 'Answers are kept until the organiser deletes them.'}
      </Entry>
      <Entry term="Your rights">
        You can ask the organiser to see, correct or delete data about you. Anonymous answers may be impossible to pick out once sent.
        You may also complain to the <Link href="https://privacy.gov.ph" target="_blank" rel="noreferrer">National Privacy Commission</Link>.
        {' '}<Link component={RouterLink} to="/privacy" target="_blank">Privacy notice</Link>
      </Entry>
    </Stack>
  </Box>
}
