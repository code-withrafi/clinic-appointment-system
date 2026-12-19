
import { useState, type MouseEvent } from 'react'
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
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 })
  const [isHovered, setIsHovered] = useState(false)

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()

    setMousePosition({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    })
  }

  return (
    <section className="relative overflow-hidden bg-[#F5F8F6] px-6 py-20 sm:px-8 sm:py-24">
      {/* Background decoration */}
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

        {/* StackedLogos-inspired grid */}
        <Reveal delay={100}>
          <div
            className="group/grid relative mt-14 overflow-hidden rounded-3xl border border-[#DCE7E1] bg-white/70"
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {/* Mouse-following background glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500"
              style={{
                opacity: isHovered ? 1 : 0.35,
                background: `radial-gradient(
                  550px circle at ${mousePosition.x}% ${mousePosition.y}%,
                  rgba(66, 108, 103, 0.13),
                  transparent 70%
                )`,
              }}
            />

            {/* Outer border glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 rounded-3xl transition-opacity duration-500"
              style={{
                opacity: isHovered ? 1 : 0,
                background: `radial-gradient(
                  450px circle at ${mousePosition.x}% ${mousePosition.y}%,
                  rgba(66, 108, 103, 0.3),
                  transparent 70%
                )`,
                maskImage:
                  'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                maskComposite: 'exclude',
                padding: '1px',
              }}
            />

            {/* Grid columns */}
            <div className="relative z-10 grid grid-cols-1 divide-y divide-[#DCE7E1] md:grid-cols-3 md:divide-x md:divide-y-0">
              {steps.map((step, index) => {
                const Icon = step.icon

                return (
                  <article
                    key={step.number}
                    className="group/card relative flex min-h-[330px] flex-col p-7 transition-colors duration-500 hover:bg-white/50 sm:p-9 lg:p-10"
                    style={{
                      animationDelay: `${index * 150}ms`,
                    }}
                  >
                    {/* Individual hover glow */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#D5E6E4]/30 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
                    />

                    <div className="relative z-10 flex items-center justify-between">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D5E6E4] bg-[#F5F8F6] text-[#426C67] transition-all duration-300 group-hover/card:border-[#173B39] group-hover/card:bg-[#173B39] group-hover/card:text-white group-hover/card:shadow-lg group-hover/card:shadow-[#173B39]/15">
                        <Icon size={25} strokeWidth={1.8} />
                      </div>

                      <span className="font-heading text-4xl font-bold tracking-tight text-[#E2EAE6] transition-all duration-300 group-hover/card:scale-105 group-hover/card:text-[#C5DCD4]">
                        {step.number}
                      </span>
                    </div>

                    <div className="relative z-10 mt-8">
                      <h3 className="text-xl font-bold tracking-tight text-[#101922] transition-colors duration-300 group-hover/card:text-[#426C67]">
                        {step.title}
                      </h3>

                      <p className="mt-3 min-h-[4.5rem] text-sm leading-7 text-[#57606D]">
                        {step.description}
                      </p>
                    </div>

                    <div className="relative z-10 mt-auto flex items-center gap-2 border-t border-[#E8EEEA] pt-5 text-sm font-semibold text-[#426C67]">
                      <CheckCircle2
                        size={16}
                        className="shrink-0 transition-transform duration-300 group-hover/card:scale-110"
                      />
                      {step.detail}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </Reveal>

        {/* Call to action */}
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
              className="motion-button group inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173B39] px-5 py-3.5 font-semibold text-white transition hover:bg-[#24514D] sm:w-auto"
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
