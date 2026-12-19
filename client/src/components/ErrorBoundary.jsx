import { Component } from 'react'
import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'

export default class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) { if (import.meta.env.DEV) console.error('UI boundary caught an error', error?.name) }
  render() {
    if (!this.state.failed) return this.props.children
    return <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, bgcolor: 'background.default' }}><Card sx={{ maxWidth: 480 }}><CardContent sx={{ p: 4 }}><Typography color="primary" variant="overline">Something went wrong</Typography><Typography variant="h5" mb={1}>Something unexpected happened</Typography><Typography color="text.secondary" mb={3}>Your supported local drafts remain on this device. You can try again or return home.</Typography><Stack direction="row" flexWrap="wrap" gap={1}><Button variant="contained" onClick={() => this.setState({ failed: false })}>Try Again</Button><Button onClick={() => window.location.reload()}>Reload App</Button><Button component={RouterLink} to="/">Return Home</Button></Stack></CardContent></Card></Box>
  }
}
