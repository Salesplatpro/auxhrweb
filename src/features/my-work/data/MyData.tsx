import React, { useState } from 'react'
import { HiOutlineArrowDownTray } from 'react-icons/hi2'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { useMyData } from '@/features/people/hooks/useMyData'
import {
  DataCategory,
  HeldCategory,
  MyData as MyDataView,
  OwnDataRead,
} from '@/features/people/myDataTypes'
import { fetchMyDataExport } from '@/features/people/services/myDataService'
import { accessRoleLabel } from '@/features/people/utils/accessLog'
import {
  formatDateOnly,
  formatDateTime,
  todayDateOnly,
} from '@/features/people/utils/formatDate'
import { downloadBlobResponse } from '@/utils/downloadBlob'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './MyData.module.scss'

/** The My work tab each category opens, or a drawer when no tab shows it. */
export type MyWorkTab = 'goals' | 'report' | 'overview'

const CATEGORY_LABELS: Record<DataCategory, string> = {
  goals: 'Goals',
  weekly_reports: 'Weekly reports',
  monthly_feedback: 'Monthly feedback',
  quarterly_reviews: 'Quarterly reviews',
  role: 'Role, level and reporting line',
}

const CATEGORY_TABS: Partial<Record<DataCategory, MyWorkTab>> = {
  goals: 'goals',
  weekly_reports: 'report',
  monthly_feedback: 'overview',
}

const LINE_TYPES: Record<string, string> = {
  primary: 'Manager',
  dotted: 'Dotted-line manager',
}

const listNames = (names: string[]) =>
  names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`

const READ_COLUMNS: ColumnDef<OwnDataRead>[] = [
  {
    key: 'when',
    header: 'When',
    render: (read) => formatDateTime(read.createdAt),
  },
  {
    key: 'who',
    header: 'Who',
    render: (read) => {
      const role = accessRoleLabel(read.actorRole)
      return role ? `${read.actorName}, ${role}` : read.actorName
    },
  },
  {
    key: 'what',
    header: 'What',
    render: (read) => read.detail ?? 'Performance data',
  },
]

const ReviewsDrawer: React.FC<{
  reviews: MyDataView['reviews']
  onClose: () => void
}> = ({ reviews, onClose }) => (
  <Drawer open onClose={onClose} title="Quarterly reviews">
    {reviews.length === 0 ? (
      <p className={styles.muted}>No quarterly review has been sent yet.</p>
    ) : (
      <div className={styles.stack}>
        {reviews.map((review) => (
          <section key={review.id} className={styles.item}>
            <h3>{review.cycleName}</h3>
            <p className={styles.muted}>
              Sent by {review.authorName} on {formatDateTime(review.sentAt)}
            </p>
            <ul className={styles.lines}>
              {review.goals.map((goal) => (
                <li key={goal.title}>
                  <strong>{goal.title}</strong>
                  <span>
                    {goal.score === null ? 'Not scored' : `${goal.score} of 5`}
                  </span>
                  {goal.comment && <p>{goal.comment}</p>}
                </li>
              ))}
            </ul>
            <p>
              <strong>Summary:</strong> {review.summary}
            </p>
            {review.focus && (
              <p>
                <strong>Focus next cycle:</strong> {review.focus}
              </p>
            )}
          </section>
        ))}
      </div>
    )}
  </Drawer>
)

const RoleDrawer: React.FC<{
  role: MyDataView['role']
  onClose: () => void
}> = ({ role, onClose }) => (
  <Drawer open onClose={onClose} title="Role, level and reporting line">
    <div className={styles.stack}>
      <dl className={styles.facts}>
        <div>
          <dt>Job title</dt>
          <dd>{role.jobTitle || 'Not set'}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{role.roleTitle ?? 'Not set'}</dd>
        </div>
        <div>
          <dt>Level</dt>
          <dd>{role.levelName ?? 'Not set'}</dd>
        </div>
        <div>
          <dt>Department</dt>
          <dd>{role.department ?? 'Not set'}</dd>
        </div>
      </dl>
      <h3>Reporting lines</h3>
      {role.lines.length === 0 ? (
        <p className={styles.muted}>No reporting line has been recorded.</p>
      ) : (
        <ul className={styles.lines}>
          {role.lines.map((line) => (
            <li key={`${line.type}-${line.managerName}-${line.startsOn}`}>
              <strong>
                {LINE_TYPES[line.type] ?? line.type}: {line.managerName}
              </strong>
              <span>
                From {formatDateOnly(line.startsOn)}
                {line.endsOn ? ` to ${formatDateOnly(line.endsOn)}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  </Drawer>
)

/** PMS-24: what is held about the person, who can read it, and who did. */
export const MyData: React.FC<{
  staffId: string
  companyName: string
  onOpenTab: (tab: MyWorkTab) => void
}> = ({ staffId, companyName, onOpenTab }) => {
  const { data, isLoading, hasError } = useMyData(staffId)
  const [drawer, setDrawer] = useState<'quarterly_reviews' | 'role' | null>(
    null,
  )
  const [isDownloading, setIsDownloading] = useState(false)

  const download = async () => {
    setIsDownloading(true)
    try {
      const file = await fetchMyDataExport(staffId)
      downloadBlobResponse(
        new Blob([JSON.stringify(file, null, 2)], {
          type: 'application/json',
        }),
        undefined,
        `my-data-${todayDateOnly()}.json`,
      )
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not download your data'))
    } finally {
      setIsDownloading(false)
    }
  }

  const open = (key: DataCategory) => {
    const tab = CATEGORY_TABS[key]
    if (tab) onOpenTab(tab)
    else setDrawer(key as 'quarterly_reviews' | 'role')
  }

  const heldColumns: ColumnDef<HeldCategory>[] = [
    {
      key: 'category',
      header: 'Category',
      render: (item) => (
        <span className={styles.strong}>{CATEGORY_LABELS[item.key]}</span>
      ),
    },
    { key: 'items', header: 'Items', render: (item) => item.items },
    {
      key: 'updated',
      header: 'Last updated',
      render: (item) =>
        item.lastUpdated ? formatDateOnly(item.lastUpdated) : 'Never',
    },
    {
      key: 'readers',
      header: 'Who can read it',
      render: (item) => listNames(item.readers),
    },
    {
      key: 'open',
      header: '',
      render: (item) => (
        <Button
          size="sm"
          variant="outline"
          aria-label={`Open ${CATEGORY_LABELS[item.key]}`}
          onClick={() => open(item.key)}>
          Open
        </Button>
      ),
    },
  ]

  if (isLoading) return <Spinner />
  if (hasError || !data) {
    return (
      <EmptyState
        title="Couldn't load your data"
        description="Something went wrong on our side. Refresh the page to try again."
      />
    )
  }

  return (
    <div className={styles.stack}>
      <PagePanel
        title="Your performance data"
        hint={`Every item held about you in ${companyName}, who can read it, and who has.`}
        action={
          <Button
            variant="outline"
            icon={<HiOutlineArrowDownTray />}
            loading={isDownloading}
            onClick={download}>
            Download my data
          </Button>
        }>
        <p className={styles.notice}>
          This is held to run goal setting, weekly reports and reviews. It is
          not used for anything else.
        </p>
      </PagePanel>

      <PagePanel
        flush
        title="What is held"
        hint="You can open every item below.">
        <DataTable
          columns={heldColumns}
          data={data.categories}
          getRowKey={(item) => item.key}
          ariaLabel="What is held"
          showRowNumber={false}
          variant="plain"
          stackOnMobile
        />
      </PagePanel>

      <PagePanel flush title="Who opened your data" hint="Last 30 days">
        <DataTable
          columns={READ_COLUMNS}
          data={data.reads}
          getRowKey={(read) => read.id}
          ariaLabel="Who opened your data"
          showRowNumber={false}
          variant="plain"
          stackOnMobile
          emptyState={
            <p className={styles.empty}>
              Nobody else has opened your data in the last 30 days.
            </p>
          }
        />
      </PagePanel>

      <PagePanel title="How long it is kept">
        <div className={styles.stack}>
          <p>Kept for the retention period your company sets.</p>
          <span>
            <Pill tone="neutral" size="sm">
              Period pending counsel review
            </Pill>
          </span>
          <p className={styles.muted}>
            You can ask HR to correct anything that is wrong.
          </p>
        </div>
      </PagePanel>

      {drawer === 'quarterly_reviews' && (
        <ReviewsDrawer reviews={data.reviews} onClose={() => setDrawer(null)} />
      )}
      {drawer === 'role' && (
        <RoleDrawer role={data.role} onClose={() => setDrawer(null)} />
      )}
    </div>
  )
}
