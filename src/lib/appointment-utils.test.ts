import { describe, expect, it } from 'vitest'
import {
  canTransitionAppointmentStatus,
  intervalsOverlap,
  isValidAppointmentInterval,
} from './appointment-utils'

describe('isValidAppointmentInterval', () => {
  it('accepts a valid interval', () => {
    expect(
      isValidAppointmentInterval(
        '2026-10-20T09:00:00+08:00',
        '2026-10-20T09:30:00+08:00'
      )
    ).toBe(true)
  })

  it('rejects an interval with equal start and end', () => {
    expect(
      isValidAppointmentInterval(
        '2026-10-20T09:00:00+08:00',
        '2026-10-20T09:00:00+08:00'
      )
    ).toBe(false)
  })

  it('rejects an interval ending before it starts', () => {
    expect(
      isValidAppointmentInterval(
        '2026-10-20T10:00:00+08:00',
        '2026-10-20T09:00:00+08:00'
      )
    ).toBe(false)
  })

  it('rejects invalid date strings', () => {
    expect(isValidAppointmentInterval('not-a-date', 'also-invalid')).toBe(false)
  })
})

describe('canTransitionAppointmentStatus', () => {
  it('allows a confirmed appointment to be completed', () => {
    expect(canTransitionAppointmentStatus('confirmed', 'completed')).toBe(true)
  })

  it('allows a confirmed appointment to be cancelled', () => {
    expect(canTransitionAppointmentStatus('confirmed', 'cancelled')).toBe(true)
  })

  it('allows a confirmed appointment to be marked no-show', () => {
    expect(canTransitionAppointmentStatus('confirmed', 'no_show')).toBe(true)
  })

  it('rejects cancelling an already completed appointment', () => {
    expect(canTransitionAppointmentStatus('completed', 'cancelled')).toBe(false)
  })

  it('rejects reactivating a cancelled appointment', () => {
    expect(canTransitionAppointmentStatus('cancelled', 'confirmed')).toBe(false)
  })

  it('rejects transitions out of no-show', () => {
    expect(canTransitionAppointmentStatus('no_show', 'completed')).toBe(false)
  })
})

describe('intervalsOverlap', () => {
  it('detects overlapping appointments', () => {
    expect(intervalsOverlap(540, 600, 570, 630)).toBe(true)
  })

  it('allows back-to-back appointments', () => {
    expect(intervalsOverlap(540, 570, 570, 600)).toBe(false)
  })

  it('detects an appointment contained inside another', () => {
    expect(intervalsOverlap(540, 660, 570, 600)).toBe(true)
  })

  it('rejects invalid intervals', () => {
    expect(intervalsOverlap(600, 540, 570, 630)).toBe(false)
  })

  it('does not treat separate appointments as overlapping', () => {
    expect(intervalsOverlap(540, 570, 600, 630)).toBe(false)
  })
})
