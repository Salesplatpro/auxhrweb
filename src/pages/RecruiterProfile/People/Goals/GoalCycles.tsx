import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill, PillTone } from '@/components/ui/Pill'
import { GoalCycle } from '@/features/people/goalTypes'
import { useGoalCycles } from '@/features/people/hooks/useGoals'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import { deleteGoalCycle } from '@/features/people/services/goalService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { FRAMEWORKS } from '@/features/people/utils/goalFrameworks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { CopyCycleDialog } from './CopyCycleDialog'
import { FeedbackQuestionsDialog } from './FeedbackQuestionsDialog'
import styles from './Goals.module.scss'

const stateOf = (cycle: GoalCycle): { label: string; tone: PillTone } => {
  if (cycle.status === 'draft') return { label: 'Draft', tone: 'neutral' }
  if (cycle.finished) return { label: 'Finished', tone: 'violet' }
  return { label: 'Running', tone: 'success' }
}

const templateOf = (cycle: GoalCycle) =>
  [
    FRAMEWORKS[cycle.framework].short,
    ...cycle.overrides.map(
      (override) =>
        `${override.departmentName} uses ${
          FRAMEWORKS[override.framework].short
        }`,
    ),
  ].join(', ')

export const GoalCycles = () => {
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()
  const { cycles, isLoading, hasError, mutate } = useGoalCycles(organizationId)
  const [copying, setCopying] = useState<GoalCycle | null>(null)
  const [deleting, setDeleting] = useState<GoalCycle | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [editingQuestions, setEditingQuestions] = useState(false)

  const remove = async () => {
    if (!organizationId || !deleting) return
    setIsDeleting(true)
    try {
      await deleteGoalCycle(organizationId, deleting.id)
      notify('success', `${deleting.name} was deleted.`)
      setDeleting(null)
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not delete the draft.'))
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: ColumnDef<GoalCycle>[] = [
    {
      key: 'name',
      header: 'Cycle',
      render: (cycle) => (
        <span className={styles.cellStack}>
          <span className={styles.strong}>{cycle.name}</span>
          <span className={styles.muted}>
            {formatDateOnly(cycle.startsOn)} to {formatDateOnly(cycle.endsOn)}
          </span>
        </span>
      ),
    },
    { key: 'template', header: 'Template', render: templateOf },
    {
      key: 'applies',
      header: 'Applies to',
      hideBelow: 900,
      render: (cycle) =>
        cycle.wholeCompany
          ? 'Whole company'
          : cycle.departments.map((department) => department.name).join(', '),
    },
    {
      key: 'status',
      header: 'Status',
      render: (cycle) => {
        const state = stateOf(cycle)
        return (
          <Pill tone={state.tone} size="sm">
            {state.label}
          </Pill>
        )
      },
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (cycle) => (
        <span className={styles.rowActions}>
          {cycle.status === 'draft' ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleting(cycle)}>
                Delete
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(peoplePaths.editGoalCycle(cycle.id))}>
                Continue setup
              </Button>
            </>
          ) : (
            <>
              {cycle.finished && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCopying(cycle)}>
                  Copy
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(peoplePaths.goalCycleReview(cycle.id))}>
                Review
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(peoplePaths.goalTree(cycle.id))}>
                Goal tree
              </Button>
            </>
          )}
        </span>
      ),
    },
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Goal cycles' },
        ]}
      />
      <PageHero
        compact
        title="Goal cycles"
        lead="Each cycle has dates, one goal template and the people it applies to. Staff set their goals inside the cycle that covers them."
        actions={
          <>
            <Button
              variant="outline"
              pill
              disabled={!organizationId}
              onClick={() => setEditingQuestions(true)}>
              Feedback questions
            </Button>
            <Button
              variant="outline"
              pill
              onClick={() => navigate(peoplePaths.connectedTools)}>
              Connected tools
            </Button>
            <Button
              variant="ink"
              pill
              onClick={() => navigate(peoplePaths.newGoalCycle)}>
              New cycle
            </Button>
          </>
        }
      />
      {organizationId && (
        <FeedbackQuestionsDialog
          organizationId={organizationId}
          open={editingQuestions}
          onClose={() => setEditingQuestions(false)}
        />
      )}
      <PagePanel flush>
        <DataTable
          ariaLabel="Goal cycles"
          columns={columns}
          data={cycles}
          isLoading={isLoading}
          getRowKey={(cycle) => cycle.id}
          stackOnMobile
          emptyState={
            hasError ? (
              <EmptyState
                title="We could not load the goal cycles"
                description="Check your connection and try again."
                action={
                  <Button onClick={() => void mutate()}>Try again</Button>
                }
              />
            ) : (
              <EmptyState
                title="No goal cycles yet"
                description="Set up a cycle so that staff can propose goals and managers can approve them."
                action={
                  <Button onClick={() => navigate(peoplePaths.newGoalCycle)}>
                    Set up a goal cycle
                  </Button>
                }
              />
            )
          }
        />
      </PagePanel>
      {organizationId && (
        <CopyCycleDialog
          organizationId={organizationId}
          cycle={copying}
          onClose={() => setCopying(null)}
          onCopied={(cycle) => {
            setCopying(null)
            void mutate()
            navigate(peoplePaths.editGoalCycle(cycle.id))
          }}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        description="The draft is removed. Nobody has set goals in it yet."
        confirmLabel="Delete draft"
        variant="danger"
        isConfirming={isDeleting}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove()}
      />
    </PageShell>
  )
}
