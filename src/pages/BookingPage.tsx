import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, Clock, AlertCircle, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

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

export default function BookingPage() {
  const [searchParams] = useSearchParams()
  const { session, profile, loading: authLoading } = useAuth()

  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [doctorServices, setDoctorServices] = useState<DoctorService[]>([])

  const [doctorId, setDoctorId] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [selectedDate, setSelectedDate] = useState('')

  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([])
  const [availabilityLoading, setAvailabilityLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null)
  const [booking, setBooking] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Load active doctors, active services, and their actual assignments.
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
              .select(
                'id, department_id, name, duration_minutes, is_active',
              )
              .eq('is_active', true)
              .order('name'),

            supabase
              .from('doctor_services')
              .select('doctor_id, service_id'),
          ])

        if (!active) return

        const queryError =
          doctorResult.error ??
          serviceResult.error ??
          relationResult.error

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

        // Only keep assignments whose doctor and service are both active
        // and actually present in the loaded result sets.
        const doctorIds = new Set(loadedDoctors.map((doctor) => doctor.id))
        const serviceIds = new Set(loadedServices.map((service) => service.id))

        const loadedRelations = rawRelations.filter(
          (relation) =>
            doctorIds.has(relation.doctor_id) &&
            serviceIds.has(relation.service_id),
        )

        setDoctors(loadedDoctors)
        setServices(loadedServices)
        setDoctorServices(loadedRelations)

        // Respect URL selections only when they form a valid assignment.
        const requestedDoctor = searchParams.get('doctor') ?? ''
        const requestedService = searchParams.get('service') ?? ''

        const doctorExists = doctorIds.has(requestedDoctor)
        const serviceExists = serviceIds.has(requestedService)

        const requestedPairIsValid = loadedRelations.some(
          (relation) =>
            relation.doctor_id === requestedDoctor &&
            relation.service_id === requestedService,
        )

        let initialDoctor = ''
        let initialService = ''

        if (requestedPairIsValid) {
          initialDoctor = requestedDoctor
          initialService = requestedService
        } else if (doctorExists) {
          // Keep the requested doctor and choose one of their services.
          initialDoctor = requestedDoctor

          const assignedService = loadedRelations.find(
            (relation) => relation.doctor_id === requestedDoctor,
          )

          initialService = assignedService?.service_id ?? ''
        } else if (serviceExists) {
          // Keep the requested service and choose a doctor assigned to it.
          initialService = requestedService

          const assignedDoctor = loadedRelations.find(
            (relation) => relation.service_id === requestedService,
          )

          initialDoctor = assignedDoctor?.doctor_id ?? ''
        } else if (loadedRelations.length > 0) {
          // Choose the first valid doctor-service pair, not an arbitrary
          // combination that might be rejected by the booking function.
          initialDoctor = loadedRelations[0].doctor_id
          initialService = loadedRelations[0].service_id
        }

        setDoctorId(initialDoctor)
        setServiceId(initialService)
        setSelectedSlot(null)
        setAvailableSlots([])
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

  // A doctor is selectable for the current service only when the database
  // contains a doctor_services assignment for that pair.
  const availableDoctors = useMemo(() => {
    if (!serviceId) return doctors

    const linkedDoctorIds = new Set(
      doctorServices
        .filter((relation) => relation.service_id === serviceId)
        .map((relation) => relation.doctor_id),
    )

    return doctors.filter((doctor) => linkedDoctorIds.has(doctor.id))
  }, [serviceId, doctors, doctorServices])

  // A service is selectable for the current doctor only when assigned.
  const availableServices = useMemo(() => {
    if (!doctorId) return services

    const linkedServiceIds = new Set(
      doctorServices
        .filter((relation) => relation.doctor_id === doctorId)
        .map((relation) => relation.service_id),
    )

    return services.filter((service) => linkedServiceIds.has(service.id))
  }, [doctorId, services, doctorServices])

  const selectedDoctor = doctors.find((doctor) => doctor.id === doctorId)
  const selectedService = services.find((service) => service.id === serviceId)

  const today = new Date()
  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  function changeDoctor(value: string) {
    setDoctorId(value)
    setSelectedSlot(null)
    setAvailableSlots([])
    setNotice('')
    setAvailabilityError('')

    // Preserve the selected service if the new doctor offers it.
    const serviceStillValid = doctorServices.some(
      (relation) =>
        relation.doctor_id === value && relation.service_id === serviceId,
    )

    if (!serviceStillValid) {
      const firstAssignment = doctorServices.find(
        (relation) => relation.doctor_id === value,
      )

      setServiceId(firstAssignment?.service_id ?? '')
    }
  }

  function changeService(value: string) {
    setServiceId(value)
    setSelectedSlot(null)
    setAvailableSlots([])
    setNotice('')
    setAvailabilityError('')

    // Preserve the selected doctor if they offer the new service.
    const doctorStillValid = doctorServices.some(
      (relation) =>
        relation.doctor_id === doctorId && relation.service_id === value,
    )

    if (!doctorStillValid) {
      const firstAssignment = doctorServices.find(
        (relation) => relation.service_id === value,
      )

      setDoctorId(firstAssignment?.doctor_id ?? '')
    }
  }

  // Query the database for real availability whenever the selection changes.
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
        (relation) =>
          relation.doctor_id === doctorId &&
          relation.service_id === serviceId,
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
        setAvailabilityError('An unexpected error occurred while checking availability.')
      } finally {
        if (active) setAvailabilityLoading(false)
      }
    }

    void loadAvailability()

    return () => {
      active = false
    }
  }, [session, doctorId, serviceId, selectedDate, doctorServices, reloadKey])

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

  async function confirmAppointment() {
    if (!session || profile?.role !== 'patient') {
      setNotice('Please log in with a patient account before booking.')
      return
    }

    if (!doctorId || !serviceId || !selectedDate || !selectedSlot) {
      setNotice('Choose a doctor, service, date, and available time first.')
      return
    }

    const validAssignment = doctorServices.some(
      (relation) =>
        relation.doctor_id === doctorId &&
        relation.service_id === serviceId,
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

      setNotice(`Appointment confirmed. Reference: ${data}`)
      setSelectedSlot(null)
      await refreshAvailability()
    } catch (err) {
      console.error('Unexpected booking error:', err)
      setNotice('An unexpected error occurred. Please check your appointments before retrying.')
    } finally {
      setBooking(false)
    }
  }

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

  return (
    <section className="min-h-[70vh] bg-[#D5E6E4]/30">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#A44829]">
            CarePoint Clinic
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#101922] sm:text-3xl">
            Book an appointment
          </h1>

          <p className="mt-1 text-sm text-[#57606D]">
            Choose a doctor, appointment service, date, and an available time.
          </p>
        </div>

        <div className="grid items-start gap-5 rounded-2xl border border-[#CABFAA] bg-white p-4 shadow-sm sm:p-5 lg:grid-cols-2 lg:gap-6">
          {/* LEFT COLUMN: Appointment details */}
          <div className="space-y-4">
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
                className="w-full rounded-xl border border-[#CABFAA] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A44829]"
              >
                <option value="">Select a doctor</option>
                {availableDoctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.full_name} — {doctor.specialty}
                  </option>
                ))}
              </select>

              {serviceId && availableDoctors.length === 0 && (
                <p className="mt-1.5 text-xs text-amber-800">
                  No active doctors are assigned to this service. Check doctor-service assignments in the admin panel.
                </p>
              )}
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
                className="w-full rounded-xl border border-[#CABFAA] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A44829]"
              >
                <option value="">Select a service</option>
                {availableServices.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.duration_minutes} min)
                  </option>
                ))}
              </select>

              {doctorId && availableServices.length === 0 && (
                <p className="mt-1.5 text-xs text-amber-800">
                  This doctor has no active service assignments.
                </p>
              )}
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
                className="w-full rounded-xl border border-[#CABFAA] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A44829]"
              />
            </div>

            {selectedDoctor && selectedService && (
              <div className="rounded-xl bg-[#D5E6E4]/40 p-3.5 text-sm leading-6 text-[#101922]">
                <p>
                  <strong>Doctor:</strong> {selectedDoctor.full_name}
                </p>
                <p>
                  <strong>Service:</strong> {selectedService.name}
                </p>
                <p>
                  <strong>Duration:</strong> {selectedService.duration_minutes} minutes
                </p>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Availability and confirmation */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock size={18} className="text-[#A44829]" />
                  <h2 className="font-semibold text-[#101922]">
                    Available times
                  </h2>
                </div>

                {session && doctorId && serviceId && selectedDate && (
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
                <p className="mt-3 text-sm text-[#57606D]">
                  <Link to="/login" className="font-semibold text-[#A44829]">
                    Log in
                  </Link>{' '}
                  to check appointment availability.
                </p>
              ) : !doctorId || !serviceId || !selectedDate ? (
                <p className="mt-3 rounded-xl bg-[#D5E6E4]/40 p-3 text-sm text-[#57606D]">
                  Select a doctor, service, and date to see available times.
                </p>
              ) : availabilityLoading ? (
                <p className="mt-3 text-sm text-[#57606D]" role="status">
                  Checking available times...
                </p>
              ) : availabilityError ? (
                <p
                  className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800"
                  role="alert"
                >
                  {availabilityError}
                </p>
              ) : availableSlots.length === 0 ? (
                <p className="mt-3 rounded-xl bg-[#D5E6E4]/40 p-3 text-sm text-[#57606D]">
                  No available slots were found for this date. Try another date
                  or refresh availability.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.start_at}
                      type="button"
                      aria-pressed={selectedSlot?.start_at === slot.start_at}
                      onClick={() => {
                        setSelectedSlot(slot)
                        setNotice('')
                      }}
                      className={`rounded-xl border px-2 py-2.5 text-sm font-semibold transition ${
                        selectedSlot?.start_at === slot.start_at
                          ? 'border-[#A44829] bg-[#A44829] text-white'
                          : 'border-[#CABFAA] bg-white text-[#101922] hover:border-[#A44829]'
                      }`}
                    >
                      {new Date(slot.start_at).toLocaleTimeString('en-US', {
                        timeZone: 'Asia/Shanghai',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                Availability is checked against the clinic database. The server
                validates the slot again when you confirm because another patient
                may book it first.
              </p>
            </div>

            {notice && (
              <p
                className="rounded-xl bg-[#D5E6E4]/40 p-3 text-sm leading-6 text-[#101922]"
                role="status"
              >
                {notice}
              </p>
            )}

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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A44829] px-5 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarDays size={18} />
              {booking ? 'Booking...' : 'Confirm appointment'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
