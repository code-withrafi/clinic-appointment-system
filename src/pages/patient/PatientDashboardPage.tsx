
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Clock3,
  UserRound,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'

type Appointment = {
  id: string
  start_at: string
  end_at: string
  status: 'confirmed' | 'completed' | 'cancelled' | 'no_show'
  doctors: {
    full_name: string
    specialty: string
  } | null
  services: {
    name: string
  } | null
}

type AvailableSlot = {
  start_at: string
  end_at: string
}

const gridMask =
  'radial-gradient(ellipse 80% 120% at 85% 0%, #000 0%, transparent 70%)'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function statusClasses(status: Appointment['status']) {
  switch (status) {
    case 'confirmed':
      return 'bg-[#DDF0EA] text-[#0F5C51] ring-1 ring-inset ring-[#16766A]/20'
    case 'completed':
      return 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300/60'
    case 'cancelled':
      return 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200'
    case 'no_show':
      return 'bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-200'
  }
}

function statusLabel(status: Appointment['status']) {
  return status === 'no_show'
    ? 'No-show'
    : status.charAt(0).toUpperCase() + status.slice(1)
}

/* Reusable animated loader */
function DashboardLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 py-10"
      role="status"
      aria-label={label}
    >
      <div className="dashboard-loader" />
      <p className="text-sm font-medium text-[#4A5F66]">{label}</p>

      <style>{`
        .dashboard-loader {
          width: 120px;
          height: 20px;
          background:
            linear-gradient(#000 50%, #0000 0),
            linear-gradient(#0000 50%, #000 0),
            linear-gradient(#000 50%, #0000 0),
            linear-gradient(#0000 50%, #000 0),
            linear-gradient(#000 50%, #0000 0),
            linear-gradient(#0000 50%, #000 0)
            #ddd;
          background-size: calc(100% / 6 + 1px) 200%;
          background-repeat: no-repeat;
          animation: dashboard-loader-animation 2s infinite;
        }

        @keyframes dashboard-loader-animation {
          0% {
            background-position:
              calc(0 * 100% / 5) 100%,
              calc(1 * 100% / 5) 0%,
              calc(2 * 100% / 5) 100%,
              calc(3 * 100% / 5) 0%,
              calc(4 * 100% / 5) 100%,
              calc(5 * 100% / 5) 0%;
          }

          16.67% {
            background-position:
              calc(0 * 100% / 5) 0%,
              calc(1 * 100% / 5) 0%,
              calc(2 * 100% / 5) 100%,
              calc(3 * 100% / 5) 0%,
              calc(4 * 100% / 5) 100%,
              calc(5 * 100% / 5) 0%;
          }

          33.33% {
            background-position:
              calc(0 * 100% / 5) 0%,
              calc(1 * 100% / 5) 100%,
              calc(2 * 100% / 5) 100%,
              calc(3 * 100% / 5) 0%,
              calc(4 * 100% / 5) 100%,
              calc(5 * 100% / 5) 0%;
          }

          50% {
            background-position:
              calc(0 * 100% / 5) 0%,
              calc(1 * 100% / 5) 100%,
              calc(2 * 100% / 5) 0%,
              calc(3 * 100% / 5) 0%,
              calc(4 * 100% / 5) 100%,
              calc(5 * 100% / 5) 0%;
          }

          66.67% {
            background-position:
              calc(0 * 100% / 5) 0%,
              calc(1 * 100% / 5) 100%,
              calc(2 * 100% / 5) 0%,
              calc(3 * 100% / 5) 100%,
              calc(4 * 100% / 5) 100%,
              calc(5 * 100% / 5) 0%;
          }

          83.33% {
            background-position:
              calc(0 * 100% / 5) 0%,
              calc(1 * 100% / 5) 100%,
              calc(2 * 100% / 5) 0%,
              calc(3 * 100% / 5) 100%,
              calc(4 * 100% / 5) 0%,
              calc(5 * 100% / 5) 0%;
          }

          100% {
            background-position:
              calc(0 * 100% / 5) 0%,
              calc(1 * 100% / 5) 100%,
              calc(2 * 100% / 5) 0%,
              calc(3 * 100% / 5) 100%,
              calc(4 * 100% / 5) 0%,
              calc(5 * 100% / 5) 100%;
          }
        }
      `}</style>
    </div>
  )
}

export default function PatientDashboardPage() {
  const { profile } = useAuth()

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [now, setNow] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const [reschedulingId, setReschedulingId] = useState<string | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState('')
  const [rescheduleSlots, setRescheduleSlots] = useState<AvailableSlot[]>([])
  const [rescheduleSlot, setRescheduleSlot] =
    useState<AvailableSlot | null>(null)
  const [slotsLoading, setSlotsLoading] = useState(false)

  const loadAppointments = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    try {
      const { data, error: queryError } = await supabase
        .from('appointments')
        .select(`
          id,
          start_at,
          end_at,
          status,
          doctors (
            full_name,
            specialty
          ),
          services (
            name
          )
        `)
        .order('start_at', { ascending: false })

      setNow(Date.now())

      if (queryError) {
        setError('We could not load your appointments. Please try again.')
      } else {
        setAppointments((data ?? []) as unknown as Appointment[])
      }
    } catch (loadError) {
      console.error('Appointment loading error:', loadError)
      setError('We could not load your appointments. Please try again.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAppointments()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadAppointments])

  async function cancelAppointment(appointmentId: string) {
    if (!window.confirm('Cancel this appointment?')) return

    setActionMessage('')
    setActionError('')
    setActionLoading(true)

    try {
      const { error } = await supabase.rpc('cancel_appointment', {
        p_appointment_id: appointmentId,
      })

      if (error) {
        setActionError(error.message)
        return
      }

      setActionMessage('Appointment cancelled successfully.')
      await loadAppointments(true)
    } catch (cancelError) {
      console.error('Appointment cancellation error:', cancelError)
      setActionError('Could not cancel this appointment. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  async function loadRescheduleSlots(appointment: Appointment, date: string) {
    setRescheduleDate(date)
    setRescheduleSlots([])
    setRescheduleSlot(null)
    setActionError('')

    if (!date) return

    setSlotsLoading(true)

    try {
      const { data: details, error: detailsError } = await supabase
        .from('appointments')
        .select('doctor_id, service_id')
        .eq('id', appointment.id)
        .single()

      if (detailsError || !details) {
        setActionError('Could not load appointment details.')
        return
      }

      const { data, error } = await supabase.rpc('get_available_slots', {
        p_doctor_id: details.doctor_id,
        p_service_id: details.service_id,
        p_date: date,
      })

      if (error) {
        setActionError('Could not load available times.')
      } else {
        setRescheduleSlots((data ?? []) as AvailableSlot[])
      }
    } catch (slotError) {
      console.error('Available slot loading error:', slotError)
      setActionError('Could not load available times.')
    } finally {
      setSlotsLoading(false)
    }
  }

  async function confirmReschedule() {
    if (!reschedulingId || !rescheduleSlot) return

    if (!window.confirm('Confirm this new appointment time?')) return

    setActionMessage('')
    setActionError('')
    setActionLoading(true)

    try {
      const { error } = await supabase.rpc('reschedule_appointment', {
        p_appointment_id: reschedulingId,
        p_new_start_at: rescheduleSlot.start_at,
      })

      if (error) {
        setActionError(error.message)
        return
      }

      setActionMessage('Appointment rescheduled successfully.')
      setReschedulingId(null)
      setRescheduleDate('')
      setRescheduleSlots([])
      setRescheduleSlot(null)

      await loadAppointments(true)
    } catch (rescheduleError) {
      console.error('Appointment rescheduling error:', rescheduleError)
      setActionError('Could not reschedule this appointment. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  const upcoming =
    now === null
      ? []
      : appointments
          .filter(
            (appointment) =>
              appointment.status === 'confirmed' &&
              new Date(appointment.start_at).getTime() >= now,
          )
          .sort(
            (a, b) =>
              new Date(a.start_at).getTime() -
              new Date(b.start_at).getTime(),
          )

  const history =
    now === null
      ? []
      : appointments.filter(
          (appointment) =>
            appointment.status !== 'confirmed' ||
            new Date(appointment.start_at).getTime() < now,
        )

  return (
    <section className="min-h-[70vh] bg-[#F2F6F7]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
        {/* Header banner */}
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#0E2A33] px-6 py-8 shadow-[0_24px_60px_rgba(14,42,51,0.22)] sm:px-10 sm:py-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.07) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
              maskImage: gridMask,
              WebkitMaskImage: gridMask,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-[#1F8F7E]/25 blur-3xl"
          />

          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#BFE6DD] ring-1 ring-inset ring-white/15">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D14B5A]" />
                PATIENT PORTAL
              </p>
              <h1 className="mt-4 text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
                Welcome, {profile?.full_name || 'Patient'}
              </h1>
              <p className="mt-2 max-w-xl text-[#B9CBD0]">
                Manage your appointments and keep track of your visits.
              </p>
            </div>

            <Link
              to="/book"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 font-semibold text-[#0E2A33] shadow-[0_10px_26px_rgba(0,0,0,0.20)] transition hover:bg-[#E9F5F2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6FD0BE]"
            >
              Book appointment
              <ArrowRight
                size={18}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="flex items-start justify-between rounded-2xl border border-[#D9E4E8] bg-white p-5 shadow-[0_1px_2px_rgba(14,42,51,0.04)]">
            <div>
              <p className="text-sm text-[#4A5F66]">Upcoming visits</p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-[#0E2A33]">
                {loading ? '—' : upcoming.length}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DDF0EA] text-[#16766A]">
              <CalendarDays size={21} />
            </span>
          </div>

          <div className="flex items-start justify-between rounded-2xl border border-[#D9E4E8] bg-white p-5 shadow-[0_1px_2px_rgba(14,42,51,0.04)]">
            <div>
              <p className="text-sm text-[#4A5F66]">Completed visits</p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-[#0E2A33]">
                {loading
                  ? '—'
                  : appointments.filter(
                      (appointment) => appointment.status === 'completed',
                    ).length}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCEBF1] text-[#215F77]">
              <Clock3 size={21} />
            </span>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#D9E4E8] bg-white p-5 shadow-[0_1px_2px_rgba(14,42,51,0.04)]">
            <div className="min-w-0">
              <p className="text-sm text-[#4A5F66]">Account</p>
              <p className="mt-3 text-lg font-bold text-[#0E2A33]">
                Patient
              </p>
              <p className="mt-1 truncate text-sm text-[#4A5F66]">
                {profile?.full_name || 'Your account'}
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F6E0E3] text-[#B23A49]">
              <UserRound size={21} />
            </span>
          </div>
        </div>

        {actionMessage && (
          <p
            role="status"
            className="mt-6 rounded-xl border border-[#16766A]/20 bg-[#DDF0EA] p-4 text-sm font-medium text-[#0F5C51]"
          >
            {actionMessage}
          </p>
        )}

        {actionError && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
          >
            {actionError}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
            <button
              onClick={() => void loadAppointments(true)}
              className="ml-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Upcoming */}
        <div className="mt-12">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#0E2A33]">
                Upcoming appointments
              </h2>
              <p className="mt-1 text-sm text-[#4A5F66]">
                Your confirmed future visits.
              </p>
            </div>

            <button
              onClick={() => void loadAppointments(true)}
              disabled={refreshing || loading}
              aria-label="Refresh appointments"
              className="rounded-xl border border-[#D9E4E8] bg-white p-2.5 text-[#38535B] transition hover:border-[#16766A] hover:text-[#16766A] disabled:opacity-50"
            >
              <RefreshCw
                size={18}
                className={refreshing ? 'animate-spin' : ''}
              />
            </button>
          </div>

          {loading ? (
            <div className="mt-5 rounded-2xl border border-[#D9E4E8] bg-white">
              <DashboardLoader label="Loading your appointments..." />
            </div>
          ) : upcoming.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#B8CBD1] bg-white px-6 py-12 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DDF0EA] text-[#16766A]">
                <CalendarDays size={28} />
              </span>
              <h3 className="mt-4 font-semibold text-[#0E2A33]">
                No upcoming appointments
              </h3>
              <p className="mt-2 text-sm text-[#4A5F66]">
                When you book a visit, it will appear here.
              </p>
              <Link
                to="/book"
                className="mt-5 inline-flex rounded-xl bg-[#0E2A33] px-5 py-2.5 font-semibold text-white transition hover:bg-[#17414D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F8F7E]"
              >
                Find an appointment
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              {upcoming.map((appointment) => (
                <article
                  key={appointment.id}
                  className="relative overflow-hidden rounded-2xl border border-[#D9E4E8] bg-white p-5 pl-7 shadow-[0_1px_2px_rgba(14,42,51,0.04)] transition hover:shadow-[0_16px_40px_rgba(14,42,51,0.10)] sm:p-6 sm:pl-8"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1.5 bg-[#16766A]"
                  />

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold tracking-tight text-[#0E2A33]">
                        {appointment.services?.name || 'Appointment'}
                      </h3>
                      <p className="mt-1 text-sm text-[#38535B]">
                        Dr. {appointment.doctors?.full_name || 'Unassigned'}
                      </p>
                      {appointment.doctors?.specialty && (
                        <p className="mt-1 text-xs text-[#4A5F66]">
                          {appointment.doctors.specialty}
                        </p>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(appointment.status)}`}
                    >
                      {statusLabel(appointment.status)}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-2 rounded-xl bg-[#F2F6F7] p-4 text-sm text-[#38535B]">
                    <p className="flex items-center gap-2.5">
                      <CalendarDays size={17} className="text-[#16766A]" />
                      {formatDate(appointment.start_at)}
                    </p>
                    <p className="flex items-center gap-2.5">
                      <Clock3 size={17} className="text-[#16766A]" />
                      {formatTime(appointment.start_at)} –{' '}
                      {formatTime(appointment.end_at)}
                    </p>
                  </div>

                  <p className="mt-4 break-all text-xs text-[#6A7D83]">
                    Reference: {appointment.id}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => void cancelAppointment(appointment.id)}
                      className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancel appointment
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => {
                        setActionError('')
                        setActionMessage('')
                        setReschedulingId(
                          reschedulingId === appointment.id
                            ? null
                            : appointment.id,
                        )
                        setRescheduleDate('')
                        setRescheduleSlots([])
                        setRescheduleSlot(null)
                      }}
                      className="rounded-xl border border-[#0E2A33]/20 px-4 py-2.5 text-sm font-semibold text-[#0E2A33] transition hover:border-[#16766A] hover:bg-[#F7FBFA] disabled:opacity-50"
                    >
                      {reschedulingId === appointment.id
                        ? 'Close rescheduling'
                        : 'Reschedule'}
                    </button>
                  </div>

                  {reschedulingId === appointment.id && (
                    <div className="mt-5 rounded-xl border border-[#D9E4E8] bg-[#F7FAFB] p-4">
                      <label className="block text-sm font-semibold text-[#0E2A33]">
                        Choose a new date
                        <input
                          type="date"
                          value={rescheduleDate}
                          min={new Date().toLocaleDateString('en-CA', {
                            timeZone: 'Asia/Shanghai',
                          })}
                          onChange={(event) =>
                            void loadRescheduleSlots(
                              appointment,
                              event.target.value,
                            )
                          }
                          className="mt-2 block w-full rounded-lg border border-[#C5D5DA] bg-white px-3 py-2.5 font-normal text-[#0E2A33] focus:border-[#16766A] focus:outline-none focus:ring-2 focus:ring-[#16766A]/25"
                        />
                      </label>

                      {slotsLoading && (
                        <div className="mt-3 rounded-lg bg-white">
                          <DashboardLoader label="Loading available times..." />
                        </div>
                      )}

                      {!slotsLoading &&
                        rescheduleDate &&
                        rescheduleSlots.length === 0 &&
                        !actionError && (
                          <p className="mt-4 text-sm text-[#4A5F66]">
                            No available times for this date. Try another date.
                          </p>
                        )}

                      {rescheduleSlots.length > 0 && (
                        <>
                          <p className="mt-4 text-sm font-semibold text-[#0E2A33]">
                            Available times
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {rescheduleSlots.map((slot) => (
                              <button
                                type="button"
                                key={slot.start_at}
                                onClick={() => setRescheduleSlot(slot)}
                                className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                                  rescheduleSlot?.start_at === slot.start_at
                                    ? 'border-[#0E2A33] bg-[#0E2A33] text-white shadow-sm'
                                    : 'border-[#C5D5DA] bg-white text-[#0E2A33] hover:border-[#16766A]'
                                }`}
                              >
                                {formatTime(slot.start_at)}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            disabled={!rescheduleSlot || actionLoading}
                            onClick={() => void confirmReschedule()}
                            className="mt-4 rounded-xl bg-[#16766A] px-5 py-2.5 font-semibold text-white transition hover:bg-[#0F5C51] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {actionLoading
                              ? 'Processing...'
                              : 'Confirm new time'}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* History */}
        <div className="mt-12">
          <h2 className="text-xl font-bold tracking-tight text-[#0E2A33]">
            Appointment history
          </h2>
          <p className="mt-1 text-sm text-[#4A5F66]">
            Past visits and appointments that are no longer confirmed.
          </p>

          {loading ? (
            <div className="mt-4 rounded-2xl border border-[#D9E4E8] bg-white">
              <DashboardLoader label="Loading appointment history..." />
            </div>
          ) : history.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#D9E4E8] bg-white p-5 text-sm text-[#4A5F66]">
              Your appointment history will appear here.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-[#D9E4E8] bg-white shadow-[0_1px_2px_rgba(14,42,51,0.04)]">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-[#EAF1F3] text-[#38535B]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Service</th>
                    <th className="px-5 py-3.5 font-semibold">Doctor</th>
                    <th className="px-5 py-3.5 font-semibold">Date</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((appointment) => (
                    <tr
                      key={appointment.id}
                      className="border-t border-[#E3EBEE] transition-colors hover:bg-[#F7FAFB]"
                    >
                      <td className="px-5 py-4 font-medium text-[#0E2A33]">
                        {appointment.services?.name || 'Appointment'}
                      </td>
                      <td className="px-5 py-4 text-[#4A5F66]">
                        {appointment.doctors?.full_name || 'Unassigned'}
                      </td>
                      <td className="px-5 py-4 text-[#4A5F66]">
                        {formatDate(appointment.start_at)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(appointment.status)}`}
                        >
                          {statusLabel(appointment.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
