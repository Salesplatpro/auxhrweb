import React, { useEffect, useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { CycleGoal } from '../../goalTypes'
import { changeGoal } from '../../services/goalService'

/** PM-GOAL-09: a manager changes an approved goal. The reason is kept with each old and new value. */
export const ChangeGoalDialog: React.FC<{
  base: string
  goal: CycleGoal | null
  onClose: () => void
  onChanged: (goal: CycleGoal) => void
}> = ({ base, goal, onClose, onChanged }) => {
  const [title, setTitle] = useState('')
  const [dueOn, setDueOn] = useState('')
  const [targets, setTargets] = useState<Record<string, string>>({})
  const [reason, setReason] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!goal) return
    setTitle(goal.title)
    setDueOn(goal.dueOn)
    setTargets(
      Object.fromEntries(
        goal.measures.map((measure) => [
          measure.id,
          String(measure.targetValue),
        ]),
      ),
    )
    setReason('')
    setProblem(null)
  }, [goal])

  const save = async () => {
    if (!goal) return
    const keyResults = goal.measures.map((measure) => ({
      id: measure.id,
      targetValue: Number((targets[measure.id] ?? '').replace(/,/g, '')),
    }))
    if (!title.trim()) return setProblem('The goal needs a title.')
    if (keyResults.some((result) => !Number.isFinite(result.targetValue))) {
      return setProblem('Enter every target as a number.')
    }
    if (!reason.trim()) return setProblem('Say why the goal is changing.')
    setSaving(true)
    try {
      const changed = await changeGoal(base, goal.id, {
        version: goal.version,
        title: title.trim(),
        dueOn,
        keyResults,
        reason: reason.trim(),
      })
      notify('success', 'Goal changed. The owner has been told why.')
      onChanged(changed)
    } catch (err) {
      setProblem(getErrorMessage(err, 'We could not change the goal.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open={!!goal}
      title="Change an approved goal"
      description="The owner sees the old and new values with your reason."
      confirmLabel="Save change"
      variant="ink"
      isConfirming={saving}
      onCancel={onClose}
      onConfirm={() => void save()}>
      {problem && <Alert variant="error">{problem}</Alert>}
      {goal?.changeRequestNote && (
        <Alert variant="info" title="The owner asked for a change">
          {goal.changeRequestNote}
        </Alert>
      )}
      <TextInput
        title="Goal"
        label="Goal"
        name="change-title"
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TextInput
        title="Due date"
        label="Due date"
        name="change-due"
        type="date"
        value={dueOn}
        onChange={(event) => setDueOn(event.target.value)}
      />
      {goal?.measures.map((measure) => (
        <TextInput
          key={measure.id}
          title={`Target for ${measure.measure ?? measure.title}`}
          label={`Target for ${measure.measure ?? measure.title}`}
          name={`change-target-${measure.id}`}
          inputMode="decimal"
          endAdornment={measure.unit ?? undefined}
          value={targets[measure.id] ?? ''}
          onChange={(event) =>
            setTargets((current) => ({
              ...current,
              [measure.id]: event.target.value,
            }))
          }
        />
      ))}
      <TextArea
        title="Reason"
        name="change-reason"
        rows={3}
        maxLength={500}
        placeholder="For example, the team agreed a tighter target in our one-to-one."
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
    </ConfirmDialog>
  )
}
