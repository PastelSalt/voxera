import { useMemo, useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, TextField, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import PublicContentPage from '../components/PublicContentPage'

const topics = [
  { group: 'For participants', q: 'How do I join an assessment?', a: 'Open the invitation link or scan its QR code. If you have a short code, enter it on the landing page. Follow the assessment instructions before submitting.' },
  { group: 'For participants', q: 'Do I need an account?', a: 'Many assessments allow accountless participation. The assessment owner may require an invitation or eligibility check.' },
  { group: 'For participants', q: 'What does visible membership mean?', a: 'The organizer may see whether you are eligible or have submitted. In anonymous mode this does not provide a link to your response.' },
  { group: 'For participants', q: 'Can I receive an email receipt?', a: 'Some assessments may offer an optional receipt. A receipt email is handled separately from anonymous response content.' },
  { group: 'For creators', q: 'Which privacy mode should I choose?', a: 'Choose identified mode only when attribution is necessary and disclosed. Visible-membership anonymous mode tracks completion separately. Fully anonymous mode does not track named membership.' },
  { group: 'For creators', q: 'How do capacity limits work?', a: 'Response and participant limits control different things. Set them before sharing and monitor remaining capacity in your workspace.' },
  { group: 'For creators', q: 'How should I handle encryption keys?', a: 'Keep a secure backup when encryption is enabled. If a required key is lost, encrypted responses may not be recoverable.' },
]
export default function HelpPage() { const [query, setQuery] = useState(''); const filtered = useMemo(() => topics.filter((topic) => `${topic.group} ${topic.q} ${topic.a}`.toLowerCase().includes(query.trim().toLowerCase())), [query]); return <PublicContentPage eyebrow="Help center" title="Quick answers for participants and creators"><TextField fullWidth label="Search help topics" value={query} onChange={(event) => setQuery(event.target.value)} /><Box mt={3}>{filtered.length ? filtered.map((topic) => <Accordion key={topic.q} variant="outlined" sx={{ mb: 1 }}><AccordionSummary expandIcon={<ExpandMoreIcon />}><Box><Typography variant="overline" color="primary">{topic.group}</Typography><Typography fontWeight={700}>{topic.q}</Typography></Box></AccordionSummary><AccordionDetails><Typography color="text.secondary">{topic.a}</Typography></AccordionDetails></Accordion>) : <Box textAlign="center" py={5}><Typography variant="h6" mb={1}>No matching help topics</Typography><Typography color="text.secondary" mb={2}>Try another search, or reset to see all topics.</Typography><Button variant="contained" onClick={() => setQuery('')}>Reset Search</Button></Box>}</Box></PublicContentPage> }
