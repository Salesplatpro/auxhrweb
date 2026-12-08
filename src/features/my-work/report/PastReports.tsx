import React, { useState } from 'react'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { ReportBody } from '@/features/people/components/performance/ReportsCard'
import {
  useMyPerformance,
  usePerformanceChange,
} from '@/features/people/hooks/usePerformance'
import {
  fetchMyReports,
  myPerformanceKey,
} from '@/features/people/services/peopleService'
import { MyPerformance } from '@/features/people/types'
import { formatDateOnly } from '@/features/people/utils/formatDate'

import styles from './Report.module.scss'

/** Earlier weeks, newest first, with any comment the manager left. */
export const PastReports: React.FC<{
  staffId: string
  currentWeek: string
}> = ({ staffId, currentWeek }) => {
  const [open, setOpen] = useState<string | null>(null)
  const { performance } = useMyPerformance(staffId)
  const { run, updateCache, pending } = usePerformanceChange<MyPerformance>(
    myPerformanceKey(staffId),
  )
  if (!performance) return null
  const { reports } = performance
  const past = reports.items.filter((item) => item.weekStart !== currentWeek)
  if (past.length === 0) return null

  const loadMore = () =>
    run(
      'more',
      async () => {
        const page = await fetchMyReports(staffId, reports.items.length)
        await updateCache((current) => ({
          ...current,
          reports: {
            total: page.total,
            items: [...current.reports.items, ...page.items],
          },
        }))
      },
      'Could not load more reports.',
    )

  return (
    <PagePanel title="Past reports">
      <div className={styles.stack}>
        <ul className={styles.reportList}>
          {past.map((report) => (
            <li key={report.id}>
              <span className={styles.rowBetween}>
                <strong>Week of {formatDateOnly(report.weekStart)}</strong>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setOpen(open === report.id ? null : report.id)
                  }>
                  {open === report.id ? 'Close' : 'Open'}
                </Button>
              </span>
              <span className={styles.muted}>
                Sent
                {report.managerNote
                  ? `. ${
                      report.managerNoteByName ?? 'Your manager'
                    } added a comment.`
                  : ''}
              </span>
              {open === report.id && <ReportBody report={report} />}
            </li>
          ))}
        </ul>
        {reports.items.length < reports.total && (
          <div>
            <Button
              size="sm"
              variant="outline"
              loading={pending === 'more'}
              onClick={() => void loadMore()}>
              Load more
            </Button>
          </div>
        )}
      </div>
    </PagePanel>
  )
}
