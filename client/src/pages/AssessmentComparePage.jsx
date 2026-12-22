import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import AssessmentPicker from '../components/AssessmentPicker'
import CreatorShell from '../components/CreatorShell'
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
  return <CreatorShell title="Historical comparison"><Stack spacing={2}>
    <Typography>Choose up to four other assessments made from the same template.</Typography>
    <AssessmentPicker multiple label="Compare with" value={chosen} onChange={(next) => setChosen(next.filter((item) => item.id !== id).slice(0, 4))} />
    <Button disabled={!chosen.length} onClick={compare}>Compare</Button>{error && <Alert severity="error">{error}</Alert>}
    {results.map((r) => <Card key={r.assessment_id}><CardContent><Typography>{chosen.find((item) => item.id === r.assessment_id)?.title || 'This assessment'}</Typography>
      {r.suppressed ? <Alert severity="info">{r.withheld === 'open' ? 'Shown after it closes.' : 'Too few people answered to show results.'}</Alert> : <Typography>Responses {r.accepted_responses_count} · Score {r.weighted_score_avg ?? 'Unavailable'}</Typography>}
    </CardContent></Card>)}
  </Stack></CreatorShell>
}
