
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import BookingProgress from '../components/BookingProgress'

type Doctor = {
  id: string
  full_name: string
  specialty: string
}

type Service = {
  id: string
  department_id: string
  name: string
  duration_minutes: number
  is_active: boolean
}

type DoctorService = {
  doctor_id: string
  service_id: string
}

type AvailableSlot = {
  start_at: string
  end_at: string
}

type Confirmation = {
  reference: string
  doctor: string
  service: string
  date: string
  time: string
}

const timeLabel = (value: string) =>
  new Date(value).toLocaleTimeString('en-US', {
    timeZone: 'Asia/Shanghai',
    hour: 'numeric',
    minute: '2-digit',
  })

const dateLabel = (value: string) =>
  new Date(`${value}T00:00:00+08:00`).toLocaleDateString('en-US', {
    timeZone: 'Asia/Shanghai',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

const fieldClass =
  'w-full rounded-xl border border-[#CABFAA] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A44829]'

const primaryButton =
  'flex items-center justify-center gap-2 rounded-xl bg-[#A44829] px-5 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'

const secondaryButton =
  'rounded-xl border border-[#CABFAA] px-5 py-3 text-sm font-semibold text-[#57606D] transition hover:bg-[#D5E6E4]/40'

export default function BookingPage() {
  const [searchParams] = useSearchParams()
  const { session, profile, loading: authLoading } = useAuth()

  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [doctorServices, setDoctorServices] = useState<DoctorService[]>([])

  const [doctorId, setDoctorId] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null)

  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([])
  const [availabilityLoading, setAvailabilityLoading] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')

  const [step, setStep] = useState(1)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [booking, setBooking] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // --------------------------------------------------
  // Load active doctors, services, and assignments
  // --------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadOptions() {
      setLoading(true)
      setError('')

      try {
        const [doctorResult, serviceResult, relationResult] =
          await Promise.all([
            supabase
              .from('doctors')
              .select('id, full_name, specialty')
              .eq('is_active', true)
              .order('full_name'),

            supabase
              .from('services')
              .select('id, department_id, name, duration_minutes, is_active')
              .eq('is_active', true)
              .order('name'),

            supabase
              .from('doctor_services')
              .select('doctor_id, service_id'),
          ])

        if (!active) return

        const queryError =
          doctorResult.error ?? serviceResult.error ?? relationResult.error

        if (queryError) {
          console.error('Booking options query failed:', queryError)

          setError(
            'Could not load booking options. Check the Supabase permissions and try again.',
          )
          return
        }

        const loadedDoctors = (doctorResult.data ?? []) as Doctor[]
        const loadedServices = (serviceResult.data ?? []) as Service[]
        const rawRelations = (relationResult.data ?? []) as DoctorService[]

        const doctorIds = new Set(loadedDoctors.map((doctor) => doctor.id))
        const serviceIds = new Set(loadedServices.map((service) => service.id))

        // Keep only assignments belonging to active doctors
        // and active services.
        const relations = rawRelations.filter(
          (item) =>
            doctorIds.has(item.doctor_id) &&
            serviceIds.has(item.service_id),
        )

        setDoctors(loadedDoctors)
        setServices(loadedServices)
        setDoctorServices(relations)

        // Respect valid URL parameters without automatically
        // selecting an arbitrary doctor or service.
        const requestedDoctor = searchParams.get('doctor') ?? ''
        const requestedService = searchParams.get('service') ?? ''

        const validPair = relations.some(
          (item) =>
            item.doctor_id === requestedDoctor &&
            item.service_id === requestedService,
        )

        let initialDoctor = ''
        let initialService = ''

        if (validPair) {
          initialDoctor = requestedDoctor
          initialService = requestedService
        } else if (serviceIds.has(requestedService)) {
          // A service parameter takes priority when it is valid.
          initialService = requestedService

          // Only retain the requested doctor if assigned to this service.
          const matchingAssignment = relations.some(
            (item) =>
              item.doctor_id === requestedDoctor &&
              item.service_id === requestedService,
          )

          if (matchingAssignment) {
            initialDoctor = requestedDoctor
          }
        } else if (doctorIds.has(requestedDoctor)) {
          // A doctor parameter can initialize the service
          // when that doctor has an active service assignment.
          const assignment = relations.find(
            (item) => item.doctor_id === requestedDoctor,
          )

          if (assignment) {
            initialDoctor = requestedDoctor
            initialService = assignment.service_id
          }
        }

        setDoctorId(initialDoctor)
        setServiceId(initialService)
        setSelectedSlot(null)
        setAvailableSlots([])
        setSelectedDate('')
      } catch (err) {
        if (!active) return

        console.error('Unexpected booking options error:', err)
        setError('An unexpected error occurred while loading booking options.')
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadOptions()

    return () => {
      active = false
    }
  }, [searchParams, reloadKey])

  // --------------------------------------------------
  // Service and doctor filtering
  // --------------------------------------------------

  // Step 1 must always display every active service.
  const availableServices = services

  // Step 2 displays only doctors assigned to the selected service.
  const availableDoctors = useMemo(() => {
    if (!serviceId) return []

    const assignedDoctorIds = new Set(
      doctorServices
        .filter((item) => item.service_id === serviceId)
        .map((item) => item.doctor_id),
    )

    return doctors.filter((doctor) => assignedDoctorIds.has(doctor.id))
  }, [serviceId, doctors, doctorServices])

  const selectedDoctor = doctors.find((item) => item.id === doctorId)
  const selectedService = services.find((item) => item.id === serviceId)

  // --------------------------------------------------
  // Date restrictions
  // --------------------------------------------------

  const today = new Date()

  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  // --------------------------------------------------
  // Selection handlers
  // --------------------------------------------------

  function clearAvailability() {
    setSelectedSlot(null)
    setAvailableSlots([])
    setAvailabilityError('')
    setNotice('')
  }

  function changeService(value: string) {
    setServiceId(value)
    clearAvailability()

    // Keep the current doctor only if they are assigned
    // to the newly selected service.
    const doctorStillAssigned = doctorServices.some(
      (item) =>
        item.doctor_id === doctorId &&
        item.service_id === value,
    )

    if (!doctorStillAssigned) {
      setDoctorId('')
    }
  }

  function changeDoctor(value: string) {
    setDoctorId(value)
    clearAvailability()
  }

  // --------------------------------------------------
  // Load available appointment slots
  // --------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadAvailability() {
      setAvailableSlots([])
      setSelectedSlot(null)
      setAvailabilityError('')

      if (!session || !doctorId || !serviceId || !selectedDate) {
        setAvailabilityLoading(false)
        return
      }

      const validAssignment = doctorServices.some(
        (item) =>
          item.doctor_id === doctorId &&
          item.service_id === serviceId,
      )

      if (!validAssignment) {
        setAvailabilityLoading(false)
        setAvailabilityError(
          'This doctor is not assigned to the selected service. Choose a valid combination.',
        )
        return
      }

      setAvailabilityLoading(true)

      try {
        const { data, error: rpcError } = await supabase.rpc(
          'get_available_slots',
          {
            p_doctor_id: doctorId,
            p_service_id: serviceId,
            p_date: selectedDate,
          },
        )

        if (!active) return

        if (rpcError) {
          console.error('Availability query failed:', rpcError)

          setAvailabilityError(
            'We could not retrieve available times. Please try again.',
          )
          return
        }

        setAvailableSlots((data ?? []) as AvailableSlot[])
      } catch (err) {
        if (!active) return

        console.error('Unexpected availability error:', err)

        setAvailabilityError(
          'An unexpected error occurred while checking availability.',
        )
      } finally {
        if (active) setAvailabilityLoading(false)
      }
    }

    void loadAvailability()

    return () => {
      active = false
    }
  }, [
    session,
    doctorId,
    serviceId,
    selectedDate,
    doctorServices,
    reloadKey,
  ])

  // --------------------------------------------------
  // Refresh availability
  // --------------------------------------------------

  const refreshAvailability = useCallback(async () => {
    if (!session || !doctorId || !serviceId || !selectedDate) return

    setAvailabilityLoading(true)
    setAvailabilityError('')
    setSelectedSlot(null)

    try {
      const { data, error: rpcError } = await supabase.rpc(
        'get_available_slots',
        {
          p_doctor_id: doctorId,
          p_service_id: serviceId,
          p_date: selectedDate,
        },
      )

      if (rpcError) {
        console.error('Refresh availability failed:', rpcError)
        setAvailabilityError('Could not refresh available times.')
        return
      }

      setAvailableSlots((data ?? []) as AvailableSlot[])
    } catch (err) {
      console.error('Refresh availability failed:', err)
      setAvailabilityError('Could not refresh available times.')
    } finally {
      setAvailabilityLoading(false)
    }
  }, [session, doctorId, serviceId, selectedDate])

  // --------------------------------------------------
  // Step navigation
  // --------------------------------------------------

  function goNext() {
    setNotice('')

    if (step === 1 && !serviceId) {
      setNotice('Please select an appointment service.')
      return
    }

    if (step === 2 && !doctorId) {
      setNotice('Please select a doctor.')
      return
    }

    if (step === 2) {
      const validAssignment = doctorServices.some(
        (item) =>
          item.doctor_id === doctorId &&
          item.service_id === serviceId,
      )

      if (!validAssignment) {
        setNotice(
          'Please select a doctor assigned to your chosen service.',
        )
        return
      }
    }

    if (step === 3 && !selectedDate) {
      setNotice('Please select an appointment date.')
      return
    }

    if (step === 4) {
      if (!selectedSlot) {
        setNotice('Please select an available appointment time.')
        return
      }

      if (availabilityLoading || availabilityError) return
    }

    setStep((current) => Math.min(current + 1, 5))
  }

  // --------------------------------------------------
  // Confirm appointment
  // --------------------------------------------------

  async function confirmAppointment() {
    if (!session || profile?.role !== 'patient') {
      setNotice('Please log in with a patient account before booking.')
      return
    }

    if (!doctorId || !serviceId || !selectedDate || !selectedSlot) {
      setNotice('Your appointment details are incomplete. Please review them.')
      return
    }

    const validAssignment = doctorServices.some(
      (item) =>
        item.doctor_id === doctorId &&
        item.service_id === serviceId,
    )

    if (!validAssignment) {
      setNotice('The selected doctor is not assigned to this service.')
      return
    }

    setBooking(true)
    setNotice('')
    setAvailabilityError('')

    try {
      const { data, error: bookingError } = await supabase.rpc(
        'book_appointment',
        {
          p_doctor_id: doctorId,
          p_service_id: serviceId,
          p_start_at: selectedSlot.start_at,
        },
      )

      if (bookingError) {
        console.error('Booking request failed:', bookingError)

        setNotice(
          'Booking failed. The slot may have been taken or the request was rejected. Please refresh availability and try again.',
        )

        setSelectedSlot(null)
        await refreshAvailability()
        return
      }

      setConfirmation({
        reference: String(data),
        doctor: selectedDoctor?.full_name ?? '',
        service: selectedService?.name ?? '',
        date: selectedDate,
        time: timeLabel(selectedSlot.start_at),
      })

      setStep(6)
      await refreshAvailability()
    } catch (err) {
      console.error('Unexpected booking error:', err)

      setNotice(
        'An unexpected error occurred. Please check your appointments before retrying.',
      )
    } finally {
      setBooking(false)
    }
  }

  // --------------------------------------------------
  // Loading and error states
  // --------------------------------------------------

  if (loading || authLoading) {
    return (
      <section
        className="mx-auto max-w-5xl px-6 py-20 text-center text-[#57606D]"
        role="status"
      >
        Loading booking options...
      </section>
    )
  }

  if (error) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-20">
        <h1 className="text-2xl font-bold text-[#101922]">
          Booking unavailable
        </h1>

        <p className="mt-3 text-[#57606D]">{error}</p>

        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-5 rounded-xl bg-[#A44829] px-4 py-2 font-semibold text-white"
        >
          Try again
        </button>
      </section>
    )
  }

  // --------------------------------------------------
  // Main booking interface
  // --------------------------------------------------

  return (
    <section className="min-h-[70vh] bg-[#D5E6E4]/30">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#A44829]">
            CarePoint Clinic
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#101922] sm:text-3xl">
            Book an appointment
          </h1>

          <p className="mt-1 text-sm text-[#57606D]">
            Complete the steps below to schedule your clinic appointment.
          </p>
        </header>

        <div className="rounded-2xl border border-[#CABFAA] bg-white p-4 shadow-sm sm:p-6">
          <BookingProgress currentStep={step} />

          {/* STEP 1: SELECT SERVICE */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#101922]">
                  Select a service
                </h2>

                <p className="mt-1 text-sm text-[#57606D]">
                  Choose the appointment service you need.
                </p>
              </div>

              <div>
                <label
                  htmlFor="service"
                  className="mb-1.5 block text-sm font-semibold text-[#101922]"
                >
                  Appointment service
                </label>

                <select
                  id="service"
                  value={serviceId}
                  onChange={(event) => changeService(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">Select a service</option>

                  {availableServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} ({service.duration_minutes} min)
                    </option>
                  ))}
                </select>

                {availableServices.length === 0 && (
                  <p className="mt-2 text-xs text-amber-800">
                    No active services are currently available.
                  </p>
                )}
              </div>

              {selectedService && (
                <div className="rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#101922]">
                  <p>
                    <strong>Service:</strong> {selectedService.name}
                  </p>

                  <p>
                    <strong>Duration:</strong>{' '}
                    {selectedService.duration_minutes} minutes
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: SELECT DOCTOR */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#101922]">
                  Choose your doctor
                </h2>

                <p className="mt-1 text-sm text-[#57606D]">
                  Select a doctor assigned to your chosen service.
                </p>
              </div>

              <div>
                <label
                  htmlFor="doctor"
                  className="mb-1.5 block text-sm font-semibold text-[#101922]"
                >
                  Doctor
                </label>

                <select
                  id="doctor"
                  value={doctorId}
                  onChange={(event) => changeDoctor(event.target.value)}
                  className={fieldClass}
                  disabled={!serviceId}
                >
                  <option value="">Select a doctor</option>

                  {availableDoctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.full_name} — {doctor.specialty}
                    </option>
                  ))}
                </select>

                {!serviceId ? (
                  <p className="mt-2 text-xs text-amber-800">
                    Please select an appointment service first.
                  </p>
                ) : availableDoctors.length === 0 ? (
                  <p className="mt-2 text-xs text-amber-800">
                    No active doctors are assigned to this service.
                  </p>
                ) : null}
              </div>

              {selectedDoctor && (
                <div className="rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#101922]">
                  <p>
                    <strong>Doctor:</strong> {selectedDoctor.full_name}
                  </p>

                  <p>
                    <strong>Specialty:</strong> {selectedDoctor.specialty}
                  </p>

                  <p>
                    <strong>Service:</strong> {selectedService?.name}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: SELECT DATE */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#101922]">
                  Select appointment date
                </h2>

                <p className="mt-1 text-sm text-[#57606D]">
                  Choose a date to check the doctor's availability.
                </p>
              </div>

              <div>
                <label
                  htmlFor="appointment-date"
                  className="mb-1.5 block text-sm font-semibold text-[#101922]"
                >
                  Appointment date
                </label>

                <input
                  id="appointment-date"
                  type="date"
                  min={minDate}
                  value={selectedDate}
                  onChange={(event) => {
                    setSelectedDate(event.target.value)
                    setSelectedSlot(null)
                    setAvailableSlots([])
                    setNotice('')
                    setAvailabilityError('')
                  }}
                  className={fieldClass}
                />
              </div>

              {selectedDate && (
                <div className="rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#101922]">
                  <p>
                    <strong>Selected date:</strong> {dateLabel(selectedDate)}
                  </p>

                  <p>
                    <strong>Doctor:</strong> {selectedDoctor?.full_name}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: SELECT TIME */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#101922]">
                    Select an available time
                  </h2>

                  <p className="mt-1 text-sm text-[#57606D]">
                    {selectedDate ? dateLabel(selectedDate) : ''}
                  </p>
                </div>

                {session && selectedDate && (
                  <button
                    type="button"
                    onClick={refreshAvailability}
                    disabled={availabilityLoading}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#A44829] disabled:opacity-50"
                  >
                    <RefreshCw size={15} />
                    Refresh
                  </button>
                )}
              </div>

              {!session ? (
                <p className="rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#57606D]">
                  <Link to="/login" className="font-semibold text-[#A44829]">
                    Log in
                  </Link>{' '}
                  to check appointment availability.
                </p>
              ) : availabilityLoading ? (
                <p className="text-sm text-[#57606D]" role="status">
                  Checking available times...
                </p>
              ) : availabilityError ? (
                <p
                  className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
                  role="alert"
                >
                  {availabilityError}
                </p>
              ) : availableSlots.length === 0 ? (
                <p className="rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#57606D]">
                  No available slots were found for this date. Try another date
                  or refresh availability.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.start_at}
                      type="button"
                      aria-pressed={selectedSlot?.start_at === slot.start_at}
                      onClick={() => {
                        setSelectedSlot(slot)
                        setNotice('')
                      }}
                      className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                        selectedSlot?.start_at === slot.start_at
                          ? 'border-[#A44829] bg-[#A44829] text-white'
                          : 'border-[#CABFAA] bg-white text-[#101922] hover:border-[#A44829]'
                      }`}
                    >
                      {timeLabel(slot.start_at)}
                    </button>
                  ))}
                </div>
              )}

              {selectedSlot && (
                <div className="rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#101922]">
                  <strong>Selected time:</strong>{' '}
                  {timeLabel(selectedSlot.start_at)}
                </div>
              )}

              <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                <p>
                  Availability is checked against the clinic database. The
                  server validates the slot again when you confirm because
                  another patient may book it first.
                </p>
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#101922]">
                  Review your appointment
                </h2>

                <p className="mt-1 text-sm text-[#57606D]">
                  Check these details before confirming your booking.
                </p>
              </div>

              <div className="space-y-3 rounded-xl bg-[#D5E6E4]/40 p-4 text-sm text-[#101922]">
                <p>
                  <strong>Service:</strong> {selectedService?.name}
                </p>

                <p>
                  <strong>Doctor:</strong> {selectedDoctor?.full_name}
                </p>

                <p>
                  <strong>Specialty:</strong> {selectedDoctor?.specialty}
                </p>

                <p>
                  <strong>Date:</strong>{' '}
                  {selectedDate ? dateLabel(selectedDate) : ''}
                </p>

                <p>
                  <strong>Time:</strong>{' '}
                  {selectedSlot ? timeLabel(selectedSlot.start_at) : ''}
                </p>

                <p>
                  <strong>Duration:</strong>{' '}
                  {selectedService?.duration_minutes} minutes
                </p>
              </div>

              {!session && (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  Please{' '}
                  <Link to="/login" className="font-semibold underline">
                    log in
                  </Link>{' '}
                  before confirming your appointment.
                </p>
              )}

              {session && profile?.role !== 'patient' && (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  Only patient accounts can book appointments.
                </p>
              )}
            </div>
          )}

          {/* STEP 6: CONFIRMATION */}
          {step === 6 && confirmation && (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-16 w-16 text-green-600" />

              <h2 className="mt-4 text-2xl font-bold text-[#101922]">
                Appointment confirmed!
              </h2>

              <p className="mt-2 text-sm text-[#57606D]">
                Your appointment has been successfully booked.
              </p>

              <div className="mx-auto mt-6 max-w-md rounded-xl bg-[#D5E6E4]/40 p-5 text-left text-sm text-[#101922]">
                <p>
                  <strong>Reference:</strong> {confirmation.reference}
                </p>

                <p className="mt-2">
                  <strong>Service:</strong> {confirmation.service}
                </p>

                <p className="mt-2">
                  <strong>Doctor:</strong> {confirmation.doctor}
                </p>

                <p className="mt-2">
                  <strong>Date:</strong> {dateLabel(confirmation.date)}
                </p>

                <p className="mt-2">
                  <strong>Time:</strong> {confirmation.time}
                </p>
              </div>

              <Link
                to="/patient/dashboard"
                className={`${primaryButton} mx-auto mt-6 max-w-md`}
              >
                View my appointments
              </Link>
            </div>
          )}

          {/* VALIDATION MESSAGE */}
          {notice && step !== 6 && (
            <p
              className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800"
              role="alert"
            >
              {notice}
            </p>
          )}

          {/* NAVIGATION */}
          {step !== 6 && (
            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-[#CABFAA]/60 pt-5 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  setNotice('')
                  setStep((current) => Math.max(current - 1, 1))
                }}
                disabled={step === 1 || booking}
                className={secondaryButton}
              >
                Back
              </button>

              {step < 5 ? (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={
                    step === 4 &&
                    (availabilityLoading ||
                      !!availabilityError ||
                      !selectedSlot)
                  }
                  className={primaryButton}
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  onClick={confirmAppointment}
                  disabled={
                    booking ||
                    availabilityLoading ||
                    !selectedSlot ||
                    !session ||
                    profile?.role !== 'patient'
                  }
                  className={primaryButton}
                >
                  <CalendarDays size={18} />
                  {booking ? 'Booking...' : 'Confirm appointment'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
