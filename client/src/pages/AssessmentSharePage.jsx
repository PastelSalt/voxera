import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import CopyableField from '../components/CopyableField'
import { useResource } from '../hooks/useResource'
export default function AssessmentSharePage() {
  const { id } = useParams()
  const resource = useResource('/v1/assessments/' + id)
  const [qr, setQr] = useState('')
  const item = resource.data
  const url = item ? window.location.origin + '/a/' + item.slug : ''
  useEffect(() => {
    let active = true
    if (url && item?.status !== 'draft') QRCode.toDataURL(url).then((value) => { if (active) setQr(value) }).catch(() => {})
    return () => { active = false }
  }, [url, item?.status])
  return <CreatorShell title="Share assessment"><ResourceState resource={resource}>{item && <Card><CardContent><Stack spacing={2}>
    <Typography variant="h6">{item.title}</Typography>
    {item.status === 'draft' ? <Alert severity="warning">Publish before sharing.</Alert> : <>
      <CopyableField label="Participant link" value={url} />{qr && <img src={qr} alt="QR code for participant link" width="220" />}
    </>}
  </Stack></CardContent></Card>}</ResourceState></CreatorShell>
}
