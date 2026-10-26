import { Link } from 'react-router-dom'
import { ArrowUpRight, HeartPulse, Stethoscope } from 'lucide-react'

export default function SiteFooter() {
  return (
    <footer className="border-t border-[#DCE5E2] bg-[#F5F8F6]">
      <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8 lg:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-3"
              aria-label="CarePoint home"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D5E6E4] text-[#A44829]">
                <Stethoscope size={23} />
              </span>

              <span className="text-xl font-bold tracking-tight text-[#101922]">
                CarePoint
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-[#57606D]">
              Making clinic appointments easier to discover, arrange,
              and manage. Your journey toward better-organized care
              starts here.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#426C67]">
              <HeartPulse size={17} />
              Care begins with a simple step.
            </div>
          </div>

          <div>
            <h3 className="font-bold text-[#101922]">
              Explore
            </h3>

            <ul className="mt-4 space-y-3 text-sm text-[#57606D]">
              <li>
                <Link
                  to="/"
                  className="transition hover:text-[#A44829]"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/doctors"
                  className="transition hover:text-[#A44829]"
                >
                  Find a Doctor
                </Link>
              </li>
              <li>
                <Link
                  to="/services"
                  className="transition hover:text-[#A44829]"
                >
                  Our Services
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-[#101922]">
              Patient resources
            </h3>

            <ul className="mt-4 space-y-3 text-sm text-[#57606D]">
              <li>
                <Link
                  to="/book"
                  className="inline-flex items-center gap-1 transition hover:text-[#A44829]"
                >
                  Book an Appointment
                  <ArrowUpRight size={14} />
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="transition hover:text-[#A44829]"
                >
                  Patient Login
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="transition hover:text-[#A44829]"
                >
                  Create an Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#DCE5E2] pt-6 text-xs leading-5 text-[#57606D] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} CarePoint Clinic Appointment System | NexGenDev.All rights reserved.
          </p>
          <p>Designed to make appointment management simpler.</p>
        </div>
      </div>
    </footer>
  )
}