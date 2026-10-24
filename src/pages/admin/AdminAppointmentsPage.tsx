import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search, CalendarDays } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type Status = 'confirmed' | 'completed' | 'cancelled' | 'no_show'
type FilterStatus = 'all' | Status

type Appointment = {
  id: string
  patient_id: string
  doctor_id: string
  service_id: string
  start_at: string
  end_at: string
  status: Status
  created_at: string
  patientName: string
  doctorName: string
  serviceName: string
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function statusClasses(status: Status) {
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

export default function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [filter, setFilter] = useState<FilterStatus>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadAppointments = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)

    setError('')
    setMessage('')

    const { data, error: queryError } = await supabase
      .from('appointments')
      .select(
        'id, patient_id, doctor_id, service_id, start_at, end_at, status, created_at'
      )
      .order('start_at', { ascending: false })
      .limit(500)

    if (queryError) {
      setError('Unable to load appointments. Check your admin permissions.')
      setAppointments([])
      setLoading(false)
      setRefreshing(false)
      return
    }

    const rows = (data ?? []) as Omit<
      Appointment,
      'patientName' | 'doctorName' | 'serviceName'
    >[]

    if (!rows.length) {
      setAppointments([])
      setLoading(false)
      setRefreshing(false)
      return
    }

    const patientIds = [...new Set(rows.map((row) => row.patient_id))]
    const doctorIds = [...new Set(rows.map((row) => row.doctor_id))]
    const serviceIds = [...new Set(rows.map((row) => row.service_id))]

    const [patients, doctors, services] = await Promise.all([
      supabase.from('profiles').select('id, full_name').in('id', patientIds),
      supabase.from('doctors').select('id, full_name').in('id', doctorIds),
      supabase.from('services').select('id, name').in('id', serviceIds),
    ])

    if (patients.error || doctors.error || services.error) {
      setError('Appointment details could not be loaded. Check admin read policies.')
      setAppointments([])
    } else {
      const patientMap = new Map(
        (patients.data ?? []).map((row) => [row.id, row.full_name])
      )
      const doctorMap = new Map(
        (doctors.data ?? []).map((row) => [row.id, row.full_name])
      )
      const serviceMap = new Map(
        (services.data ?? []).map((row) => [row.id, row.name])
      )

      setAppointments(
        rows.map((row) => ({
          ...row,
          status: row.status as Status,
          patientName: patientMap.get(row.patient_id) ?? 'Unknown patient',
          doctorName: doctorMap.get(row.doctor_id) ?? 'Unknown doctor',
          serviceName: serviceMap.get(row.service_id) ?? 'Unknown service',
        }))
      )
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

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()

    return appointments.filter((appointment) => {
      const matchesStatus =
        filter === 'all' || appointment.status === filter

      const matchesSearch =
        !term ||
        appointment.patientName.toLowerCase().includes(term) ||
        appointment.doctorName.toLowerCase().includes(term) ||
        appointment.serviceName.toLowerCase().includes(term) ||
        appointment.id.toLowerCase().includes(term)

      return matchesStatus && matchesSearch
    })
  }, [appointments, filter, search])

  async function updateStatus(id: string, status: 'completed' | 'no_show' | 'cancelled') {
    const action =
      status === 'no_show'
        ? 'mark this appointment as no-show'
        : status === 'completed'
          ? 'mark this appointment as completed'
          : 'cancel this appointment'

    if (!window.confirm(`Are you sure you want to ${action}?`)) return

    setBusyId(id)
    setError('')
    setMessage('')

    const { error: rpcError } = await supabase.rpc(
      'admin_update_appointment_status',
      {
        p_appointment_id: id,
        p_new_status: status,
      }
    )

    setBusyId(null)

    if (rpcError) {
      setError(rpcError.message)
      return
    }

    setMessage('Appointment status updated successfully.')
    await loadAppointments(true)
  }

  const counts = {
    all: appointments.length,
    confirmed: appointments.filter((a) => a.status === 'confirmed').length,
    completed: appointments.filter((a) => a.status === 'completed').length,
    cancelled: appointments.filter((a) => a.status === 'cancelled').length,
    no_show: appointments.filter((a) => a.status === 'no_show').length,
  }

  return (
    <section className="min-h-[75vh] bg-[#F8FAF9]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#A44829]">
              ADMINISTRATION
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#101922]">
              Appointments
            </h1>
            <p className="mt-2 text-[#57606D]">
              Review appointments and manage their status.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAppointments(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-sm font-semibold text-[#101922] disabled:opacity-50"
          >
            <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {message && (
          <p role="status" className="mt-6 rounded-xl bg-[#D5E6E4] p-4 text-sm text-[#101922]">
            {message}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {([
            ['all', 'All records'],
            ['confirmed', 'Confirmed'],
            ['completed', 'Completed'],
            ['cancelled', 'Cancelled'],
            ['no_show', 'No-show'],
          ] as [FilterStatus, string][]).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-xl border p-4 text-left ${
                filter === value
                  ? 'border-[#A44829] bg-white ring-1 ring-[#A44829]'
                  : 'border-[#DCE5E2] bg-white'
              }`}
            >
              <span className="block text-sm text-[#57606D]">{label}</span>
              <span className="mt-2 block text-2xl font-bold text-[#101922]">
                {loading ? '—' : counts[value]}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57606D]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search patient, doctor, service, or appointment ID"
              className="w-full rounded-xl border border-[#CABFAA] bg-white py-3 pl-10 pr-4 text-sm text-[#101922] outline-none focus:border-[#A44829]"
            />
          </label>
          <div className="flex items-center gap-2 text-sm text-[#57606D]">
            <CalendarDays size={18} />
            {filtered.length} result(s)
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white">
          {loading ? (
            <p className="p-8 text-center text-sm text-[#57606D]">
              Loading appointments...
            </p>
          ) : filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#57606D]">
              No appointments match your filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead className="bg-[#F1F5F3] text-[#57606D]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Patient</th>
                    <th className="px-4 py-3 font-semibold">Doctor</th>
                    <th className="px-4 py-3 font-semibold">Service</th>
                    <th className="px-4 py-3 font-semibold">Date & time</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((appointment) => (
                    <tr key={appointment.id} className="border-t border-[#E8ECEA]">
                      <td className="px-4 py-4 font-medium text-[#101922]">
                        {appointment.patientName}
                        <span className="mt-1 block text-xs text-[#57606D]">
                          {appointment.id.slice(0, 8)}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-[#57606D]">
                        {appointment.doctorName}
                      </td>
                      <td className="px-4 py-4 text-[#57606D]">
                        {appointment.serviceName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-[#57606D]">
                        {formatDate(appointment.start_at)}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(appointment.status)}`}>
                          {appointment.status === 'no_show'
                            ? 'No-show'
                            : appointment.status.charAt(0).toUpperCase() +
                              appointment.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {appointment.status === 'confirmed' ? (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busyId === appointment.id}
                              onClick={() => void updateStatus(appointment.id, 'completed')}
                              className="rounded-lg border border-[#DCE5E2] px-3 py-2 text-xs font-semibold text-[#101922] disabled:opacity-50"
                            >
                              Complete
                            </button>
                            <button
                              type="button"
                              disabled={busyId === appointment.id}
                              onClick={() => void updateStatus(appointment.id, 'no_show')}
                              className="rounded-lg border border-[#CABFAA] px-3 py-2 text-xs font-semibold text-[#57606D] disabled:opacity-50"
                            >
                              No-show
                            </button>
                            <button
                              type="button"
                              disabled={busyId === appointment.id}
                              onClick={() => void updateStatus(appointment.id, 'cancelled')}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#57606D]">No actions</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-3 text-xs leading-5 text-[#57606D]">
          This page displays up to 500 appointment records. For a larger clinic,
          implement server-side pagination before production use.
        </p>
      </div>
    </section>
  )
}
