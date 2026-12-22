import { Box, Typography } from '@mui/material'
import PublicLayout from './PublicLayout'
import { usePageTitle } from '../hooks/usePageTitle'

export default function PublicContentPage({ title, updated = 'December 22, 2026', children }) {
  usePageTitle(title)
  return <PublicLayout><Box component="main" sx={{ py: { md: 6 }, px: { md: 3 } }}>
    <Box component="article" className="print-paper" sx={{ maxWidth: 800, mx: 'auto', bgcolor: 'background.paper', border: { md: '1px solid' }, borderColor: { md: 'divider' }, borderRadius: { md: 1 }, px: { xs: 2.5, md: 6 }, py: { xs: 4, md: 5 } }}>
      <Box sx={{ borderBottom: '3px solid', borderColor: 'text.primary', pb: 2 }}>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '1.8rem', md: '2.4rem' }, mb: 1 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">Last updated: {updated}</Typography>
      </Box>
      <Box sx={{ mt: 3, '& h2': { mt: 4 }, '& p, & li': { lineHeight: 1.75 } }}>{children}</Box>
    </Box>
  </Box></PublicLayout>
}
