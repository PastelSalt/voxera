import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useResource } from '../hooks/useResource'
import { assessmentService } from '../services/assessmentService'
import { e2eeEnabled } from '../services/features'
import { defaultConfig, questionTypes } from '../services/builderService'
import { downloadBlob } from '../utils/download'

function localDate(value) {
  if (!value) return ''
  const d = new Date(value)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function JsonEditor({ label, value, onApply }) {
  const [text, setText] = useState(() => JSON.stringify(value || {}, null, 2))
  const [error, setError] = useState('')
  return <Stack spacing={1}>
    <TextField label={label} multiline value={text} onChange={(e) => setText(e.target.value)} />
    <Button onClick={() => {
      try {
        const parsed = JSON.parse(text)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Enter a JSON object.')
        onApply(parsed); setError('')
      } catch (err) { setError(err.message) }
    }}>Apply JSON</Button>
    {error && <Alert severity="error">{error}</Alert>}
  </Stack>
}
function Editor({ initial }) {
  const [draft, setDraft] = useState(() => ({
    ...initial, configuration: { ...initial.configuration },
    sections: initial.sections?.length ? initial.sections : [{ id: crypto.randomUUID(), title: 'Section 1', questions: [] }],
    starts_at: localDate(initial.starts_at), ends_at: localDate(initial.ends_at),
  }))
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const locked = draft.status !== 'draft'
  // People agreed to these settings when they answered.
  const answered = (draft.accepted_responses_count || 0) > 0
  const [bankPage, setBankPage] = useState(1)
  const bank = useResource('/v1/questions?page=' + bankPage)
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (event) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const backup = () => downloadBlob(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }), 'assessment-draft.json')
  const restore = async (file) => {
    if (!file) return
    try {
      if (file.size > 2097152) throw new Error('Draft file is too large.')
      const saved = JSON.parse(await file.text())
      if (typeof saved.title !== 'string' || !Array.isArray(saved.sections) || !saved.sections.every((s) => Array.isArray(s.questions))) throw new Error('Invalid draft file.')
      change((v) => ({ ...v, title: saved.title, description: saved.description, configuration: saved.configuration,
        participation_mode: saved.participation_mode, starts_at: saved.starts_at, ends_at: saved.ends_at, sections: saved.sections }))
      setError(''); setMessage('Draft imported. Save to apply it to the current version.')
    } catch (err) { setError(err.message) }
  }
  function change(fn) { setDraft((v) => fn(structuredClone(v))); setDirty(true); setMessage('') }
  const set = (key, value) => change((v) => ({ ...v, [key]: value }))
  const config = (key, value) => change((v) => { v.configuration[key] = value; return v })
  const question = (si, qi, fn) => change((v) => { fn(v.sections[si].questions[qi]); return v })
  const save = async (publish = false) => {
    setBusy(true); setError(''); setMessage('')
    let current = draft
    try {
      if (dirty) {
        const metadata = { version: current.version, title: current.title, description: current.description,
          starts_at: current.starts_at ? new Date(current.starts_at).toISOString() : null,
          ends_at: current.ends_at ? new Date(current.ends_at).toISOString() : null,
          configuration: { ...current.configuration } }
        if (locked) delete metadata.configuration.e2ee_enabled
        if (!locked) metadata.participation_mode = current.participation_mode
        const updated = await assessmentService.update(current.id, metadata)
        current = { ...current, version: updated.version }
        setDraft(current)
        if (!locked) {
          const result = await assessmentService.sections(current.id, current.version, current.sections)
          current = { ...current, version: result.version, sections: result.sections }
          setDraft(current)
        }
        setDirty(false)
      }
      if (publish) {
        const result = await assessmentService.publish(current.id)
        setDraft({ ...current, ...result })
      }
      setMessage(publish ? 'Assessment published or scheduled.' : 'Draft saved.')
    } catch (err) {
      setError(err.status === 409 ? 'Not saved: the assessment changed elsewhere, or a setting is fixed because people have answered. Your edits remain here. Copy them before reloading.' : err.message)
    } finally { setBusy(false) }
  }
  return <Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}
    {dirty && <Stack direction="row" flexWrap="wrap">
      <Button onClick={backup}>Download draft backup</Button>
      <Button onClick={() => { if (window.confirm('Reload the latest version and discard current edits?')) window.location.reload() }}>Reload latest</Button>
    </Stack>}
    {!locked && <Button component="label">Import draft backup<input hidden type="file" accept=".json,application/json" onChange={(e) => restore(e.target.files?.[0])} /></Button>}
    {message && <Alert severity="success">{message}</Alert>}
    {locked && <Alert severity="info">Structure is locked after publication.</Alert>}
    {answered && <Alert severity="info">People have answered, so the consent notice, scoring, retention period and start time are fixed. The end time can only move later.</Alert>}
    <Stack direction="row" flexWrap="wrap" gap={1}>
      <Button component={RouterLink} to={'/assessments/' + draft.id + '/preview'} disabled={dirty}>Preview saved version</Button>
      <Button variant="outlined" disabled={busy || !dirty} onClick={() => save()}>Save changes</Button>
      <Button variant="contained" disabled={busy || locked} onClick={() => save(true)}>Publish</Button>
    </Stack>
    <Card><CardContent><Stack spacing={2}>
      <TextField label="Title" value={draft.title} onChange={(e) => set('title', e.target.value)} />
      <TextField label="Description" multiline value={draft.description || ''} onChange={(e) => set('description', e.target.value)} />
      <TextField label="Consent notice" disabled={answered} multiline value={draft.configuration.consent_notice || ''} onChange={(e) => config('consent_notice', e.target.value)} />
      <TextField select label="Privacy mode" disabled={locked} value={draft.participation_mode} onChange={(e) => set('participation_mode', e.target.value)}>{['fully_anonymous', 'anonymous_visible_membership'].map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
      {['response_capacity', 'participant_capacity', 'min_group_size', 'retention_days'].map((key) => <TextField key={key} type="number" disabled={answered && key === 'retention_days'} label={key.replaceAll('_', ' ')} value={draft.configuration[key] ?? ''} onChange={(e) => config(key, e.target.value ? Number(e.target.value) : null)} />)}
      <TextField select label="email receipts" disabled={locked} value={draft.configuration.allow_email_receipt ? 'yes' : 'no'} onChange={(e) => config('allow_email_receipt', e.target.value === 'yes')}><MenuItem value="no">Off</MenuItem><MenuItem value="yes">On</MenuItem></TextField>
      {['e2ee_enabled', 'scoring_enabled'].map((key) => <TextField key={key} select label={key.replaceAll('_', ' ')} disabled={locked || answered || (key === 'e2ee_enabled' && !e2eeEnabled)} value={draft.configuration[key] ? 'yes' : 'no'} onChange={(e) => config(key, e.target.value === 'yes')}><MenuItem value="no">Off</MenuItem><MenuItem value="yes">On</MenuItem></TextField>)}
      {['starts_at', 'ends_at'].map((key) => <TextField key={key} type="datetime-local" disabled={answered && key === 'starts_at'} label={key.replaceAll('_', ' ')} value={draft[key]} onChange={(e) => set(key, e.target.value)} InputLabelProps={{ shrink: true }} />)}
    </Stack></CardContent></Card>
    {draft.sections.map((section, si) => <Card key={section.id}><CardContent><Stack spacing={2}>
      <TextField label="Section title" disabled={locked} value={section.title} onChange={(e) => change((v) => { v.sections[si].title = e.target.value; return v })} />
      {section.questions.map((q, qi) => <Card key={q.id} variant="outlined"><CardContent><Stack spacing={1.5}>
        <TextField label="Question" disabled={locked} value={q.title} onChange={(e) => question(si, qi, (x) => { x.title = e.target.value })} />
        <TextField select label="Question type" disabled={locked} value={q.question_type} onChange={(e) => question(si, qi, (x) => { x.question_type = e.target.value; x.config_json = defaultConfig(e.target.value) })}>{questionTypes.map((t) => <MenuItem key={t} value={t}>{t.replaceAll('_', ' ')}</MenuItem>)}</TextField>
        <TextField select label="Required" disabled={locked} value={q.required ? 'yes' : 'no'} onChange={(e) => question(si, qi, (x) => { x.required = e.target.value === 'yes' })}><MenuItem value="yes">Yes</MenuItem><MenuItem value="no">No</MenuItem></TextField>
        {(['multiple_choice', 'multiple_select', 'dropdown', 'ranking', 'likert_scale'].includes(q.question_type)) && <TextField multiline label="Options, one per line" disabled={locked} value={(q.config_json?.[q.question_type === 'likert_scale' ? 'scale_points' : 'options'] || []).join('\n')} onChange={(e) => question(si, qi, (x) => { x.config_json ||= {}; x.config_json[x.question_type === 'likert_scale' ? 'scale_points' : 'options'] = e.target.value.split('\n') })} />}
        {!locked && <JsonEditor key={q.question_type} label="Advanced configuration JSON" value={q.config_json} onApply={(v) => question(si, qi, (x) => { x.config_json = v })} />}
        {!locked && <JsonEditor label="Visibility rule JSON" value={q.visibility_rule} onApply={(v) => question(si, qi, (x) => { x.visibility_rule = Object.keys(v).length ? v : null })} />}
        <Stack direction="row"><Button disabled={locked || qi === 0} onClick={() => change((v) => { const a = v.sections[si].questions; [a[qi - 1], a[qi]] = [a[qi], a[qi - 1]]; return v })}>Move up</Button><Button disabled={locked} color="error" onClick={() => change((v) => { v.sections[si].questions.splice(qi, 1); return v })}>Delete</Button></Stack>
      </Stack></CardContent></Card>)}
      <Button disabled={locked} onClick={() => change((v) => { v.sections[si].questions.push({ id: crypto.randomUUID(), title: '', question_type: 'multiple_choice', required: true, config_json: defaultConfig('multiple_choice') }); return v })}>Add question</Button>
      {!locked && <TextField select label="Add from question bank" value="" onChange={(e) => {
        const source = bank.data?.data?.find((q) => q.id === e.target.value)
        if (!source) return
        let config = source.default_options_json || {}
        if (typeof config === 'string') config = JSON.parse(config)
        change((v) => { v.sections[si].questions.push({ id: crypto.randomUUID(), source_question_id: source.id,
          title: source.title, question_type: source.question_type, required: true, config_json: config }); return v })
      }}><MenuItem value="" disabled>Select question</MenuItem>{bank.data?.data?.map((q) => <MenuItem key={q.id} value={q.id}>{q.title}</MenuItem>)}</TextField>}
      {!locked && <PageControls data={bank.data} onPage={setBankPage} />}
    </Stack></CardContent></Card>)}
    <Button disabled={locked} onClick={() => change((v) => { v.sections.push({ id: crypto.randomUUID(), title: 'New section', questions: [] }); return v })}>Add section</Button>
    <Typography variant="caption">Times use your device timezone. {dirty ? 'Unsaved changes' : 'Saved version ' + draft.version}</Typography>
  </Stack>
}
export default function AssessmentBuilderPage() {
  const { id } = useParams()
  const resource = useResource('/v1/assessments/' + id)
  return <CreatorShell title="Assessment Builder"><ResourceState resource={resource}>{resource.data && <Editor key={id} initial={resource.data} />}</ResourceState></CreatorShell>
}
