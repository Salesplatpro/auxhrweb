import React, { useEffect, useState } from 'react'
import { HiOutlineBars3, HiOutlineTrash } from 'react-icons/hi2'
import { useNavigate } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { Switch } from '@/components/ui/Switch'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useLadder } from '@/features/people/hooks/useStructure'
import { peoplePaths } from '@/features/people/paths'
import {
  approveLadderChange,
  rejectLadderChange,
  saveLadder,
} from '@/features/people/services/structureService'
import {
  GoalScope,
  LadderState,
  PendingLadderChange,
} from '@/features/people/structureTypes'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import {
  blankLevel,
  CHANGE_KIND_LABELS,
  EditableLevel,
  fromDefaults,
  GOAL_SCOPE_OPTIONS,
  ladderProblem,
  MAX_LEVEL_NAME,
  MAX_LEVELS,
  moveLevel,
  plural,
  sameLadder,
  toEditable,
  toProposed,
} from '@/features/people/utils/ladder'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { ExpertDialog } from './ExpertDialog'
import styles from './Levels.module.scss'

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })

const ApprovalCard: React.FC<{
  organizationId: string
  change: PendingLadderChange
  onDone: (state: LadderState) => void
}> = ({ organizationId, change, onDone }) => {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [pending, setPending] = useState<'approve' | 'reject' | null>(null)

  const decide = async (approve: boolean) => {
    if (!approve && !reason.trim()) {
      setError('Add a short note to say why you are rejecting the change.')
      return
    }
    setPending(approve ? 'approve' : 'reject')
    try {
      const state = approve
        ? await approveLadderChange(organizationId, change.id)
        : await rejectLadderChange(organizationId, change.id, reason.trim())
      notify('success', approve ? 'Change approved' : 'Change rejected')
      onDone(state)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save your decision.'))
    } finally {
      setPending(null)
    }
  }

  return (
    <PagePanel
      className={styles.approval}
      title="Change waiting for your approval"
      hint={`Asked by ${change.requestedByName} on ${formatDateOnly(
        change.createdAt,
      )} at ${timeOf(change.createdAt)}`}
      action={
        <Pill tone="warning" size="sm">
          Waiting for owner
        </Pill>
      }>
      <ul className={styles.changes}>
        {change.summary.map((line, index) => (
          <li key={`${line.kind}-${index}`}>
            <Pill tone="neutral" size="sm">
              {CHANGE_KIND_LABELS[line.kind]}
            </Pill>
            <span>{line.text}</span>
          </li>
        ))}
      </ul>
      <TextArea
        title="Reason for rejecting (needed only if you reject)"
        name="reject-reason"
        placeholder="Add a short note"
        rows={3}
        maxLength={1000}
        value={reason}
        error={error}
        onChange={(event) => {
          setReason(event.target.value)
          setError(undefined)
        }}
      />
      <div className={styles.actions}>
        <Button
          variant="outline"
          className={styles.reject}
          loading={pending === 'reject'}
          disabled={pending !== null}
          onClick={() => void decide(false)}>
          Reject change
        </Button>
        <Button
          variant="brand"
          loading={pending === 'approve'}
          disabled={pending !== null}
          onClick={() => void decide(true)}>
          Approve change
        </Button>
      </div>
    </PagePanel>
  )
}

export const Levels = () => {
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()
  const { ladder, isLoading, hasError, mutate } = useLadder(organizationId)
  const [levels, setLevels] = useState<EditableLevel[]>([])
  const [fromScratch, setFromScratch] = useState(false)
  const [expertOpen, setExpertOpen] = useState(false)
  const [dragging, setDragging] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    if (ladder) {
      setLevels(toEditable(ladder.levels))
      setFromScratch(false)
    }
  }, [ladder])

  const update = (index: number, change: Partial<EditableLevel>) => {
    setProblem(null)
    setLevels((current) =>
      current.map((level, at) =>
        at === index ? { ...level, ...change } : level,
      ),
    )
  }

  const move = (from: number, to: number) => {
    setProblem(null)
    setLevels((current) => moveLevel(current, from, to))
  }

  const afterSave = async (state: LadderState) => {
    await mutate(state, { revalidate: false })
  }

  const save = async () => {
    if (!organizationId || !ladder) return
    const found = ladderProblem(levels)
    if (found) {
      setProblem(found)
      return
    }
    setIsSaving(true)
    try {
      const result = await saveLadder(organizationId, {
        levels: toProposed(levels),
        ladderVersion: ladder.ladderVersion,
        ...(fromScratch ? { fromScratch: true } : {}),
      })
      notify(
        'success',
        result.applied
          ? 'Levels saved'
          : 'Sent to the company owner. The change applies after they approve it.',
      )
      await afterSave(result)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save the levels.'))
      await mutate()
    } finally {
      setIsSaving(false)
    }
  }

  const startScratch = (state: LadderState) => {
    setExpertOpen(false)
    void mutate(state, { revalidate: false }).then(() => {
      setLevels([blankLevel()])
      setFromScratch(true)
    })
  }

  const dropProps = (index: number) => ({
    onDragOver: (event: React.DragEvent) => {
      if (dragging !== null) event.preventDefault()
    },
    onDrop: (event: React.DragEvent) => {
      event.preventDefault()
      if (dragging !== null) move(dragging, index)
      setDragging(null)
    },
  })

  const columns: ColumnDef<EditableLevel>[] = [
    {
      key: 'handle',
      header: <span className={styles.srOnly}>Order</span>,
      render: (level, index) => (
        <div {...dropProps(index)}>
          <button
            type="button"
            draggable
            className={styles.handle}
            aria-label={`Move ${
              level.name || 'this level'
            }. Use the up and down arrow keys.`}
            onDragStart={() => setDragging(index)}
            onDragEnd={() => setDragging(null)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                move(index, index - 1)
              }
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                move(index, index + 1)
              }
            }}>
            <HiOutlineBars3 aria-hidden />
          </button>
        </div>
      ),
    },
    {
      key: 'rank',
      header: 'Rank',
      render: (_level, index) => <div {...dropProps(index)}>{index + 1}</div>,
    },
    {
      key: 'name',
      header: 'Level name',
      render: (level, index) => (
        <div {...dropProps(index)} className={styles.nameCell}>
          <TextInput
            title={`Level name, rank ${index + 1}`}
            label={`Level name, rank ${index + 1}`}
            name={`level-${level.key}`}
            value={level.name}
            maxLength={MAX_LEVEL_NAME}
            onChange={(event) => update(index, { name: event.target.value })}
          />
        </div>
      ),
    },
    {
      key: 'reports',
      header: 'Can have reports',
      render: (level, index) => (
        <div className={styles.toggle}>
          <Switch
            label={`${level.name || 'This level'} can have reports`}
            hideLabel
            checked={level.canHaveReports}
            onChange={(checked) => update(index, { canHaveReports: checked })}
          />
          <span>{level.canHaveReports ? 'Yes' : 'No'}</span>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Goal-setting scope',
      render: (level, index) => (
        <Select
          name={`scope-${level.key}`}
          options={GOAL_SCOPE_OPTIONS}
          value={level.goalScope}
          onChange={(value) => update(index, { goalScope: value as GoalScope })}
        />
      ),
    },
    {
      key: 'branch',
      header: 'Sees whole branch',
      render: (level, index) => (
        <div className={styles.toggle}>
          <Switch
            label={`${level.name || 'This level'} sees the whole branch`}
            hideLabel
            checked={level.fullBranchVisibility}
            onChange={(checked) =>
              update(index, { fullBranchVisibility: checked })
            }
          />
          <span>{level.fullBranchVisibility ? 'On' : 'Off'}</span>
        </div>
      ),
    },
    {
      key: 'ai',
      header: 'Weekly AI advice',
      render: (level, index) =>
        index === 0 ? (
          <div className={styles.noAi}>
            <span>No AI advice</span>
            <span className={styles.muted}>A human coach reviews</span>
          </div>
        ) : (
          <div className={styles.toggle}>
            <Switch
              label={`${level.name || 'This level'} gets weekly AI advice`}
              hideLabel
              checked={level.aiAdvice}
              onChange={(checked) => update(index, { aiAdvice: checked })}
            />
            <span>{level.aiAdvice ? 'On' : 'Off'}</span>
          </div>
        ),
    },
    {
      key: 'roles',
      header: 'Roles in level',
      render: (level, index) => (
        <div className={styles.rolesCell}>
          <span>{plural(level.roleCount, 'role')}</span>
          {level.roleCount === 0 && levels.length > 1 && (
            <button
              type="button"
              className={styles.remove}
              aria-label={`Remove ${level.name || 'this level'}`}
              onClick={() =>
                setLevels((current) => current.filter((_, at) => at !== index))
              }>
              <HiOutlineTrash aria-hidden />
            </button>
          )}
        </div>
      ),
    },
  ]

  const dirty = ladder
    ? fromScratch || !sameLadder(levels, ladder.levels)
    : false

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Org chart', to: peoplePaths.orgChart },
          { label: 'Levels' },
        ]}
      />
      <PageHero
        compact
        title="Set up your levels"
        lead="Levels decide who can have reports, who sets which goals and who sees a whole branch. Start from the default five levels, then change anything you need."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => navigate(peoplePaths.roleDescriptions)}>
              Role job descriptions
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(peoplePaths.adviceSettings)}>
              Weekly AI advice
            </Button>
            <Button variant="outline" onClick={() => setExpertOpen(true)}>
              Build from scratch
            </Button>
          </>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !ladder || !organizationId ? (
        <EmptyState
          title="We could not load your levels"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <>
          {ladder.pendingChange && ladder.isOwner && (
            <>
              <Alert variant="warning">
                You are the company owner.{' '}
                {ladder.pendingChange.requestedByName} asked to change the level
                ladder, and it only applies after you approve.
              </Alert>
              <ApprovalCard
                organizationId={organizationId}
                change={ladder.pendingChange}
                onDone={(state) => void afterSave(state)}
              />
            </>
          )}
          {ladder.pendingChange && !ladder.isOwner && (
            <Alert variant="info">
              A change asked for by {ladder.pendingChange.requestedByName} is
              waiting for the company owner. Saving again replaces it.
            </Alert>
          )}
          {ladder.isDefault && !fromScratch && (
            <Alert variant="info">
              You are starting from the default five levels. Rename, reorder or
              change any setting before you save.
            </Alert>
          )}
          <PagePanel
            title="Level ladder"
            hint="Rank 1 is the highest level. Two levels cannot share a rank, and a level that is in use cannot be deleted."
            action={
              <div className={styles.actions}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFromScratch(false)
                    setLevels(fromDefaults(ladder.defaults, levels))
                  }}>
                  Reset to default
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={levels.length >= MAX_LEVELS}
                  onClick={() =>
                    setLevels((current) => [...current, blankLevel()])
                  }>
                  Add level
                </Button>
              </div>
            }>
            <DataTable
              ariaLabel="Level ladder"
              columns={columns}
              data={levels}
              getRowKey={(level) => level.key}
              getRowClassName={(_level, index) =>
                dragging === index ? styles.dragging : ''
              }
              allowOverflow
            />
            {problem && <Alert variant="error">{problem}</Alert>}
            <div className={styles.footer}>
              <p className={styles.muted}>
                Executives never receive weekly AI advice. A human coach reviews
                their data instead.
              </p>
              <div className={styles.actions}>
                <Button
                  variant="outline"
                  disabled={isSaving}
                  onClick={() =>
                    dirty
                      ? setLevels(toEditable(ladder.levels))
                      : navigate(peoplePaths.orgChart)
                  }>
                  Cancel
                </Button>
                <Button
                  variant="ink"
                  pill
                  loading={isSaving}
                  disabled={!dirty}
                  onClick={() => void save()}>
                  Save levels
                </Button>
              </div>
            </div>
          </PagePanel>
          <PagePanel
            title="Build from scratch"
            hint="For organisational design experts. The builder opens only after you confirm that you are an expert in organisational structuring."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => setExpertOpen(true)}>
                Build from scratch
              </Button>
            }>
            {null}
          </PagePanel>
        </>
      )}
      {organizationId && (
        <ExpertDialog
          open={expertOpen}
          organizationId={organizationId}
          onCancel={() => setExpertOpen(false)}
          onOpened={startScratch}
        />
      )}
    </PageShell>
  )
}
