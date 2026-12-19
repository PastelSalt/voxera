import { Navigate } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { useAuth } from '../context/useAuth'
import { safeStorageGet } from '../utils/safeStorage'
export default function GuestOnlyRoute({ children }) { const { user, status } = useAuth(); if (status === 'loading' && safeStorageGet('voxera.auth-hint')) return <Box minHeight="100vh" display="grid" sx={{ placeItems: 'center' }}><CircularProgress aria-label="Checking sign in" /></Box>; return user ? <Navigate to="/dashboard" replace /> : children }
