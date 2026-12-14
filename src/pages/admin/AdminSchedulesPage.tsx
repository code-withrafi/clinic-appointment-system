import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CalendarClock, Plus, RefreshCw, Trash2, Pencil, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type Doctor = {
  id: string
  full_name: string
  specialty: string
  is_active: boolean
}

type Schedule = {
  id: string
  doctor_id: string
  day_of_week: number
  start_time: string
  end_time: string
  slot_interval_minutes: number
  is_active: boolean
}

type BlockedTime = {
  id: string
  doctor_id: string | null
  start_at: string
  end_at: string
  reason: string | null
}

const CLINIC_TIME_ZONE = 'Asia/Shanghai'
const CLINIC_UTC_OFFSET = '+08:00'

const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

const emptySchedule = {
  doctor_id: '',
  day_of_week: '1',
  start_time: '09:00',
  end_time: '17:00',
  slot_interval_minutes: '30',
  is_active: true,
}

const emptyBlock = {
  doctor_id: '',
  start_date: '',
  start_time: '12:00',
  end_date: '',
  end_time: '13:00',
  reason: '',
}

function doctorLabel(doctorId: string, doctors: Doctor[]) {
  const doctor = doctors.find((item) => item.id === doctorId)

  return doctor
    ? `${doctor.full_name} — ${doctor.specialty}`
    : 'Unknown doctor'
}

/**
 * Converts a date and time entered in the clinic's local timezone
 * into an explicit ISO timestamp with the Shanghai UTC+08:00 offset.
 *
 * Example:
 * Input: 2026-12-21 and 10:00
 * Output: 2026-12-21T10:00:00+08:00
 *
 * PostgreSQL TIMESTAMPTZ will store this as:
 * 2026-12-21 02:00:00+00
 *
 * Do not use the computer's local timezone for this conversion.
 */
function toShanghaiIso(date: string, time: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Invalid date. Please select a valid date.')
  }

  if (!/^\d{2}:\d{2}$/.test(time)) {
    throw new Error('Invalid time. Please select a valid time.')
  }

  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)

  const validationDate = new Date(Date.UTC(year, month - 1, day, hour, minute))

  const isValid =
    validationDate.getUTCFullYear() === year &&
    validationDate.getUTCMonth() === month - 1 &&
    validationDate.getUTCDate() === day &&
    validationDate.getUTCHours() === hour &&
    validationDate.getUTCMinutes() === minute

  if (!isValid || hour > 23 || minute > 59) {
    throw new Error('Invalid date or time. Please check your entries.')
  }

  return `${date}T${time}:00${CLINIC_UTC_OFFSET}`
}

/**
 * Converts a database timestamp into date and time values
 * for the clinic's Asia/Shanghai timezone.
 */
function fromShanghaiIso(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    throw new Error('Unable to read the saved blocked-period timestamp.')
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CLINIC_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? ''

  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${part('hour')}:${part('minute')}`,
  }
}

/**
 * Displays database timestamps in the clinic's timezone.
 */
function displayShanghai(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Invalid date'
  }

  return new Intl.DateTimeFormat('en-GB', {
    timeZone: CLINIC_TIME_ZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function AdminSchedulesPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [blockedTimes, setBlockedTimes] = useState<BlockedTime[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [scheduleFormOpen, setScheduleFormOpen] = useState(false)
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null)
  const [scheduleForm, setScheduleForm] = useState(emptySchedule)

  const [blockFormOpen, setBlockFormOpen] = useState(false)
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)
  const [blockForm, setBlockForm] = useState(emptyBlock)

  const loadData = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    const [doctorResult, scheduleResult, blockResult] = await Promise.all([
      supabase
        .from('doctors')
        .select('id, full_name, specialty, is_active')
        .order('full_name'),

      supabase
        .from('doctor_schedules')
        .select(
          'id, doctor_id, day_of_week, start_time, end_time, slot_interval_minutes, is_active'
        )
        .order('day_of_week')
        .order('start_time'),

      supabase
        .from('blocked_times')
        .select('id, doctor_id, start_at, end_at, reason')
        .order('start_at', { ascending: false })
        .limit(500),
    ])

    const failure =
      doctorResult.error || scheduleResult.error || blockResult.error

    if (failure) {
      setError(
        failure.message ||
          'Unable to load schedules. Check administrator authorization, table grants, and RLS policies.'
      )
    } else {
      setDoctors((doctorResult.data ?? []) as Doctor[])
      setSchedules((scheduleResult.data ?? []) as Schedule[])
      setBlockedTimes((blockResult.data ?? []) as BlockedTime[])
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

  function startNewSchedule() {
    setEditingScheduleId(null)
    setScheduleForm(emptySchedule)
    setScheduleFormOpen(true)
    setError('')
    setMessage('')
  }

  function editSchedule(schedule: Schedule) {
    setEditingScheduleId(schedule.id)

    setScheduleForm({
      doctor_id: schedule.doctor_id,
      day_of_week: String(schedule.day_of_week),
      start_time: schedule.start_time.slice(0, 5),
      end_time: schedule.end_time.slice(0, 5),
      slot_interval_minutes: String(schedule.slot_interval_minutes),
      is_active: schedule.is_active,
    })

    setScheduleFormOpen(true)
    setError('')
    setMessage('')
  }

  async function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setMessage('')

    const interval = Number(scheduleForm.slot_interval_minutes)

    if (!scheduleForm.doctor_id) {
      setError('Select a doctor.')
      return
    }

    if (scheduleForm.start_time >= scheduleForm.end_time) {
      setError('The closing time must be later than the opening time.')
      return
    }

    if (!Number.isInteger(interval) || interval < 5 || interval > 240) {
      setError('Slot interval must be a whole number between 5 and 240 minutes.')
      return
    }

    setSaving(true)

    const values = {
      doctor_id: scheduleForm.doctor_id,
      day_of_week: Number(scheduleForm.day_of_week),
      start_time: scheduleForm.start_time,
      end_time: scheduleForm.end_time,
      slot_interval_minutes: interval,
      is_active: scheduleForm.is_active,
    }

    const result = editingScheduleId
      ? await supabase
          .from('doctor_schedules')
          .update(values)
          .eq('id', editingScheduleId)
      : await supabase.from('doctor_schedules').insert(values)

    setSaving(false)

    if (result.error) {
      setError(result.error.message)
      return
    }

    setMessage(
      editingScheduleId ? 'Schedule updated.' : 'Schedule created.'
    )

    setScheduleFormOpen(false)
    setEditingScheduleId(null)

    await loadData(true)
  }

  async function deleteSchedule(schedule: Schedule) {
    const confirmed = window.confirm(
      `Delete the ${weekdays[schedule.day_of_week]} schedule for ${doctorLabel(
        schedule.doctor_id,
        doctors
      )}?`
    )

    if (!confirmed) return

    const { error: deleteError } = await supabase
      .from('doctor_schedules')
      .delete()
      .eq('id', schedule.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    setMessage('Schedule deleted.')

    await loadData(true)
  }

  function startNewBlock() {
    setEditingBlockId(null)

    setBlockForm({
      ...emptyBlock,
      start_date: '',
      end_date: '',
    })

    setBlockFormOpen(true)
    setError('')
    setMessage('')
  }

  function editBlock(block: BlockedTime) {
    try {
      const start = fromShanghaiIso(block.start_at)
      const end = fromShanghaiIso(block.end_at)

      setEditingBlockId(block.id)

      setBlockForm({
        doctor_id: block.doctor_id ?? '',
        start_date: start.date,
        start_time: start.time,
        end_date: end.date,
        end_time: end.time,
        reason: block.reason ?? '',
      })

      setBlockFormOpen(true)
      setError('')
      setMessage('')
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to load this blocked period for editing.'
      )
    }
  }

  async function saveBlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setMessage('')

    if (
      !blockForm.start_date ||
      !blockForm.end_date ||
      !blockForm.start_time ||
      !blockForm.end_time
    ) {
      setError('Enter both the start and end date/time.')
      return
    }

    let startAt: string
    let endAt: string

    try {
      // Both values are explicitly interpreted as Asia/Shanghai time.
      startAt = toShanghaiIso(
        blockForm.start_date,
        blockForm.start_time
      )

      endAt = toShanghaiIso(
        blockForm.end_date,
        blockForm.end_time
      )
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Invalid blocked-period date or time.'
      )
      return
    }

    // Compare the actual instants represented by the explicit offsets.
    if (Date.parse(startAt) >= Date.parse(endAt)) {
      setError('The end date/time must be later than the start date/time.')
      return
    }

    setSaving(true)

    const values = {
      doctor_id: blockForm.doctor_id || null,
      start_at: startAt,
      end_at: endAt,
      reason: blockForm.reason.trim() || null,
    }

    const result = editingBlockId
      ? await supabase
          .from('blocked_times')
          .update(values)
          .eq('id', editingBlockId)
      : await supabase.from('blocked_times').insert(values)

    setSaving(false)

    if (result.error) {
      setError(result.error.message)
      return
    }

    setMessage(
      editingBlockId
        ? 'Blocked period updated.'
        : 'Blocked period created.'
    )

    setBlockFormOpen(false)
    setEditingBlockId(null)
    setBlockForm(emptyBlock)

    await loadData(true)
  }

  async function deleteBlock(block: BlockedTime) {
    if (!window.confirm('Delete this blocked period?')) return

    const { error: deleteError } = await supabase
      .from('blocked_times')
      .delete()
      .eq('id', block.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    setMessage('Blocked period deleted.')

    await loadData(true)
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
              Schedules & blocked times
            </h1>

            <p className="mt-2 text-[#57606D]">
              Configure weekly clinic hours and unavailable periods.
            </p>

            <p className="mt-1 text-xs text-[#57606D]">
              All dates and times are interpreted in Asia/Shanghai (UTC+08:00).
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CABFAA] bg-white px-4 py-3 text-sm font-semibold disabled:opacity-50"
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

        {/* WEEKLY SCHEDULES */}
        <section className="mt-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#101922]">
                Weekly schedules
              </h2>

              <p className="mt-1 text-sm text-[#57606D]">
                Weekdays use Sunday = 0 through Saturday = 6.
              </p>
            </div>

            <button
              type="button"
              onClick={startNewSchedule}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A44829] px-4 py-3 text-sm font-semibold text-white"
            >
              <Plus size={17} />
              Add schedule
            </button>
          </div>

          {scheduleFormOpen && (
            <form
              onSubmit={saveSchedule}
              className="mt-5 rounded-2xl border border-[#DCE5E2] bg-white p-5 sm:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-[#101922]">
                  {editingScheduleId
                    ? 'Edit schedule'
                    : 'New weekly schedule'}
                </h3>

                <button
                  type="button"
                  onClick={() => setScheduleFormOpen(false)}
                  aria-label="Close schedule form"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-sm font-semibold">
                  Doctor *
                  <select
                    required
                    value={scheduleForm.doctor_id}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        doctor_id: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] bg-white px-3 py-3 font-normal"
                  >
                    <option value="">Select doctor</option>

                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.full_name}
                        {doctor.is_active ? '' : ' (inactive)'}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm font-semibold">
                  Weekday *
                  <select
                    value={scheduleForm.day_of_week}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        day_of_week: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] bg-white px-3 py-3 font-normal"
                  >
                    {weekdays.map((day, index) => (
                      <option key={day} value={index}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm font-semibold">
                  Slot interval (minutes) *
                  <input
                    type="number"
                    min={5}
                    max={240}
                    step={1}
                    required
                    value={scheduleForm.slot_interval_minutes}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        slot_interval_minutes: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>

                <label className="text-sm font-semibold">
                  Opening time (Shanghai) *
                  <input
                    type="time"
                    required
                    value={scheduleForm.start_time}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        start_time: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>

                <label className="text-sm font-semibold">
                  Closing time (Shanghai) *
                  <input
                    type="time"
                    required
                    value={scheduleForm.end_time}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        end_time: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>

                <label className="flex items-center gap-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={scheduleForm.is_active}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        is_active: e.target.checked,
                      })
                    }
                    className="size-4 accent-[#A44829]"
                  />
                  Schedule is active
                </label>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#A44829] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save schedule'}
                </button>

                <button
                  type="button"
                  onClick={() => setScheduleFormOpen(false)}
                  className="rounded-xl border border-[#CABFAA] px-5 py-3 text-sm font-semibold"
                >
                  Close
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 overflow-x-auto rounded-2xl border border-[#DCE5E2] bg-white">
            {loading ? (
              <p className="p-8 text-center text-sm text-[#57606D]">
                Loading schedules...
              </p>
            ) : schedules.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#57606D]">
                No weekly schedules yet. Add a schedule to make slots available.
              </p>
            ) : (
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#F1F5F3] text-[#57606D]">
                  <tr>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Day</th>
                    <th className="px-4 py-3">Hours (Shanghai)</th>
                    <th className="px-4 py-3">Interval</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E8ECEA]">
                  {schedules.map((schedule) => (
                    <tr key={schedule.id}>
                      <td className="px-4 py-4">
                        {doctorLabel(schedule.doctor_id, doctors)}
                      </td>

                      <td className="px-4 py-4">
                        {weekdays[schedule.day_of_week]}
                      </td>

                      <td className="px-4 py-4">
                        {schedule.start_time.slice(0, 5)}–
                        {schedule.end_time.slice(0, 5)}
                      </td>

                      <td className="px-4 py-4">
                        {schedule.slot_interval_minutes} min
                      </td>

                      <td className="px-4 py-4">
                        {schedule.is_active ? 'Active' : 'Inactive'}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => editSchedule(schedule)}
                            aria-label="Edit schedule"
                            className="rounded-lg border border-[#CABFAA] p-2"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => void deleteSchedule(schedule)}
                            aria-label="Delete schedule"
                            className="rounded-lg border border-[#CABFAA] p-2 text-red-700"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* BLOCKED PERIODS */}
        <section className="mt-12">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#101922]">
                Blocked periods
              </h2>

              <p className="mt-1 text-sm text-[#57606D]">
                Use a clinic-wide block for holidays or a doctor-specific block
                for leave.
              </p>
            </div>

            <button
              type="button"
              onClick={startNewBlock}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A44829] px-4 py-3 text-sm font-semibold text-white"
            >
              <Plus size={17} />
              Block time
            </button>
          </div>

          {blockFormOpen && (
            <form
              onSubmit={saveBlock}
              className="mt-5 rounded-2xl border border-[#DCE5E2] bg-white p-5 sm:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-[#101922]">
                  {editingBlockId
                    ? 'Edit blocked period'
                    : 'New blocked period'}
                </h3>

                <button
                  type="button"
                  onClick={() => setBlockFormOpen(false)}
                  aria-label="Close blocked period form"
                >
                  <X size={19} />
                </button>
              </div>

              <p className="mt-2 text-xs text-[#57606D]">
                All entered dates and times use Asia/Shanghai (UTC+08:00),
                regardless of your computer's timezone.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Scope *
                  <select
                    value={blockForm.doctor_id}
                    onChange={(e) =>
                      setBlockForm({
                        ...blockForm,
                        doctor_id: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] bg-white px-3 py-3 font-normal"
                  >
                    <option value="">Entire clinic</option>

                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.full_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-sm font-semibold">
                  Reason
                  <input
                    maxLength={250}
                    value={blockForm.reason}
                    onChange={(e) =>
                      setBlockForm({
                        ...blockForm,
                        reason: e.target.value,
                      })
                    }
                    placeholder="Holiday, leave, maintenance..."
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>

                <label className="text-sm font-semibold">
                  Start date *
                  <input
                    type="date"
                    required
                    value={blockForm.start_date}
                    onChange={(e) =>
                      setBlockForm({
                        ...blockForm,
                        start_date: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>

                <label className="text-sm font-semibold">
                  Start time (Shanghai) *
                  <input
                    type="time"
                    required
                    value={blockForm.start_time}
                    onChange={(e) =>
                      setBlockForm({
                        ...blockForm,
                        start_time: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>

                <label className="text-sm font-semibold">
                  End date *
                  <input
                    type="date"
                    required
                    value={blockForm.end_date}
                    onChange={(e) =>
                      setBlockForm({
                        ...blockForm,
                        end_date: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>

                <label className="text-sm font-semibold">
                  End time (Shanghai) *
                  <input
                    type="time"
                    required
                    value={blockForm.end_time}
                    onChange={(e) =>
                      setBlockForm({
                        ...blockForm,
                        end_time: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-lg border border-[#CABFAA] px-3 py-3 font-normal"
                  />
                </label>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#A44829] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save blocked period'}
                </button>

                <button
                  type="button"
                  onClick={() => setBlockFormOpen(false)}
                  className="rounded-xl border border-[#CABFAA] px-5 py-3 text-sm font-semibold"
                >
                  Close
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {loading ? (
              <p className="rounded-xl bg-white p-8 text-sm text-[#57606D]">
                Loading blocked periods...
              </p>
            ) : blockedTimes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#CABFAA] bg-white p-8 text-sm text-[#57606D]">
                No blocked periods recorded.
              </p>
            ) : (
              blockedTimes.map((block) => (
                <article
                  key={block.id}
                  className="rounded-2xl border border-[#DCE5E2] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-[#F1F5F3] p-3">
                        <CalendarClock
                          size={20}
                          className="text-[#A44829]"
                        />
                      </div>

                      <div>
                        <h3 className="font-bold text-[#101922]">
                          {block.doctor_id
                            ? doctorLabel(block.doctor_id, doctors)
                            : 'Entire clinic'}
                        </h3>

                        <p className="mt-2 text-sm text-[#57606D]">
                          {displayShanghai(block.start_at)}
                        </p>

                        <p className="text-sm text-[#57606D]">
                          to {displayShanghai(block.end_at)}
                        </p>

                        {block.reason && (
                          <p className="mt-2 text-sm text-[#101922]">
                            {block.reason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => editBlock(block)}
                        aria-label="Edit blocked period"
                        className="rounded-lg border border-[#CABFAA] p-2"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => void deleteBlock(block)}
                        aria-label="Delete blocked period"
                        className="rounded-lg border border-[#CABFAA] p-2 text-red-700"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          <p className="mt-3 text-xs leading-5 text-[#57606D]">
            Up to 500 blocked periods are displayed. Deleting a block restores
            availability only where the doctor schedule, appointment status,
            and other blocks permit it.
          </p>
        </section>
      </div>
    </section>
  )
}
