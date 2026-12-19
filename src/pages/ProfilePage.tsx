
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Save,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

type AccountRole = 'patient' | 'admin'

function ProfileLoader() {
  return (
    <div
      className="flex min-h-[300px] flex-col items-center justify-center gap-5"
      role="status"
      aria-label="Loading your profile"
    >
      <div className="profile-loader" />
      <p className="text-sm font-medium text-[#57606D]">
        Loading your profile...
      </p>

      <style>{`
        .profile-loader {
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
          animation: profile-loader-animation 2s infinite;
        }

        @keyframes profile-loader-animation {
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

        @media (prefers-reduced-motion: reduce) {
          .profile-loader {
            animation-duration: 4s;
          }
        }
      `}</style>
    </div>
  )
}

export default function ProfilePage() {
  const { session, profile, refreshProfile } = useAuth()

  const [accountRole, setAccountRole] = useState<AccountRole | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [address, setAddress] = useState('')

  const [lastVisit, setLastVisit] = useState<string | null>(null)
  const [visitError, setVisitError] = useState('')
  const [visitLoaded, setVisitLoaded] = useState(false)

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
      setVisitError('')
      setVisitLoaded(false)
      setLastVisit(null)

      try {
        const { data, error: queryError } = await supabase
          .from('profiles')
          .select('full_name, phone, role, date_of_birth, address')
          .eq('id', session.user.id)
          .maybeSingle()

        if (!active) return

        if (queryError) {
          console.error('Profile loading error:', queryError)
          setError(`Could not load your profile: ${queryError.message}`)
          return
        }

        if (!data) {
          setError('Your profile record could not be found.')
          return
        }

        const role = data.role as AccountRole

        setAccountRole(role)
        setFullName(data.full_name ?? '')
        setPhone(data.phone ?? '')
        setDateOfBirth(data.date_of_birth ?? '')
        setAddress(data.address ?? '')

        // Load appointment history for patients only.
        if (role === 'patient') {
          const { data: appointment, error: appointmentError } =
            await supabase
              .from('appointments')
              .select('start_at')
              .eq('patient_id', session.user.id)
              .eq('status', 'completed')
              .order('start_at', { ascending: false })
              .limit(1)
              .maybeSingle()

          if (!active) return

          if (appointmentError) {
            console.error('Appointment history error:', appointmentError)
            setVisitError(
              'We could not load your visit history. Please try again later.',
            )
          } else {
            setLastVisit(appointment?.start_at ?? null)
            setVisitLoaded(true)
          }
        }
      } catch (loadError) {
        console.error('Unexpected profile loading error:', loadError)

        if (active) {
          setError(
            loadError instanceof Error
              ? `Could not load your profile: ${loadError.message}`
              : 'An unexpected error occurred while loading your profile.',
          )
        }
      } finally {
        if (active) {
          setInitialLoading(false)
        }
      }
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
    const cleanedAddress = address.trim()

    // Validate full name.
    if (cleanedName.length < 2) {
      setError('Please enter a name with at least 2 characters.')
      return
    }

    if (cleanedName.length > 100) {
      setError('Your name must be 100 characters or fewer.')
      return
    }

    // Validate phone number.
    if (cleanedPhone.length > 30) {
      setError('Your phone number must be 30 characters or fewer.')
      return
    }

    // Validate address.
    if (cleanedAddress.length > 500) {
      setError('Your address must be 500 characters or fewer.')
      return
    }

    // Validate date of birth.
    if (dateOfBirth) {
      const selectedDate = new Date(`${dateOfBirth}T00:00:00`)
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate > today
      ) {
        setError('Please enter a valid date of birth that is not in the future.')
        return
      }
    }

    if (!session?.user.id) {
      setError('Your session has expired. Please sign in again.')
      return
    }

    if (!accountRole) {
      setError(
        'Your account information could not be verified. Please reload the page.',
      )
      return
    }

    setSaving(true)

    try {
      // Patients can update personal information.
      // Admins retain the existing name and phone functionality.
      const updates =
        accountRole === 'patient'
          ? {
              full_name: cleanedName,
              phone: cleanedPhone || null,
              date_of_birth: dateOfBirth || null,
              address: cleanedAddress || null,
            }
          : {
              full_name: cleanedName,
              phone: cleanedPhone || null,
            }

      const { data: updatedProfile, error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', session.user.id)
        .select('id')
        .maybeSingle()

      if (updateError) {
        console.error('Profile update error:', updateError)
        setError(`Profile update failed: ${updateError.message}`)
        return
      }

      // A missing row can mean the update was blocked by a policy
      // or that the profile record does not exist.
      if (!updatedProfile) {
        setError(
          'No profile record was updated. Please check your profile permissions or contact the administrator.',
        )
        return
      }

      // Refresh the authenticated user's profile information.
      await refreshProfile()

      setFullName(cleanedName)
      setPhone(cleanedPhone)

      if (accountRole === 'patient') {
        setAddress(cleanedAddress)
      }

      setSuccess('Your profile has been updated successfully.')
    } catch (saveError) {
      console.error('Unexpected profile save error:', saveError)

      setError(
        saveError instanceof Error
          ? `Could not save your profile: ${saveError.message}`
          : 'An unexpected error occurred while saving your profile.',
      )
    } finally {
      setSaving(false)
    }
  }

  const isPatient = accountRole === 'patient'

  const formattedLastVisit = lastVisit
    ? new Date(lastVisit).toLocaleString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null

  return (
    <section className="min-h-[70vh] bg-[#F8FAF9] px-4 py-5 sm:px-6 sm:py-7">
      <div className="mx-auto max-w-7xl">
        {/* Page heading */}
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A44829]">
            Account Settings
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#101922] sm:text-3xl">
            My Profile
          </h1>

          <p className="mt-1 text-sm text-[#57606D]">
            View and update your CarePoint account information.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          {/* Profile header */}
          <div className="flex items-center gap-3 border-b border-[#E8ECEA] px-5 py-4 sm:px-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D5E6E4] text-[#101922]">
              <UserRound size={25} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-[#101922]">
                {profile?.full_name || fullName || 'My Account'}
              </h2>

              {/* Only administrators see their account type. */}
              {accountRole === 'admin' && (
                <p className="mt-0.5 text-sm text-[#57606D]">
                  Administrator account
                </p>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-6">
            {/* Error message */}
            {error && (
              <p
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}

            {/* Success message */}
            {success && (
              <p
                role="status"
                className="mb-4 flex items-start gap-2 rounded-xl bg-[#D5E6E4] p-3 text-sm text-[#101922]"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                {success}
              </p>
            )}

            {initialLoading ? (
              <ProfileLoader />
            ) : (
              <>
                <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
                  {/* LEFT COLUMN */}
                  <div className="space-y-5">
                    {/* Patient visit information */}
                    {isPatient && (
                      <div className="space-y-3">
                        <h3 className="text-base font-bold text-[#101922]">
                          Patient Visit Information
                        </h3>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                          {/* Patient status */}
                          <div className="rounded-xl border border-[#DCE5E2] bg-[#F8FAF9] p-3">
                            <div className="flex items-center gap-2 text-sm font-medium text-[#57606D]">
                              <UserRound size={16} />
                              Patient Status
                            </div>

                            <p className="mt-2 text-base font-bold text-[#101922]">
                              {!visitLoaded
                                ? 'Unavailable'
                                : lastVisit
                                  ? 'Returning Patient'
                                  : 'New Patient'}
                            </p>

                            <p className="mt-1 text-xs text-[#57606D]">
                              Based on completed appointments
                            </p>
                          </div>

                          {/* Last doctor visit */}
                          <div className="rounded-xl border border-[#DCE5E2] bg-[#F8FAF9] p-3">
                            <div className="flex items-center gap-2 text-sm font-medium text-[#57606D]">
                              <Clock3 size={16} />
                              Last Doctor Visit
                            </div>

                            <p className="mt-2 text-base font-bold text-[#101922]">
                              {!visitLoaded
                                ? 'Unavailable'
                                : formattedLastVisit || 'No completed visits yet'}
                            </p>

                            <p className="mt-1 text-xs text-[#57606D]">
                              {lastVisit
                                ? 'Most recent completed appointment'
                                : 'Based on your completed appointment history'}
                            </p>
                          </div>
                        </div>

                        {visitError && (
                          <p
                            role="alert"
                            className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
                          >
                            {visitError}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Personal or account information */}
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-[#101922]">
                        {isPatient
                          ? 'Personal Information'
                          : 'Account Information'}
                      </h3>

                      {/* Full name */}
                      <div>
                        <label
                          htmlFor="profile-name"
                          className="block text-sm font-semibold text-[#101922]"
                        >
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
                          className="mt-1.5 w-full rounded-xl border border-[#CABFAA] bg-white px-3.5 py-2.5 text-sm text-[#101922] outline-none transition focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/15"
                        />
                      </div>

                      {/* Phone number */}
                      <div>
                        <label
                          htmlFor="profile-phone"
                          className="block text-sm font-semibold text-[#101922]"
                        >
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
                          className="mt-1.5 w-full rounded-xl border border-[#CABFAA] bg-white px-3.5 py-2.5 text-sm text-[#101922] outline-none transition focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/15"
                        />

                        <p className="mt-1 text-xs text-[#57606D]">
                          Your phone number is optional.
                        </p>
                      </div>

                      {/* Admin-only role information */}
                      {accountRole === 'admin' && (
                        <div>
                          <label
                            htmlFor="profile-role"
                            className="block text-sm font-semibold text-[#101922]"
                          >
                            Account role
                          </label>

                          <input
                            id="profile-role"
                            value="Administrator"
                            readOnly
                            className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-[#DCE5E2] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#57606D]"
                          />

                          <p className="mt-1 text-xs text-[#57606D]">
                            Account roles can only be changed by an authorized
                            administrator.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RIGHT COLUMN */}
                  <div className="space-y-5">
                    {isPatient && (
                      <div className="space-y-4">
                        <h3 className="text-base font-bold text-[#101922]">
                          Additional Information
                        </h3>

                        {/* Date of birth */}
                        <div>
                          <label
                            htmlFor="profile-dob"
                            className="flex items-center gap-2 text-sm font-semibold text-[#101922]"
                          >
                            <CalendarDays size={16} />
                            Date of birth
                          </label>

                          <input
                            id="profile-dob"
                            name="date_of_birth"
                            type="date"
                            autoComplete="bday"
                            max={(() => {
                              const today = new Date()
                              const year = today.getFullYear()
                              const month = String(
                                today.getMonth() + 1,
                              ).padStart(2, '0')
                              const day = String(today.getDate()).padStart(
                                2,
                                '0',
                              )

                              return `${year}-${month}-${day}`
                            })()}
                            value={dateOfBirth}
                            onChange={(event) =>
                              setDateOfBirth(event.target.value)
                            }
                            className="mt-1.5 w-full rounded-xl border border-[#CABFAA] bg-white px-3.5 py-2.5 text-sm text-[#101922] outline-none transition focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/15"
                          />
                        </div>

                        {/* Residential address */}
                        <div>
                          <label
                            htmlFor="profile-address"
                            className="flex items-center gap-2 text-sm font-semibold text-[#101922]"
                          >
                            <MapPin size={16} />
                            Residential address
                          </label>

                          <textarea
                            id="profile-address"
                            name="address"
                            rows={4}
                            maxLength={500}
                            autoComplete="street-address"
                            value={address}
                            onChange={(event) =>
                              setAddress(event.target.value)
                            }
                            placeholder="Enter your residential address"
                            className="mt-1.5 w-full resize-y rounded-xl border border-[#CABFAA] bg-white px-3.5 py-2.5 text-sm text-[#101922] outline-none transition focus:border-[#A44829] focus:ring-2 focus:ring-[#A44829]/15"
                          />

                          <p className="mt-1 text-xs text-[#57606D]">
                            Your address is optional.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form actions */}
                <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#E8ECEA] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <Link
                    to={isPatient ? '/patient/dashboard' : '/admin'}
                    className="rounded-xl border border-[#CABFAA] px-5 py-2.5 text-center text-sm font-semibold text-[#101922] transition hover:bg-[#F8FAF9]"
                  >
                    Back to Dashboard
                  </Link>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A44829] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#87391F] disabled:cursor-not-allowed disabled:opacity-60"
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
