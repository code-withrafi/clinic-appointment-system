import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Clock, Stethoscope, UserRound } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Doctor = {
  id: string
  full_name: string
  specialty: string
  bio: string | null
  photo_url: string | null
}

type DoctorService = {
  service_id: string
  services: {
    id: string
    name: string
    description: string | null
    duration_minutes: number
    department_id: string
  } | null
}

type Department = {
  id: string
  name: string
}

export default function DoctorProfilePage() {
  const { id } = useParams<{ id: string }>()
  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [services, setServices] = useState<DoctorService[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProfile() {
      if (!id) {
        setError('No doctor was specified.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      const [doctorResult, serviceResult, departmentResult] =
        await Promise.all([
          supabase
            .from('doctors')
            .select('id, full_name, specialty, bio, photo_url')
            .eq('id', id)
            .eq('is_active', true)
            .maybeSingle(),
          supabase
            .from('doctor_services')
            .select(`
              service_id,
              services (
                id,
                name,
                description,
                duration_minutes,
                department_id
              )
            `)
            .eq('doctor_id', id),
          supabase.from('departments').select('id, name'),
        ])

      if (!active) return

      if (doctorResult.error || serviceResult.error || departmentResult.error) {
        setError('Unable to load this profile. Please try again.')
        setLoading(false)
        return
      }

      if (!doctorResult.data) {
        setError('This doctor could not be found or is no longer available.')
        setLoading(false)
        return
      }

      setDoctor(doctorResult.data as Doctor)

      setServices(
        (serviceResult.data ?? []).flatMap((row) =>
          row.services
            ? [
                {
                  service_id: row.service_id,
                  services: row.services,
                },
              ]
            : []
        )
      )

      setDepartments((departmentResult.data ?? []) as Department[])
      setLoading(false)
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-20 text-center text-[#57606D]" role="status">
        Loading doctor profile...
      </section>
    )
  }

  if (error || !doctor) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-20">
        <h1 className="text-2xl font-bold text-[#101922]">
          Doctor profile unavailable
        </h1>
        <p className="mt-3 text-[#57606D]">{error || 'Please return to the directory.'}</p>
        <Link to="/doctors" className="mt-6 inline-flex items-center gap-2 font-semibold text-[#A44829]">
          <ArrowLeft size={18} /> Back to doctors
        </Link>
      </section>
    )
  }

  return (
    <section className="min-h-[70vh] bg-[#D5E6E4]/30">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-14">
        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#57606D] hover:text-[#A44829]"
        >
          <ArrowLeft size={17} /> Back to doctors
        </Link>

        <div className="mt-7 grid gap-8 lg:grid-cols-[320px_1fr]">
          <aside className="overflow-hidden rounded-2xl border border-[#CABFAA] bg-white">
            <div className="flex h-72 items-center justify-center bg-[#D5E6E4]">
              {doctor.photo_url ? (
                <img
                  src={doctor.photo_url}
                  alt={doctor.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound size={88} className="text-[#57606D]" aria-hidden="true" />
              )}
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#A44829]">
                {doctor.specialty || 'General care'}
              </p>
              <h1 className="mt-2 text-2xl font-bold text-[#101922]">
                {doctor.full_name}
              </h1>
              <div className="mt-5 flex items-center gap-2 text-sm text-[#57606D]">
                <Stethoscope size={17} />
                CarePoint medical team
              </div>
            </div>
          </aside>

          <div className="space-y-6">
            <section className="rounded-2xl border border-[#CABFAA] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#101922]">About the doctor</h2>
              <p className="mt-4 whitespace-pre-line leading-7 text-[#57606D]">
                {doctor.bio || 'More information about this doctor will be available soon.'}
              </p>
            </section>

            <section className="rounded-2xl border border-[#CABFAA] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#101922]">
                Available appointment services
              </h2>
              <p className="mt-2 text-sm text-[#57606D]">
                Select a service to continue to appointment booking.
              </p>

              {services.filter((item) => item.services).length === 0 ? (
                <p className="mt-5 rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#57606D]">
                  No active services are currently listed for this doctor.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {services.filter((item) => item.services).map((item) => {
                    const service = item.services!
                    const department = departments.find(
                      (entry) => entry.id === service.department_id,
                    )

                    return (
                      <div
                        key={item.service_id}
                        className="flex flex-col gap-4 rounded-xl border border-[#CABFAA] p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <h3 className="font-semibold text-[#101922]">
                            {service.name}
                          </h3>
                          <p className="mt-1 text-sm text-[#57606D]">
                            {department?.name ?? 'Clinic service'}
                          </p>
                          {service.description && (
                            <p className="mt-2 text-sm leading-6 text-[#57606D]">
                              {service.description}
                            </p>
                          )}
                          <p className="mt-2 flex items-center gap-2 text-sm text-[#57606D]">
                            <Clock size={15} />
                            {service.duration_minutes} minutes
                          </p>
                        </div>

                        <Link
                          to={`/book?doctor=${doctor.id}&service=${service.id}`}
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#A44829] px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
                        >
                          <CalendarDays size={17} />
                          Book appointment
                        </Link>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </section>
  )
}
