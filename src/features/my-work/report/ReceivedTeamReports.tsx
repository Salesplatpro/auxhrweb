import React from 'react'

import { PagePanel } from '@/components/layout/PagePanel'
import { Pill } from '@/components/ui/Pill'
import { useReceivedTeamReports } from '@/features/people/hooks/useReports'
import { sentAtLabel } from '@/features/people/utils/reportLabels'

import styles from './Report.module.scss'

/** PM-REP-03: team reports from managers who report to this person. */
export const ReceivedTeamReports: React.FC<{ managerStaffId: string }> = ({
  managerStaffId,
}) => {
  const { reports } = useReceivedTeamReports(managerStaffId)
  if (reports.length === 0) return null
  return (
    <PagePanel
      title="Team reports sent to you"
      hint="From managers who report to you, this week.">
      <ul className={styles.reportList}>
        {reports.map((report) => (
          <li key={report.id}>
            <div className={styles.rowBetween}>
              <strong>{report.fromName}</strong>
              <span className={styles.row}>
                {report.isLate && (
                  <Pill tone="warning" size="sm">
                    Late
                  </Pill>
                )}
                <span className={styles.muted}>
                  {sentAtLabel(report.submittedAt)}
                </span>
              </span>
            </div>
            <dl className={styles.answers}>
              <div>
                <dt>Team progress</dt>
                <dd>{report.teamProgress}</dd>
              </div>
              {report.risks && (
                <div>
                  <dt>Risks</dt>
                  <dd>{report.risks}</dd>
                </div>
              )}
              {report.recognition.length > 0 && (
                <div>
                  <dt>Recognition</dt>
                  <dd>
                    {report.recognition
                      .map((item) => `${item.fullName}: ${item.why}`)
                      .join('. ')}
                  </dd>
                </div>
              )}
              {report.decisions && (
                <div>
                  <dt>Decisions needed from you</dt>
                  <dd>{report.decisions}</dd>
                </div>
              )}
            </dl>
          </li>
        ))}
      </ul>
    </PagePanel>
  )
}
