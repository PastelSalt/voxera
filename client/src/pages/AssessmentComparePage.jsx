import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button, Stack } from '@mui/material'
import AssessmentPicker from '../components/AssessmentPicker'
import CreatorShell from '../components/CreatorShell'
import { Row, Rows, SectionCard } from '../components/ui'
import { apiRequest } from '../services/api'

export default function AssessmentComparePage() {
  const { id } = useParams()
  const [chosen, setChosen] = useState([])
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const compare = async () => {
    setResults([]); setError('')
    try {
      const query = new URLSearchParams()
      chosen.forEach((item) => query.append('compare_ids[]', item.id))
      const data = await apiRequest('/v1/assessments/' + id + '/compare?' + query)
      setResults(data.results)
    } catch (err) { setError(err.message) }
  }
  return <CreatorShell title="Compare runs" width="read" back={{ to: '/assessments/' + id, label: 'Back to the assessment' }}>
    <SectionCard description="Choose up to four other assessments made from the same template.">
      <Stack spacing={2}>
        <AssessmentPicker multiple label="Compare with" value={chosen} onChange={(next) => setChosen(next.filter((item) => item.id !== id).slice(0, 4))} />
        <Button variant="contained" disabled={!chosen.length} onClick={compare} sx={{ alignSelf: 'flex-start' }}>Compare</Button>
      </Stack>
    </SectionCard>
    {error && <Alert severity="error">{error}</Alert>}
    {results.length > 0 && <SectionCard title="Comparison"><Rows label="Comparison">{results.map((r) => <Row key={r.assessment_id}
      title={chosen.find((item) => item.id === r.assessment_id)?.title || 'This assessment'}
      meta={r.suppressed ? <span>{r.withheld === 'open' ? 'Shown after it closes.' : 'Too few people answered to show results.'}</span>
        : <><span>Responses {r.accepted_responses_count}</span><span>Score {r.weighted_score_avg ?? 'not available'}</span></>} />)}</Rows></SectionCard>}
  </CreatorShell>
}
