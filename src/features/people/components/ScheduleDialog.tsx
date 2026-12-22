import React, { useState } from 'react'
import useSWR from 'swr'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { useDebouncedValue } from '@/hooks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import {
  ReportFormat,
  ScheduledFrequency,
  ScheduledReportKind,
  ScheduledReportsView,
  ScheduleInput,
  ScheduleRow,
} from '../scheduledReportTypes'
import {
  createSchedule,
  scheduledReportsKey,
  searchRecipients,
  updateSchedule,
} from '../services/scheduledReportService'
import { WEEKDAYS } from '../utils/reportLabels'
import { FORMAT_LABELS, hourLabel } from '../utils/scheduledReportLabels'
import styles from './ScheduleDialog.module.scss'

const ALL_DEPARTMENTS = 'all'
const SEARCH_DELAY_MS = 250
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const MONTH_DAYS = Array.from({ length: 28 }, (_, index) => index + 1)

const FREQUENCY_OPTIONS: Array<{ value: ScheduledFrequency; label: string }> = [
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
  { value: 'after_calibration', label: 'After calibration is locked' },
]

const FORMAT_OPTIONS = (Object.keys(FORMAT_LABELS) as ReportFormat[]).map(
  (value) => ({ value, label: FORMAT_LABELS[value] }),
)

interface Props {
  organizationId: string
  view: ScheduledReportsView
  editing: ScheduleRow | null
  onDone: () => void
  onCancel: () => void
}

export const ScheduleDialog: React.FC<Props> = ({
  organizationId,
  view,
  editing,
  onDone,
  onCancel,
}) => {
  const [kind, setKind] = useState<ScheduledReportKind>(
    editing?.kind ?? view.kinds[0]?.key ?? 'weekly_status',
  )
  const [departmentId, setDepartmentId] = useState(
    editing?.department?.id ?? ALL_DEPARTMENTS,
  )
  const [frequency, setFrequency] = useState<ScheduledFrequency>(
    editing?.frequency ?? 'weekly',
  )
  const [weekday, setWeekday] = useState(editing?.weekday ?? 1)
  const [monthDay, setMonthDay] = useState(editing?.monthDay ?? 1)
  const [hour, setHour] = useState(editing?.hour ?? 8)
  const [format, setFormat] = useState<ReportFormat>(editing?.format ?? 'email')
  const [recipients, setRecipients] = useState(editing?.recipients ?? [])
  const [search, setSearch] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const term = useDebouncedValue(search.trim(), SEARCH_DELAY_MS)
  const { data: candidates } = useSWR(
    term ? [scheduledReportsKey(organizationId), 'people', term] : null,
    () => searchRecipients(organizationId, term),
  )
  const chosen = new Set(recipients.map((recipient) => recipient.staffId))
  const atLimit = recipients.length >= view.limits.recipients

  const save = async () => {
    const input: ScheduleInput = {
      kind,
      departmentId: departmentId === ALL_DEPARTMENTS ? null : departmentId,
      frequency,
      weekday: frequency === 'weekly' ? weekday : null,
      monthDay: frequency === 'monthly' ? monthDay : null,
      hour,
      format,
      recipientStaffIds: recipients.map((recipient) => recipient.staffId),
    }
    setIsSaving(true)
    try {
      await (editing
        ? updateSchedule(organizationId, editing.id, input)
        : createSchedule(organizationId, input))
      notify('success', editing ? 'Report saved.' : 'Report scheduled.')
      onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save this report.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title={editing ? 'Edit scheduled report' : 'New scheduled report'}
      description="Reports hold counts and averages only. Anyone you add must be an executive or lead people or a department."
      confirmLabel={editing ? 'Save report' : 'Schedule report'}
      confirmDisabled={recipients.length === 0}
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      <div className={styles.stack}>
        <div className={styles.fields}>
          <Select
            label="Report"
            name="scheduleKind"
            value={kind}
            options={view.kinds.map((item) => ({
              value: item.key,
              label: item.label,
            }))}
            onChange={(value) => setKind(value as ScheduledReportKind)}
          />
          <Select
            label="Department"
            name="scheduleDepartment"
            value={departmentId}
            options={[
              { value: ALL_DEPARTMENTS, label: 'Whole company' },
              ...view.departments.map((department) => ({
                value: department.id,
                label: department.name,
              })),
            ]}
            onChange={setDepartmentId}
          />
          <Select
            label="Sent"
            name="scheduleFrequency"
            value={frequency}
            options={FREQUENCY_OPTIONS}
            onChange={(value) => setFrequency(value as ScheduledFrequency)}
          />
          <Select
            label="Format"
            name="scheduleFormat"
            value={format}
            options={FORMAT_OPTIONS}
            onChange={(value) => setFormat(value as ReportFormat)}
          />
          {frequency === 'weekly' && (
            <Select
              label="Day"
              name="scheduleWeekday"
              value={String(weekday)}
              options={WEEKDAYS.map((day, index) => ({
                value: String(index + 1),
                label: day,
              }))}
              onChange={(value) => setWeekday(Number(value))}
            />
          )}
          {frequency === 'monthly' && (
            <Select
              label="Day of the month"
              name="scheduleMonthDay"
              value={String(monthDay)}
              options={MONTH_DAYS.map((day) => ({
                value: String(day),
                label: String(day),
              }))}
              onChange={(value) => setMonthDay(Number(value))}
            />
          )}
          {frequency !== 'after_calibration' && (
            <Select
              label="Time (Lagos)"
              name="scheduleHour"
              value={String(hour)}
              options={HOURS.map((item) => ({
                value: String(item),
                label: hourLabel(item),
              }))}
              onChange={(value) => setHour(Number(value))}
            />
          )}
        </div>
        <div className={styles.recipients}>
          <TextInput
            title="Goes to"
            name="scheduleRecipientSearch"
            label="Goes to"
            placeholder={
              atLimit
                ? `At most ${view.limits.recipients} people`
                : 'Search executives and leaders'
            }
            disabled={atLimit}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {term && candidates && (
            <ul className={styles.candidates}>
              {candidates.filter((person) => !chosen.has(person.staffId))
                .length === 0 ? (
                <li className={styles.muted}>
                  No executive or leader matches. Only they can get reports.
                </li>
              ) : (
                candidates
                  .filter((person) => !chosen.has(person.staffId))
                  .map((person) => (
                    <li key={person.staffId} className={styles.candidate}>
                      <span>
                        {person.fullName}
                        {person.jobTitle ? `, ${person.jobTitle}` : ''}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRecipients((current) => [
                            ...current,
                            {
                              staffId: person.staffId,
                              name: person.fullName,
                            },
                          ])
                          setSearch('')
                        }}>
                        Add
                      </Button>
                    </li>
                  ))
              )}
            </ul>
          )}
          <div className={styles.chosen}>
            {recipients.map((recipient) => (
              <Pill key={recipient.staffId} tone="neutral">
                {recipient.name}
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Remove ${recipient.name}`}
                  onClick={() =>
                    setRecipients((current) =>
                      current.filter(
                        (item) => item.staffId !== recipient.staffId,
                      ),
                    )
                  }>
                  ×
                </button>
              </Pill>
            ))}
          </div>
        </div>
      </div>
    </ConfirmDialog>
  )
}
