import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Save, UserRound } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export default function ProfilePage() {
  const { session, profile, refreshProfile } = useAuth()

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [initialLoading, setInitialLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true

    async function loadProfileDetails() {
      if (!session?.user.id) {
        setInitialLoading(false)
        return
      }

      setInitialLoading(true)
      setError('')

      const { data, error: queryError } = await supabase
        .from('profiles')
        .select('full_name, phone, role')
        .eq('id', session.user.id)
        .maybeSingle()

      if (!active) return

      if (queryError || !data) {
        setError('We could not load your profile. Please try again.')
      } else {
        setFullName(data.full_name ?? '')
        setPhone(data.phone ?? '')
      }

      setInitialLoading(false)
    }

    void loadProfileDetails()

    return () => {
      active = false
    }
  }, [session?.user.id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const cleanedName = fullName.trim()
    const cleanedPhone = phone.trim()

    if (cleanedName.length < 2) {
      setError('Please enter a name with at least 2 characters.')
      return
    }

    if (cleanedName.length > 100) {
      setError('Your name must be 100 characters or fewer.')
      return
    }

    if (cleanedPhone.length > 30) {
      setError('Your phone number must be 30 characters or fewer.')
      return
    }

    if (!session?.user.id) {
      setError('Your session has expired. Please sign in again.')
      return
    }

    setSaving(true)

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: cleanedName,
        phone: cleanedPhone || null,
      })
      .eq('id', session.user.id)

    if (updateError) {
      setError('Could not save your profile. Please check your connection and try again.')
      setSaving(false)
      return
    }

    await refreshProfile()
    setFullName(cleanedName)
    setPhone(cleanedPhone)
    setSuccess('Your profile has been updated successfully.')
    setSaving(false)
  }

  return (
    <section className="min-h-[70vh] bg-[#F8FAF9] px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#A44829]">
            Account Settings
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#101922] sm:text-4xl">
            My Profile
          </h1>
          <p className="mt-2 text-[#57606D]">
            View and update your CarePoint account information.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-[#E8ECEA] p-6 sm:p-8">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#D5E6E4] text-[#101922]">
              <UserRound size={28} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-[#101922]">
                {profile?.full_name || 'My Account'}
              </h2>
              <p className="mt-1 text-sm capitalize text-[#57606D]">
                {profile?.role || 'Account'} account
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8">
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                {error}
              </p>
            )}

            {success && (
              <p role="status" className="flex items-start gap-2 rounded-xl bg-[#D5E6E4] p-4 text-sm text-[#101922]">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                {success}
              </p>
            )}

            {initialLoading ? (
              <p className="py-6 text-sm text-[#57606D]">
                Loading your profile...
              </p>
            ) : (
              <>
                <div>
                  <label htmlFor="profile-name" className="block text-sm font-semibold text-[#101922]">
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    name="full_name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-[#101922] outline-none transition focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/15"
                  />
                </div>

                <div>
                  <label htmlFor="profile-phone" className="block text-sm font-semibold text-[#101922]">
                    Phone number
                  </label>
                  <input
                    id="profile-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={30}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Enter your phone number"
                    className="mt-2 w-full rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-[#101922] outline-none transition focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/15"
                  />
                  <p className="mt-2 text-xs text-[#57606D]">
                    Your phone number is optional.
                  </p>
                </div>

                <div>
                  <label htmlFor="profile-role" className="block text-sm font-semibold text-[#101922]">
                    Account role
                  </label>
                  <input
                    id="profile-role"
                    value={profile?.role === 'admin' ? 'Administrator' : 'Patient'}
                    readOnly
                    className="mt-2 w-full cursor-not-allowed rounded-xl border border-[#DCE5E2] bg-[#F8FAF9] px-4 py-3 text-[#57606D]"
                  />
                  <p className="mt-2 text-xs text-[#57606D]">
                    Account roles can only be changed by an authorized administrator.
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-[#E8ECEA] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <Link
                    to={profile?.role === 'admin' ? '/admin' : '/patient/dashboard'}
                    className="rounded-xl border border-[#CABFAA] px-5 py-3 text-center text-sm font-semibold text-[#101922] transition hover:bg-[#F8FAF9]"
                  >
                    Back to Dashboard
                  </Link>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A44829] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#87391F] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Save size={17} />
                    {saving ? 'Saving changes...' : 'Save Changes'}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </div>
    </section>
  )
}
