import { ReportFormat, ScheduleRow } from '../scheduledReportTypes'
import { clockLabel, WEEKDAYS } from './reportLabels'

export const FORMAT_LABELS: Record<ReportFormat, string> = {
  pdf: 'PDF',
  pdf_email: 'PDF and email',
  email: 'Email',
}

const ordinal = (day: number) => {
  const lastTwo = day % 100
  if (lastTwo >= 11 && lastTwo <= 13) return `${day}th`
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] ?? 'th'
  return `${day}${suffix}`
}

export const hourLabel = (hour: number) => clockLabel(`${hour}:00`)

export const sentLabel = (
  row: Pick<ScheduleRow, 'frequency' | 'weekday' | 'monthDay' | 'hour'>,
) => {
  if (row.frequency === 'after_calibration') {
    return 'After calibration is locked'
  }
  if (row.frequency === 'monthly') {
    return `The ${ordinal(row.monthDay ?? 1)} of the month at ${hourLabel(
      row.hour,
    )}`
  }
  return `${WEEKDAYS[(row.weekday ?? 1) - 1]}s at ${hourLabel(row.hour)}`
}
