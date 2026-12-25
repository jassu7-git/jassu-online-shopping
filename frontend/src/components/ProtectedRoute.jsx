import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 0', textAlign: 'center' }}>
        <div className="spinner" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="container" style={{ padding: '64px 20px' }}>
        <div className="empty-state">
          <h2 style={{ color: '#0f172a', marginBottom: 8 }}>Admin Access Required</h2>
          <p>You do not have permission to view the Admin Dashboard.</p>
        </div>
      </div>
    )
  }

  return children
}
