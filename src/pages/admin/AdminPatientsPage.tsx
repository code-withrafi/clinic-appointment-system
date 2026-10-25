import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Search, Users, RefreshCw, Pencil, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type Patient = {
  id: string
  full_name: string
  phone: string | null
  avatar_url: string | null
  role: string
  created_at: string
}

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)

  const loadPatients = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    const { data, error: queryError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, avatar_url, role, created_at')
      .eq('role', 'patient')
      .order('created_at', { ascending: false })
      .limit(500)

    if (queryError) {
      setError(
        'Could not load patients. Check administrator authorization, SELECT grants, and RLS policies.'
      )
    } else {
      setPatients((data ?? []) as Patient[])
    }

    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadPatients()
  }, 0)

  return () => window.clearTimeout(timer)
}, [loadPatients])

  function startEdit(patient: Patient) {
    setEditingPatient(patient)
    setFullName(patient.full_name)
    setPhone(patient.phone ?? '')
    setError('')
    setMessage('')
  }

  function closeEdit() {
    setEditingPatient(null)
    setFullName('')
    setPhone('')
  }

  async function savePatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!editingPatient) return

    if (fullName.trim().length < 2) {
      setError('Enter a name with at least two characters.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      })
      .eq('id', editingPatient.id)
      .eq('role', 'patient')

    setSaving(false)

    if (updateError) {
      setError(
        'Unable to update this patient. Verify the profile UPDATE grant and RLS policy.'
      )
      return
    }

    setMessage(`Updated the profile for ${fullName.trim()}.`)
    closeEdit()
    await loadPatients(true)
  }

  const normalizedSearch = search.trim().toLowerCase()

  const filteredPatients = patients.filter((patient) =>
    [
      patient.full_name,
      patient.phone ?? '',
      patient.id,
    ].some((value) => value.toLowerCase().includes(normalizedSearch))
  )

  return (
    <section className="min-h-[75vh] bg-[#F8FAF9]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#A44829]">
              ADMINISTRATION
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#101922]">
              Patient management
            </h1>
            <p className="mt-2 text-[#57606D]">
              Review registered patients and maintain contact details.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadPatients(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-sm font-semibold text-[#101922] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        {message && (
          <p
            role="status"
            className="mt-6 rounded-xl bg-[#D5E6E4] p-4 text-sm text-[#101922]"
          >
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#D5E6E4] p-3">
                <Users size={22} className="text-[#101922]" />
              </div>
              <div>
                <p className="text-sm text-[#57606D]">Loaded patient records</p>
                <p className="mt-1 text-2xl font-bold text-[#101922]">
                  {loading ? '—' : patients.length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5">
            <label
              htmlFor="patient-search"
              className="block text-sm font-semibold text-[#101922]"
            >
              Search patients
            </label>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-[#CABFAA] px-3">
              <Search size={18} className="shrink-0 text-[#57606D]" />
              <input
                id="patient-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, phone, or patient ID"
                className="min-w-0 flex-1 py-3 text-sm outline-none"
              />
            </div>
            <p className="mt-2 text-xs text-[#57606D]">
              {loading
                ? 'Loading records...'
                : `${filteredPatients.length} matching patient(s)`}
            </p>
          </div>
        </div>

        {editingPatient && (
          <div className="mt-6 rounded-2xl border border-[#DCE5E2] bg-white p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#101922]">
                  Edit patient profile
                </h2>
                <p className="mt-1 text-sm text-[#57606D]">
                  Update contact details only.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEdit}
                aria-label="Close edit form"
                className="rounded-lg p-2 hover:bg-[#F1F5F3]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={savePatient} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold text-[#101922]">
                Full name *
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                />
              </label>

              <label className="block text-sm font-semibold text-[#101922]">
                Phone number
                <input
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  placeholder="Enter phone number"
                />
              </label>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#A44829] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                <button
                  type="button"
                  onClick={closeEdit}
                  className="rounded-xl border border-[#CABFAA] px-5 py-3 text-sm font-semibold text-[#101922]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="mt-6 overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white">
          {loading ? (
            <p className="p-10 text-center text-sm text-[#57606D]">
              Loading patient records...
            </p>
          ) : filteredPatients.length === 0 ? (
            <div className="p-10 text-center">
              <Users size={30} className="mx-auto text-[#A44829]" />
              <p className="mt-3 font-semibold text-[#101922]">
                No matching patients
              </p>
              <p className="mt-1 text-sm text-[#57606D]">
                Try a different search term.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#F1F5F3] text-[#57606D]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Patient</th>
                    <th className="px-5 py-4 font-semibold">Phone</th>
                    <th className="px-5 py-4 font-semibold">Registered</th>
                    <th className="px-5 py-4 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8ECEA]">
                  {filteredPatients.map((patient) => (
                    <tr key={patient.id} className="align-top">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#101922]">
                          {patient.full_name}
                        </p>
                        <p className="mt-1 max-w-[260px] truncate text-xs text-[#57606D]">
                          ID: {patient.id}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-[#57606D]">
                        {patient.phone || 'Not provided'}
                      </td>
                      <td className="px-5 py-4 text-[#57606D]">
                        {new Date(patient.created_at).toLocaleDateString(
                          'en-GB',
                          { timeZone: 'Asia/Shanghai' }
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => startEdit(patient)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#CABFAA] px-3 py-2 font-semibold text-[#101922] hover:bg-[#F8FAF9]"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-3 text-xs leading-5 text-[#57606D]">
          This list displays at most 500 patient records. For a larger
          deployment, implement server-side pagination.
        </p>
      </div>
    </section>
  )
}
