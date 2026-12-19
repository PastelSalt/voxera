import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Container, Stack, Typography } from '@mui/material'
import BrandLogo from './BrandLogo'

const links = [['Privacy architecture', '/privacy-architecture'], ['Help', '/help'], ['Privacy', '/privacy'], ['Terms', '/terms']]
export default function PublicFooter() { return <Box component="footer" className="public-footer" sx={{ py: 4, bgcolor: '#fff', borderTop: '1px solid #F2E5DF' }}><Container maxWidth="lg"><Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems={{ sm: 'center' }} justifyContent="space-between"><BrandLogo size={32} showTagline /><Stack direction="row" flexWrap="wrap">{links.map(([label, to]) => <Button key={to} component={RouterLink} to={to} size="small" color="inherit">{label}</Button>)}</Stack></Stack><Typography variant="caption" color="text.secondary" display="block" mt={2}>Voxera helps teams collect assessment feedback with clearly explained privacy modes.</Typography></Container></Box> }
