import { useState } from 'react'
import { Box, Button, Stack, Typography } from '@mui/material'
import PublicNavbar from '../components/PublicNavbar'
import PublicFooter from '../components/PublicFooter'
import { Ballot, Foot } from '../components/MinimalParticipantShell'
import QuestionSteps from '../components/participant/QuestionSteps'
import QuestionChartCard from '../components/analytics/QuestionChartCard'
import GridChart from '../components/analytics/GridChart'
import { Stamp } from '../components/ui'
import { usePageTitle } from '../hooks/usePageTitle'
import { chartFor, gridStack } from '../services/resultsView'
import { COMMENTS, COUNTS, GRID_COUNTS, RESPONDENTS, SAMPLE } from '../services/sampleSurvey'

const questions = SAMPLE.sections.flatMap((section) => section.questions)
const byId = Object.fromEntries(questions.map((question) => [question.id, question]))

const SEES = [
  ['Can see', 'The totals, after answering closes and at least 5 people have answered. Written answers once at least 10 have.'],
  ['Cannot see', 'Who gave which answer. In a fully anonymous survey no name, account or invitation is stored with an answer.'],
  ['Can still happen', 'What someone writes, or being one of very few in a group, can point to them.'],
]

const column = { maxWidth: 1100, mx: 'auto', px: { xs: 2.5, md: 4 } }
// Answers live only in this page's memory, never in the browser's storage.
const forget = () => {}

// The ballot a participant gets, answering into nothing.
function SampleBallot() {
  const [run, setRun] = useState(() => ({ number: 0, session: { answers: {} } }))
  const [sent, setSent] = useState(false)
  const again = () => { setRun(({ number }) => ({ number: number + 1, session: { answers: {} } })); setSent(false) }
  return <Ballot assessment={SAMPLE} torn={sent} sx={{ minHeight: 560 }}>
    {sent ? <Stack spacing={2.5} useFlexGap sx={{ flex: 1 }}>
      <Stamp sx={{ animation: 'stamp-land 420ms 250ms cubic-bezier(.3, .7, .4, 1.3) both' }}>Sent</Stamp>
      <Typography variant="h4" component="h2">That is all of it</Typography>
      <Typography>This was a sample, so nothing was sent or kept.</Typography>
      <Foot sticky={false}><Button variant="contained" size="large" onClick={again}>Answer again</Button></Foot>
    </Stack> : <QuestionSteps key={run.number} assessment={SAMPLE} session={run.session} save={forget} titleAs="p" stickyFoot={false} finishLabel="Finish sample" onFinish={() => setSent(true)} />}
  </Ballot>
}

export default function DemoPage() {
  usePageTitle('Try the demo')
  return <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
    <PublicNavbar />
    <Box component="main" sx={{ py: { xs: 4, md: 6 } }}>
      <Box sx={column}>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '1.8rem', md: '2.4rem' }, mb: 1 }}>Try Voxera with a sample survey</Typography>
        <Typography sx={{ maxWidth: 640, mb: 4 }}>Everything here is made up. Nothing you choose here is sent or kept.</Typography>

        <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 560px) minmax(0, 1fr)' }, alignItems: 'start' }}>
          <SampleBallot />
          <Box component="section" aria-labelledby="sees">
            <Typography id="sees" variant="h5" component="h2" mb={2}>What the organiser can see</Typography>
            <Box component="dl" sx={{ m: 0 }}>
              {SEES.map(([term, text]) => <Box key={term} sx={{ borderTop: '1px solid', borderColor: 'brand.control', py: 1.5 }}>
                <Typography component="dt" fontWeight={700}>{term}</Typography>
                <Typography component="dd" sx={{ m: 0 }}>{text}</Typography>
              </Box>)}
            </Box>
          </Box>
        </Box>

        <Box component="section" aria-labelledby="results" sx={{ mt: 6, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 1, px: { xs: 2.5, md: 4 }, py: 3 }}>
          <Typography id="results" variant="h5" component="h2">Sample results</Typography>
          <Typography color="text.secondary" mb={3}>{RESPONDENTS} imaginary people answered. A real survey shows this only after it closes.</Typography>
          <Stack spacing={3}>
            {Object.entries(COUNTS).map(([id, counts]) => <QuestionChartCard key={id} title={byId[id].title} chart={chartFor(byId[id], counts, RESPONDENTS)} />)}
            {Object.entries(GRID_COUNTS).map(([id, rows]) => <GridChart key={id} title={byId[id].title} stack={gridStack(byId[id], rows)} />)}
            <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 2.5 }}>
              <Typography variant="h6" component="h3" mb={1}>Some of what people wrote</Typography>
              <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>{COMMENTS.map((comment) => <Typography component="li" key={comment}>{comment}</Typography>)}</Stack>
            </Box>
          </Stack>
        </Box>
      </Box>
    </Box>
    <PublicFooter />
  </Box>
}
