import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import { useResource } from '../hooks/useResource'
import { decryptAnswers, keyVault, unlockBackup } from '../services/cryptoService'
import { apiRequest } from '../services/api'
import { downloadBlob } from '../utils/download'

export default function AssessmentResultsPage() {
  const { id } = useParams()
  const summary = useResource('/v1/assessments/' + id + '/analytics')
  const assessment = useResource('/v1/assessments/' + id)
  const [show, setShow] = useState(false)
  const [page, setPage] = useState(1)
  const rows = useResource(show && summary.data && !summary.data.suppressed ? '/v1/assessments/' + id + '/responses?page=' + page : null)
  const [decoded, setDecoded] = useState([])
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const unlock = async (version) => {
    setError('')
    try {
      const { keys } = await apiRequest('/v1/settings/keys')
      const key = keys.find((k) => Number(k.key_version) === Number(version))
      if (!key?.encrypted_private_key_blob) throw new Error('No backup is available for this key version.')
      keyVault.set(version, await unlockBackup(key.encrypted_private_key_blob, pass, key.public_key_b64)); setPass('')
    } catch (err) { setError(err.message || 'Could not unlock this key.') }
  }
  const decrypt = async () => {
    setError(''); setDecoded([])
    try {
      const result = []
      for (const row of rows.data.data) {
        if (!row.is_encrypted) { result.push(row.payload_json); continue }
        const key = keyVault.get(row.encryption_key_version)
        if (!key) throw new Error('Unlock key version ' + row.encryption_key_version + ' first.')
        result.push(await decryptAnswers(row.payload_json, key, row.encryption_key_version))
      }
      setDecoded(result)
    } catch (err) { setError(err.message || 'Decryption failed. No responses were displayed.') }
  }
  const questions = assessment.data?.sections?.flatMap((s) => s.questions) || []
  const download = async (file) => {
    setError('')
    try { downloadBlob(await apiRequest('/v1/assessments/' + id + '/attachments/' + file, { responseType: 'blob' }), rows.data.attachments[file]) }
    catch (err) { setError(err.message) }
  }
  // An upload answer is a list of file ids; show those as downloads and everything else as text.
  const answer = (value) => {
    const items = [value].flat()
    if (!items.some((item) => rows.data?.attachments?.[item])) return items.join(', ')
    return items.map((item) => <Button key={item} size="small" onClick={() => download(item)}>Download {rows.data.attachments[item]}</Button>)
  }
  return <CreatorShell title="Results and analytics"><ResourceState resource={summary}>{summary.data && <>
    <Typography variant="h5">Accepted responses {summary.data.accepted_responses_count}</Typography>
    {summary.data.suppressed ? <Alert severity="info">{summary.data.withheld === 'open'
      ? 'Answers and totals appear after the assessment closes. Watching them change would show who answered what.'
      : 'Results stay hidden because fewer than ' + summary.data.min_group_size + ' people answered.'}</Alert> : <>
      {summary.data.e2ee_locked && <Alert severity="info">Encrypted answers can only be decrypted in this browser with the matching key.</Alert>}
      {Object.entries(summary.data.distributions || {}).map(([qid, values]) => <Card key={qid}><CardContent>
        <Typography variant="h6">{questions.find((q) => q.id === qid)?.title || qid}</Typography>
        {Object.entries(values).map(([label, count]) => <Typography key={label}>{label} · {count}</Typography>)}
      </CardContent></Card>)}
      <Button onClick={() => { setShow(!show); setDecoded([]); setPage(1) }}>{show ? 'Hide responses' : 'View responses'}</Button>
      <Button component={RouterLink} to={'/assessments/' + id + '/exports'}>Reports and exports</Button>
      {show && <ResourceState resource={rows}>{rows.data && <>
        <Stack direction="row" gap={1}>
          <Button disabled={!rows.data.prev_page_url} onClick={() => { setDecoded([]); setPage(page - 1) }}>Previous</Button>
          <Button disabled={!rows.data.next_page_url} onClick={() => { setDecoded([]); setPage(page + 1) }}>Next</Button>
        </Stack>
        {summary.data.e2ee_locked && <Stack spacing={1}>
          <TextField type="password" label="Backup passphrase" value={pass} onChange={(e) => setPass(e.target.value)} />
          {[...new Set(rows.data.data.map((r) => r.encryption_key_version))].map((v) => <Button key={v} disabled={!pass} onClick={() => unlock(v)}>Unlock version {v}</Button>)}
          <Button onClick={decrypt}>Decrypt this page</Button>
        </Stack>}
        {(summary.data.e2ee_locked ? decoded : rows.data.data.map((r) => r.payload_json)).map((payload, i) => <Card key={i}><CardContent>
          {Object.entries(payload).map(([qid, value]) => <Typography key={qid} component="div">{questions.find((q) => q.id === qid)?.title || qid} · {answer(value)}</Typography>)}
        </CardContent></Card>)}
      </>}</ResourceState>}
    </>}
    {error && <Alert severity="error">{error}</Alert>}
  </>}</ResourceState></CreatorShell>
}
