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

// Icon tile colours for the stat cards (matched by position)
const statTiles = [
  'bg-[#DDF0EA] text-[#16766A]',
  'bg-[#DCEBF1] text-[#215F77]',
  'bg-[#E3EDE0] text-[#3F6B3A]',
  'bg-[#F6E0E3] text-[#B23A49]',
]

const gridMask = 'radial-gradient(ellipse 80% 120% at 85% 0%, #000 0%, transparent 70%)'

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
  if (status === 'confirmed')
    return 'bg-[#DDF0EA] text-[#0F5C51] ring-1 ring-inset ring-[#16766A]/20'
  if (status === 'completed')
    return 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300/60'
  if (status === 'cancelled')
    return 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200'
  return 'bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-200'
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
    <section className="min-h-[75vh] bg-[#F2F6F7]">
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
                CAREPOINT ADMINISTRATION
              </p>
              <h1 className="mt-4 text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
                Admin dashboard
              </h1>
              <p className="mt-2 max-w-xl text-[#B9CBD0]">
                Monitor clinic activity and manage daily operations.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              disabled={loading || refreshing}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-[#0E2A33] shadow-[0_10px_26px_rgba(0,0,0,0.20)] transition hover:bg-[#E9F5F2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6FD0BE] disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? 'animate-spin' : ''}
              />
              Refresh data
            </button>
          </div>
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

        {/* Stats */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon

            return (
              <article
                key={stat.label}
                className="rounded-2xl border border-[#D9E4E8] bg-white p-5 shadow-[0_1px_2px_rgba(14,42,51,0.04)] sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#4A5F66]">
                      {stat.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-[#0E2A33]">
                      {loading ? '—' : stat.value.toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${statTiles[index % statTiles.length]}`}
                  >
                    <Icon size={22} />
                  </span>
                </div>
                <p className="mt-4 border-t border-[#E3EBEE] pt-3 text-xs text-[#4A5F66]">
                  {stat.description}
                </p>
              </article>
            )
          })}
        </div>

        {/* Management */}
        <div className="mt-12">
          <h2 className="text-xl font-bold tracking-tight text-[#0E2A33]">
            Management
          </h2>
          <p className="mt-1 text-sm text-[#4A5F66]">
            Open a section to manage clinic resources.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {adminLinks.map((item) => {
              const Icon = item.icon

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="group rounded-2xl border border-[#D9E4E8] bg-white p-5 shadow-[0_1px_2px_rgba(14,42,51,0.04)] transition hover:-translate-y-0.5 hover:border-[#16766A]/50 hover:shadow-[0_16px_40px_rgba(14,42,51,0.10)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F8F7E]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF1F3] text-[#0E2A33] transition-colors group-hover:bg-[#0E2A33] group-hover:text-white">
                    <Icon size={24} />
                  </span>
                  <h3 className="mt-4 font-bold text-[#0E2A33]">
                    {item.title}
                  </h3>
                  <p className="mt-2 min-h-10 text-sm leading-6 text-[#4A5F66]">
                    {item.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#16766A]">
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

        {/* Recent appointments */}
        <div className="mt-12 overflow-hidden rounded-2xl border border-[#D9E4E8] bg-white shadow-[0_1px_2px_rgba(14,42,51,0.04)]">
          <div className="flex flex-col justify-between gap-3 border-b border-[#E3EBEE] p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#0E2A33]">
                Recent appointments
              </h2>
              <p className="mt-1 text-sm text-[#4A5F66]">
                The latest eight appointment records.
              </p>
            </div>
            <Link
              to="/admin/appointments"
              className="group inline-flex items-center gap-2 rounded-xl border border-[#0E2A33]/20 px-4 py-2.5 text-sm font-semibold text-[#0E2A33] transition hover:border-[#16766A] hover:bg-[#F7FBFA]"
            >
              View all
              <ArrowRight
                size={16}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-[#4A5F66]">
              Loading dashboard data...
            </p>
          ) : recent.length === 0 ? (
            <p className="p-6 text-sm text-[#4A5F66]">
              No appointment records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#EAF1F3] text-[#38535B]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Patient</th>
                    <th className="px-5 py-3.5 font-semibold">Doctor</th>
                    <th className="px-5 py-3.5 font-semibold">Service</th>
                    <th className="px-5 py-3.5 font-semibold">Appointment time</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((appointment) => (
                    <tr
                      key={appointment.id}
                      className="border-t border-[#E3EBEE] transition-colors hover:bg-[#F7FAFB]"
                    >
                      <td className="px-5 py-4 font-medium text-[#0E2A33]">
                        {appointment.patientName}
                      </td>
                      <td className="px-5 py-4 text-[#4A5F66]">
                        {appointment.doctorName}
                      </td>
                      <td className="px-5 py-4 text-[#4A5F66]">
                        {appointment.serviceName}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-[#4A5F66]">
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