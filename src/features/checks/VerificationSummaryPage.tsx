import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import useSWR from 'swr'

import { PageHeaderTitle } from '@/components/layout/PageHeaderTitle'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { StatusBadge } from '@/components/ui/Badge'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { MetricCard } from '@/components/ui/MetricCard'
import { Spinner } from '@/components/ui/Spinner'
import { Timeline } from '@/components/ui/Timeline'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import {
  CHECK_ROWS,
  isOpen,
  OVERALL_LABEL,
  OVERALL_MEANING,
  SOURCE_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  TONE_COLOURS,
  trailLine,
} from './checkRules'
import {
  checksKey,
  downloadVerificationRecord,
  fetchChecks,
} from './checksService'
import { checksPaths } from './paths'
import type { ApplicationCheck, CheckType } from './types'
import styles from './VerificationSummaryPage.module.scss'

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const stamp = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

type Row = {
  type: CheckType
  title: string
  check: ApplicationCheck | undefined
}

const whatCameBack = (check: ApplicationCheck | undefined) => {
  if (!check) return 'Not ordered yet'
  if (!isOpen(check)) return 'Only the person who ordered it can see this'
  return check.resultText ?? check.note ?? 'Waiting for a result'
}

const columns: ColumnDef<Row>[] = [
  { key: 'check', header: 'Check', render: (row) => row.title },
  {
    key: 'source',
    header: 'Source',
    render: ({ check }) =>
      !check
        ? 'Not ordered'
        : isOpen(check) && check.source
        ? SOURCE_LABEL[check.source]
        : '',
  },
  {
    key: 'result',
    header: 'What came back',
    render: ({ check }) => whatCameBack(check),
  },
  {
    key: 'updated',
    header: 'Updated',
    render: ({ check }) => (check && isOpen(check) ? day(check.updatedAt) : ''),
  },
  {
    key: 'status',
    header: 'Status',
    render: ({ check }) =>
      !check ? (
        <StatusBadge status="Not run" {...TONE_COLOURS.neutral} />
      ) : isOpen(check) ? (
        <StatusBadge
          status={STATUS_LABEL[check.status]}
          showDot
          {...TONE_COLOURS[STATUS_TONE[check.status]]}
        />
      ) : (
        <StatusBadge status="Ordered" {...TONE_COLOURS.neutral} />
      ),
  },
]

export const VerificationSummaryPage = () => {
  const { applicationId = '' } = useParams<{ applicationId: string }>()
  const navigate = useNavigate()
  const [downloading, setDownloading] = useState(false)
  const { data, error, isLoading, mutate } = useSWR(
    checksKey(applicationId),
    () => fetchChecks(applicationId),
    { revalidateOnFocus: false },
  )

  if (isLoading) return <Spinner fullPage />
  if (error || !data) {
    return (
      <PageShell wide>
        <EmptyState
          title="We could not load the checks"
          description={getErrorMessage(
            error,
            'Check your connection and try again.',
          )}
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      </PageShell>
    )
  }

  const download = async () => {
    setDownloading(true)
    try {
      await downloadVerificationRecord(applicationId)
    } catch (downloadError) {
      notify(
        'error',
        getErrorMessage(downloadError, "We couldn't download the record."),
      )
    } finally {
      setDownloading(false)
    }
  }

  const byType = new Map(data.checks.map((check) => [check.type, check]))
  const rows: Row[] = CHECK_ROWS.map((row) => ({
    type: row.type,
    title: row.title,
    check: byType.get(row.type),
  }))
  const running = data.checksOrdered - data.checksDone

  return (
    <PageShell wide>
      <PageHeaderTitle
        breadcrumbs={[
          { label: 'Candidates', to: checksPaths.candidates },
          { label: data.candidateName },
        ]}
        title={data.candidateName}
        description="Verification summary"
        actions={
          <div className={styles.actions}>
            <Button
              variant="outline"
              loading={downloading}
              onClick={() => void download()}>
              Download record
            </Button>
            <Button onClick={() => navigate(checksPaths.order(applicationId))}>
              Order another check
            </Button>
          </div>
        }
      />
      <div className={styles.stats}>
        <MetricCard
          label="Overall status"
          value={OVERALL_LABEL[data.overallStatus]}
          hint={OVERALL_MEANING[data.overallStatus]}
          attention={
            data.overallStatus === 'flagged' || data.overallStatus === 'failed'
          }
        />
        <MetricCard
          label="Checks done"
          value={`${data.checksDone} of ${data.checksOrdered}`}
          hint={
            running > 0
              ? `${running} still running`
              : data.checksOrdered
              ? 'All finished'
              : 'None ordered yet'
          }
        />
        <MetricCard
          label="Last update"
          value={data.lastUpdate ? day(data.lastUpdate) : 'None yet'}
        />
      </div>
      <PagePanel
        title="Checks"
        hint="Verified, Pending, Flagged or Not run, with where each result came from.">
        <DataTable
          columns={columns}
          data={rows}
          getRowKey={(row) => row.type}
          ariaLabel="Checks"
        />
      </PagePanel>
      <PagePanel
        title="Audit trail"
        hint="Every action is recorded for this candidate.">
        {data.trail.length ? (
          <Timeline
            ariaLabel="Audit trail"
            items={data.trail.map((line) => {
              const text = trailLine(line)
              return {
                id: line.id,
                title: text.title,
                detail: text.detail ?? undefined,
                time: stamp(line.createdAt),
              }
            })}
          />
        ) : (
          <p className={styles.muted}>Nothing has happened yet.</p>
        )}
      </PagePanel>
    </PageShell>
  )
}
