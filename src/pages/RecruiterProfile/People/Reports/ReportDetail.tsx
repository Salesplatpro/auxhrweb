import React from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { CycleGoalStatus } from '@/features/people/goalTypes'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useReportDetail } from '@/features/people/hooks/useReports'
import { peoplePaths } from '@/features/people/paths'
import { GOAL_STATUS } from '@/features/people/utils/goalFrameworks'
import {
  NO_REPORT_LABELS,
  REPORT_STATUS,
  sentAtLabel,
  valueLabel,
  weekRange,
  WORKLOAD_LABELS,
} from '@/features/people/utils/reportLabels'

import styles from './Reports.module.scss'

const goalPill = (status: string) =>
  GOAL_STATUS[status as CycleGoalStatus] ?? {
    label: status,
    tone: 'neutral' as const,
  }

/** PMS-19: HR opens one person's report for a week. The server records the view. */
export const ReportDetail = () => {
  const navigate = useNavigate()
  const { staffId } = useParams<{ staffId: string }>()
  const [params] = useSearchParams()
  const { organizationId } = usePeopleAccess()
  const { detail, isLoading, hasError } = useReportDetail(
    organizationId,
    staffId ?? null,
    params.get('week') ?? undefined,
  )
  const back = () => navigate(peoplePaths.weeklyReports)

  if (isLoading) return <Spinner />
  if (hasError || !detail) {
    return (
      <PageShell>
        <EmptyState
          title="We could not open this report"
          description="The person may have left, or something went wrong. Go back and try again."
          action={<Button onClick={back}>Back to report status</Button>}
        />
      </PageShell>
    )
  }

  const { person, report } = detail
  const firstName = person.fullName.split(' ')[0]
  const range = weekRange(detail.weekStart, detail.weekEnd)

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Report status', to: peoplePaths.weeklyReports },
          { label: person.fullName },
        ]}
      />
      <PageHero
        compact
        title={`${person.fullName}, ${range
          .charAt(0)
          .toLowerCase()}${range.slice(1)}`}
        lead={`${person.jobTitle}${
          person.managerName ? `, reports to ${person.managerName}` : ''
        }`}
        actions={
          <Button variant="outline" pill onClick={back}>
            Back to report status
          </Button>
        }
      />
      <Alert variant="info">This view is recorded in the access log.</Alert>
      <div className={styles.split}>
        <div className={styles.stack}>
          <PagePanel
            title="Weekly report"
            hint={
              report
                ? `Submitted ${sentAtLabel(report.submittedAt)}${
                    report.isLate ? ', after the cut-off' : ''
                  }`
                : undefined
            }>
            {report ? (
              <dl className={styles.facts}>
                <div>
                  <dt>What did you finish this week?</dt>
                  <dd>{report.did}</dd>
                </div>
                <div>
                  <dt>Anything blocking you?</dt>
                  <dd>{report.blocked || 'None.'}</dd>
                </div>
                <div>
                  <dt>What will you do next week?</dt>
                  <dd>{report.nextWeek || 'Not answered.'}</dd>
                </div>
                {report.answers?.goals.map((line) => (
                  <div key={`${line.goalId}-${line.keyResultId ?? 'goal'}`}>
                    <dt>{line.title}</dt>
                    <dd>
                      {valueLabel(line.previous, line.unit)} to{' '}
                      {valueLabel(line.value, line.unit)}
                    </dd>
                  </div>
                ))}
                {report.answers?.questions.map((question) => (
                  <div key={question.id}>
                    <dt>{question.label}</dt>
                    <dd>
                      {question.answer === null
                        ? 'Not answered.'
                        : typeof question.answer === 'boolean'
                        ? question.answer
                          ? 'Yes'
                          : 'No'
                        : String(question.answer)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : detail.absence ? (
              <p className={styles.muted}>
                {firstName} marked this week as{' '}
                {NO_REPORT_LABELS[detail.absence.reason].toLowerCase()}.
                {detail.absence.note ? ` ${detail.absence.note}` : ''}
              </p>
            ) : (
              <p className={styles.muted}>
                {detail.status === 'saved' && detail.savedAt
                  ? `${firstName} saved a draft ${sentAtLabel(
                      detail.savedAt,
                    )} but has not sent it.`
                  : `${firstName} has not started this report.`}
              </p>
            )}
          </PagePanel>
          {detail.teamReport && (
            <PagePanel
              title="Team report"
              hint={`Sent ${sentAtLabel(detail.teamReport.submittedAt)}`}>
              <dl className={styles.facts}>
                <div>
                  <dt>Team progress</dt>
                  <dd>{detail.teamReport.teamProgress}</dd>
                </div>
                {detail.teamReport.risks && (
                  <div>
                    <dt>Risks</dt>
                    <dd>{detail.teamReport.risks}</dd>
                  </div>
                )}
                {detail.teamReport.recognition.length > 0 && (
                  <div>
                    <dt>Recognition</dt>
                    <dd>
                      {detail.teamReport.recognition
                        .map((item) => `${item.fullName}: ${item.why}`)
                        .join('. ')}
                    </dd>
                  </div>
                )}
                {detail.teamReport.decisions && (
                  <div>
                    <dt>
                      Decisions needed from{' '}
                      {detail.teamReport.recipientName ?? 'HR'}
                    </dt>
                    <dd>{detail.teamReport.decisions}</dd>
                  </div>
                )}
              </dl>
            </PagePanel>
          )}
          <PagePanel
            title="Goals this cycle"
            hint={
              detail.goals.cycle
                ? `${detail.goals.cycle.name}`
                : 'No goal cycle covers this person.'
            }>
            {detail.goals.goals.length === 0 ? (
              <p className={styles.muted}>No goals yet.</p>
            ) : (
              <ul className={styles.list}>
                {detail.goals.goals.map((goal) => {
                  const pill = goalPill(goal.status)
                  return (
                    <li key={goal.id}>
                      <span className={styles.strong}>{goal.title}</span>
                      <span className={styles.row}>
                        <Pill tone={pill.tone} size="sm">
                          {pill.label}
                        </Pill>
                        <span>{goal.progress}%</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </PagePanel>
        </div>
        <div className={styles.stack}>
          <PagePanel title="Details">
            <dl className={styles.facts}>
              <div>
                <dt>Status</dt>
                <dd>
                  <Pill tone={REPORT_STATUS[detail.status].tone} size="sm">
                    {REPORT_STATUS[detail.status].label}
                  </Pill>
                </dd>
              </div>
              <div>
                <dt>Primary manager</dt>
                <dd>{person.managerName ?? 'None'}</dd>
              </div>
              <div>
                <dt>Dotted-line manager</dt>
                <dd>{person.dottedManagerName ?? 'None'}</dd>
              </div>
              <div>
                <dt>Level</dt>
                <dd>{person.levelName ?? 'Not set'}</dd>
              </div>
              <div>
                <dt>Workload</dt>
                <dd>
                  {report?.workload
                    ? WORKLOAD_LABELS[report.workload]
                    : 'No answer'}
                </dd>
              </div>
            </dl>
          </PagePanel>
          {report?.managerNote && (
            <PagePanel title="Manager comment" hint={`Visible to ${firstName}`}>
              <div className={styles.stack}>
                <p>{report.managerNote}</p>
                <p className={styles.muted}>
                  {report.managerNoteByName ?? 'Manager'}
                  {report.managerNoteAt
                    ? `, ${sentAtLabel(report.managerNoteAt)}`
                    : ''}
                </p>
              </div>
            </PagePanel>
          )}
        </div>
      </div>
    </PageShell>
  )
}
