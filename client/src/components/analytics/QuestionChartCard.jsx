import { useState } from 'react'
import { Box, Button, Stack, Typography } from '@mui/material'
import { Section } from '../ui'
import { OPT_OUT } from '../../services/answers'
import { useFirstSeen } from '../../hooks/useFirstSeen'

// One question's answers as labelled bars, with the same numbers as a table.
export default function QuestionChartCard({ title, chart }) {
  const [table, setTable] = useState(false)
  const top = Math.max(1, ...chart.rows.map((row) => row.count))
  const [bars, seen] = useFirstSeen()
  const width = (row) => row.count ? Math.max(3, (row.count / top) * 100) + '%' : 0
  return <Section title={title} actions={<Button size="small" variant="outlined" onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show table'}</Button>}>
    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 2, sm: 4 } }}>
    {chart.average !== null && <Box sx={{ flex: '0 0 auto' }}>
      <Typography variant="h3" component="p">{chart.average}</Typography>
      <Typography variant="body2" color="text.secondary">average of {chart.max}</Typography>
    </Box>}
    <Box sx={{ flex: 1, minWidth: 0 }}>
    {table ? <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', '& th, & td': { textAlign: 'left', py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }, '& td + td, & th + th': { textAlign: 'right' } }}>
      <thead><tr><th scope="col">Answer</th><th scope="col">People</th><th scope="col">Share</th></tr></thead>
      <tbody>{chart.rows.map((row) => <tr key={row.value}><td>{row.label}</td><td>{row.count}</td><td>{row.percent}%</td></tr>)}</tbody>
    </Box> : <Stack ref={bars} component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {chart.rows.map((row) => <Box component="li" key={row.value} title={`${row.label}: ${row.count} (${row.percent}%)`}
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr auto', sm: 'minmax(80px, 180px) 1fr 96px' }, gridTemplateAreas: { xs: '"name count" "bar bar"', sm: '"name bar count"' }, alignItems: 'center', columnGap: 1.5, rowGap: 0.5 }}>
        <Typography variant="body2" sx={{ gridArea: 'name', overflowWrap: 'anywhere' }}>{row.label}</Typography>
        <Box sx={{ gridArea: 'bar', height: 14, borderLeft: '1px solid', borderColor: 'brand.control' }} aria-hidden="true">
          <Box sx={{ height: '100%', borderRadius: '0 4px 4px 0', bgcolor: row.value === OPT_OUT ? 'brand.control' : 'primary.main',
            width: seen ? width(row) : 0, transition: 'width 350ms ease-out', '@media print': { width: width(row) } }} />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ gridArea: 'count', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.count} · {row.percent}%</Typography>
      </Box>)}
    </Stack>}
    </Box>
    </Box>
  </Section>
}
