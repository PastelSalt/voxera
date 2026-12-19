import { useState } from 'react'
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import ResourceState from '../components/ResourceState'
import PageControls from '../components/PageControls'
import { useResource } from '../hooks/useResource'
import { questionTypes } from '../services/builderService'
import { jsonRequest } from '../services/api'
export default function QuestionBankPage() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [title, setTitle] = useState('')
  const [type, setType] = useState(questionTypes[0])
  const [options, setOptions] = useState('')
  const [tags, setTags] = useState('')
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const resource = useResource('/v1/questions?q=' + encodeURIComponent(query) + '&page=' + page)
  const run = async (path, method, data) => {
    try { await jsonRequest(path, method, data); resource.reload(); setError('') } catch (err) { setError(err.message) }
  }
  const save = async () => {
    try {
      await jsonRequest('/v1/questions' + (editing ? '/' + editing : ''), editing ? 'PATCH' : 'POST', {
        title, question_type: type, default_options_json: { options: options.split('\n').filter(Boolean) },
        tags: tags.split(',').map((v) => v.trim()).filter(Boolean),
      })
      resource.reload(); setTitle(''); setOptions(''); setTags(''); setEditing(null); setError('')
    } catch (err) { setError(err.message) }
  }
  const edit = (q) => {
    let config = q.default_options_json || {}
    if (typeof config === 'string') config = JSON.parse(config)
    let nextTags = q.tags || []
    if (typeof nextTags === 'string') nextTags = JSON.parse(nextTags)
    setEditing(q.id); setTitle(q.title); setType(q.question_type); setOptions((config.options || []).join('\n')); setTags(nextTags.join(', '))
  }
  return <CreatorShell title="Question bank"><Stack spacing={2}>
    {error && <Alert severity="error">{error}</Alert>}
    <TextField label="Search questions" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
    <TextField label="Question wording" value={title} onChange={(e) => setTitle(e.target.value)} />
    <TextField select label="Question type" value={type} onChange={(e) => setType(e.target.value)}>{questionTypes.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField>
    <TextField label="Options, one per line" multiline value={options} onChange={(e) => setOptions(e.target.value)} />
    <TextField label="Tags, comma separated" value={tags} onChange={(e) => setTags(e.target.value)} />
    <Button disabled={!title.trim()} onClick={save}>{editing ? 'Update definition' : 'Save definition'}</Button>
    {editing && <Button onClick={() => { setEditing(null); setTitle(''); setOptions(''); setTags('') }}>Cancel edit</Button>}
    <ResourceState resource={resource}>{resource.data?.data?.map((q) => <Card key={q.id}><CardContent>
      <Typography>{q.title} · {q.question_type} · Used {q.usage_count} times</Typography>
      <Button onClick={() => edit(q)}>Edit</Button>
      <Button onClick={() => run('/v1/questions/' + q.id, 'PATCH', { archived: true })}>Archive</Button>
      <Button color="error" onClick={() => run('/v1/questions/' + q.id, 'DELETE')}>Delete</Button>
    </CardContent></Card>)}<PageControls data={resource.data} onPage={setPage} /></ResourceState>
  </Stack></CreatorShell>
}
