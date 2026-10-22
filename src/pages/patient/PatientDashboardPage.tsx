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
      return 'bg-[#D5E6E4] text-[#101922]'
    case 'completed':
      return 'bg-gray-100 text-gray-700'
    case 'cancelled':
      return 'bg-red-50 text-red-700'
    case 'no_show':
      return 'bg-amber-100 text-amber-900'
  }
}

function statusLabel(status: Appointment['status']) {
  return status === 'no_show'
    ? 'No-show'
    : status.charAt(0).toUpperCase() + status.slice(1)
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
  const [rescheduleSlot, setRescheduleSlot] = useState<AvailableSlot | null>(null)
  const [slotsLoading, setSlotsLoading] = useState(false)

  const loadAppointments = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')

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

    // Capture the current time right when the request finishes
    setNow(Date.now())

    if (queryError) {
      setError('We could not load your appointments. Please try again.')
    } else {
      setAppointments((data ?? []) as unknown as Appointment[])
    }

    setLoading(false)
    setRefreshing(false)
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

    const { error } = await supabase.rpc('cancel_appointment', {
      p_appointment_id: appointmentId,
    })

    setActionLoading(false)

    if (error) {
      setActionError(error.message)
      return
    }

    setActionMessage('Appointment cancelled successfully.')
    await loadAppointments(true)
  }

  async function loadRescheduleSlots(appointment: Appointment, date: string) {
    setRescheduleDate(date)
    setRescheduleSlots([])
    setRescheduleSlot(null)
    setActionError('')

    if (!date) return

    setSlotsLoading(true)

    const { data: details, error: detailsError } = await supabase
      .from('appointments')
      .select('doctor_id, service_id')
      .eq('id', appointment.id)
      .single()

    if (detailsError || !details) {
      setActionError('Could not load appointment details.')
      setSlotsLoading(false)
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

    setSlotsLoading(false)
  }

  async function confirmReschedule() {
    if (!reschedulingId || !rescheduleSlot) return

    if (!window.confirm('Confirm this new appointment time?')) return

    setActionMessage('')
    setActionError('')
    setActionLoading(true)

    const { error } = await supabase.rpc('reschedule_appointment', {
      p_appointment_id: reschedulingId,
      p_new_start_at: rescheduleSlot.start_at,
    })

    setActionLoading(false)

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
  }

  const upcoming =
    now === null
      ? []
      : appointments
          .filter(
            (appointment) =>
              appointment.status === 'confirmed' &&
              new Date(appointment.start_at).getTime() >= now
          )
          .sort(
            (a, b) =>
              new Date(a.start_at).getTime() -
              new Date(b.start_at).getTime()
          )

  const history =
    now === null
      ? []
      : appointments.filter(
          (appointment) =>
            appointment.status !== 'confirmed' ||
            new Date(appointment.start_at).getTime() < now
        )

  return (
    <section className="min-h-[70vh] bg-[#F8FAF9]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#A44829]">
              PATIENT PORTAL
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#101922] sm:text-4xl">
              Welcome, {profile?.full_name || 'Patient'}
            </h1>
            <p className="mt-2 text-[#57606D]">
              Manage your appointments and keep track of your visits.
            </p>
          </div>

          <Link
            to="/book"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A44829] px-5 py-3 font-semibold text-white transition hover:bg-[#87391F]"
          >
            Book appointment
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#57606D]">Upcoming visits</p>
              <CalendarDays className="text-[#A44829]" size={21} />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#101922]">
              {loading ? '—' : upcoming.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#57606D]">Completed visits</p>
              <Clock3 className="text-[#A44829]" size={21} />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#101922]">
              {loading
                ? '—'
                : appointments.filter(
                    (appointment) => appointment.status === 'completed'
                  ).length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#57606D]">Account</p>
              <UserRound className="text-[#A44829]" size={21} />
            </div>
            <p className="mt-3 text-lg font-bold text-[#101922]">
              Patient
            </p>
            <p className="mt-1 truncate text-sm text-[#57606D]">
              {profile?.full_name || 'Your account'}
            </p>
          </div>
        </div>

        {actionMessage && (
          <p
            role="status"
            className="mt-6 rounded-xl bg-[#D5E6E4] p-4 text-sm text-[#101922]"
          >
            {actionMessage}
          </p>
        )}

        {actionError && (
          <p
            role="alert"
            className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800"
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

        <div className="mt-10">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#101922]">
                Upcoming appointments
              </h2>
              <p className="mt-1 text-sm text-[#57606D]">
                Your confirmed future visits.
              </p>
            </div>

            <button
              onClick={() => void loadAppointments(true)}
              disabled={refreshing || loading}
              aria-label="Refresh appointments"
              className="rounded-lg border border-[#CABFAA] p-2 text-[#57606D] hover:bg-white disabled:opacity-50"
            >
              <RefreshCw
                size={18}
                className={refreshing ? 'animate-spin' : ''}
              />
            </button>
          </div>

          {loading ? (
            <div className="mt-5 rounded-2xl border border-[#DCE5E2] bg-white p-8 text-center text-[#57606D]">
              Loading your appointments...
            </div>
          ) : upcoming.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#CABFAA] bg-white px-6 py-10 text-center">
              <CalendarDays
                className="mx-auto text-[#A44829]"
                size={32}
              />
              <h3 className="mt-3 font-semibold text-[#101922]">
                No upcoming appointments
              </h3>
              <p className="mt-2 text-sm text-[#57606D]">
                When you book a visit, it will appear here.
              </p>
              <Link
                to="/book"
                className="mt-5 inline-flex rounded-lg bg-[#A44829] px-4 py-2.5 font-semibold text-white hover:bg-[#87391F]"
              >
                Find an appointment
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {upcoming.map((appointment) => (
                <article
                  key={appointment.id}
                  className="rounded-2xl border border-[#DCE5E2] bg-white p-5 transition hover:shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#101922]">
                        {appointment.services?.name || 'Appointment'}
                      </h3>
                      <p className="mt-1 text-sm text-[#57606D]">
                        Dr. {appointment.doctors?.full_name || 'Unassigned'}
                      </p>
                      {appointment.doctors?.specialty && (
                        <p className="mt-1 text-xs text-[#57606D]">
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

                  <div className="mt-5 space-y-2 border-t border-[#E8ECEA] pt-4 text-sm text-[#57606D]">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={17} />
                      {formatDate(appointment.start_at)}
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock3 size={17} />
                      {formatTime(appointment.start_at)} – {formatTime(appointment.end_at)}
                    </p>
                  </div>

                  <p className="mt-4 break-all text-xs text-[#57606D]">
                    Reference: {appointment.id}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => void cancelAppointment(appointment.id)}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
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
                          reschedulingId === appointment.id ? null : appointment.id
                        )
                        setRescheduleDate('')
                        setRescheduleSlots([])
                        setRescheduleSlot(null)
                      }}
                      className="rounded-lg border border-[#CABFAA] px-4 py-2 text-sm font-semibold text-[#101922] hover:bg-[#F8FAF9] disabled:opacity-50"
                    >
                      {reschedulingId === appointment.id
                        ? 'Close rescheduling'
                        : 'Reschedule'}
                    </button>
                  </div>

                  {reschedulingId === appointment.id && (
                    <div className="mt-5 rounded-xl border border-[#DCE5E2] bg-[#F8FAF9] p-4">
                      <label className="block text-sm font-semibold text-[#101922]">
                        Choose a new date
                        <input
                          type="date"
                          value={rescheduleDate}
                          min={new Date().toLocaleDateString('en-CA', {
                            timeZone: 'Asia/Shanghai',
                          })}
                          onChange={(event) =>
                            void loadRescheduleSlots(appointment, event.target.value)
                          }
                          className="mt-2 block w-full rounded-lg border border-[#CABFAA] bg-white px-3 py-2"
                        />
                      </label>

                      {slotsLoading && (
                        <p className="mt-4 text-sm text-[#57606D]">
                          Loading available times...
                        </p>
                      )}

                      {!slotsLoading && rescheduleDate && rescheduleSlots.length === 0 && (
                        <p className="mt-4 text-sm text-[#57606D]">
                          No available times for this date. Try another date.
                        </p>
                      )}

                      {rescheduleSlots.length > 0 && (
                        <>
                          <p className="mt-4 text-sm font-semibold text-[#101922]">
                            Available times
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {rescheduleSlots.map((slot) => (
                              <button
                                type="button"
                                key={slot.start_at}
                                onClick={() => setRescheduleSlot(slot)}
                                className={`rounded-lg border px-3 py-2 text-sm ${
                                  rescheduleSlot?.start_at === slot.start_at
                                    ? 'border-[#A44829] bg-[#A44829] text-white'
                                    : 'border-[#CABFAA] bg-white text-[#101922]'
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
                            className="mt-4 rounded-lg bg-[#A44829] px-4 py-2 font-semibold text-white hover:bg-[#87391F] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {actionLoading ? 'Processing...' : 'Confirm new time'}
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

        <div className="mt-10">
          <h2 className="text-xl font-bold text-[#101922]">
            Appointment history
          </h2>
          <p className="mt-1 text-sm text-[#57606D]">
            Past visits and appointments that are no longer confirmed.
          </p>

          {loading ? (
            <div className="mt-4 rounded-xl bg-white p-5 text-sm text-[#57606D]">
              Loading history...
            </div>
          ) : history.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#DCE5E2] bg-white p-5 text-sm text-[#57606D]">
              Your appointment history will appear here.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-[#DCE5E2] bg-white">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-[#F1F5F3] text-[#57606D]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Service</th>
                    <th className="px-5 py-3 font-semibold">Doctor</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((appointment) => (
                    <tr
                      key={appointment.id}
                      className="border-t border-[#E8ECEA]"
                    >
                      <td className="px-5 py-4 font-medium text-[#101922]">
                        {appointment.services?.name || 'Appointment'}
                      </td>
                      <td className="px-5 py-4 text-[#57606D]">
                        {appointment.doctors?.full_name || 'Unassigned'}
                      </td>
                      <td className="px-5 py-4 text-[#57606D]">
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