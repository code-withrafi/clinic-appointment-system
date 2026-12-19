
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  HeartHandshake,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'
import Reveal from '../ui/Reveal'

const values = [
  {
    icon: HeartHandshake,
    title: 'Patient-first approach',
    description:
      'Make it easier to take the next step toward the care you need.',
  },
  {
    icon: ShieldCheck,
    title: 'A more organized experience',
    description:
      'Keep appointment booking and visit management together in one place.',
  },
  {
    icon: UsersRound,
    title: 'Care that starts with choice',
    description:
      'Explore available doctors and select an appointment that suits you.',
  },
]

export default function AboutSection() {
  return (
    <section
      id="about"
      className="relative isolate overflow-hidden bg-[#F7F9F7] px-6 py-20 sm:px-8 sm:py-24"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-40 top-0 -z-10 h-[350px] w-[350px] rounded-full bg-[#D5E6E4]/40 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 -z-10 h-[320px] w-[320px] rounded-full bg-[#F0DCD2]/40 blur-[90px]" />

      <div className="mx-auto max-w-7xl">
        <div className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">

          {/* LEFT CONTENT */}
          <Reveal>
            <div className="relative">
              <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-[#E4EBE7] bg-white px-4 py-2 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#A44829]" />
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A44829]">
                  About CarePoint
                </p>
              </div>

              <h2 className="max-w-xl text-4xl font-bold leading-[1.15] tracking-tight text-[#101922] sm:text-5xl lg:text-[3.25rem]">
                A better experience starts{' '}
                <span className="relative inline-block text-[#A44829]">
                  before your visit.
                  <span className="absolute -bottom-1 left-0 h-[3px] w-2/3 rounded-full bg-[#D5A18D]" />
                </span>
              </h2>

              <p className="mt-7 max-w-lg text-base leading-8 text-[#57606D]">
                CarePoint is a clinic appointment system designed to make
                arranging healthcare visits more straightforward. We bring
                doctor discovery, appointment scheduling, and appointment
                management into one convenient experience.
              </p>

              <p className="mt-4 max-w-lg text-base leading-8 text-[#57606D]">
                Whether you are planning a routine checkup or looking for
                a suitable service, CarePoint helps you take the next step
                with greater clarity and less hassle.
              </p>

              <Link
                to="/services"
                className="group mt-7 inline-flex items-center gap-3 rounded-xl bg-[#A44829] px-6 py-3 font-semibold text-white shadow-lg shadow-[#A44829]/15 transition-all duration-300 hover:-translate-y-1 hover:bg-[#893B22] hover:shadow-xl hover:shadow-[#A44829]/25"
              >
                Explore our services
                <ArrowRight
                  size={18}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>

              {/* Decorative accent */}
              <div className="mt-10 flex items-center gap-4">
                <div className="h-px w-14 bg-[#D5A18D]" />
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#84918D]">
                  Your care, made simpler
                </span>
              </div>
            </div>
          </Reveal>

          {/* RIGHT BENTO GRID */}
          <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2">

            {/* FEATURED CARD */}
            <Reveal delay={100}>
              <article className="group relative h-full min-h-[205px] overflow-hidden rounded-[24px] border border-[#DCE8E2] bg-[#EAF2EE] p-6 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-[#426C67]/10 sm:col-span-2 sm:p-7">

                <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/50 blur-2xl transition-transform duration-700 group-hover:scale-125" />

                <div className="relative z-10 flex h-full flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="max-w-md">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#426C67] text-white shadow-lg shadow-[#426C67]/20 transition-all duration-500 group-hover:rotate-6 group-hover:scale-110">
                      <HeartHandshake size={23} />
                    </span>

                    <h3 className="mt-5 text-xl font-bold text-[#101922] sm:text-2xl">
                      {values[0].title}
                    </h3>

                    <p className="mt-2 max-w-sm text-sm leading-6 text-[#576D65]">
                      {values[0].description}
                    </p>
                  </div>

                  <div className="pointer-events-none flex items-center justify-center">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full border border-[#426C67]/15 bg-white/50 transition-transform duration-700 group-hover:rotate-12 group-hover:scale-105 sm:h-32 sm:w-32">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-xl shadow-[#426C67]/10 sm:h-24 sm:w-24">
                        <HeartHandshake
                          size={44}
                          strokeWidth={1.2}
                          className="text-[#426C67]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <span className="absolute bottom-4 right-6 text-[10px] font-bold tracking-[0.2em] text-[#426C67]/40">
                  01 / CARE
                </span>
              </article>
            </Reveal>

            {/* SECOND CARD */}
            <Reveal delay={200}>
              <article className="group relative h-full min-h-[195px] overflow-hidden rounded-[24px] border border-[#E4EBE7] bg-white p-6 transition-all duration-500 hover:-translate-y-2 hover:border-[#D5A18D] hover:shadow-2xl hover:shadow-[#A44829]/10">

                <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#F5E9E3] transition-transform duration-700 group-hover:scale-150" />

                <div className="relative z-10">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5E9E3] text-[#A44829] transition-all duration-500 group-hover:rotate-6 group-hover:scale-110">
                    <ShieldCheck size={23} />
                  </span>

                  <h3 className="mt-5 text-lg font-bold leading-snug text-[#101922]">
                    {values[1].title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#57606D]">
                    {values[1].description}
                  </p>
                </div>

                <span className="absolute bottom-4 right-5 text-[10px] font-bold tracking-[0.2em] text-[#A44829]/35">
                  02 / TRUST
                </span>
              </article>
            </Reveal>

            {/* THIRD CARD */}
            <Reveal delay={300}>
              <article className="group relative h-full min-h-[195px] overflow-hidden rounded-[24px] border border-[#DCE8E2] bg-[#F0F5F2] p-6 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-[#426C67]/10">

                <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#D5E6E4]/70 transition-transform duration-700 group-hover:scale-150" />

                <div className="relative z-10">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D5E6E4] text-[#426C67] transition-all duration-500 group-hover:-rotate-6 group-hover:scale-110">
                    <UsersRound size={23} />
                  </span>

                  <h3 className="mt-5 text-lg font-bold leading-snug text-[#101922]">
                    {values[2].title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#57606D]">
                    {values[2].description}
                  </p>
                </div>

                <span className="absolute bottom-4 right-5 text-[10px] font-bold tracking-[0.2em] text-[#426C67]/35">
                  03 / CHOICE
                </span>
              </article>
            </Reveal>

          </div>
        </div>
      </div>
    </section>
  )
}
