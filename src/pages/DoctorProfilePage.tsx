
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Stethoscope,
  UserRound,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

// --------------------------------------------------
// TYPES
// --------------------------------------------------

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

type AvailableSlot = {
  start_at: string
  end_at: string
}

type AvailableDay = {
  date: string
  slots: AvailableSlot[]
}

type ServiceAvailability = {
  days: AvailableDay[]
  error: string
}

// --------------------------------------------------
// ANIMATED LOADER
// --------------------------------------------------

function DoctorProfileLoader({
  label = 'Loading...',
}: {
  label?: string
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-5 py-8"
      role="status"
      aria-live="polite"
    >
      <style>{`
        .carepoint-loader {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          height: 28px;
        }

        .carepoint-loader span {
          display: block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #A44829;
          animation: carepoint-loader-wave 2s infinite ease-in-out;
        }

        .carepoint-loader span:nth-child(1) {
          animation-delay: 0s;
        }

        .carepoint-loader span:nth-child(2) {
          animation-delay: 0.1s;
        }

        .carepoint-loader span:nth-child(3) {
          animation-delay: 0.2s;
        }

        .carepoint-loader span:nth-child(4) {
          animation-delay: 0.3s;
        }

        .carepoint-loader span:nth-child(5) {
          animation-delay: 0.4s;
        }

        .carepoint-loader span:nth-child(6) {
          animation-delay: 0.5s;
        }

        @keyframes carepoint-loader-wave {
          0%, 60%, 100% {
            transform: translateY(0);
            opacity: 0.45;
          }

          30% {
            transform: translateY(-12px);
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .carepoint-loader span {
            animation-duration: 4s;
          }
        }
      `}</style>

      <div className="carepoint-loader" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <p className="text-sm font-medium text-[#57606D]">
        {label}
      </p>
    </div>
  )
}

// --------------------------------------------------
// DATE AND TIME HELPERS
// --------------------------------------------------

const getShanghaiDate = (offset = 0) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const year = Number(parts.find((part) => part.type === 'year')?.value)
  const month = Number(parts.find((part) => part.type === 'month')?.value)
  const day = Number(parts.find((part) => part.type === 'day')?.value)

  const date = new Date(Date.UTC(year, month - 1, day + offset))

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-')
}

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00+08:00`).toLocaleDateString('en-US', {
    timeZone: 'Asia/Shanghai',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-US', {
    timeZone: 'Asia/Shanghai',
    hour: 'numeric',
    minute: '2-digit',
  })

// --------------------------------------------------
// DOCTOR PROFILE PAGE
// --------------------------------------------------

export default function DoctorProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { session } = useAuth()

  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [services, setServices] = useState<DoctorService[]>([])
  const [departments, setDepartments] = useState<Department[]>([])

  const [availability, setAvailability] = useState<
    Record<string, ServiceAvailability>
  >({})

  const [availabilityLoading, setAvailabilityLoading] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // --------------------------------------------------
  // LOAD DOCTOR PROFILE AND ASSIGNED SERVICES
  // --------------------------------------------------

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
      setDoctor(null)
      setServices([])
      setDepartments([])
      setAvailability({})

      try {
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

            supabase
              .from('departments')
              .select('id, name'),
          ])

        if (!active) return

        if (
          doctorResult.error ||
          serviceResult.error ||
          departmentResult.error
        ) {
          setError('Unable to load this profile. Please try again.')
          return
        }

        if (!doctorResult.data) {
          setError(
            'This doctor could not be found or is no longer available.',
          )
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
              : [],
          ),
        )

        setDepartments((departmentResult.data ?? []) as Department[])
      } catch (err) {
        console.error('Unable to load doctor profile:', err)

        if (active) {
          setError('Unable to load this profile. Please try again.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [id])

  // --------------------------------------------------
  // LOAD ACTUAL AVAILABLE APPOINTMENT SLOTS
  // --------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadDoctorAvailability() {
      if (!session || !doctor || services.length === 0) {
        setAvailability({})
        setAvailabilityLoading(false)
        return
      }

      setAvailabilityLoading(true)
      setAvailability({})

      const serviceItems = services.filter((item) => item.services)

      const dates = Array.from({ length: 7 }, (_, index) =>
        getShanghaiDate(index),
      )

      try {
        const results = await Promise.all(
          serviceItems.map(async (item) => {
            const serviceId = item.service_id

            const dayResults = await Promise.all(
              dates.map(async (date) => {
                const { data, error: rpcError } = await supabase.rpc(
                  'get_available_slots',
                  {
                    p_doctor_id: doctor.id,
                    p_service_id: serviceId,
                    p_date: date,
                  },
                )

                if (rpcError) {
                  console.error(
                    `Availability query failed for service ${serviceId} on ${date}:`,
                    rpcError,
                  )

                  return {
                    date,
                    slots: [] as AvailableSlot[],
                    failed: true,
                  }
                }

                return {
                  date,
                  slots: (data ?? []) as AvailableSlot[],
                  failed: false,
                }
              }),
            )

            return {
              serviceId,
              days: dayResults
                .filter((day) => day.slots.length > 0)
                .map((day) => ({
                  date: day.date,
                  slots: day.slots,
                })),
              hasError: dayResults.some((day) => day.failed),
            }
          }),
        )

        if (!active) return

        const nextAvailability: Record<string, ServiceAvailability> = {}

        results.forEach((result) => {
          nextAvailability[result.serviceId] = {
            days: result.days,
            error: result.hasError
              ? 'Some availability information could not be retrieved.'
              : '',
          }
        })

        setAvailability(nextAvailability)
      } catch (err) {
        if (!active) return

        console.error('Unexpected availability error:', err)
      } finally {
        if (active) {
          setAvailabilityLoading(false)
        }
      }
    }

    void loadDoctorAvailability()

    return () => {
      active = false
    }
  }, [session, doctor, services])

  // --------------------------------------------------
  // PROFILE LOADING STATE
  // --------------------------------------------------

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-20">
        <DoctorProfileLoader label="Loading doctor profile..." />
      </section>
    )
  }

  // --------------------------------------------------
  // ERROR STATE
  // --------------------------------------------------

  if (error || !doctor) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-20">
        <h1 className="text-2xl font-bold text-[#101922]">
          Doctor profile unavailable
        </h1>

        <p className="mt-3 text-[#57606D]">
          {error || 'Please return to the directory.'}
        </p>

        <Link
          to="/doctors"
          className="mt-6 inline-flex items-center gap-2 font-semibold text-[#A44829]"
        >
          <ArrowLeft size={18} />
          Back to doctors
        </Link>
      </section>
    )
  }

  // --------------------------------------------------
  // DOCTOR PROFILE
  // --------------------------------------------------

  return (
    <section className="min-h-[70vh] bg-[#D5E6E4]/30">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        {/* BACK NAVIGATION */}
        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#57606D] transition hover:text-[#A44829]"
        >
          <ArrowLeft size={17} />
          Back to doctors
        </Link>

        {/* MAIN PROFILE LAYOUT */}
        <div className="mt-7 grid items-start gap-7 lg:grid-cols-[350px_minmax(0,1fr)] xl:gap-9">
          {/* LEFT: DOCTOR INFORMATION */}
          <aside className="overflow-hidden rounded-3xl border border-[#CABFAA] bg-white shadow-sm">
            <div className="relative flex h-80 items-center justify-center overflow-hidden bg-[#D5E6E4]">
              {doctor.photo_url ? (
                <img
                  src={doctor.photo_url}
                  alt={doctor.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound
                  size={100}
                  className="text-[#57606D]"
                  aria-hidden="true"
                />
              )}

              <div className="absolute bottom-4 left-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#101922] shadow-sm backdrop-blur">
                  <span className="size-2 rounded-full bg-green-600" />
                  Available for appointments
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A44829]">
                {doctor.specialty || 'General care'}
              </p>

              <h1 className="mt-3 text-2xl font-bold leading-tight text-[#101922] sm:text-3xl">
                {doctor.full_name}
              </h1>

              <div className="mt-5 flex items-center gap-3 rounded-xl bg-[#D5E6E4]/40 p-3.5 text-sm text-[#57606D]">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#A44829]">
                  <Stethoscope size={18} />
                </div>

                <div>
                  <p className="font-semibold text-[#101922]">
                    CarePoint medical team
                  </p>
                  <p className="mt-0.5 text-xs">
                    Professional healthcare services
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-[#E8ECEA] pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#57606D]">
                  Appointment information
                </p>

                <p className="mt-2 text-sm leading-6 text-[#57606D]">
                  Explore the doctor's services and check available
                  appointment dates and times.
                </p>
              </div>
            </div>
          </aside>

          {/* RIGHT: PROFILE CONTENT */}
          <div className="min-w-0 space-y-7">
            {/* ABOUT THE DOCTOR */}
            <section className="rounded-3xl border border-[#CABFAA] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#D5E6E4]/60 text-[#A44829]">
                  <UserRound size={21} />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#A44829]">
                    PROFILE
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-[#101922] sm:text-2xl">
                    About the doctor
                  </h2>
                </div>
              </div>

              <p className="mt-6 whitespace-pre-line text-sm leading-7 text-[#57606D] sm:text-base sm:leading-8">
                {doctor.bio ||
                  'More information about this doctor will be available soon.'}
              </p>
            </section>

            {/* APPOINTMENT SERVICES */}
            <section className="rounded-3xl border border-[#CABFAA] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#D5E6E4]/60 text-[#A44829]">
                    <CalendarDays size={21} />
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#A44829]">
                      BOOKING
                    </p>

                    <h2 className="mt-1 text-xl font-bold text-[#101922] sm:text-2xl">
                      Appointment services
                    </h2>
                  </div>
                </div>

                <span className="inline-flex w-fit items-center rounded-full bg-[#D5E6E4]/60 px-3 py-1.5 text-xs font-semibold text-[#57606D]">
                  {services.filter((item) => item.services).length} service(s)
                </span>
              </div>

              <p className="mt-4 text-sm leading-6 text-[#57606D]">
                Explore the services provided by this doctor and select a
                suitable appointment.
              </p>

              {services.filter((item) => item.services).length === 0 ? (
                <p className="mt-6 rounded-xl bg-[#D5E6E4]/40 p-5 text-sm text-[#57606D]">
                  No active services are currently listed for this doctor.
                </p>
              ) : (
                <div className="mt-6 space-y-5">
                  {services
                    .filter((item) => item.services)
                    .map((item, index) => {
                      const service = item.services!

                      const department = departments.find(
                        (entry) => entry.id === service.department_id,
                      )

                      const serviceAvailability =
                        availability[item.service_id]

                      return (
                        <article
                          key={item.service_id}
                          className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white transition duration-200 hover:border-[#CABFAA] hover:shadow-md"
                        >
                          {/* SERVICE HEADER */}
                          <div className="flex items-start gap-4 bg-[#F8FAF9] p-5 sm:p-6">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#D5E6E4] text-[#A44829]">
                              <Stethoscope size={22} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-bold text-[#101922] sm:text-lg">
                                  {service.name}
                                </h3>

                                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#57606D]">
                                  Service {index + 1}
                                </span>
                              </div>

                              <p className="mt-1.5 text-sm text-[#57606D]">
                                {department?.name ?? 'Clinic service'}
                              </p>

                              {service.description && (
                                <p className="mt-3 text-sm leading-6 text-[#57606D]">
                                  {service.description}
                                </p>
                              )}

                              <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#57606D]">
                                <Clock size={15} className="text-[#A44829]" />
                                {service.duration_minutes} minutes
                              </div>
                            </div>
                          </div>

                          {/* AVAILABILITY */}
                          <div className="p-5 sm:p-6">
                            <div className="flex items-center gap-2">
                              <CalendarDays
                                size={17}
                                className="text-[#A44829]"
                              />

                              <h4 className="text-sm font-bold text-[#101922]">
                                Available dates and times
                              </h4>
                            </div>

                            {!session ? (
                              <div className="mt-4 rounded-xl bg-[#F8FAF9] p-4">
                                <p className="text-sm leading-6 text-[#57606D]">
                                  <Link
                                    to="/login"
                                    className="font-semibold text-[#A44829] hover:underline"
                                  >
                                    Log in
                                  </Link>{' '}
                                  to check available appointment times.
                                </p>
                              </div>
                            ) : availabilityLoading ? (
                              <div className="mt-4 rounded-xl bg-[#F8FAF9] p-4">
                                <DoctorProfileLoader
                                  label="Checking available dates..."
                                />
                              </div>
                            ) : serviceAvailability?.error ? (
                              <p
                                className="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-800"
                                role="alert"
                              >
                                {serviceAvailability.error}
                              </p>
                            ) : serviceAvailability?.days.length ? (
                              <div className="mt-4 space-y-4">
                                {serviceAvailability.days.map((day) => (
                                  <div
                                    key={day.date}
                                    className="rounded-xl border border-[#E8ECEA] p-4"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <p className="text-sm font-bold text-[#101922]">
                                        {formatDate(day.date)}
                                      </p>

                                      <span className="text-xs font-medium text-[#57606D]">
                                        {day.slots.length} available time(s)
                                      </span>
                                    </div>

                                    <div className="mt-3 flex flex-wrap gap-2">
                                      {day.slots.map((slot) => (
                                        <span
                                          key={slot.start_at}
                                          className="rounded-lg border border-[#DCE5E2] bg-[#D5E6E4]/40 px-3 py-2 text-xs font-semibold text-[#101922]"
                                          title={`${formatTime(slot.start_at)} – ${formatTime(slot.end_at)}`}
                                        >
                                          {formatTime(slot.start_at)}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="mt-4 rounded-xl bg-[#F8FAF9] p-4 text-sm leading-6 text-[#57606D]">
                                No available appointments were found in the
                                next 7 days.
                              </p>
                            )}

                            <p className="mt-4 text-xs leading-5 text-[#57606D]">
                              Availability is based on the clinic booking
                              system and may change when appointments are
                              booked.
                            </p>
                          </div>

                          {/* BOOKING ACTION */}
                          <div className="flex flex-col gap-3 border-t border-[#E8ECEA] bg-[#F8FAF9] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                            <p className="text-xs text-[#57606D]">
                              Ready to schedule this service?
                            </p>

                            <Link
                              to={`/book?doctor=${doctor.id}&service=${service.id}`}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A44829] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#87391F] sm:w-auto"
                            >
                              <CalendarDays size={17} />
                              Book appointment
                              <ChevronRight size={16} />
                            </Link>
                          </div>
                        </article>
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
