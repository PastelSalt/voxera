import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
export default function RoleProtectedRoute({ children, roles = ['platform_admin'] }) { const { user, status } = useAuth(); if (status === 'loading') return null; if (!user) return <Navigate to="/login" replace />; return roles.some((role) => user.roles?.includes(role)) ? children : <Navigate to="/forbidden" replace /> }
