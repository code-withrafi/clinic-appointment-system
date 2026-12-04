import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Stethoscope,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import SiteFooter from './SiteFooter'
import HealthBot from '../home/HealthBot'
import PageTransition from './PageTransition'
import logo from '../../assets/logo.png'

type AccountMenuProps = {
  fullName: string
  role: 'patient' | 'admin'
  isAdmin: boolean
  accountMenuOpen: boolean
  setAccountMenuOpen: (open: boolean) => void
  closeMenus: () => void
  handleSignOut: () => void
}

function AccountMenu({
  fullName,
  role,
  isAdmin,
  accountMenuOpen,
  setAccountMenuOpen,
  closeMenus,
  handleSignOut,
}: AccountMenuProps) {
  return (
    <details
      className="relative ml-2"
      open={accountMenuOpen}
      onToggle={(event) =>
        setAccountMenuOpen(event.currentTarget.open)
      }
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-[#DCE5E2] px-3 py-2 transition hover:bg-[#F8FAF9]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D5E6E4] text-[#101922]">
          <UserRound size={18} />
        </span>

        <span className="max-w-28 truncate text-sm font-semibold">
          {fullName || 'My Account'}
        </span>

        <ChevronDown size={16} className="text-[#57606D]" />
      </summary>

      <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-[#DCE5E2] bg-white p-2 shadow-lg">
        <div className="border-b border-[#E8ECEA] px-3 py-3">
          <p className="truncate text-sm font-semibold">
            {fullName || 'Account'}
          </p>
          <p className="mt-1 text-xs capitalize text-[#57606D]">
            {role || 'User'}
          </p>
        </div>

        <Link
          to="/profile"
          onClick={closeMenus}
          className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-[#F1F5F3]"
        >
          <UserRound size={17} />
          My Profile
        </Link>

        <Link
          to={isAdmin ? '/admin' : '/patient/dashboard'}
          onClick={closeMenus}
          className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-[#F1F5F3]"
        >
          <LayoutDashboard size={17} />
          {isAdmin ? 'Admin Dashboard' : 'Patient Dashboard'}
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-700 hover:bg-red-50"
        >
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </details>
  )
}

export default function PublicLayout() {
  const { session, profile, loading, signOut } = useAuth()
  const navigate = useNavigate()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)

  const isAdmin = profile?.role === 'admin'
  const isPatient = profile?.role === 'patient'

  const navLink =
    'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#57606D] transition hover:bg-[#F1F5F3] hover:text-[#A44829]'

  function closeMenus() {
    setMobileMenuOpen(false)
    setAccountMenuOpen(false)
  }

  async function handleSignOut() {
    setSignOutError('')

    try {
      await signOut()
      closeMenus()
      navigate('/login', { replace: true })
    } catch (error) {
      setSignOutError(
        error instanceof Error
          ? error.message
          : 'Could not sign out. Please try again.',
      )
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#101922]">
      <header className="sticky top-0 z-40 border-b border-[#DCE5E2] bg-white/95 backdrop-blur">
        <nav
          className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
          aria-label="Main navigation"
        >
          <Link
            to={isAdmin ? '/admin' : '/'}
            className="flex shrink-0 items-center"
            onClick={closeMenus}
            aria-label="CarePoint home"
          >
            <img
              src={logo}
              alt="CarePoint logo"
              className="h-12 w-45 object-contain"
            />
          </Link>

          {/* Desktop navigation */}
          <div className="hidden items-center gap-1 lg:flex">
            {!session && (
              <>
                <Link to="/" className={navLink}>
                  Home
                </Link>

                <Link to="/doctors" className={navLink}>
                  Doctors
                </Link>

                <Link to="/login" className={navLink}>
                  <LogIn size={17} />
                  Log in
                </Link>

                <Link to="/register" className={navLink}>
                  Register
                </Link>

                <Link
                  to="/book"
                  className="ml-2 inline-flex items-center gap-2 rounded-xl bg-[#A44829] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#87391F]"
                >
                  <CalendarDays size={17} />
                  Book Appointment
                </Link>
              </>
            )}

            {isPatient && (
              <>
                <Link to="/doctors" className={navLink}>
                  <Stethoscope size={17} />
                  Doctors
                </Link>

                <Link to="/patient/appointments" className={navLink}>
                  <CalendarDays size={17} />
                  My Appointments
                </Link>

                <Link to="/book" className={navLink}>
                  <CalendarDays size={17} />
                  Book Appointment
                </Link>
              </>
            )}

            {isAdmin && (
              <>
                <Link to="/admin" className={navLink}>
                  <LayoutDashboard size={17} />
                  Dashboard
                </Link>

                <Link to="/admin/appointments" className={navLink}>
                  <CalendarDays size={17} />
                  Appointments
                </Link>

                <Link to="/admin/doctors" className={navLink}>
                  <Stethoscope size={17} />
                  Manage Doctors
                </Link>

                <Link to="/admin/patients" className={navLink}>
                  <Users size={17} />
                  Patients
                </Link>

                <Link to="/admin/schedules" className={navLink}>
                  <ClipboardList size={17} />
                  Schedules
                </Link>
              </>
            )}

            {session && loading && (
              <span className="px-3 py-2 text-sm text-[#57606D]">
                Loading account...
              </span>
            )}

            {session && !loading && profile && (
              <AccountMenu
                fullName={profile.full_name || ''}
                role={profile.role as 'patient' | 'admin'}
                isAdmin={isAdmin}
                accountMenuOpen={accountMenuOpen}
                setAccountMenuOpen={setAccountMenuOpen}
                closeMenus={closeMenus}
                handleSignOut={() => void handleSignOut()}
              />
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            className="rounded-lg border border-[#DCE5E2] p-2 text-[#101922] lg:hidden"
            aria-label={
              mobileMenuOpen
                ? 'Close navigation menu'
                : 'Open navigation menu'
            }
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </nav>

        {/* Mobile navigation */}
        {mobileMenuOpen && (
          <div className="border-t border-[#DCE5E2] bg-white px-4 py-3 lg:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {!session && (
                <>
                  <Link
                    to="/"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    Home
                  </Link>

                  <Link
                    to="/doctors"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    Doctors
                  </Link>

                  <Link
                    to="/login"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <LogIn size={17} />
                    Log in
                  </Link>

                  <Link
                    to="/register"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    Register
                  </Link>

                  <Link
                    to="/book"
                    className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#A44829] px-4 py-3 text-sm font-semibold text-white"
                    onClick={closeMenus}
                  >
                    <CalendarDays size={17} />
                    Book Appointment
                  </Link>
                </>
              )}

              {isPatient && (
                <>
                  <Link
                    to="/doctors"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <Stethoscope size={17} />
                    Doctors
                  </Link>

                  <Link
                    to="/patient/appointments"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <CalendarDays size={17} />
                    My Appointments
                  </Link>

                  <Link
                    to="/book"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <CalendarDays size={17} />
                    Book Appointment
                  </Link>
                </>
              )}

              {isAdmin && (
                <>
                  <Link
                    to="/admin"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <LayoutDashboard size={17} />
                    Admin Dashboard
                  </Link>

                  <Link
                    to="/admin/appointments"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <CalendarDays size={17} />
                    Appointments
                  </Link>

                  <Link
                    to="/admin/doctors"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <Stethoscope size={17} />
                    Manage Doctors
                  </Link>

                  <Link
                    to="/admin/patients"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <Users size={17} />
                    Patients
                  </Link>

                  <Link
                    to="/admin/schedules"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <ClipboardList size={17} />
                    Schedules
                  </Link>
                </>
              )}

              {session && loading && (
                <p className="px-3 py-2 text-sm text-[#57606D]">
                  Loading account...
                </p>
              )}

              {session && !loading && profile && (
                <>
                  <div className="mt-2 border-t border-[#E8ECEA] pt-3">
                    <p className="px-3 text-sm font-semibold">
                      {profile.full_name || 'My Account'}
                    </p>
                    <p className="px-3 pt-1 text-xs capitalize text-[#57606D]">
                      {profile.role}
                    </p>
                  </div>

                  <Link
                    to="/profile"
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <UserRound size={17} />
                    My Profile
                  </Link>

                  <Link
                    to={isAdmin ? '/admin' : '/patient/dashboard'}
                    className={navLink}
                    onClick={closeMenus}
                  >
                    <LayoutDashboard size={17} />
                    {isAdmin ? 'Admin Dashboard' : 'Patient Dashboard'}
                  </Link>

                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className={`${navLink} w-full text-left text-red-700`}
                  >
                    <LogOut size={17} />
                    Sign Out
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {signOutError && (
          <p
            role="alert"
            className="border-t border-red-200 bg-red-50 px-4 py-2 text-center text-sm text-red-800"
          >
            {signOutError}
          </p>
        )}
      </header>

      <main>
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      {/* HealthBot: visitors and patients only; never admins */}
      {!loading && (!session || isPatient) && <HealthBot />}

      <SiteFooter />
    </div>
  )
}