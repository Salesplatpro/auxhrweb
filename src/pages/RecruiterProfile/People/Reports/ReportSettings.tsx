import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { Switch } from '@/components/ui/Switch'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useReportSettings } from '@/features/people/hooks/useReports'
import { peoplePaths } from '@/features/people/paths'
import {
  NoReportReason,
  ReportSettings as Settings,
} from '@/features/people/reportTypes'
import { saveReportSettings } from '@/features/people/services/reportService'
import {
  clockLabel,
  dueLabel,
  NO_REPORT_LABELS,
  WEEKDAYS,
} from '@/features/people/utils/reportLabels'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Reports.module.scss'

const DAY_OPTIONS = WEEKDAYS.map((label, index) => ({
  label,
  value: String(index + 1),
}))

const REASON_OPTIONS = (Object.keys(NO_REPORT_LABELS) as NoReportReason[]).map(
  (value) => ({ value, label: NO_REPORT_LABELS[value] }),
)

const STATUS_HELP = [
  ['Not started', 'The report has not been opened or saved.'],
  ['Saved, not sent', 'Saved but not sent yet.'],
  ['Sent', 'Sent before the cut-off.'],
  ['Late', 'Sent after the cut-off.'],
]

const SettingsForm: React.FC<{
  organizationId: string
  initial: Settings
  onSaved: (settings: Settings) => void
}> = ({ organizationId, initial, onSaved }) => {
  const navigate = useNavigate()
  const [form, setForm] = useState<Settings>(initial)
  const [isSaving, setSaving] = useState(false)
  const change = (patch: Partial<Settings>) => setForm({ ...form, ...patch })
  const dueDay = WEEKDAYS[form.dueWeekday - 1]

  const save = async () => {
    setSaving(true)
    try {
      onSaved(await saveReportSettings(organizationId, form))
      notify('success', 'Report settings saved.')
    } catch (error) {
      notify('error', getErrorMessage(error, 'We could not save the settings.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHero
        compact
        title="Weekly report settings"
        lead="These settings apply to everyone in the company. Changes start with the next reminder."
        actions={
          <>
            <Button
              variant="outline"
              pill
              onClick={() => navigate(peoplePaths.weeklyReports)}>
              Cancel
            </Button>
            <Button
              variant="ink"
              pill
              loading={isSaving}
              disabled={form.allowNoReport && form.noReportReasons.length === 0}
              onClick={() => void save()}>
              Save settings
            </Button>
          </>
        }
      />
      <div className={styles.split}>
        <div className={styles.stack}>
          <PagePanel
            title="Due day and cut-off time"
            hint="Reports submitted after the cut-off are marked Late.">
            <div className={styles.stack}>
              <div className={styles.fields}>
                <Select
                  label="Due day"
                  options={DAY_OPTIONS}
                  value={String(form.dueWeekday)}
                  onChange={(value) => change({ dueWeekday: Number(value) })}
                />
                <TextInput
                  title="Cut-off time"
                  label="Cut-off time"
                  name="cutoffTime"
                  type="time"
                  value={form.cutoffTime}
                  onChange={(event) =>
                    change({ cutoffTime: event.target.value })
                  }
                />
                <TextInput
                  title="Time zone"
                  label="Time zone"
                  name="timeZone"
                  value="Africa/Lagos, UTC+1"
                  disabled
                  onChange={() => undefined}
                />
              </div>
              <p className={styles.muted}>
                A report that has not been opened by the cut-off shows as Not
                started.
              </p>
            </div>
          </PagePanel>
          <PagePanel
            title="Reminders"
            hint="Reminders go only to people who have not sent their report.">
            <div className={styles.stack}>
              <Switch
                label="Reminder before the due day"
                checked={form.firstReminderEnabled}
                onChange={(firstReminderEnabled) =>
                  change({ firstReminderEnabled })
                }
              />
              {form.firstReminderEnabled && (
                <div className={styles.fields}>
                  <Select
                    label="Day"
                    options={DAY_OPTIONS}
                    value={String(form.firstReminderWeekday)}
                    onChange={(value) =>
                      change({ firstReminderWeekday: Number(value) })
                    }
                  />
                  <TextInput
                    title="Time"
                    label="Time"
                    name="firstReminderTime"
                    type="time"
                    value={form.firstReminderTime}
                    onChange={(event) =>
                      change({ firstReminderTime: event.target.value })
                    }
                  />
                </div>
              )}
              <p className={styles.muted}>
                {form.firstReminderEnabled
                  ? `${WEEKDAYS[form.firstReminderWeekday - 1]} at ${clockLabel(
                      form.firstReminderTime,
                    )}, to people who have not sent.`
                  : 'Off.'}
              </p>
              <Switch
                label="Second reminder before the cut-off"
                checked={form.secondReminderEnabled}
                onChange={(secondReminderEnabled) =>
                  change({ secondReminderEnabled })
                }
              />
              {form.secondReminderEnabled && (
                <TextInput
                  title="Time on the due day"
                  label="Time on the due day"
                  name="secondReminderTime"
                  type="time"
                  value={form.secondReminderTime}
                  onChange={(event) =>
                    change({ secondReminderTime: event.target.value })
                  }
                />
              )}
              <p className={styles.muted}>
                {form.secondReminderEnabled
                  ? `${dueDay} at ${clockLabel(
                      form.secondReminderTime,
                    )}, to people who have not sent.`
                  : 'Off.'}
              </p>
              <Switch
                label="Notify the manager about Late reports"
                checked={form.lateNoticeEnabled}
                onChange={(lateNoticeEnabled) => change({ lateNoticeEnabled })}
              />
              <p className={styles.muted}>Sent on Monday at 9:00 am.</p>
            </div>
          </PagePanel>
          <PagePanel
            title="Weeks with no report"
            hint="Staff can mark a week as no report and say why, for example when on leave.">
            <div className={styles.stack}>
              <Switch
                label="Allow no report weeks"
                checked={form.allowNoReport}
                onChange={(allowNoReport) => change({ allowNoReport })}
              />
              <p className={styles.muted}>
                A no report week is not counted as late.
              </p>
              {form.allowNoReport && (
                <SegmentedControl
                  label="Reasons offered"
                  multiple
                  options={REASON_OPTIONS}
                  value={form.noReportReasons}
                  onChange={(value) =>
                    change({ noReportReasons: value as NoReportReason[] })
                  }
                />
              )}
              {form.allowNoReport && form.noReportReasons.length === 0 && (
                <p className={styles.muted}>Choose at least one reason.</p>
              )}
            </div>
          </PagePanel>
        </div>
        <div className={styles.stack}>
          <PagePanel
            title="How statuses work"
            hint="Four statuses, set automatically.">
            <dl className={styles.facts}>
              {STATUS_HELP.map(([label, text]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </PagePanel>
          <PagePanel
            title="Who receives a report"
            hint="Follows the reporting line.">
            <ul className={styles.facts}>
              <li>A staff report goes to the primary manager.</li>
              <li>A manager report goes to the manager above them.</li>
              <li>A person with no manager submits to HR.</li>
              <li>
                A dotted-line manager can read the report but does not receive
                it.
              </li>
            </ul>
          </PagePanel>
          {initial.updatedByName && (
            <p className={styles.muted}>
              Reports are due on{' '}
              {dueLabel(initial.dueWeekday, initial.cutoffTime)}. Last changed
              by {initial.updatedByName}.
            </p>
          )}
        </div>
      </div>
    </>
  )
}

/** PMS-17: due day, cut-off, reminders and no report weeks for the whole company. */
export const ReportSettings = () => {
  const { organizationId } = usePeopleAccess()
  const { settings, isLoading, hasError, mutate } =
    useReportSettings(organizationId)

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Report status', to: peoplePaths.weeklyReports },
          { label: 'Settings' },
        ]}
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !settings || !organizationId ? (
        <EmptyState
          title="We could not load the settings"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <SettingsForm
          organizationId={organizationId}
          initial={settings}
          onSaved={(saved) => void mutate(saved, { revalidate: false })}
        />
      )}
    </PageShell>
  )
}
