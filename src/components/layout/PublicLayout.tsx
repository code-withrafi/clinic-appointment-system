import { Link, Outlet } from 'react-router-dom'

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-white text-[#101922]">
      <header className="border-b border-[#CABFAA]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-bold">
            CarePoint
          </Link>

          <div className="flex items-center gap-5 text-sm">
            <Link to="/doctors" className="hover:text-[#A44829]">
              Doctors
            </Link>
            <Link to="/login" className="hover:text-[#A44829]">
              Log in
            </Link>
            <Link
              to="/book"
              className="rounded-lg bg-[#A44829] px-4 py-2 font-semibold text-white"
            >
              Book Appointment
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="border-t border-[#CABFAA] px-6 py-6 text-center text-sm text-[#57606D]">
        CarePoint Clinic Appointment System
      </footer>
    </div>
  )
}
