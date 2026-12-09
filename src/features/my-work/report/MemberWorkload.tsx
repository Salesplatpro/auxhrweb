import React from 'react'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { WeeklyReport } from '@/features/people/types'
import { WORKLOAD_LABELS } from '@/features/people/utils/reportLabels'

import styles from './Report.module.scss'

const TREND_WEEKS = 6

const isoWeek = (weekStart: string) => {
  const date = new Date(`${weekStart}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + 3)
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4))
  return (
    1 +
    Math.round(
      ((date.getTime() - firstThursday.getTime()) / 86_400_000 -
        3 +
        ((firstThursday.getUTCDay() + 6) % 7)) /
        7,
    )
  )
}

/** PMS-13: workload from the person's last 6 sent reports, newest first. */
export const WorkloadTrend: React.FC<{ reports: WeeklyReport[] }> = ({
  reports,
}) => {
  const recent = reports.slice(0, TREND_WEEKS)
  return (
    <PagePanel title="Workload trend" hint={`Last ${TREND_WEEKS} weeks`}>
      {recent.length === 0 ? (
        <p className={styles.muted}>No reports yet.</p>
      ) : (
        <ul className={styles.trend}>
          {recent.map((report) => (
            <li key={report.id}>
              <span className={styles.muted}>
                Week {isoWeek(report.weekStart)}
              </span>
              {report.workload ? (
                <Pill
                  tone={report.workload === 'heavy' ? 'warning' : 'neutral'}
                  size="sm">
                  {WORKLOAD_LABELS[report.workload]}
                </Pill>
              ) : (
                <span className={styles.muted}>No answer</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </PagePanel>
  )
}

/** PMS-13b: the person is outside the manager's reporting line. */
export const NoTeamAccess: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <PagePanel>
    <div className={styles.noAccess}>
      <h2>You do not have access to this person</h2>
      <p className={styles.muted}>
        You can see goals, reports and reviews for people in your reporting
        line.
      </p>
      <p className={styles.muted}>
        If you think this is wrong, ask HR to check who this person reports to.
      </p>
      <Button variant="outline" onClick={onBack}>
        Back to My team
      </Button>
    </div>
  </PagePanel>
)
