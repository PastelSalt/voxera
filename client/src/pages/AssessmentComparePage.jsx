import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import { apiRequest } from '../services/api'
export default function AssessmentComparePage() {
  const { id } = useParams()
  const [ids, setIds] = useState('')
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const compare = async () => {
    setResults([]); setError('')
    try {
      const query = new URLSearchParams()
      ids.split(/[\s,]+/).filter(Boolean).forEach((v) => query.append('compare_ids[]', v))
      const data = await apiRequest('/v1/assessments/' + id + '/compare?' + query)
      setResults(data.results)
    } catch (err) { setError(err.message) }
  }
  return <CreatorShell title="Historical comparison"><Stack spacing={2}>
    <Typography>Enter up to four assessment IDs sharing the same template lineage.</Typography>
    <TextField label="Assessment IDs" multiline value={ids} onChange={(e) => setIds(e.target.value)} />
    <Button onClick={compare}>Compare</Button>{error && <Alert severity="error">{error}</Alert>}
    {results.map((r) => <Card key={r.assessment_id}><CardContent><Typography>{r.assessment_id}</Typography>
      {r.suppressed ? <Alert>Results suppressed</Alert> : <Typography>Responses {r.accepted_responses_count} · Score {r.weighted_score_avg ?? 'Unavailable'}</Typography>}
    </CardContent></Card>)}
  </Stack></CreatorShell>
}
