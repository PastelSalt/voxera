import { useState } from 'react'
import { Autocomplete, TextField } from '@mui/material'
import { useResource } from '../hooks/useResource'

// Creators choose by title; nobody has to copy an identifier from an address bar.
export default function AssessmentPicker({ label, value, onChange, multiple = false, executionMode }) {
  const [search, setSearch] = useState('')
  const query = new URLSearchParams({ per_page: '50', ...(search ? { q: search } : {}), ...(executionMode ? { execution_mode: executionMode } : {}) })
  const resource = useResource('/v1/assessments?' + query)
  return <Autocomplete multiple={multiple} value={value} options={resource.data?.data || []} loading={resource.loading}
    filterOptions={(options) => options} getOptionLabel={(item) => item.title} getOptionKey={(item) => item.id}
    isOptionEqualToValue={(a, b) => a.id === b.id} onChange={(_, next) => onChange(next)}
    onInputChange={(_, text, reason) => { if (reason === 'input') setSearch(text) }}
    noOptionsText={resource.error ? resource.error.message : 'No assessments found'}
    renderInput={(params) => <TextField {...params} label={label} />} />
}
