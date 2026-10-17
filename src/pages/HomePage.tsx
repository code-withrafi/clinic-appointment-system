import { Link } from 'react-router-dom'

export default function HomePage() {
  return (
    <section className="bg-[#D5E6E4] px-6 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <p className="font-semibold uppercase tracking-widest text-[#A44829]">
          Healthcare made simpler
        </p>

        <h1 className="mt-4 max-w-3xl text-4xl font-bold sm:text-6xl">
          Better care starts with the right appointment.
        </h1>

        <p className="mt-6 max-w-xl text-lg text-[#57606D]">
          Explore clinic services, find a doctor, and manage
          your appointments in one place.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/doctors"
            className="rounded-lg bg-[#A44829] px-5 py-3 font-semibold text-white"
          >
            Find a Doctor
          </Link>

          <Link
            to="/services"
            className="rounded-lg border border-[#57606D] px-5 py-3 font-semibold"
          >
            Explore Services
          </Link>
        </div>
      </div>
    </section>
  )
}
