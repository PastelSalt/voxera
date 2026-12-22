import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { Box, Button } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import AssessmentTabs from '../components/AssessmentTabs'
import CopyableField from '../components/CopyableField'
import { EmptyState, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { useAuth } from '../context/useAuth'
import { setFlag } from '../services/flags'

export default function AssessmentSharePage() {
  const { id } = useParams()
  const { user } = useAuth()
  const resource = useResource('/v1/assessments/' + id)
  const [qr, setQr] = useState('')
  const item = resource.data
  const url = item ? window.location.origin + '/a/' + item.slug : ''
  useEffect(() => {
    let active = true
    if (url && item?.status !== 'draft') QRCode.toDataURL(url, { width: 480, margin: 1 }).then((value) => { if (active) setQr(value) }).catch(() => {})
    return () => { active = false }
  }, [url, item?.status])
  return <CreatorShell title="Share" subtitle={item?.title} width="read">
    <AssessmentTabs id={id} current="share" />
    <ResourceState resource={resource}>{item && (item.status === 'draft'
      ? <EmptyState title="Publish before sharing" action={<Button component={RouterLink} to={'/assessments/' + id + '/builder'} variant="contained">Edit questions</Button>}>A link and QR code appear once the assessment is published.</EmptyState>
      : <Section title="Participant link" description="Anyone with this link or code can open the assessment.">
        <CopyableField label="Participant link" value={url} onCopied={() => setFlag('link-shared', user?.id)} />
        {qr && <Box component="img" src={qr} alt="QR code for participant link" sx={{ width: 240, maxWidth: '100%', alignSelf: 'center' }} />}
      </Section>)}</ResourceState>
  </CreatorShell>
}
