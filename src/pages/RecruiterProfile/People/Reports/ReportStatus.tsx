import React, { useMemo, useState } from 'react'
import { HiOutlineArrowDownTray } from 'react-icons/hi2'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Avatar } from '@/components/ui/Avatar'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { FilterBar } from '@/components/ui/FilterBar'
import { FilterChip } from '@/components/ui/FilterChip/FilterChip'
import { FilterFieldConfig } from '@/components/ui/FilterPanel/FilterPanel'
import { Pagination } from '@/components/ui/Pagination'
import { Pill } from '@/components/ui/Pill'
import { useDepartmentList } from '@/features/organizations/hooks/useCompanyDetails'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useReportStatus } from '@/features/people/hooks/useReports'
import { useStaffOptions } from '@/features/people/hooks/useStaffData'
import { PEOPLE_CAPABILITIES } from '@/features/people/hrAdminTypes'
import { peoplePaths } from '@/features/people/paths'
import {
  ReportStatus as Status,
  StatusFilters,
  StatusRow,
  Workload,
} from '@/features/people/reportTypes'
import { exportReportStatus } from '@/features/people/services/reportService'
import {
  dueFromIso,
  NO_REPORT_LABELS,
  REPORT_STATUS,
  sentAtLabel,
  weekRange,
  WORKLOAD_LABELS,
  WORKLOAD_OPTIONS,
} from '@/features/people/utils/reportLabels'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { RemindDrawer } from './RemindDrawer'
import styles from './Reports.module.scss'

const PAGE_SIZE = 15

interface Filters {
  q: string
  departmentId: string
  managerStaffId: string
  status: string
  workload: string
}

const DEFAULT_FILTERS: Filters = {
  q: '',
  departmentId: '',
  managerStaffId: '',
  status: '',
  workload: '',
}

const STATUS_CHIPS: Array<{ value: Status | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'sent', label: 'Sent' },
  { value: 'saved', label: 'Saved' },
  { value: 'late', label: 'Late' },
  { value: 'not_started', label: 'Not started' },
]

const nameParts = (fullName: string) => {
  const [firstName = '', lastName = ''] = fullName.trim().split(/\s+/)
  return { firstName, lastName }
}

const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString()} ${count === 1 ? one : many}`

/** Up to 3 names, otherwise the departments with the most. */
const whoCaption = (count: number, names: string[], departments: string[]) => {
  if (count === 0) return 'No one'
  if (count <= 3) return names.join(', ')
  return departments.length > 0
    ? `Most in ${departments.join(' and ')}`
    : `${count} people`
}

const sentLabel = (row: StatusRow) => {
  if (row.submittedAt) return sentAtLabel(row.submittedAt)
  if (row.status === 'saved' && row.savedAt) {
    return `Draft saved ${sentAtLabel(row.savedAt)}`
  }
  if (row.status === 'no_report' && row.noReportReason) {
    return NO_REPORT_LABELS[row.noReportReason]
  }
  return 'Not submitted'
}

const toQuery = (filters: Filters): StatusFilters => ({
  q: filters.q.trim() || undefined,
  departmentId: filters.departmentId || undefined,
  managerStaffId: filters.managerStaffId || undefined,
  status: (filters.status || undefined) as Status | undefined,
  workload: (filters.workload || undefined) as Workload | undefined,
})

/** PMS-14 and PMS-41: who has sent this week's report, paged for large companies. */
export const ReportStatus = () => {
  const navigate = useNavigate()
  const {
    organizationId,
    isDepartmentAdmin,
    capabilities = PEOPLE_CAPABILITIES,
  } = usePeopleAccess()
  const canRemind = capabilities.includes('reminders')
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState<Filters>(() => ({
    ...DEFAULT_FILTERS,
    departmentId: searchParams.get('departmentId') ?? '',
  }))
  const [page, setPage] = useState(1)
  const [reminding, setReminding] = useState(false)
  const [exporting, setExporting] = useState(false)
  const query = useMemo(() => toQuery(filters), [filters])
  const { status, isLoading, hasError, mutate } = useReportStatus(
    organizationId,
    query,
    page,
    PAGE_SIZE,
  )
  const { departments } = useDepartmentList(organizationId ?? '')
  const { options: staff } = useStaffOptions(organizationId)

  const departmentOptions = departments.map((department) => ({
    label: department.name,
    value: department.id,
  }))
  const managerOptions = staff.map((person) => ({
    label: person.fullName,
    value: person.id,
  }))

  const fields: FilterFieldConfig<Filters>[] = [
    {
      type: 'search',
      key: 'q',
      label: 'Search',
      placeholder: 'Search by name, role or manager',
    },
    {
      type: 'select',
      key: 'departmentId',
      label: 'Department',
      offValue: '',
      options: [{ label: 'All', value: '' }, ...departmentOptions],
    },
    {
      type: 'select',
      key: 'managerStaffId',
      label: 'Manager',
      offValue: '',
      options: [{ label: 'All', value: '' }, ...managerOptions],
    },
    {
      type: 'select',
      key: 'status',
      label: 'Status',
      offValue: '',
      options: [
        { label: 'All', value: '' },
        ...(Object.keys(REPORT_STATUS) as Status[]).map((value) => ({
          label: REPORT_STATUS[value].label,
          value,
        })),
      ],
    },
    {
      type: 'select',
      key: 'workload',
      label: 'Workload',
      offValue: '',
      options: [{ label: 'All', value: '' }, ...WORKLOAD_OPTIONS],
    },
  ]

  const changeFilters = (next: Filters) => {
    setFilters(next)
    setPage(1)
  }

  const download = async () => {
    if (!organizationId) return
    setExporting(true)
    try {
      const result = await exportReportStatus(organizationId, query)
      exportRowsToCsv(
        [
          'Person',
          'Job title',
          'Department',
          'Reports to',
          'Status',
          'Sent',
          'Workload',
          'Goal progress',
        ],
        result.rows.map((row) => [
          row.fullName,
          row.jobTitle,
          row.departmentName ?? '',
          row.managerName ?? '',
          REPORT_STATUS[row.status].label,
          sentLabel(row),
          row.workload ? WORKLOAD_LABELS[row.workload] : '',
          row.goalProgress === null ? '' : `${row.goalProgress}%`,
        ]),
        `weekly-reports-${result.weekStart}.csv`,
      )
      if (result.truncated) {
        notify(
          'info',
          'The file has the first 5,000 people. Filter the list to export the rest.',
        )
      }
    } catch (error) {
      notify('error', getErrorMessage(error, 'We could not export the list.'))
    } finally {
      setExporting(false)
    }
  }

  const columns: ColumnDef<StatusRow>[] = [
    {
      key: 'person',
      header: 'Person',
      render: (row) => (
        <span className={styles.person}>
          <Avatar {...nameParts(row.fullName)} size="sm" />
          <span className={styles.cell}>
            <span className={styles.strong}>{row.fullName}</span>
            <span className={styles.muted}>{row.jobTitle}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'manager',
      header: 'Reports to',
      hideBelow: 900,
      render: (row) => row.managerName ?? 'None',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Pill tone={REPORT_STATUS[row.status].tone} size="sm">
          {REPORT_STATUS[row.status].label}
        </Pill>
      ),
    },
    { key: 'sent', header: 'Sent', render: sentLabel },
    {
      key: 'workload',
      header: 'Workload',
      render: (row) =>
        row.workload ? WORKLOAD_LABELS[row.workload] : 'No answer',
    },
    {
      key: 'progress',
      header: 'Goal progress',
      hideBelow: 900,
      render: (row) =>
        row.goalProgress === null ? 'No goals' : `${row.goalProgress}%`,
    },
  ]

  const counts = status?.counts
  const from = status ? (status.page - 1) * status.pageSize + 1 : 0
  const to = status ? from + status.rows.length - 1 : 0

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Report status' },
        ]}
      />
      <PageHero
        compact
        title="Weekly report status"
        lead={
          status
            ? `${weekRange(status.weekStart, status.weekEnd)}, ${plural(
                status.counts.all,
                'person',
                'people',
              )}`
            : undefined
        }
        actions={
          <>
            <Button
              variant="outline"
              pill
              icon={<HiOutlineArrowDownTray />}
              loading={exporting}
              disabled={!status}
              onClick={() => void download()}>
              Export CSV
            </Button>
            {canRemind && (
              <Button
                variant="ink"
                pill
                disabled={!status}
                onClick={() => setReminding(true)}>
                Remind people
              </Button>
            )}
          </>
        }
      />
      {!isDepartmentAdmin && (
        <div className={styles.row}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(peoplePaths.reportSettings)}>
            Settings
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(peoplePaths.reportQuestions)}>
            Report questions
          </Button>
          {canRemind && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(peoplePaths.reminderChannels)}>
              Reminder channels
            </Button>
          )}
        </div>
      )}
      {hasError && !status ? (
        <EmptyState
          title="We could not load report status"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <>
          {status && counts && (
            <StatGrid columns={4}>
              <StatCard
                label="Sent"
                value={`${counts.sent.toLocaleString()} of ${counts.all.toLocaleString()}`}
                caption={`${
                  counts.all === 0
                    ? 0
                    : Math.round((counts.sent / counts.all) * 100)
                }% of everyone`}
              />
              <StatCard
                label="Sent late"
                value={counts.late.toLocaleString()}
                caption={whoCaption(
                  counts.late,
                  status.lateNames,
                  status.lateDepartments,
                )}
              />
              <StatCard
                label="Not started"
                value={counts.notStarted.toLocaleString()}
                caption={whoCaption(
                  counts.notStarted,
                  status.notStartedNames,
                  status.notStartedDepartments,
                )}
              />
              <StatCard
                label="Heavy workload"
                value={counts.heavy.toLocaleString()}
                caption={
                  counts.heavy === 0 ? 'No one' : 'Review with their managers'
                }
              />
            </StatGrid>
          )}
          <PagePanel
            flush
            title="Everyone"
            hint="Newest report first. Select a person to open their report.">
            <div className={styles.toolbar}>
              {counts && (
                <div className={styles.row}>
                  {STATUS_CHIPS.map((chip) => {
                    const count =
                      chip.value === ''
                        ? counts.all
                        : chip.value === 'not_started'
                        ? counts.notStarted
                        : counts[chip.value as 'sent' | 'saved' | 'late']
                    return (
                      <FilterChip
                        key={chip.value || 'all'}
                        active={filters.status === chip.value}
                        onClick={() =>
                          changeFilters({ ...filters, status: chip.value })
                        }>
                        {chip.label} {count.toLocaleString()}
                      </FilterChip>
                    )
                  })}
                </div>
              )}
              <FilterBar
                fields={fields}
                filters={filters}
                defaultFilters={DEFAULT_FILTERS}
                onChange={changeFilters}
                ariaLabel="Filter report status"
              />
            </div>
            <DataTable
              ariaLabel="Report status"
              columns={columns}
              data={status?.rows ?? []}
              isLoading={isLoading && !status}
              getRowKey={(row) => row.staffId}
              onRowClick={(row) =>
                status &&
                navigate(
                  peoplePaths.weeklyReport(row.staffId, status.weekStart),
                )
              }
              stackOnMobile
              emptyState={
                <EmptyState
                  title="No one matches that"
                  description="Try a different name or clear the filters."
                />
              }
            />
            {status && (
              <div className={styles.footer}>
                <p className={styles.muted}>
                  {status.total === 0
                    ? 'No people to show.'
                    : `Showing ${from} to ${to} of ${plural(
                        status.total,
                        'person',
                        'people',
                      )}.`}{' '}
                  Late means submitted after {dueFromIso(status.dueAt)}.
                </p>
                {status.total > PAGE_SIZE && (
                  <Pagination
                    totalItems={status.total}
                    itemsPerPage={PAGE_SIZE}
                    currentPage={page}
                    onPageChange={setPage}
                  />
                )}
              </div>
            )}
          </PagePanel>
        </>
      )}
      {organizationId && status && (
        <RemindDrawer
          open={reminding}
          onClose={() => setReminding(false)}
          organizationId={organizationId}
          weekStart={status.weekStart}
          weekEnd={status.weekEnd}
          dueAt={status.dueAt}
          departments={departmentOptions}
          managers={managerOptions}
        />
      )}
    </PageShell>
  )
}
