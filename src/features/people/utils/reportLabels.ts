import { PillTone } from '@/components/ui/Pill'

import { NoReportReason, ReportStatus, Workload } from '../reportTypes'

export const REPORT_STATUS: Record<
  ReportStatus,
  { label: string; tone: PillTone }
> = {
  sent: { label: 'Sent', tone: 'success' },
  late: { label: 'Late', tone: 'warning' },
  saved: { label: 'Saved, not sent', tone: 'brand' },
  not_started: { label: 'Not started', tone: 'neutral' },
  no_report: { label: 'No report', tone: 'violet' },
}

export const WORKLOAD_LABELS: Record<Workload, string> = {
  light: 'Light',
  about_right: 'About right',
  heavy: 'Heavy',
}

export const WORKLOAD_OPTIONS = (
  Object.keys(WORKLOAD_LABELS) as Workload[]
).map((value) => ({ value, label: WORKLOAD_LABELS[value] }))

export const NO_REPORT_LABELS: Record<NoReportReason, string> = {
  annual_leave: 'Annual leave',
  sick_leave: 'Sick leave',
  public_holiday: 'Public holiday',
  other: 'Other, with a note',
}

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

/** 17:00 becomes 5:00 pm. */
export const clockLabel = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const suffix = hours >= 12 ? 'pm' : 'am'
  return `${hours % 12 === 0 ? 12 : hours % 12}:${String(minutes).padStart(
    2,
    '0',
  )} ${suffix}`
}

const LAGOS = 'Africa/Lagos'

/** "Week of 23 to 29 Nov 2026". */
export const weekRange = (weekStart: string, weekEnd: string) => {
  const start = new Date(`${weekStart}T00:00:00Z`)
  const end = new Date(`${weekEnd}T00:00:00Z`)
  const day = (date: Date) => date.getUTCDate()
  const month = (date: Date) =>
    date.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })
  const startLabel =
    start.getUTCMonth() === end.getUTCMonth()
      ? `${day(start)}`
      : `${day(start)} ${month(start)}`
  return `Week of ${startLabel} to ${day(end)} ${month(
    end,
  )} ${end.getUTCFullYear()}`
}

/** "Fri 27 Nov, 4:12 pm" in Lagos time, as reports are due there. */
export const sentAtLabel = (iso: string) => {
  const date = new Date(iso)
  const day = date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: LAGOS,
  })
  const time = date
    .toLocaleTimeString('en-GB', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: LAGOS,
    })
    .replace(/\s/g, ' ')
    .toLowerCase()
  return `${day.replace(',', '')}, ${time}`
}

/** "Friday at 5:00 pm". */
export const dueLabel = (dueWeekday: number, cutoffTime: string) =>
  `${WEEKDAYS[dueWeekday - 1]} at ${clockLabel(cutoffTime)}`

export const dueFromIso = (iso: string) => {
  const date = new Date(iso)
  const weekday = date.toLocaleDateString('en-GB', {
    weekday: 'long',
    timeZone: LAGOS,
  })
  const time = date
    .toLocaleTimeString('en-GB', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: LAGOS,
    })
    .toLowerCase()
  return `${weekday} at ${time}`
}

export const valueLabel = (value: number, unit: string | null) => {
  const number = Number.isInteger(value)
    ? String(value)
    : String(Number(value.toFixed(2)))
  if (!unit) return number
  return unit === '%' ? `${number}%` : `${number} ${unit}`
}
