import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@mui/material'
import MinimalParticipantShell from '../components/MinimalParticipantShell'
import ResourceState from '../components/ResourceState'
import QuestionSteps from '../components/participant/QuestionSteps'
import { useResource } from '../hooks/useResource'
import { participation, publicAssessmentService } from '../services/publicAssessmentService'

export default function AssessmentTakePage() {
  const { slug } = useParams()
  const resource = useResource('/v1/public/assessments/' + encodeURIComponent(slug))
  const session = participation(slug)
  const navigate = useNavigate()
  const { state } = useLocation()
  const a = resource.data
  if (!session.consent) return <Navigate to={'/a/' + slug} replace />
  if (a?.requires_credential && !session.token) return <Navigate to={'/a/' + slug + '/verify'} replace />
  return <MinimalParticipantShell assessment={a}><ResourceState shape="ballot" resource={resource}>{a && <QuestionSteps assessment={a} session={session} seen={state?.seen}
    disabled={a.status !== 'open' || Boolean(session.payload)}
    onUpload={!a.e2ee_enabled ? (file) => publicAssessmentService.upload(slug, file, session.token) : undefined}
    finishLabel="Review answers" onFinish={() => { session.payload = null; navigate('/a/' + slug + '/review') }}>
    {a.status !== 'open' && <Alert severity="warning">This assessment is {a.status}.</Alert>}
  </QuestionSteps>}</ResourceState></MinimalParticipantShell>
}
