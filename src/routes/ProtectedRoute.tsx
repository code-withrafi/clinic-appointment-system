import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function ProtectedRoute({
  requireAdmin = false,
}: {
  requireAdmin?: boolean
}) {
  const { session, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-[#57606D]">Checking your account...</p>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold">Profile unavailable</h1>
        <p className="mt-3 text-[#57606D]">
          Your account profile could not be loaded. Please try signing out
          and signing in again, or contact the administrator.
        </p>
      </div>
    )
  }

  if (requireAdmin && profile.role !== 'admin') {
    return <Navigate to="/patient/dashboard" replace />
  }

  if (!requireAdmin && profile.role === 'admin') {
    // Admins can still visit patient routes if desired.
    // Remove this branch if admins should be allowed there.
  }

  return <Outlet />
}
