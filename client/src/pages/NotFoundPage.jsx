import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Card, CardContent, Container, Typography } from '@mui/material'

export function NotFoundPage() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        display: 'grid',
        placeItems: 'center',
        p: 2,
      }}
    >
      <Container maxWidth="xs">
        <Card sx={{ textAlign: 'center', p: 2 }}>
          <CardContent>
            <Typography variant="h2" color="primary.main" mb={1}>
              404
            </Typography>
            <Typography variant="h5" mb={1}>
              Page not found
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              The Voxera route you requested does not exist or has moved.
            </Typography>
            <Button component={RouterLink} to="/" variant="contained" color="primary">
              Return to Landing Page
            </Button>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}

export default NotFoundPage
