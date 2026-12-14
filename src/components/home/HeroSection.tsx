import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  HeartPulse,
  Stethoscope,
} from 'lucide-react'

export default function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden bg-[#F4F8F6]">
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-32 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#D5E8E1]/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-32 -z-10 h-96 w-96 rounded-full bg-[#F0DCCF]/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-white/60 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-24">
        {/* Left: Main message */}
        <div className="relative z-10 animate-enter">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D5E5DE] bg-white/90 px-3.5 py-2 text-sm font-semibold text-[#356B5D] shadow-sm backdrop-blur-sm sm:px-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E6F2EC]">
              <HeartPulse size={16} />
            </span>
            Your health, our priority
          </div>

          <h1 className="mt-7 max-w-2xl font-heading text-4xl font-bold leading-[1.12] tracking-tight text-[#172C28] sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
            Better care
            <br />
            starts with
            <span className="mt-2 block text-[#397A68]">
              the right doctor.
            </span>
          </h1>

          {/* Small terracotta headline accent */}
          <div
            aria-hidden="true"
            className="mt-5 h-[3px] w-14 rounded-full bg-[#A44829]"
          />

          <p className="mt-6 max-w-xl text-base leading-8 text-[#5D6B67] sm:text-lg">
            Your time and well-being matter. Discover our doctors,
            explore clinic services, and schedule your next visit
            with a simpler, more organized healthcare experience.
          </p>

          {/* Primary actions */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/book"
              className="motion-button group inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-[#173B39] px-6 py-4 font-semibold text-white shadow-lg shadow-[#173B39]/15 transition-colors hover:bg-[#24514D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A44829]"
            >
              <CalendarCheck size={19} />
              Book an Appointment
              <ArrowRight
                size={18}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>

            <Link
              to="/doctors"
              className="motion-button group inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-[#D6E3DD] bg-white px-6 py-4 font-semibold text-[#29463D] transition-colors hover:border-[#397A68] hover:bg-[#F9FCFA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A44829]"
            >
              <Stethoscope size={19} />
              Meet Our Doctors
              <ArrowRight
                size={17}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>

          {/* Trust points */}
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[#52645D]">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 size={17} className="shrink-0 text-[#397A68]" />
              Simple scheduling
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 size={17} className="shrink-0 text-[#397A68]" />
              Organized visits
            </span>
          </div>
        </div>

        {/* Right: Doctor photograph with centered ECG */}
        <div className="relative mx-auto w-full max-w-xl animate-enter animate-enter-delay-2 px-3 pb-3 pt-8 sm:px-5 sm:pb-5 sm:pt-10">
          {/* Decorative shapes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-28 w-28 rounded-full bg-[#D5E8E1] sm:h-36 sm:w-36"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-32 w-32 rounded-full bg-[#F0DCCF] sm:h-40 sm:w-40"
          />

          {/* Top-centered continuously animated ECG line */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-0 z-20 flex h-12 w-44 -translate-x-1/2 items-center justify-center rounded-full border border-white/90 bg-white/90 px-4 shadow-[0_8px_25px_rgba(25,57,46,0.10)] backdrop-blur-md sm:w-52"
          >
            <svg
              viewBox="0 0 160 36"
              fill="none"
              className="h-9 w-full overflow-visible"
              xmlns="http://www.w3.org/2000/svg"
            >
              <style>
                {`
                  .ecg-draw-line {
                    stroke-dasharray: 1;
                    stroke-dashoffset: 0;
                    animation: ecg-beat 1.8s linear infinite;
                  }

                  @keyframes ecg-beat {
                    0% {
                      stroke-dashoffset: 1;
                      opacity: 0.45;
                    }

                    12% {
                      stroke-dashoffset: 0;
                      opacity: 1;
                    }

                    75% {
                      stroke-dashoffset: 0;
                      opacity: 1;
                    }

                    100% {
                      stroke-dashoffset: -1;
                      opacity: 0.45;
                    }
                  }

                  @media (prefers-reduced-motion: reduce) {
                    .ecg-draw-line {
                      animation: none;
                      stroke-dashoffset: 0;
                      opacity: 1;
                    }
                  }
                `}
              </style>

              <path
                d="M 2 18 H 38 L 47 18 L 55 9 L 64 29 L 76 3 L 88 25 L 96 18 H 158"
                pathLength="1"
                stroke="#A44829"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="ecg-draw-line"
              />
            </svg>
          </div>

          {/* Doctor photograph */}
          <div className="motion-card relative overflow-hidden rounded-[2rem] border-[5px] border-white bg-[#DCEBE4] shadow-[0_28px_80px_rgba(34,75,61,0.16)] sm:rounded-[2.5rem] sm:border-[6px]">
            <img
              src="https://6b202705cfb5ff904cf57190.imgix.net/sandbox/asian-woman-doctor-encouragement-supportive-cansor-patient-after-consult-examine-clinic-hospital-health-ideas-concept.jpg"
              alt="Doctor welcoming patients at a healthcare clinic"
              className="aspect-[4/4.5] w-full object-cover object-center sm:aspect-[4/4.4]"
              fetchPriority="high"
            />

            {/* Photo caption */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#122D25]/90 via-[#122D25]/40 to-transparent px-5 pb-6 pt-20 sm:px-8 sm:pb-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-white/80">
                    Welcome to CarePoint
                  </p>
                  <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    Care you can count on.
                  </h2>
                </div>

                <span className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-white backdrop-blur-md sm:h-12 sm:w-12">
                  <HeartPulse size={25} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
