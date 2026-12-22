import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import AssessmentTabs from '../components/AssessmentTabs'
import PageControls from '../components/PageControls'
import GridChart from '../components/analytics/GridChart'
import QuestionChartCard from '../components/analytics/QuestionChartCard'
import { EmptyState, Section, Stamp, Stats, StatTile, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { decryptAnswers, keyVault, unlockBackup } from '../services/cryptoService'
import { apiRequest } from '../services/api'
import { optOutLabel } from '../services/answers'
import { label } from '../services/labels'
import { answerText, chartFor, gridStack, tally } from '../services/resultsView'
import { downloadBlob } from '../utils/download'
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded'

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
  const answer = (value, question) => {
    const items = [value].flat()
    if (!items.some((item) => rows.data?.attachments?.[item])) return answerText(value, question)
    return items.map((item) => <Button key={item} size="small" startIcon={<DownloadRoundedIcon />} onClick={() => download(item)}>Download {rows.data.attachments[item]}</Button>)
  }
  const data = summary.data
  return <CreatorShell title="Results" subtitle={assessment.data?.title} actions={assessment.data && <Stamp>{label(assessment.data.status)}</Stamp>}>
    <AssessmentTabs id={id} current="results" />
    <ResourceState shape="chart" resource={summary}>{data && <>
      <Toolbar actions={<Button component={RouterLink} to={'/assessments/' + id + '/exports'} variant="outlined" color="inherit" startIcon={<DownloadRoundedIcon />}>Reports and exports</Button>} />
      <Stats>
        {tally(data, questions, assessment.data?.issued_credentials_count).map((figure) => <StatTile key={figure.label} label={figure.label} value={figure.value} />)}
      </Stats>
      {data.suppressed ? <Alert severity="info">{data.withheld === 'open'
        ? 'Answers and totals appear after the assessment closes. Watching them change would show who answered what.'
        : 'Results stay hidden because fewer than ' + data.min_group_size + ' people answered.'}</Alert> : <>
        {data.e2ee_locked && <Alert severity="info">Encrypted answers can only be decrypted in this browser with the matching key.</Alert>}
        <ResourceState resource={assessment}>
          {/* In the order the questions were asked. */}
          {questions.map((question) => {
            const qid = question.id
            const counts = data.distributions?.[qid]
            if (counts) return <QuestionChartCard key={qid} title={question.title} chart={chartFor(question, counts, data.accepted_responses_count)} />
            const number = data.numbers?.[qid]
            if (number) return <Section key={qid} title={question.title}>
              <Typography>{number.count ? 'Average ' + number.average + ' from ' + number.count + (number.count === 1 ? ' answer' : ' answers') : 'No numbers given'}</Typography>
              {number.opted_out > 0 && <Typography variant="body2" color="text.secondary">{number.opted_out} answered "{optOutLabel(question.config_json)}".</Typography>}
            </Section>
            if (!data.matrices?.[qid]) return null
            const stack = gridStack(question, data.matrices[qid])
            const points = stack.columns.filter((c) => !c.optOut).length
            if (points >= 2 && points <= 5) return <GridChart key={qid} title={question.title} stack={stack} />
            // Too many columns to tell apart by shade: one chart of bars for each row.
            return stack.rows.map((row) => <QuestionChartCard key={qid + row.title} title={question.title + ': ' + row.title}
              chart={{ rows: row.segments, average: null }} />)
          })}
        </ResourceState>
        {data.comments_withheld && data.accepted_responses_count > 0 && <Alert severity="info">{data.e2ee_locked
          ? 'Encrypted responses stay closed until ' + data.comment_min_group_size + ' people answer, because their written answers cannot be separated.'
          : 'Written answers and uploads stay hidden until ' + data.comment_min_group_size + ' people answer.'}</Alert>}
        {data.accepted_responses_count === 0 ? <EmptyState title="No responses">This assessment closed without any answers.</EmptyState> :
          !(data.comments_withheld && data.e2ee_locked) && <Box><Button variant="outlined" color="inherit" onClick={() => { setShow(!show); setDecoded([]); setPage(1) }}>{show ? 'Hide responses' : 'View responses'}</Button></Box>}
        {show && <ResourceState resource={rows}>{rows.data && <>
          {data.e2ee_locked && <Section title="Decrypt responses">
            <TextField type="password" label="Backup passphrase" value={pass} onChange={(e) => setPass(e.target.value)} />
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {[...new Set(rows.data.data.map((r) => r.encryption_key_version))].map((v) => <Button key={v} variant="outlined" color="inherit" disabled={!pass} onClick={() => unlock(v)}>Unlock version {v}</Button>)}
              <Button variant="contained" onClick={decrypt}>Decrypt this page</Button>
            </Stack>
          </Section>}
          {(data.e2ee_locked ? decoded : rows.data.data.map((r) => r.payload_json)).map((payload, i) => <Section key={i} title={'Response ' + ((page - 1) * (rows.data.per_page || 0) + i + 1)}>
            <Stack component="dl" spacing={1.5} sx={{ m: 0 }}>
              {Object.entries(payload).map(([qid, value]) => {
                const question = questions.find((q) => q.id === qid)
                return <Box key={qid}>
                  <Typography component="dt" variant="body2" color="text.secondary">{question?.title || qid}</Typography>
                  <Typography component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>{answer(value, question)}</Typography>
                </Box>
              })}
            </Stack>
          </Section>)}
          <PageControls data={rows.data} onPage={(next) => { setDecoded([]); setPage(next) }} />
        </>}</ResourceState>}
      </>}
      {error && <Alert severity="error">{error}</Alert>}
    </>}</ResourceState>
  </CreatorShell>
}
