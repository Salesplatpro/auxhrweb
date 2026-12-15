import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Avatar, Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { StaffStatusBadge } from '@/features/people/components/StaffStatusBadge'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useStaffMember } from '@/features/people/hooks/useStaffData'
import { useReportingLines } from '@/features/people/hooks/useStructure'
import { peoplePaths } from '@/features/people/paths'
import { ReportingLine } from '@/features/people/structureTypes'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { firstNameOf, nameParts } from '@/features/people/utils/nameParts'

import styles from './RoleLines.module.scss'
import { RoleLinesForm } from './RoleLinesForm'

export const lineDates = (line: ReportingLine) =>
  line.endsOn
    ? `${formatDateOnly(line.startsOn)} to ${formatDateOnly(line.endsOn)}`
    : `From ${formatDateOnly(line.startsOn)}`

const History: React.FC<{ lines: ReportingLine[] }> = ({ lines }) =>
  lines.length === 0 ? (
    <p className={styles.hint}>No reporting lines yet.</p>
  ) : (
    <ol className={styles.history}>
      {lines.map((line) => (
        <li key={line.id}>
          <div className={styles.historyHead}>
            <span className={styles.strong}>
              {line.managerName},{' '}
              {line.type === 'primary' ? 'primary' : 'dotted line'}
            </span>
            <Pill tone={line.current ? 'success' : 'neutral'} size="sm">
              {line.current ? 'Current' : 'Ended'}
            </Pill>
          </div>
          <span className={styles.hint}>{lineDates(line)}</span>
          {line.reason && (
            <span className={styles.hint}>Reason: {line.reason}</span>
          )}
          {line.overrideReason && (
            <span className={styles.hint}>
              Rank override: {line.overrideReason}
            </span>
          )}
          <span className={styles.hint}>
            {line.action === 'added' ? 'Added by' : 'Edited by'}{' '}
            {line.authorName}
          </span>
        </li>
      ))}
    </ol>
  )

/** PMS-04: change who someone reports to, from a date, keeping every old line in the history. */
export const RoleAndLines = () => {
  const navigate = useNavigate()
  const { staffId } = useParams<{ staffId: string }>()
  const { organizationId } = usePeopleAccess()
  const { staff, isLoading, hasError } = useStaffMember(organizationId, staffId)
  const { lines } = useReportingLines(organizationId, staffId ?? null)

  if (isLoading) return <Spinner />
  if (hasError || !staff || !organizationId) {
    return (
      <PageShell>
        <EmptyState
          title="We could not load this person"
          description="Check your connection and try again."
          action={
            <Button onClick={() => navigate(peoplePaths.employees)}>
              Back to employees
            </Button>
          }
        />
      </PageShell>
    )
  }

  const back = () => navigate(peoplePaths.employee(staff.id))
  const ended = staff.status === 'ended'

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Employees', to: peoplePaths.employees },
          { label: staff.fullName, to: peoplePaths.employee(staff.id) },
          { label: 'Role and reporting line' },
        ]}
      />
      <PageHero
        compact
        title="Role and reporting line"
        lead={`Change who ${firstNameOf(
          staff.fullName,
        )} reports to. The change applies from the date you choose, and the old line stays in the history.`}
      />
      <div className={styles.layout}>
        <PagePanel
          title="Role and reporting line"
          hint="Employee details › Details tab"
          action={
            <Pill tone="warning" size="sm">
              Draft
            </Pill>
          }>
          <div className={styles.personBox}>
            <Avatar {...nameParts(staff.fullName)} size="md" />
            <div className={styles.who}>
              <span className={styles.strong}>{staff.fullName}</span>
              <span className={styles.hint}>
                Joined {formatDateOnly(staff.startDate)}
                {staff.department ? `, ${staff.department}` : ''}
              </span>
            </div>
            <StaffStatusBadge status={staff.status} />
          </div>
          <RoleLinesForm
            organizationId={organizationId}
            staff={staff}
            variant="page"
            readOnly={ended}
            onCancel={back}
          />
        </PagePanel>
        <PagePanel
          title="History"
          hint="Every change to this person's reporting line">
          <History lines={lines} />
        </PagePanel>
      </div>
    </PageShell>
  )
}
