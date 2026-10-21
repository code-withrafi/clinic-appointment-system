import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Stethoscope, UserRound, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Department = {
  id: string
  name: string
  description: string | null
}

type Service = {
  id: string
  department_id: string
  name: string
  description: string | null
  duration_minutes: number
}

type Doctor = {
  id: string
  full_name: string
  specialty: string
  bio: string | null
  photo_url: string | null
}

type DoctorService = {
  doctor_id: string
  service_id: string
}

export default function DoctorsPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [doctorServices, setDoctorServices] = useState<DoctorService[]>([])
  const [departmentId, setDepartmentId] = useState('all')
  const [serviceId, setServiceId] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDirectory() {
      setLoading(true)
      setError('')

      const [
        departmentResult,
        serviceResult,
        doctorResult,
        doctorServiceResult,
      ] = await Promise.all([
        supabase
          .from('departments')
          .select('id, name, description')
          .order('name'),
        supabase
          .from('services')
          .select('id, department_id, name, description, duration_minutes')
          .eq('is_active', true)
          .order('name'),
        supabase
          .from('doctors')
          .select('id, full_name, specialty, bio, photo_url')
          .eq('is_active', true)
          .order('full_name'),
        supabase
          .from('doctor_services')
          .select('doctor_id, service_id'),
      ])

      if (!active) return

      const firstError =
        departmentResult.error ??
        serviceResult.error ??
        doctorResult.error ??
        doctorServiceResult.error

      if (firstError) {
        setError(
          'We could not load the directory. Check your Supabase tables, API access, and RLS policies, then try again.',
        )
        setLoading(false)
        return
      }

      setDepartments((departmentResult.data ?? []) as Department[])
      setServices((serviceResult.data ?? []) as Service[])
      setDoctors((doctorResult.data ?? []) as Doctor[])
      setDoctorServices((doctorServiceResult.data ?? []) as DoctorService[])
      setLoading(false)
    }

    void loadDirectory()

    return () => {
      active = false
    }
  }, [])

  const departmentServices = useMemo(() => {
    if (departmentId === 'all') return services
    return services.filter((service) => service.department_id === departmentId)
  }, [departmentId, services])

  const filteredDoctors = useMemo(() => {
    const eligibleServiceIds = new Set(
      services
        .filter((service) => {
          const matchesDepartment =
            departmentId === 'all' || service.department_id === departmentId
          const matchesService =
            serviceId === 'all' || service.id === serviceId

          return matchesDepartment && matchesService
        })
        .map((service) => service.id),
    )

    if (departmentId === 'all' && serviceId === 'all') {
      return doctors
    }

    const eligibleDoctorIds = new Set(
      doctorServices
        .filter((item) => eligibleServiceIds.has(item.service_id))
        .map((item) => item.doctor_id),
    )

    return doctors.filter((doctor) => eligibleDoctorIds.has(doctor.id))
  }, [departmentId, serviceId, services, doctors, doctorServices])

  function handleDepartmentChange(value: string) {
    setDepartmentId(value)

    if (value !== 'all') {
      const selectedService = services.find(
        (service) => service.id === serviceId,
      )

      if (
        serviceId !== 'all' &&
        selectedService?.department_id !== value
      ) {
        setServiceId('all')
      }
    }
  }

  return (
    <section className="min-h-[70vh] bg-[#D5E6E4]/30">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#A44829]">
            CarePoint Clinic
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#101922] sm:text-5xl">
            Find the right doctor for you
          </h1>
          <p className="mt-4 text-base leading-7 text-[#57606D] sm:text-lg">
            Explore our available doctors and filter by department or
            appointment service.
          </p>
        </div>

        <div className="mt-8 grid gap-4 rounded-2xl border border-[#CABFAA] bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-6">
          <div>
            <label
              htmlFor="department-filter"
              className="mb-2 block text-sm font-semibold text-[#101922]"
            >
              Department
            </label>
            <select
              id="department-filter"
              value={departmentId}
              onChange={(event) =>
                handleDepartmentChange(event.target.value)
              }
              className="w-full rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-[#101922] outline-none focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/20"
            >
              <option value="all">All departments</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="service-filter"
              className="mb-2 block text-sm font-semibold text-[#101922]"
            >
              Appointment service
            </label>
            <select
              id="service-filter"
              value={serviceId}
              onChange={(event) => setServiceId(event.target.value)}
              className="w-full rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-[#101922] outline-none focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/20"
            >
              <option value="all">All services</option>
              {departmentServices.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} · {service.duration_minutes} min
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div
            className="flex items-center justify-center gap-3 py-20 text-[#57606D]"
            role="status"
          >
            <RefreshCw className="h-5 w-5 animate-spin" />
            Loading doctors...
          </div>
        ) : error ? (
          <div
            className="mt-8 rounded-2xl border border-red-200 bg-white p-6"
            role="alert"
          >
            <h2 className="font-semibold text-[#101922]">
              Directory unavailable
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#57606D]">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#A44829] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              Try again
            </button>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#CABFAA] bg-white px-6 py-14 text-center">
            <Stethoscope className="mx-auto h-9 w-9 text-[#57606D]" />
            <h2 className="mt-4 text-xl font-semibold text-[#101922]">
              No doctors found
            </h2>
            <p className="mt-2 text-sm text-[#57606D]">
              Try a different department or service.
            </p>
            <button
              onClick={() => {
                setDepartmentId('all')
                setServiceId('all')
              }}
              className="mt-5 rounded-lg border border-[#CABFAA] px-4 py-2 text-sm font-semibold text-[#101922] hover:bg-[#D5E6E4]/40"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#101922]">
                Available doctors
              </h2>
              <p className="text-sm text-[#57606D]" aria-live="polite">
                {filteredDoctors.length}{' '}
                {filteredDoctors.length === 1 ? 'doctor' : 'doctors'}
              </p>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDoctors.map((doctor) => (
                <article
                  key={doctor.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#CABFAA] bg-white transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex h-44 items-center justify-center bg-[#D5E6E4]">
                    {doctor.photo_url ? (
                      <img
                        src={doctor.photo_url}
                        alt={doctor.full_name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound
                        className="h-16 w-16 text-[#57606D]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#A44829]">
                      {doctor.specialty || 'General care'}
                    </p>
                    <h3 className="mt-2 text-xl font-bold text-[#101922]">
                      {doctor.full_name}
                    </h3>
                    <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-[#57606D]">
                      {doctor.bio || 'Doctor profile details will be added soon.'}
                    </p>

                    <Link
                      to={`/doctors/${doctor.id}`}
                      className="mt-5 inline-flex items-center justify-between rounded-xl bg-[#101922] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#57606D]"
                    >
                      View profile
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
