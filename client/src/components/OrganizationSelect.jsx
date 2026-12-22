import { MenuItem, TextField } from '@mui/material'
import { useResource } from '../hooks/useResource'
import { label as roleName } from '../services/labels'

export default function OrganizationSelect({ label = 'Organization', value, onChange, emptyLabel, revision = 0 }) {
  const resource = useResource('/v1/organizations?revision=' + revision)
  const organizations = resource.data || []
  // MUI refuses a value that is not yet among the options.
  const known = organizations.some((o) => o.id === value)
  return <TextField select fullWidth label={label} value={known ? value : ''} onChange={(e) => onChange(e.target.value)} error={Boolean(resource.error)}
    helperText={resource.error?.message || (resource.data && organizations.length === 0 ? 'You do not belong to an organization yet.' : '')}>
    {emptyLabel && <MenuItem value="">{emptyLabel}</MenuItem>}
    {organizations.map((o) => <MenuItem key={o.id} value={o.id}>{o.name} ({roleName(o.org_role)})</MenuItem>)}
  </TextField>
}
