import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded'
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Drawer, FormControlLabel, MenuItem, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import AssessmentTabs from '../components/AssessmentTabs'
import { AssessmentStatusChip } from '../components/AssessmentBadges'
import { ActionMenu, EmptyState, Section } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { assessmentService } from '../services/assessmentService'
import { e2eeEnabled } from '../services/features'
import { bankConfig, defaultConfig } from '../services/builderService'
import { cleanSections, dropRulesFor, missingForPublish, pruneRules, ruleProblem } from '../services/builderRules'
import { QuestionBlock, QuestionEditor, QuestionSettings } from '../components/builder/BuilderQuestion'
import { label } from '../services/labels'
import { downloadBlob } from '../utils/download'
import { useWorking } from '../hooks/useWorking'
import { useToast } from '../providers/useToast'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import PublishRoundedIcon from '@mui/icons-material/PublishRounded'

function localDate(value) {
  if (!value) return ''
  const d = new Date(value)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function Group({ title, summary, children }) {
  return <Accordion disableGutters elevation={0} sx={{ borderTop: '1px solid', borderColor: 'divider', borderRadius: 0, '&::before': { display: 'none' } }}>
    <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />} sx={{ px: 0 }}>
      <Box><Typography fontWeight={700}>{title}</Typography><Typography variant="body2" color="text.secondary">{summary}</Typography></Box>
    </AccordionSummary>
    <AccordionDetails sx={{ px: 0 }}><Stack spacing={2}>{children}</Stack></AccordionDetails>
  </Accordion>
}

function Editor({ initial, onTitle }) {
  const [draft, setDraft] = useState(() => ({
    ...initial, configuration: { ...initial.configuration },
    sections: initial.sections?.length ? initial.sections : [{ id: crypto.randomUUID(), title: 'Section 1', questions: [] }],
    starts_at: localDate(initial.starts_at), ends_at: localDate(initial.ends_at),
  }))
  const [working, run] = useWorking()
  const notify = useToast()
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const importer = useRef(null)
  const locked = draft.status !== 'draft'
  // People agreed to these settings when they answered.
  const answered = (draft.accepted_responses_count || 0) > 0
  const [view, setView] = useState('form')
  const [selected, setSelected] = useState(() => locked ? null : draft.sections[0]?.questions[0]?.id ?? null)
  // Focus follows a choice the person made, not the page loading.
  const [focus, setFocus] = useState(false)
  const [sheet, setSheet] = useState(false)
  const wide = useMediaQuery((theme) => theme.breakpoints.up('lg'))
  const open = (id) => { setSelected(id); setFocus(true) }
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
  const number = (key, value) => config(key, value ? Number(value) : null)
  const question = (si, qi, fn) => change((v) => { fn(v.sections[si].questions[qi]); return v })
  const addQuestion = (si, extra) => {
    const id = crypto.randomUUID()
    change((v) => { v.sections[si].questions.push({ id, title: '', question_type: 'multiple_choice', required: true, config_json: defaultConfig('multiple_choice'), ...extra }); return v })
    open(id)
  }
  // Moving or deleting a question can leave a rule pointing below itself.
  const rearrange = (fn) => {
    const next = fn(structuredClone(draft))
    const { sections, removed } = pruneRules(next.sections)
    change(() => ({ ...next, sections }))
    if (removed) setMessage(removed === 1 ? 'A "show only when" rule was removed: its question is no longer above it.' : removed + ' "show only when" rules were removed: their questions are no longer above them.')
  }
  const retype = (id, type) => {
    const next = structuredClone(draft)
    for (const q of next.sections.flatMap((s) => s.questions)) if (q.id === id) Object.assign(q, { question_type: type, config_json: defaultConfig(type) })
    const { sections, removed } = dropRulesFor(next.sections, id)
    change(() => ({ ...next, sections }))
    if (removed) setMessage((removed === 1 ? 'A "show only when" rule was removed' : removed + ' "show only when" rules were removed') + ': the question it waited on changed type.')
  }
  const save = async (publish = false) => {
    setError(''); setMessage('')
    const problem = !locked && ruleProblem(draft.sections)
    if (problem) {
      setError(problem)
      const number = Number(problem.match(/^Question (\d+)/)?.[1])
      const wrong = draft.sections.flatMap((sec) => sec.questions)[number - 1]
      if (wrong) { setView('form'); open(wrong.id) }
      return
    }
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
          const result = await assessmentService.sections(current.id, current.version, cleanSections(current.sections))
          current = { ...current, version: result.version, sections: result.sections }
          setDraft(current)
        }
        setDirty(false)
        onTitle(current.title)
      }
      if (publish) {
        const result = await assessmentService.publish(current.id)
        setDraft({ ...current, ...result })
      }
      notify(publish ? 'Assessment published or scheduled.' : 'Draft saved.', 'success')
    } catch (err) {
      setError(err.status === 409 ? 'Not saved: the assessment changed elsewhere, or a setting is fixed because people have answered. Your edits remain here. Copy them before reloading.' : err.message)
    }
  }
  const press = (publish = false) => run(publish ? 'publish' : 'save', () => save(publish))
  const settings = draft.configuration
  // A name that participants already saw stays as it was.
  const savedName = initial.configuration?.controller_name
  const toggle = (key, text, disabled) => <FormControlLabel label={text} control={<Switch checked={Boolean(settings[key])} disabled={disabled} onChange={(e) => config(key, e.target.checked)} />} />
  const numberField = (key, text, disabled, help, min = 1) => <TextField type="number" size="small" label={text} disabled={disabled} helperText={help} inputProps={{ min }} value={settings[key] ?? ''} onChange={(e) => number(key, e.target.value)} />
  const dateField = (key, text, disabled) => <TextField type="datetime-local" size="small" label={text} disabled={disabled} value={draft[key]} onChange={(e) => set(key, e.target.value)} InputLabelProps={{ shrink: true }} />

  const questions = draft.sections.flatMap((section) => section.questions)
  const numberOf = (id) => questions.findIndex((q) => q.id === id) + 1
  const at = draft.sections.flatMap((section, si) => section.questions.map((q, qi) => ({ q, si, qi }))).find((item) => item.q.id === selected)
  const move = (step) => rearrange((v) => { const list = v.sections[at.si].questions; [list[at.qi], list[at.qi + step]] = [list[at.qi + step], list[at.qi]]; return v })
  const remove = () => {
    const next = questions[numberOf(selected)] || questions[numberOf(selected) - 2]
    rearrange((v) => { v.sections[at.si].questions.splice(at.qi, 1); return v })
    setSheet(false); setFocus(false); setSelected(next?.id ?? null)
  }
  const panel = at && !locked && <QuestionSettings question={at.q} number={numberOf(at.q.id)} sections={draft.sections} scoring={settings.scoring_enabled}
    first={at.qi === 0} last={at.qi === draft.sections[at.si].questions.length - 1}
    onChange={(fn) => question(at.si, at.qi, fn)} onRetype={(type) => retype(at.q.id, type)} onMove={move} onDelete={remove} />
  const missing = missingForPublish(settings)

  return <>
    <AssessmentTabs id={draft.id} current="builder" guard={() => !dirty || window.confirm('Leave this page and discard your unsaved changes?')} />

    {/* Stays in view so saving and publishing are always one click away. */}
    <Box sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider', py: 1.5 }}>
      <Stack spacing={1}>
        <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1.5}>
          <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.5}>
            <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, next) => next && setView(next)} aria-label="Builder view">
              <ToggleButton value="form">Form</ToggleButton>
              <ToggleButton value="settings">Settings</ToggleButton>
            </ToggleButtonGroup>
            <AssessmentStatusChip status={draft.status} />
            <Typography variant="body2" color="text.secondary" aria-live="polite">{dirty ? 'Unsaved changes' : 'Saved version ' + draft.version}</Typography>
          </Stack>
          <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
            <Button size="small" variant="outlined" component={RouterLink} to={'/assessments/' + draft.id + '/preview'} disabled={dirty} aria-label="Preview saved version">Preview</Button>
            <Button size="small" variant={locked ? 'contained' : 'outlined'} disabled={Boolean(working) || !dirty} onClick={() => press()}>{working === 'save' ? 'Saving…' : 'Save changes'}</Button>
            {!locked && <Button size="small" variant="contained" startIcon={<PublishRoundedIcon />} disabled={Boolean(working)} onClick={() => press(true)}>{working === 'publish' ? 'Publishing…' : 'Publish'}</Button>}
            <ActionMenu label="Draft tools" items={[
              !locked && { label: 'Import draft backup', onClick: () => importer.current?.click() },
              { label: 'Download draft backup', onClick: backup },
              { label: 'Reload latest', disabled: !dirty, onClick: () => { if (window.confirm('Reload the latest version and discard current edits?')) window.location.reload() } },
            ]} />
          </Stack>
        </Stack>
        {error && <Alert severity="error" action={dirty && <Button color="inherit" size="small" onClick={backup}>Download backup</Button>}>{error}</Alert>}
        {message && <Alert severity="info" onClose={() => setMessage('')}>{message}</Alert>}
      </Stack>
    </Box>
    <input ref={importer} hidden type="file" aria-label="Draft backup file" accept=".json,application/json" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = '' }} />

    {locked && <Alert severity="info">Questions are locked after publication.</Alert>}
    {answered && <Alert severity="info">People have answered, so who is asking, the consent notice, scoring, retention period and start time are fixed. The end time can only move later.</Alert>}

    {view === 'settings' ? <Stack spacing={3} sx={{ maxWidth: 640, '& > section:first-of-type': { borderTop: 0, pt: 0 } }}>
      <Section title="Details">
        <TextField size="small" label="Title" value={draft.title} onChange={(e) => set('title', e.target.value)} />
        <TextField size="small" label="Description" multiline value={draft.description || ''} onChange={(e) => set('description', e.target.value)} />
      </Section>
      <Section title="What participants are told" description="Shown before anyone answers. All four are needed to publish.">
        <TextField size="small" label="Who is asking" helperText="Your name or organisation." disabled={answered && Boolean(savedName)} inputProps={{ maxLength: 200 }} value={settings.controller_name || ''} onChange={(e) => config('controller_name', e.target.value)} />
        <TextField size="small" label="Contact for participants" helperText="An email or phone number for questions about their answers." inputProps={{ maxLength: 200 }} value={settings.controller_contact || ''} onChange={(e) => config('controller_contact', e.target.value)} />
        {numberField('retention_days', 'Days to keep answers', answered, 'Counted from when answering closes.')}
        <TextField size="small" label="Consent notice" disabled={answered} multiline minRows={2} helperText="People agree to this before they answer." value={settings.consent_notice || ''} onChange={(e) => config('consent_notice', e.target.value)} />
      </Section>
      <Box>
        <Group title="Privacy" summary={label(draft.participation_mode) + ', minimum group ' + (settings.min_group_size ?? 'not set')}>
          <TextField select size="small" label="Privacy mode" disabled={locked} value={draft.participation_mode} onChange={(e) => set('participation_mode', e.target.value)}>{['fully_anonymous', 'anonymous_visible_membership'].map((v) => <MenuItem key={v} value={v}>{label(v)}</MenuItem>)}</TextField>
          {numberField('min_group_size', 'Minimum group size', false, 'Results stay hidden until this many people answer. At least 3.', 3)}
          {numberField('comment_min_group_size', 'Minimum for written answers', false, 'Comments and uploads can identify people, so they wait for more answers. At least 3.', 3)}
        </Group>
        <Group title="Schedule" summary={draft.starts_at || draft.ends_at ? 'Dates set' : 'Open until you close it'}>
          {dateField('starts_at', 'Starts', answered)}
          {dateField('ends_at', 'Ends', false)}
          <Typography variant="caption" color="text.secondary">Times use your device timezone.</Typography>
        </Group>
        <Group title="Limits" summary={settings.response_capacity || settings.participant_capacity ? 'Capped' : 'No caps'}>
          {numberField('response_capacity', 'Most responses accepted', false)}
          {numberField('participant_capacity', 'Most invitations issued', false)}
        </Group>
        <Group title="Options" summary={[settings.allow_email_receipt && 'Email receipts', settings.scoring_enabled && 'Scoring', settings.e2ee_enabled && 'Encryption'].filter(Boolean).join(', ') || 'All off'}>
          <Stack>
            {toggle('allow_email_receipt', 'Email receipts', locked)}
            {toggle('scoring_enabled', 'Scoring', locked || answered)}
            {toggle('e2ee_enabled', 'End-to-end encryption', locked || answered || !e2eeEnabled)}
          </Stack>
        </Group>
      </Box>
    </Stack> : <Box sx={{ display: 'grid', gap: 4, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: locked ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) 320px' } }}>
      <Stack spacing={3} sx={{ minWidth: 0, '& > section:first-of-type': { borderTop: 0, pt: 0 } }}>
        {!locked && missing.length > 0 && <Alert severity="info" action={<Button color="inherit" size="small" onClick={() => setView('settings')}>Open settings</Button>}>
          Before publishing, fill in {missing.join(', ')}.
        </Alert>}
        {draft.sections.map((section, si) => <Section key={section.id}>
          {locked ? <Typography variant="h6" component="h2">{section.title}</Typography>
            : <TextField size="small" label="Section title" value={section.title} onChange={(e) => change((v) => { v.sections[si].title = e.target.value; return v })} />}
          {section.questions.length === 0 && <EmptyState title="No questions in this section">Add one, or take one from your question bank.</EmptyState>}
          <Stack sx={{ '& > * + *': { borderTop: '1px solid', borderColor: 'divider' } }}>
            {section.questions.map((q, qi) => q.id === selected && !locked
              ? <QuestionEditor key={q.id} question={q} number={numberOf(q.id)} sections={draft.sections} mode={draft.participation_mode} focus={focus}
                onChange={(fn) => question(si, qi, fn)} onOpenSettings={wide ? undefined : () => setSheet(true)} />
              : <QuestionBlock key={q.id} question={q} number={numberOf(q.id)} sections={draft.sections} locked={locked} onSelect={() => open(q.id)} />)}
          </Stack>
          {!locked && <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'flex-end' }}>
            <Button variant="outlined" startIcon={<AddRoundedIcon />} onClick={() => addQuestion(si)}>Add question</Button>
            <TextField select size="small" label="Add from question bank" value="" sx={{ minWidth: 240 }} onChange={(e) => {
              const source = bank.data?.data?.find((q) => q.id === e.target.value)
              if (!source) return
              addQuestion(si, { source_question_id: source.id, title: source.title, question_type: source.question_type, config_json: bankConfig(source.question_type, source.default_options_json) })
            }}><MenuItem value="" disabled>Select question</MenuItem>{bank.data?.data?.map((q) => <MenuItem key={q.id} value={q.id}>{q.title}</MenuItem>)}</TextField>
            <PageControls data={bank.data} onPage={setBankPage} />
          </Stack>}
        </Section>)}
        {!locked && <Button variant="outlined" sx={{ alignSelf: 'flex-start' }} onClick={() => change((v) => { v.sections.push({ id: crypto.randomUUID(), title: 'New section', questions: [] }); return v })}>Add section</Button>}
      </Stack>
      {wide && !locked && <Box component="aside" sx={{ position: 'sticky', top: 88, maxHeight: 'calc(100vh - 104px)', overflowY: 'auto', borderLeft: '1px solid', borderColor: 'divider', pl: 3, pt: 2.5 }}>
        {panel || <Typography color="text.secondary">Choose a question to change its settings.</Typography>}
      </Box>}
    </Box>}

    {!wide && <Drawer anchor="bottom" open={sheet && Boolean(panel)} onClose={() => setSheet(false)} PaperProps={{ role: 'dialog', 'aria-label': 'Question settings', sx: { maxHeight: '85vh', p: 2.5 } }}>
      <Stack spacing={2.5}>
        {panel}
        <Button variant="contained" onClick={() => setSheet(false)}>Done</Button>
      </Stack>
    </Drawer>}
  </>
}
export default function AssessmentBuilderPage() {
  const { id } = useParams()
  const resource = useResource('/v1/assessments/' + id)
  const [saved, setSaved] = useState({})
  const title = saved.id === id ? saved.title : resource.data?.title
  return <CreatorShell title={title || 'Assessment builder'} subtitle={title ? 'Assessment builder' : undefined}>
    <ResourceState resource={resource}>{resource.data && <Editor key={id} initial={resource.data} onTitle={(title) => setSaved({ id, title })} />}</ResourceState>
  </CreatorShell>
}
