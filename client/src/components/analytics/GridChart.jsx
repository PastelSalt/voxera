import { useState } from 'react'
import { Box, Button, Stack, Typography } from '@mui/material'
import { Section } from '../ui'
import { rampFor } from '../../tokens'
import { useFirstSeen } from '../../hooks/useFirstSeen'

// Read aloud but not seen. The sizes are strings because a bare 1 means 100% to MUI.
const hidden = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }
// Declined answers are not a point on the scale, so they are hatched rather than shaded.
const hatched = 'repeating-linear-gradient(45deg, #C3C9DE 0 3px, #FFFFFF 3px 6px)'

// One grid question: a bar for each row, split by the answers from first (light) to last (dark).
export default function GridChart({ title, stack }) {
  const [table, setTable] = useState(false)
  const [bars, seen] = useFirstSeen()
  const ramp = rampFor(stack.columns.filter((c) => !c.optOut).length)
  const paint = (index) => stack.columns[index].optOut ? { background: hatched, color: 'text.primary' } : { bgcolor: ramp[index].bg, color: ramp[index].fg }
  const said = (row) => row.total ? row.segments.map((c) => `${c.label} ${c.count} (${c.percent}%)`).join(', ') : 'no answers'
  return <Section title={title} actions={<Button size="small" variant="outlined" onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show table'}</Button>}>
    {table ? <Box sx={{ overflowX: 'auto' }}>
      <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', '& th, & td': { py: 0.75, px: 1, borderBottom: '1px solid', borderColor: 'divider', textAlign: 'right' }, '& th:first-of-type': { textAlign: 'left', pl: 0 } }}>
        <thead><tr><th scope="col">Row</th>{stack.columns.map((c) => <th key={c.value} scope="col">{c.label}</th>)}</tr></thead>
        <tbody>{stack.rows.map((row) => <tr key={row.title}><th scope="row">{row.title}</th>{row.segments.map((c) => <td key={c.value}>{c.count}</td>)}</tr>)}</tbody>
      </Box>
    </Box> : <Stack ref={bars} spacing={1.5}>
      <Box component="ul" aria-label="Key" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, listStyle: 'none', m: 0, p: 0 }}>
        {stack.columns.map((column, index) => <Box component="li" key={column.value} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box aria-hidden="true" sx={{ width: 14, height: 14, border: '1px solid', borderColor: 'brand.control', ...paint(index) }} />
          <Typography variant="body2">{column.label}</Typography>
        </Box>)}
      </Box>
      {stack.rows.map((row) => <Box key={row.title} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(80px, 180px) 1fr' }, alignItems: 'center', columnGap: 1.5, rowGap: 0.5 }}>
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{row.title}</Typography>
        <Box aria-hidden="true" sx={{ display: 'flex', gap: '2px', height: 28,
          clipPath: seen ? 'inset(0)' : 'inset(0 100% 0 0)', transition: 'clip-path 350ms 150ms ease-out', '@media print': { clipPath: 'none' } }}>
          {row.total ? row.segments.map((segment, index) => segment.count > 0 && <Box key={segment.value} title={`${row.title}, ${segment.label}: ${segment.count} (${segment.percent}%)`}
            sx={{ flex: segment.count + ' 1 0', minWidth: 4, display: 'grid', placeItems: 'center', overflow: 'hidden', fontSize: '0.8rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', ...paint(index) }}>
            {segment.percent >= 8 && <Box component="span" sx={stack.columns[index].optOut ? { bgcolor: 'background.paper', px: 0.5 } : undefined}>{segment.percent}%</Box>}
          </Box>) : <Typography variant="body2" color="text.secondary" sx={{ alignSelf: 'center' }}>No answers</Typography>}
        </Box>
        <Box component="span" sx={hidden}>{row.title}: {said(row)}</Box>
      </Box>)}
    </Stack>}
  </Section>
}
