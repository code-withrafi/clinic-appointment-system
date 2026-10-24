import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Stethoscope,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

type AppointmentRow = {
  id: string
  patient_id: string
  doctor_id: string
  service_id: string
  start_at: string
  status: string
}

type RecentAppointment = AppointmentRow & {
  patientName: string
  doctorName: string
  serviceName: string
}

const adminLinks = [
  {
    title: 'Appointments',
    description: 'Review and manage clinic appointments.',
    path: '/admin/appointments',
    icon: CalendarDays,
  },
  {
    title: 'Doctors',
    description: 'Manage doctor profiles and services.',
    path: '/admin/doctors',
    icon: Stethoscope,
  },
  {
    title: 'Patients',
    description: 'View registered patient accounts.',
    path: '/admin/patients',
    icon: Users,
  },
  {
    title: 'Schedules',
    description: 'Manage availability and blocked times.',
    path: '/admin/schedules',
    icon: CheckCircle2,
  },
]

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function statusStyle(status: string) {
  if (status === 'confirmed') return 'bg-[#D5E6E4] text-[#101922]'
  if (status === 'completed') return 'bg-gray-100 text-gray-700'
  if (status === 'cancelled') return 'bg-red-50 text-red-700'
  return 'bg-amber-100 text-amber-900'
}

export default function AdminDashboardPage() {
  const [patients, setPatients] = useState(0)
  const [doctors, setDoctors] = useState(0)
  const [upcoming, setUpcoming] = useState(0)
  const [completed, setCompleted] = useState(0)
  const [recent, setRecent] = useState<RecentAppointment[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    const now = new Date().toISOString()

    const [
      patientResult,
      doctorResult,
      upcomingResult,
      completedResult,
      recentResult,
    ] = await Promise.all([
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'patient'),

      supabase
        .from('doctors')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true),

      supabase
        .from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'confirmed')
        .gte('start_at', now),

      supabase
        .from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'completed'),

      supabase
        .from('appointments')
        .select('id, patient_id, doctor_id, service_id, start_at, status')
        .order('created_at', { ascending: false })
        .limit(8),
    ])

    const firstError =
      patientResult.error ||
      doctorResult.error ||
      upcomingResult.error ||
      completedResult.error ||
      recentResult.error

    if (firstError) {
      setError(
        'Dashboard data could not be loaded. Verify your admin account, database permissions, and RLS policies.'
      )
      setLoading(false)
      setRefreshing(false)
      return
    }

    setPatients(patientResult.count ?? 0)
    setDoctors(doctorResult.count ?? 0)
    setUpcoming(upcomingResult.count ?? 0)
    setCompleted(completedResult.count ?? 0)

    const rows = (recentResult.data ?? []) as AppointmentRow[]

    if (rows.length === 0) {
      setRecent([])
    } else {
      const patientIds = [...new Set(rows.map((row) => row.patient_id))]
      const doctorIds = [...new Set(rows.map((row) => row.doctor_id))]
      const serviceIds = [...new Set(rows.map((row) => row.service_id))]

      const [patientNames, doctorNames, serviceNames] = await Promise.all([
        supabase.from('profiles').select('id, full_name').in('id', patientIds),
        supabase.from('doctors').select('id, full_name').in('id', doctorIds),
        supabase.from('services').select('id, name').in('id', serviceIds),
      ])

      if (patientNames.error || doctorNames.error || serviceNames.error) {
        setError('Recent appointment details could not be loaded.')
        setRecent([])
      } else {
        const patientsById = new Map(
          (patientNames.data ?? []).map((p) => [p.id, p.full_name])
        )
        const doctorsById = new Map(
          (doctorNames.data ?? []).map((d) => [d.id, d.full_name])
        )
        const servicesById = new Map(
          (serviceNames.data ?? []).map((s) => [s.id, s.name])
        )

        setRecent(
          rows.map((row) => ({
            ...row,
            patientName: patientsById.get(row.patient_id) ?? 'Unknown patient',
            doctorName: doctorsById.get(row.doctor_id) ?? 'Unknown doctor',
            serviceName: servicesById.get(row.service_id) ?? 'Unknown service',
          }))
        )
      }
    }

    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadDashboard()
  }, 0)

  return () => window.clearTimeout(timer)
}, [loadDashboard])

  const stats = [
    {
      label: 'Registered patients',
      value: patients,
      icon: Users,
      description: 'Patient accounts',
    },
    {
      label: 'Active doctors',
      value: doctors,
      icon: Stethoscope,
      description: 'Available doctor profiles',
    },
    {
      label: 'Upcoming appointments',
      value: upcoming,
      icon: CalendarDays,
      description: 'Confirmed future visits',
    },
    {
      label: 'Completed appointments',
      value: completed,
      icon: CheckCircle2,
      description: 'Visits marked completed',
    },
  ]

  return (
    <section className="min-h-[75vh] bg-[#F8FAF9]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold tracking-wide text-[#A44829]">
              CAREPOINT ADMINISTRATION
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#101922] sm:text-4xl">
              Admin dashboard
            </h1>
            <p className="mt-2 text-[#57606D]">
              Monitor clinic activity and manage daily operations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-sm font-semibold text-[#101922] hover:bg-[#F1F5F3] disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? 'animate-spin' : ''}
            />
            Refresh data
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon

            return (
              <article
                key={stat.label}
                className="rounded-2xl border border-[#DCE5E2] bg-white p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#57606D]">
                      {stat.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold text-[#101922]">
                      {loading ? '—' : stat.value.toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded-xl bg-[#F1F5F3] p-3">
                    <Icon size={22} className="text-[#A44829]" />
                  </span>
                </div>
                <p className="mt-3 text-xs text-[#57606D]">
                  {stat.description}
                </p>
              </article>
            )
          })}
        </div>

        <div className="mt-10">
          <h2 className="text-xl font-bold text-[#101922]">
            Management
          </h2>
          <p className="mt-1 text-sm text-[#57606D]">
            Open a section to manage clinic resources.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {adminLinks.map((item) => {
              const Icon = item.icon

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="group rounded-2xl border border-[#DCE5E2] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#CABFAA] hover:shadow-sm"
                >
                  <Icon size={24} className="text-[#A44829]" />
                  <h3 className="mt-4 font-bold text-[#101922]">
                    {item.title}
                  </h3>
                  <p className="mt-2 min-h-10 text-sm leading-6 text-[#57606D]">
                    {item.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#A44829]">
                    Open section
                    <ArrowRight
                      size={16}
                      className="transition group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white">
          <div className="flex flex-col justify-between gap-3 border-b border-[#E8ECEA] p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <h2 className="text-xl font-bold text-[#101922]">
                Recent appointments
              </h2>
              <p className="mt-1 text-sm text-[#57606D]">
                The latest eight appointment records.
              </p>
            </div>
            <Link
              to="/admin/appointments"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#A44829] hover:underline"
            >
              View all
              <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-[#57606D]">
              Loading dashboard data...
            </p>
          ) : recent.length === 0 ? (
            <p className="p-6 text-sm text-[#57606D]">
              No appointment records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#F1F5F3] text-[#57606D]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Patient</th>
                    <th className="px-5 py-3 font-semibold">Doctor</th>
                    <th className="px-5 py-3 font-semibold">Service</th>
                    <th className="px-5 py-3 font-semibold">Appointment time</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((appointment) => (
                    <tr
                      key={appointment.id}
                      className="border-t border-[#E8ECEA]"
                    >
                      <td className="px-5 py-4 font-medium text-[#101922]">
                        {appointment.patientName}
                      </td>
                      <td className="px-5 py-4 text-[#57606D]">
                        {appointment.doctorName}
                      </td>
                      <td className="px-5 py-4 text-[#57606D]">
                        {appointment.serviceName}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-[#57606D]">
                        {formatDate(appointment.start_at)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(appointment.status)}`}
                        >
                          {appointment.status === 'no_show'
                            ? 'No-show'
                            : appointment.status.charAt(0).toUpperCase() +
                              appointment.status.slice(1)}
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
