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
      className="bg-white px-6 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid items-start gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <Reveal>
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#A44829]">
                About CarePoint
              </p>

              <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#101922] sm:text-4xl">
                A better experience starts before your visit.
              </h2>

              <p className="mt-6 leading-8 text-[#57606D]">
                CarePoint is a clinic appointment system designed to make
                arranging healthcare visits more straightforward. We bring
                doctor discovery, appointment scheduling, and appointment
                management into one convenient experience.
              </p>

              <p className="mt-4 leading-8 text-[#57606D]">
                Whether you are planning a routine checkup or looking for
                a suitable service, CarePoint helps you take the next step
                with greater clarity and less hassle.
              </p>

              <Link
                to="/services"
                className="motion-link mt-7 inline-flex items-center gap-2 font-semibold text-[#A44829] transition hover:gap-3"
              >
                Explore our services
                <ArrowRight size={18} />
              </Link>
            </div>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {values.map((value, index) => {
              const Icon = value.icon

              return (
                <Reveal key={value.title} delay={index * 100}>
                  <article
                    className={`motion-card h-full rounded-2xl border border-[#E4EBE7] p-6 ${
                      index === 0
                        ? 'bg-[#F5F8F6] sm:col-span-2'
                        : 'bg-white'
                    }`}
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#D5E6E4] text-[#426C67]">
                      <Icon size={23} />
                    </span>

                    <h3 className="mt-5 text-lg font-bold text-[#101922]">
                      {value.title}
                    </h3>

                    <p className="mt-2 text-sm leading-7 text-[#57606D]">
                      {value.description}
                    </p>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
