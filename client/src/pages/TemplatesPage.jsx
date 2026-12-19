import { Link as RouterLink } from 'react-router-dom'
import { useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import CreatorShell from '../components/CreatorShell'
import { listTemplates, importTemplate, saveTemplates } from '../services/templateService'
export default function TemplatesPage() {
 const [templates, setTemplates] = useState(listTemplates()); const [notice, setNotice] = useState('')
 const importJson = async (file) => { if (!file) return; if (file.size > 2 * 1024 * 1024) { setNotice('Template JSON must be 2 MB or smaller.'); return }
  try { const data = importTemplate(await file.text()); const next = [...templates, { id: `import-${Date.now()}`, title: data.title || 'Imported template', versions: [{ version: 'v1.0', summary: 'Imported draft', sections: data.sections }] }]; setTemplates(next); saveTemplates(next); setNotice('Template imported as a local draft.') }
  catch (error) { setNotice(error.message || 'Could not import this JSON.') }
 }
 return <CreatorShell title="Templates"><Stack spacing={2}>{notice && <Alert>{notice}</Alert>}<Button component="label" variant="contained">Import template JSON<input hidden type="file" accept=".json,application/json" onChange={(e) => importJson(e.target.files?.[0])} /></Button>{templates.map((template) => <Card key={template.id}><CardContent><Typography variant="h6">{template.title}</Typography><Typography color="text.secondary">{template.versions.at(-1)?.version} · immutable published versions</Typography><Button component={RouterLink} to={`/templates/${template.id}`}>View history</Button><Button component={RouterLink} to={`/templates/${template.id}/edit`}>New version</Button></CardContent></Card>)}</Stack></CreatorShell>
}
