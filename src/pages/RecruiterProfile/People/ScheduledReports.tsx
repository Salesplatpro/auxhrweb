import React, { useState } from 'react'
import useSWR from 'swr'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { ScheduleDialog } from '@/features/people/components/ScheduleDialog'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import { ScheduleRow } from '@/features/people/scheduledReportTypes'
import {
  fetchScheduledReports,
  removeSchedule,
  scheduledReportsKey,
  setScheduleStatus,
} from '@/features/people/services/scheduledReportService'
import { formatDateTime } from '@/features/people/utils/formatDate'
import {
  FORMAT_LABELS,
  sentLabel,
} from '@/features/people/utils/scheduledReportLabels'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './ScheduledReports.module.scss'

const NAMES_SHOWN = 3

const goesTo = (row: ScheduleRow) => {
  const names = row.recipients.map((recipient) => recipient.name)
  const others = names.length - NAMES_SHOWN
  return others > 0
    ? `${names.slice(0, NAMES_SHOWN).join(', ')} and ${others} others`
    : names.join(', ')
}

const RULES = [
  'Reports hold counts and averages only. Never one person’s rating, pay or report.',
  'Anyone added must be an executive or lead people or a department. This is checked when you save and again before each send.',
  'A PDF is attached to the email. It is not stored, so nobody gets a link to it.',
  'Each send is written to the access log.',
]

/** PMS-62: leadership reports sent to executives and leaders on a schedule. */
export const ScheduledReports = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, error, mutate } = useSWR(
    organizationId ? scheduledReportsKey(organizationId) : null,
    fetchScheduledReports,
  )
  const [dialog, setDialog] = useState<{ editing: ScheduleRow | null } | null>(
    null,
  )
  const [removing, setRemoving] = useState<ScheduleRow | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  const toggle = async (row: ScheduleRow) => {
    if (!organizationId) return
    const next = row.status === 'on' ? 'paused' : 'on'
    try {
      await setScheduleStatus(organizationId, row.id, next)
      notify(
        'success',
        next === 'paused' ? 'Report paused.' : 'Report resumed.',
      )
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not change this report.'))
    }
  }

  const confirmRemove = async () => {
    if (!organizationId || !removing) return
    setIsRemoving(true)
    try {
      await removeSchedule(organizationId, removing.id)
      notify('success', 'Report removed.')
      setRemoving(null)
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not remove this report.'))
    } finally {
      setIsRemoving(false)
    }
  }

  const columns: ColumnDef<ScheduleRow>[] = [
    {
      key: 'report',
      header: 'Report',
      render: (row) => (
        <div className={styles.report}>
          <strong>{row.label}</strong>
          <span className={styles.muted}>
            {row.department?.name ?? 'Whole company'}
          </span>
        </div>
      ),
    },
    { key: 'sent', header: 'Sent', render: (row) => sentLabel(row) },
    { key: 'to', header: 'Goes to', render: (row) => goesTo(row) },
    {
      key: 'format',
      header: 'Format',
      render: (row) => FORMAT_LABELS[row.format],
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className={styles.report}>
          <Pill tone={row.status === 'on' ? 'success' : 'neutral'} size="sm">
            {row.status === 'on' ? 'On' : 'Paused'}
          </Pill>
          <span className={styles.muted}>
            {row.lastSentAt
              ? `Last sent ${formatDateTime(row.lastSentAt)}`
              : 'Not sent yet'}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <div className={styles.actions}>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setDialog({ editing: row })}>
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void toggle(row)}>
            {row.status === 'on' ? 'Pause' : 'Resume'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setRemoving(row)}>
            Remove
          </Button>
        </div>
      ),
    },
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'Quarterly review', to: peoplePaths.quarterlyReview },
          { label: 'Scheduled reports' },
        ]}
      />
      <PageHero
        compact
        kicker="Quarterly review"
        title="Send reports to leaders by email"
        lead="Choose a report, when it goes and who gets it. Leaders see totals without opening the people pages."
        actions={
          <Button
            disabled={!data || data.schedules.length >= data.limits.schedules}
            onClick={() => setDialog({ editing: null })}>
            New scheduled report
          </Button>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data || !organizationId ? (
        <EmptyState
          title="Couldn't load scheduled reports"
          description="Only HR with report access can see this page."
        />
      ) : (
        <>
          <PagePanel title="Scheduled reports">
            {data.schedules.length === 0 ? (
              <EmptyState
                title="No reports scheduled"
                description="Schedule a report and it is emailed to the executives and leaders you choose."
              />
            ) : (
              <DataTable
                columns={columns}
                data={data.schedules}
                getRowKey={(row) => row.id}
                ariaLabel="Scheduled reports"
                showRowNumber={false}
                variant="plain"
                stackOnMobile
              />
            )}
          </PagePanel>
          <PagePanel title="Rules">
            <ul className={styles.rules}>
              {RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </PagePanel>
          {dialog && (
            <ScheduleDialog
              organizationId={organizationId}
              view={data}
              editing={dialog.editing}
              onCancel={() => setDialog(null)}
              onDone={() => {
                setDialog(null)
                void mutate()
              }}
            />
          )}
          <ConfirmDialog
            open={!!removing}
            title="Remove this report?"
            description="It stops being sent. Reports already sent stay in the access log."
            confirmLabel="Remove"
            variant="danger"
            isConfirming={isRemoving}
            onConfirm={() => void confirmRemove()}
            onCancel={() => setRemoving(null)}
          />
        </>
      )}
    </PageShell>
  )
}
