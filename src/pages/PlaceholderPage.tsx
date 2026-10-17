import { useLocation } from 'react-router-dom'

export default function PlaceholderPage() {
  const location = useLocation()

  const title =
    location.pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/-/g, ' ') ?? 'Home'

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="text-3xl font-bold capitalize">
        {title}
      </h1>

      <p className="mt-3 text-[#57606D]">
        This page is part of the Clinic Appointment System
        and will be implemented in a later development task.
      </p>
    </section>
  )
}
