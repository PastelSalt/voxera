import { useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import SmallGroupGuardCard from '../components/analytics/SmallGroupGuardCard'
import QuestionChartCard from '../components/analytics/QuestionChartCard'
import { assessmentService } from '../services/assessmentService'
import { toCsv } from '../utils/exportSanitizer'
const sample = [{ label: 'Very clear', count: 9 }, { label: 'Mostly clear', count: 7 }, { label: 'Needs work', count: 2 }]
export default function AssessmentResultsPage() { const { id } = useParams(); const item = assessmentService.get(id); if (!item) return <CreatorShell title="Results"><Alert severity="warning">Assessment unavailable.</Alert></CreatorShell>; const suppressed = item.privacy_mode !== 'identified' && item.accepted_responses < 5; const exportCsv = () => { const url = URL.createObjectURL(new Blob([toCsv([['Choice', 'Count'], ...sample.map((x) => [x.label, x.count])])], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = 'summary.csv'; a.click(); URL.revokeObjectURL(url) }; return <CreatorShell title="Results & analytics"><Stack spacing={2}><Card><CardContent><Typography variant="h6">Accepted responses</Typography><Typography variant="h3" color="primary">{item.accepted_responses}</Typography></CardContent></Card>{item.accepted_responses === 0 ? <Alert severity="info">No responses submitted yet — share your link to begin collecting feedback.</Alert> : suppressed ? <SmallGroupGuardCard count={item.accepted_responses} /> : <><QuestionChartCard title="Response distribution" data={sample} /><Button onClick={exportCsv}>Export summary CSV</Button></>}</Stack></CreatorShell> }
