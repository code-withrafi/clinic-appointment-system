export type AppointmentStatus =
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'no_show'

const allowedTransitions: Record<
  AppointmentStatus,
  AppointmentStatus[]
> = {
  confirmed: ['completed', 'cancelled', 'no_show'],
  completed: [],
  cancelled: [],
  no_show: [],
}

export function isValidAppointmentInterval(
  startAt: string,
  endAt: string
): boolean {
  const start = Date.parse(startAt)
  const end = Date.parse(endAt)

  return (
    Number.isFinite(start) &&
    Number.isFinite(end) &&
    end > start
  )
}

export function canTransitionAppointmentStatus(
  current: AppointmentStatus,
  next: AppointmentStatus
): boolean {
  return allowedTransitions[current].includes(next)
}

export function intervalsOverlap(
  firstStart: number,
  firstEnd: number,
  secondStart: number,
  secondEnd: number
): boolean {
  if (
    ![firstStart, firstEnd, secondStart, secondEnd].every(Number.isFinite) ||
    firstEnd <= firstStart ||
    secondEnd <= secondStart
  ) {
    return false
  }

  // Half-open intervals allow back-to-back appointments.
  return firstStart < secondEnd && secondStart < firstEnd
}
