
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'

import PublicLayout from './components/layout/PublicLayout'

import HomePage from './pages/HomePage'
import PlaceholderPage from './pages/PlaceholderPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

import DoctorsPage from './pages/DoctorsPage'
import DoctorProfilePage from './pages/DoctorProfilePage'
import BookingPage from './pages/BookingPage'
import ProfilePage from './pages/ProfilePage'

import PatientDashboardPage from './pages/patient/PatientDashboardPage'

import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminAppointmentsPage from './pages/admin/AdminAppointmentsPage'
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage'
import AdminPatientsPage from './pages/admin/AdminPatientsPage'
import AdminSchedulesPage from './pages/admin/AdminSchedulesPage'

import ProtectedRoute from './routes/ProtectedRoute'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            {/* Public pages */}
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<PlaceholderPage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/doctors/:id" element={<DoctorProfilePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/book" element={<BookingPage />} />

            {/* Password recovery pages - no login required */}
            <Route
              path="/forgot-password"
              element={<ForgotPasswordPage />}
            />
            <Route
              path="/reset-password"
              element={<ResetPasswordPage />}
            />

            {/* Authenticated patient and admin pages */}
            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<ProfilePage />} />

              <Route
                path="/patient/dashboard"
                element={<PatientDashboardPage />}
              />

              <Route
                path="/patient/appointments"
                element={<PatientDashboardPage />}
              />
            </Route>

            {/* Admin-only pages */}
            <Route element={<ProtectedRoute requireAdmin />}>
              <Route path="/admin" element={<AdminDashboardPage />} />

              <Route
                path="/admin/appointments"
                element={<AdminAppointmentsPage />}
              />

              <Route
                path="/admin/doctors"
                element={<AdminDoctorsPage />}
              />

              <Route
                path="/admin/patients"
                element={<AdminPatientsPage />}
              />

              <Route
                path="/admin/schedules"
                element={<AdminSchedulesPage />}
              />
            </Route>

            {/* Fallback page */}
            <Route path="*" element={<PlaceholderPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
