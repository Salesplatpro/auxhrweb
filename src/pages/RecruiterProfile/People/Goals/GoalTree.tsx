import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Avatar, Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { useDepartmentList } from '@/features/organizations/hooks/useCompanyDetails'
import { GoalTreeRow } from '@/features/people/goalTypes'
import {
  useGoalCycle,
  useGoalCycles,
  useGoalTree,
} from '@/features/people/hooks/useGoals'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  FRAMEWORKS,
  goalStatusPill,
  SCOPE_LABELS,
} from '@/features/people/utils/goalFrameworks'
import { nameParts } from '@/features/people/utils/nameParts'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'

import styles from './Goals.module.scss'

const ALL = 'all'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'approved', label: 'Approved' },
  { value: 'waiting', label: 'Waiting for approval' },
]

/** PMS-08 and PM-GOAL-05: how company priorities break down into team and personal goals. */
export const GoalTree = () => {
  const navigate = useNavigate()
  const { cycleId } = useParams<{ cycleId: string }>()
  const { organizationId } = usePeopleAccess()
  const { cycles } = useGoalCycles(organizationId)
  const { cycle } = useGoalCycle(organizationId, cycleId ?? null)
  const { departments } = useDepartmentList(organizationId ?? '')
  const [departmentId, setDepartmentId] = useState<string>(ALL)
  const [status, setStatus] = useState('all')
  const { tree, isLoading, hasError, mutate } = useGoalTree(
    organizationId,
    cycleId ?? null,
    { departmentId: departmentId === ALL ? null : departmentId, status },
  )

  const started = cycles.filter((item) => item.status !== 'draft')
  const cycleOptions = [
    ...(cycle && !started.some((item) => item.id === cycle.id) ? [cycle] : []),
    ...started,
  ].map((item) => ({ value: item.id, label: item.name }))

  const columns: ColumnDef<GoalTreeRow>[] = [
    {
      key: 'goal',
      header: 'Goal',
      render: (row) => (
        <span
          className={styles.treeGoal}
          style={{ paddingLeft: `calc(${row.depth} * var(--space-5))` }}>
          <span className={styles.label}>{SCOPE_LABELS[row.scope]}</span>
          <span className={styles.strong}>{row.title}</span>
        </span>
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      hideBelow: 700,
      render: (row) => {
        const { firstName, lastName } = nameParts(row.ownerName)
        return (
          <span className={styles.owner}>
            <Avatar firstName={firstName} lastName={lastName} size="sm" />
            {row.ownerName}
          </span>
        )
      },
    },
    {
      key: 'framework',
      header: 'Framework',
      hideBelow: 900,
      render: (row) => FRAMEWORKS[row.framework].short,
    },
    {
      key: 'progress',
      header: 'Progress',
      align: 'right',
      render: (row) => `${row.progress}%`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const pill = goalStatusPill(row)
        return (
          <Pill tone={pill.tone} size="sm">
            {pill.label}
          </Pill>
        )
      },
    },
  ]

  const exportTree = () => {
    if (!tree) return
    exportRowsToCsv(
      [
        'Level',
        'Goal',
        'Parent goal',
        'Owner',
        'Framework',
        'Progress',
        'Status',
      ],
      tree.rows.map((row) => [
        SCOPE_LABELS[row.scope],
        row.title,
        tree.rows.find((other) => other.id === row.parentGoalId)?.title ?? '',
        row.ownerName,
        FRAMEWORKS[row.framework].short,
        `${row.progress}%`,
        goalStatusPill(row).label,
      ]),
      `${tree.cycle.name} goal tree.csv`,
    )
  }

  const stats = tree?.stats
  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Goal cycles', to: peoplePaths.goalCycles },
          { label: tree?.cycle.name ?? cycle?.name ?? 'Cycle' },
          { label: 'Goal tree' },
        ]}
      />
      <PageHero
        compact
        title="Goal tree"
        lead="How company priorities break down into department, team and personal goals."
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => navigate(peoplePaths.strategyMap(cycleId ?? ''))}>
              Strategy map
            </Button>
            <Button
              variant="outline"
              disabled={!tree || tree.rows.length === 0}
              onClick={exportTree}>
              Export
            </Button>
          </>
        }
      />
      <div className={styles.filters}>
        <Select
          label="Cycle"
          name="tree-cycle"
          options={cycleOptions}
          value={cycleId ?? null}
          onChange={(value) => navigate(peoplePaths.goalTree(value))}
        />
        <Select
          label="Department"
          name="tree-department"
          options={[
            { value: ALL, label: 'Whole company' },
            ...departments.map((department) => ({
              value: department.id,
              label: department.name,
            })),
          ]}
          value={departmentId}
          onChange={setDepartmentId}
        />
        <Select
          label="Status"
          name="tree-status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />
      </div>
      {stats && tree && (
        <StatGrid columns={4}>
          <StatCard
            label="Goals in this cycle"
            value={stats.total}
            caption={`${stats.companyAndDepartment} company and department, ${stats.teamAndPersonal} team and personal`}
          />
          <StatCard
            label="Approved"
            value={stats.approved}
            caption={`${stats.waiting} waiting for approval`}
          />
          <StatCard
            label="On track"
            value={`${stats.onTrack}%`}
            caption={`At risk ${stats.atRisk}%, behind ${stats.behind}%`}
          />
          <StatCard
            label="Average progress"
            value={`${stats.averageProgress}%`}
            caption={`Day ${tree.cycle.day} of ${tree.cycle.days}`}
          />
        </StatGrid>
      )}
      {tree?.truncated && (
        <Alert variant="info">
          This cycle has more goals than the tree can show at once. Filter by
          department to see the rest.
        </Alert>
      )}
      <PagePanel
        title="Goals by level"
        hint="Indented lines belong to the goal above them. Private goals are left out.">
        <DataTable
          ariaLabel="Goal tree"
          variant="plain"
          columns={columns}
          data={tree?.rows ?? []}
          isLoading={isLoading && !tree}
          getRowKey={(row) => row.id}
          stackOnMobile
          emptyState={
            hasError ? (
              <EmptyState
                title="We could not load the goal tree"
                description="Check your connection and try again."
                action={
                  <Button onClick={() => void mutate()}>Try again</Button>
                }
              />
            ) : (
              <EmptyState
                title="No goals yet"
                description="Goals appear here as people propose them in this cycle."
              />
            )
          }
        />
        {cycle && cycle.overrides.length > 0 && (
          <p className={styles.muted}>
            {cycle.overrides
              .map(
                (override) =>
                  `${override.departmentName} uses ${
                    FRAMEWORKS[override.framework].short
                  } for this cycle.`,
              )
              .join(' ')}{' '}
            Everyone else uses {FRAMEWORKS[cycle.framework].short}.
          </p>
        )}
      </PagePanel>
    </PageShell>
  )
}
