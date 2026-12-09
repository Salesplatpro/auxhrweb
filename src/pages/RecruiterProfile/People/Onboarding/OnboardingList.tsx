import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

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
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { useOnboardingList } from '@/features/people/hooks/useOnboarding'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { ListFilter, OnboardingRow } from '@/features/people/onboardingTypes'
import { peoplePaths } from '@/features/people/paths'
import { nameParts } from '@/features/people/utils/nameParts'
import { LIST_STATUS, RATING } from '@/features/people/utils/onboardingLabels'

import { onboardingTabPath } from './OnboardingPlanPage'

const PAGE_SIZE = 20

const FILTERS: Array<{ value: ListFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'attention', label: 'Needs attention' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'not_sent', label: 'Plan not sent' },
]

const lastReview = (row: OnboardingRow) =>
  row.lastReview
    ? `Day ${row.lastReview.day}${
        row.lastReview.rating
          ? `, ${RATING[row.lastReview.rating].label.toLowerCase()}`
          : ''
      }`
    : 'None yet'

/** N6: everyone in their first 90 days, worst first. */
export const OnboardingList = () => {
  const navigate = useNavigate()
  const { organizationId, isDepartmentAdmin } = usePeopleAccess()
  const [filters, setFilters] = useState({ q: '' })
  const [filter, setFilter] = useState<ListFilter>('all')
  const [page, setPage] = useState(1)
  const { list, isLoading, hasError, mutate } = useOnboardingList(
    organizationId,
    filter,
    filters.q.trim(),
    (page - 1) * PAGE_SIZE,
    PAGE_SIZE,
  )

  const fields: FilterFieldConfig<{ q: string }>[] = [
    {
      type: 'search',
      key: 'q',
      label: 'Search',
      placeholder: 'Search by name',
    },
  ]

  const columns: ColumnDef<OnboardingRow>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <span className={styles.row}>
          <Avatar {...nameParts(row.name)} size="sm" />
          <span className={styles.cell}>
            <span className={styles.strong}>{row.name}</span>
            <span className={styles.small}>{row.jobTitle}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'manager',
      header: 'Manager',
      hideBelow: 900,
      render: (row) => row.managerName ?? 'None',
    },
    { key: 'day', header: 'Day', render: (row) => Math.max(row.day, 0) },
    {
      key: 'confirmed',
      header: 'Confirmed',
      hideBelow: 640,
      render: (row) => `${row.counts.confirmed} of ${row.counts.outcomes}`,
    },
    {
      key: 'review',
      header: 'Last review',
      hideBelow: 900,
      render: lastReview,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Pill size="sm" tone={LIST_STATUS[row.status].tone}>
          {LIST_STATUS[row.status].label}
        </Pill>
      ),
    },
    {
      key: 'why',
      header: 'Why it is flagged',
      hideBelow: 768,
      render: (row) => row.why,
    },
  ]

  const stats = list?.stats

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Onboarding' },
        ]}
      />
      <PageHero
        compact
        title="Onboarding"
        lead="Everyone in their first 90 days, and who needs attention today."
        actions={
          !isDepartmentAdmin && (
            <Button
              variant="outline"
              pill
              onClick={() => navigate(peoplePaths.onboardingTemplates)}>
              Onboarding templates
            </Button>
          )
        }
      />
      {hasError && !list ? (
        <EmptyState
          title="We could not load onboarding"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <>
          {stats && (
            <StatGrid columns={4}>
              <StatCard label="In onboarding" value={stats.inOnboarding} />
              <StatCard label="Plan not sent" value={stats.notSent} />
              <StatCard
                label="Waiting for the hire's answer"
                value={stats.waiting}
              />
              <StatCard label="At risk or off track" value={stats.atRisk} />
            </StatGrid>
          )}
          <PagePanel flush>
            <div className={styles.toolbar}>
              {list && (
                <div className={styles.row}>
                  {FILTERS.map((chip) => (
                    <FilterChip
                      key={chip.value}
                      active={filter === chip.value}
                      onClick={() => {
                        setFilter(chip.value)
                        setPage(1)
                      }}>
                      {chip.label} {list.counts[chip.value]}
                    </FilterChip>
                  ))}
                </div>
              )}
              <FilterBar
                fields={fields}
                filters={filters}
                defaultFilters={{ q: '' }}
                ariaLabel="Filter onboarding"
                onChange={(next) => {
                  setFilters(next)
                  setPage(1)
                }}
              />
            </div>
            <DataTable
              columns={columns}
              data={list?.rows ?? []}
              getRowKey={(row) => row.staffId}
              ariaLabel="People in onboarding"
              showRowNumber={false}
              isLoading={isLoading && !list}
              onRowClick={(row) => navigate(onboardingTabPath(row.staffId))}
              stackOnMobile
              emptyState={
                <EmptyState
                  title="No one here"
                  description="People appear here for their first 90 days."
                />
              }
            />
            {list && list.total > PAGE_SIZE && (
              <div className={styles.footer}>
                <Pagination
                  totalItems={list.total}
                  itemsPerPage={PAGE_SIZE}
                  currentPage={page}
                  onPageChange={setPage}
                />
              </div>
            )}
          </PagePanel>
          <p className={styles.small}>
            Flags come from dates, statuses and ratings that people entered.
            They are never an AI score.
          </p>
        </>
      )}
    </PageShell>
  )
}
