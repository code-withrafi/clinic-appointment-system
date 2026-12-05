import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  HeartPulse,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import Reveal from '../ui/Reveal'

export default function CTASection() {
  return (
    <section className="bg-white px-6 py-16 sm:px-8 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#173B39] px-6 py-10 shadow-[0_30px_80px_rgb(23_59_57_/_25%)] sm:px-8 sm:py-10 lg:px-12 lg:py-12">
            {/* Decorative background elements */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 -z-10 h-80 w-80 rounded-full border-[40px] border-white/[0.06]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-12 -z-10 h-52 w-52 rounded-full border border-white/[0.08]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 right-[20%] -z-10 h-72 w-72 rounded-full bg-[#426C67]/35 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 bottom-0 -z-10 h-56 w-56 rounded-full bg-[#A44829]/15 blur-3xl"
            />

            {/* Heartbeat line, echoing the badge icon */}
            <svg
              aria-hidden="true"
              viewBox="0 0 800 80"
              fill="none"
              preserveAspectRatio="none"
              className="pointer-events-none absolute bottom-6 left-0 -z-10 h-14 w-full text-white/[0.07]"
            >
              <path
                d="M0 40 H260 L290 40 L310 10 L340 70 L365 25 L385 40 H520 L545 40 L560 22 L578 58 L592 40 H800"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <div className="relative grid items-center gap-12 lg:grid-cols-[1.35fr_0.65fr] lg:gap-16">
              {/* Main message */}
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.08] px-3.5 py-2 text-sm font-medium text-[#D5E6E4]">
                  <HeartPulse size={17} className="text-[#F0C9B5]" />
                  Your health, your next step
                </span>

                <h2 className="mt-7 max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Make time for your health.
                </h2>

                <p className="mt-6 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
                  Find a doctor, explore available appointments, and take
                  the next step toward your care with CarePoint.
                </p>

                <ul className="mt-9 flex flex-col gap-4 border-t border-white/10 pt-7 text-sm text-[#D5E6E4] sm:flex-row sm:gap-8">
                  <li className="inline-flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                      <ShieldCheck size={18} />
                    </span>
                    A more organized care experience
                  </li>
                  <li className="inline-flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                      <Sparkles size={18} />
                    </span>
                    Simple appointment management
                  </li>
                </ul>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-3 lg:border-l lg:border-white/10 lg:pl-12">
                <Link
                  to="/book"
                  className="motion-button group inline-flex min-h-14 items-center justify-center gap-2.5 rounded-xl bg-[#F0C9B5] px-6 py-4 text-base font-bold text-[#48261A] shadow-lg shadow-black/20 transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F0C9B5]"
                >
                  <CalendarDays size={20} />
                  Book an Appointment
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>

                <Link
                  to="/doctors"
                  className="motion-button group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 font-semibold text-white/90 transition-colors hover:border-white/50 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  Find a Doctor
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
              </div>
            </div>

            {/* Bottom accent */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent sm:left-12 sm:right-12 lg:left-16 lg:right-16"
            />
          </div>
        </Reveal>
      </div>
    </section>
  )
}