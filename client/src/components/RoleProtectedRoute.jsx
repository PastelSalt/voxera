import ProtectedRoute from './ProtectedRoute'
export default function RoleProtectedRoute({ children, roles = ['platform_admin'] }) {
  return <ProtectedRoute roles={roles}>{children}</ProtectedRoute>
}
