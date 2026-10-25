import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, RefreshCw, Stethoscope, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type Doctor = {
  id: string
  full_name: string
  specialty: string
  bio: string | null
  photo_url: string | null
  is_active: boolean
}

type Service = {
  id: string
  name: string
  department_id: string
  is_active: boolean
}

type Department = {
  id: string
  name: string
}

type DoctorService = {
  doctor_id: string
  service_id: string
}

const emptyForm = {
  full_name: '',
  specialty: '',
  bio: '',
  photo_url: '',
  is_active: true,
}

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [assignments, setAssignments] = useState<DoctorService[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [showInactive, setShowInactive] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [formOpen, setFormOpen] = useState(false)

  const loadData = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    const [doctorResult, serviceResult, departmentResult, assignmentResult] =
      await Promise.all([
        supabase
          .from('doctors')
          .select('id, full_name, specialty, bio, photo_url, is_active')
          .order('full_name'),
        supabase
          .from('services')
          .select('id, name, department_id, is_active')
          .order('name'),
        supabase.from('departments').select('id, name').order('name'),
        supabase.from('doctor_services').select('doctor_id, service_id'),
      ])

    const failure =
      doctorResult.error ||
      serviceResult.error ||
      departmentResult.error ||
      assignmentResult.error

    if (failure) {
      setError('Could not load doctor data. Verify your administrator access and RLS policies.')
    } else {
      setDoctors((doctorResult.data ?? []) as Doctor[])
      setServices((serviceResult.data ?? []) as Service[])
      setDepartments((departmentResult.data ?? []) as Department[])
      setAssignments((assignmentResult.data ?? []) as DoctorService[])
    }

    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadData()
  }, 0)

  return () => window.clearTimeout(timer)
}, [loadData])

  function startCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setSelectedServices([])
    setError('')
    setMessage('')
    setFormOpen(true)
  }

  function startEdit(doctor: Doctor) {
    setFormOpen(true)
    setEditingId(doctor.id)
    setForm({
      full_name: doctor.full_name,
      specialty: doctor.specialty,
      bio: doctor.bio ?? '',
      photo_url: doctor.photo_url ?? '',
      is_active: doctor.is_active,
    })
    setSelectedServices(
      assignments
        .filter((assignment) => assignment.doctor_id === doctor.id)
        .map((assignment) => assignment.service_id)
    )
    setError('')
    setMessage('')
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
    setForm(emptyForm)
    setSelectedServices([])
  }

  function toggleService(serviceId: string, checked: boolean) {
    setSelectedServices((current) =>
      checked
        ? [...new Set([...current, serviceId])]
        : current.filter((id) => id !== serviceId)
    )
  }

  async function saveDoctor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (form.is_active && selectedServices.length === 0) {
      setError('Assign at least one active service before activating a doctor.')
      return
    }

    setSaving(true)

    const { error: saveError } = await supabase.rpc('admin_save_doctor', {
      p_doctor_id: editingId,
      p_full_name: form.full_name.trim(),
      p_specialty: form.specialty.trim(),
      p_bio: form.bio.trim() || null,
      p_photo_url: form.photo_url.trim() || null,
      p_is_active: form.is_active,
      p_service_ids: selectedServices,
    })

    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }

    setMessage(editingId ? 'Doctor profile updated.' : 'Doctor profile created.')
    setFormOpen(false)
    setEditingId(null)
    setForm(emptyForm)
    setSelectedServices([])
    await loadData(true)
  }

  const visibleDoctors = doctors.filter((doctor) => {
    const matchesSearch =
      `${doctor.full_name} ${doctor.specialty}`.toLowerCase().includes(
        search.trim().toLowerCase()
      )

    return matchesSearch && (showInactive || doctor.is_active)
  })

  function getDoctorServices(doctorId: string) {
    const ids = assignments
      .filter((item) => item.doctor_id === doctorId)
      .map((item) => item.service_id)

    return services
      .filter((service) => ids.includes(service.id))
      .map((service) => service.name)
  }

  function departmentName(departmentId: string) {
    return departments.find((department) => department.id === departmentId)?.name
      ?? 'General'
  }

  return (
    <section className="min-h-[75vh] bg-[#F8FAF9]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#A44829]">ADMINISTRATION</p>
            <h1 className="mt-2 text-3xl font-bold text-[#101922]">
              Doctor management
            </h1>
            <p className="mt-2 text-[#57606D]">
              Manage profiles, specialties, active status, and services.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-sm font-semibold disabled:opacity-50"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              type="button"
              onClick={startCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#A44829] px-4 py-3 text-sm font-semibold text-white hover:bg-[#87391F]"
            >
              <Plus size={17} />
              Add doctor
            </button>
          </div>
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

        {formOpen && (
          <div className="mt-8 rounded-2xl border border-[#DCE5E2] bg-white p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#101922]">
                {editingId ? 'Edit doctor' : 'Add a doctor'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Close doctor form"
                className="rounded-lg p-2 text-[#57606D] hover:bg-[#F1F5F3]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveDoctor} className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-[#101922]">
                  Full name *
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.full_name}
                    onChange={(event) =>
                      setForm({ ...form, full_name: event.target.value })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-2.5 font-normal"
                    placeholder="Dr. Amina Rahman"
                  />
                </label>

                <label className="block text-sm font-semibold text-[#101922]">
                  Specialty *
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.specialty}
                    onChange={(event) =>
                      setForm({ ...form, specialty: event.target.value })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-2.5 font-normal"
                    placeholder="General Medicine"
                  />
                </label>
              </div>

              <label className="block text-sm font-semibold text-[#101922]">
                Biography
                <textarea
                  rows={4}
                  maxLength={3000}
                  value={form.bio}
                  onChange={(event) =>
                    setForm({ ...form, bio: event.target.value })
                  }
                  className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-2.5 font-normal"
                  placeholder="Experience, qualifications, and areas of interest..."
                />
              </label>

              <label className="block text-sm font-semibold text-[#101922]">
                Photo URL
                <input
                  type="url"
                  value={form.photo_url}
                  onChange={(event) =>
                    setForm({ ...form, photo_url: event.target.value })
                  }
                  className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-2.5 font-normal"
                  placeholder="https://example.com/doctor.jpg"
                />
              </label>

              <label className="flex items-center gap-3 text-sm font-medium text-[#101922]">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm({ ...form, is_active: event.target.checked })
                  }
                  className="size-4 accent-[#A44829]"
                />
                Active and available for booking
              </label>

              <fieldset className="rounded-xl border border-[#DCE5E2] p-4">
                <legend className="px-2 text-sm font-semibold text-[#101922]">
                  Assign active services
                </legend>
                {services.filter((service) => service.is_active).length === 0 ? (
                  <p className="text-sm text-[#57606D]">
                    No active services found. Add services before assigning them.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {services
                      .filter((service) => service.is_active)
                      .map((service) => (
                        <label
                          key={service.id}
                          className="flex items-start gap-3 rounded-lg border border-[#E8ECEA] p-3 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={selectedServices.includes(service.id)}
                            onChange={(event) =>
                              toggleService(service.id, event.target.checked)
                            }
                            className="mt-1 size-4 accent-[#A44829]"
                          />
                          <span>
                            <span className="block font-medium text-[#101922]">
                              {service.name}
                            </span>
                            <span className="mt-1 block text-xs text-[#57606D]">
                              {departmentName(service.department_id)}
                            </span>
                          </span>
                        </label>
                      ))}
                  </div>
                )}
              </fieldset>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#A44829] px-5 py-3 text-sm font-semibold text-white hover:bg-[#87391F] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create doctor'}
                </button>
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-[#CABFAA] px-5 py-3 text-sm font-semibold text-[#101922]"
                >
                  Close form
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by doctor name or specialty"
            className="w-full rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-sm sm:max-w-md"
          />
          <label className="flex items-center gap-2 text-sm text-[#57606D]">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(event) => setShowInactive(event.target.checked)}
              className="size-4 accent-[#A44829]"
            />
            Show inactive doctors
          </label>
          <span className="text-sm text-[#57606D]">
            {loading ? 'Loading...' : `${visibleDoctors.length} doctor(s)`}
          </span>
        </div>

        {loading ? (
          <p className="mt-6 rounded-xl bg-white p-8 text-center text-sm text-[#57606D]">
            Loading doctors...
          </p>
        ) : visibleDoctors.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#CABFAA] bg-white p-10 text-center">
            <Stethoscope size={30} className="mx-auto text-[#A44829]" />
            <p className="mt-3 font-semibold text-[#101922]">No doctors found</p>
            <p className="mt-1 text-sm text-[#57606D]">
              Try another search or add a doctor profile.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleDoctors.map((doctor) => {
              const doctorServices = getDoctorServices(doctor.id)

              return (
                <article
                  key={doctor.id}
                  className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white"
                >
                  <div className="flex gap-4 p-5">
                    {doctor.photo_url ? (
                      <img
                        src={doctor.photo_url}
                        alt={`Portrait of ${doctor.full_name}`}
                        className="size-20 shrink-0 rounded-xl object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#F1F5F3]">
                        <Stethoscope size={28} className="text-[#A44829]" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-[#101922]">
                        {doctor.full_name}
                      </h3>
                      <p className="mt-1 text-sm text-[#57606D]">
                        {doctor.specialty}
                      </p>
                      <span
                        className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          doctor.is_active
                            ? 'bg-[#D5E6E4] text-[#101922]'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {doctor.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  {doctor.bio && (
                    <p className="px-5 text-sm leading-6 text-[#57606D]">
                      {doctor.bio}
                    </p>
                  )}

                  <div className="px-5 pb-4 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#57606D]">
                      Services
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {doctorServices.length ? (
                        doctorServices.map((name) => (
                          <span
                            key={name}
                            className="rounded-full bg-[#F1F5F3] px-3 py-1 text-xs text-[#101922]"
                          >
                            {name}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-[#57606D]">
                          No services assigned
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-[#E8ECEA] p-4">
                    <button
                      type="button"
                      onClick={() => startEdit(doctor)}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#CABFAA] px-4 py-2 text-sm font-semibold text-[#101922] hover:bg-[#F8FAF9]"
                    >
                      <Pencil size={15} />
                      Edit profile
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}