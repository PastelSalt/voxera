import { useState } from 'react'
import { Alert, Button, Chip, MenuItem, TextField } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import ConfirmActionDialog from '../components/ConfirmActionDialog'
import { ActionMenu, EmptyState, FormDialog, Row, Rows, Section, Toolbar } from '../components/ui'
import { useResource } from '../hooks/useResource'
import { bankConfig, defaultConfig, questionTypes } from '../services/builderService'
import { cleanConfig } from '../services/builderRules'
import { AnswerSettings, ChoiceFields } from '../components/builder/QuestionFields'
import { label } from '../services/labels'
import { jsonRequest } from '../services/api'
import { useToast } from '../providers/useToast'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'

const tagList = (tags) => typeof tags === 'string' ? JSON.parse(tags) : tags || []

export default function QuestionBankPage() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [type, setType] = useState(questionTypes[0])
  const [config, setConfig] = useState({})
  const [tags, setTags] = useState('')
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [error, setError] = useState('')
  const resource = useResource('/v1/questions?q=' + encodeURIComponent(query) + '&page=' + page)
  const change = (fn) => setConfig((current) => { const next = { ...current }; fn(next); return next })
  const notify = useToast()
  const run = async (path, method, data) => {
    try { await jsonRequest(path, method, data); resource.reload(); setError(''); notify(method === 'DELETE' ? 'Question deleted.' : 'Question archived.', 'success') } catch (err) { setError(err.message) }
  }
  const save = async () => {
    try {
      await jsonRequest('/v1/questions' + (editing ? '/' + editing : ''), editing ? 'PATCH' : 'POST', {
        title, question_type: type, default_options_json: cleanConfig(config),
        tags: tags.split(',').map((v) => v.trim()).filter(Boolean),
      })
      resource.reload(); setOpen(false); setError(''); notify('Question saved.', 'success')
    } catch (err) { setError(err.message) }
  }
  const add = () => { setEditing(null); setTitle(''); setType(questionTypes[0]); setConfig(defaultConfig(questionTypes[0])); setTags(''); setError(''); setOpen(true) }
  const edit = (q) => {
    setEditing(q.id); setTitle(q.title); setType(q.question_type); setConfig(bankConfig(q.question_type, q.default_options_json)); setTags(tagList(q.tags).join(', ')); setError(''); setOpen(true)
  }
  const addButton = <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={add}>New question</Button>
  return <CreatorShell title="Question bank" description="Questions you can add to any assessment">
    <Toolbar actions={addButton}>
      <TextField size="small" label="Search questions" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} sx={{ minWidth: { xs: 260, sm: 320 } }} />
    </Toolbar>
    {error && !open && <Alert severity="error">{error}</Alert>}
    <ResourceState resource={resource}>
      {resource.data?.data?.length === 0 ? (query ? <EmptyState title="No questions match your search" icon={SearchOffRoundedIcon} action={<Button variant="outlined" color="inherit" onClick={() => { setQuery(''); setPage(1) }}>Clear search</Button>}>Try other words, or clear the search to see them all.</EmptyState>
        : <EmptyState title="No saved questions yet" action={addButton}>Save wording you use often and add it from the builder.</EmptyState>) :
        <Section><Rows label="Questions">{resource.data?.data?.map((q) => <Row key={q.id} title={q.title}
          meta={<><span>{label(q.question_type)}</span><span>Used {q.usage_count} {q.usage_count === 1 ? 'time' : 'times'}</span>{tagList(q.tags).map((tag) => <Chip key={tag} size="small" label={tag} />)}</>}
          actions={<>
            <Button size="small" variant="outlined" color="inherit" onClick={() => edit(q)}>Edit</Button>
            <ActionMenu label={'More actions for ' + q.title} items={[
              { label: 'Archive', onClick: () => run('/v1/questions/' + q.id, 'PATCH', { archived: true }) },
              { label: 'Delete', danger: true, icon: DeleteRoundedIcon, onClick: () => setRemoving(q) },
            ]} />
          </>} />)}</Rows></Section>}
      <PageControls data={resource.data} onPage={setPage} />
    </ResourceState>
    <FormDialog open={open} title={editing ? 'Edit question' : 'New question'} submitLabel={editing ? 'Update definition' : 'Save definition'} disabled={!title.trim()} onClose={() => setOpen(false)} onSubmit={save}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField autoFocus label="Question wording" value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextField select label="Question type" value={type} onChange={(e) => { setType(e.target.value); setConfig(defaultConfig(e.target.value)) }}>{questionTypes.map((v) => <MenuItem key={v} value={v}>{label(v)}</MenuItem>)}</TextField>
      <ChoiceFields type={type} config={config} onChange={change} />
      <AnswerSettings type={type} config={config} onChange={change} />
      <TextField label="Tags, comma separated" value={tags} onChange={(e) => setTags(e.target.value)} />
    </FormDialog>
    <ConfirmActionDialog open={Boolean(removing)} title="Delete this question?" confirmLabel="Delete question" variant="destructive"
      onClose={() => setRemoving(null)} onConfirm={() => run('/v1/questions/' + removing.id, 'DELETE')}>
      “{removing?.title}” is removed from your bank. Assessments that already use it keep their copy.
    </ConfirmActionDialog>
  </CreatorShell>
}
