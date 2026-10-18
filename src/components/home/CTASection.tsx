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
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#173B39] px-7 py-12 shadow-[0_20px_60px_rgb(23_59_57_/_12%)] sm:px-12 sm:py-16 lg:px-16 lg:py-20">
            {/* Decorative background elements */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 -z-10 h-80 w-80 rounded-full border-[40px] border-white/[0.06]"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 right-[20%] -z-10 h-72 w-72 rounded-full bg-[#426C67]/35 blur-3xl"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 bottom-0 -z-10 h-48 w-48 rounded-full bg-[#A44829]/10 blur-3xl"
            />

            <div className="relative flex flex-col justify-between gap-10 lg:flex-row lg:items-center lg:gap-12">
              {/* Main message */}
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.08] px-3.5 py-2 text-sm font-medium text-[#D5E6E4]">
                  <HeartPulse size={17} />
                  Your health, your next step
                </span>

                <h2 className="mt-6 max-w-xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Make time for your health.
                </h2>

                <p className="mt-5 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
                  Find a doctor, explore available appointments, and take
                  the next step toward your care with CarePoint.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[#D5E6E4]/90">
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck size={17} />
                    A more organized care experience
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Sparkles size={17} />
                    Simple appointment management
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:min-w-[235px] lg:flex-col">
                <Link
                  to="/book"
                  className="motion-button group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F0C9B5] px-6 py-3.5 font-semibold text-[#48261A] shadow-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F0C9B5]"
                >
                  <CalendarDays size={19} />
                  Book an Appointment
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>

                <Link
                  to="/doctors"
                  className="motion-button group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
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
