import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  Search,
  ClipboardCheck,
  CheckCircle2,
} from 'lucide-react'
import Reveal from '../ui/Reveal'

const steps = [
  {
    number: '01',
    icon: Search,
    title: 'Find your doctor',
    description:
      'Browse the doctor directory and explore the available services.',
    detail: 'Explore specialists',
  },
  {
    number: '02',
    icon: CalendarCheck,
    title: 'Choose your time',
    description:
      'Review available appointment slots and select a suitable time.',
    detail: 'Pick a convenient slot',
  },
  {
    number: '03',
    icon: ClipboardCheck,
    title: 'Manage your visit',
    description:
      'Keep track of your appointments and manage them from your account.',
    detail: 'Stay organized',
  },
]

export default function CareHighlights() {
  return (
    <section className="relative overflow-hidden bg-[#F5F8F6] px-6 py-20 sm:px-8 sm:py-24">
      {/* Subtle background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border-[48px] border-[#D5E6E4]/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-[#D5E6E4]/40 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D5E0DC] bg-white px-3.5 py-2 text-sm font-semibold text-[#426C67]">
              <CheckCircle2 size={16} />
              How it works
            </span>

            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-[#101922] sm:text-4xl lg:text-5xl">
              From searching to scheduling,
              <span className="text-[#426C67]"> made simple.</span>
            </h2>

            <p className="mx-auto mt-5 max-w-xl leading-8 text-[#57606D]">
              A straightforward process helps you arrange and manage
              your appointments in a few clear steps.
            </p>
          </div>
        </Reveal>

        <div className="relative mt-14 grid gap-5 md:grid-cols-3 md:gap-6">
          {/* Connecting line on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[16.5%] right-[16.5%] top-10 hidden border-t-2 border-dashed border-[#C8DAD3] md:block"
          />

          {steps.map((step, index) => {
            const Icon = step.icon

            return (
              <Reveal key={step.number} delay={index * 120}>
                <article className="motion-card group relative h-full rounded-2xl border border-[#E0E8E3] bg-white p-6 shadow-[0_4px_20px_rgb(16_25_34_/_3%)] sm:p-7">
                  <div className="flex items-center justify-between">
                    <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D5E6E4] bg-[#F5F8F6] text-[#426C67] transition duration-300 group-hover:border-[#426C67] group-hover:bg-[#173B39] group-hover:text-white">
                      <Icon size={25} strokeWidth={1.8} />
                    </div>

                    <span className="font-heading text-4xl font-bold tracking-tight text-[#E2EAE6] transition-colors duration-300 group-hover:text-[#D5E6E4]">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-7 text-xl font-bold tracking-tight text-[#101922]">
                    {step.title}
                  </h3>

                  <p className="mt-3 min-h-[4.5rem] text-sm leading-7 text-[#57606D]">
                    {step.description}
                  </p>

                  <div className="mt-6 flex items-center gap-2 border-t border-[#E8EEEA] pt-5 text-sm font-semibold text-[#426C67]">
                    <CheckCircle2 size={16} />
                    {step.detail}
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>

        <Reveal delay={150}>
          <div className="mt-10 flex flex-col items-center justify-between gap-5 rounded-2xl border border-[#DCE7E1] bg-white/80 p-6 sm:flex-row sm:px-8">
            <div>
              <h3 className="text-lg font-bold text-[#101922]">
                Ready to find the right doctor?
              </h3>
              <p className="mt-1 text-sm leading-6 text-[#57606D]">
                Explore the directory and take the next step toward your care.
              </p>
            </div>

            <Link
              to="/doctors"
              className="motion-button inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173B39] px-5 py-3.5 font-semibold text-white transition hover:bg-[#24514D] sm:w-auto"
            >
              Browse doctors
              <ArrowRight
                size={18}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
