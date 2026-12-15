import React, { useState } from 'react'

import { TextArea } from '@/components/forms/TextArea'
import { Button } from '@/components/ui'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { CycleGoal } from '../../goalTypes'
import { returnGoal } from '../../services/goalService'
import { approveGoal } from '../../services/peopleService'
import { FRAMEWORKS, SCOPE_LABELS } from '../../utils/goalFrameworks'
import { firstNameOf } from '../../utils/nameParts'
import styles from './Goals.module.scss'

/** The key results and the parent link, as the approver sees them. */
export const GoalDetail: React.FC<{ goal: CycleGoal }> = ({ goal }) => (
  <div className={styles.detail}>
    <span className={styles.label}>
      {goal.framework === 'okr' ? 'Key results' : 'Measure'}
    </span>
    <ol className={styles.numbered}>
      {goal.measures.map((measure) => (
        <li key={measure.id}>
          {measure.title}
          {measure.measure && measure.measure !== measure.title
            ? `, ${measure.measure}`
            : ''}
          , from {measure.startValue} to {measure.targetValue}
          {measure.unit ? ` ${measure.unit}` : ''}
          {measure.weight !== null ? `, weight ${measure.weight}%` : ''}
        </li>
      ))}
    </ol>
    {goal.parentGoal && (
      <span className={styles.muted}>
        Linked to: {goal.parentGoal.title}, owned by {goal.parentGoal.ownerName}
      </span>
    )}
    {goal.companyPriority && (
      <span className={styles.muted}>
        Company priority: {goal.companyPriority.title}
      </span>
    )}
    <span className={styles.muted}>
      {SCOPE_LABELS[goal.scope]} goal, {FRAMEWORKS[goal.framework].short}
      {goal.visibility === 'private' ? ', private' : ''}
    </span>
  </div>
)

/** PMS-10: approve a goal, or send it back with a comment the owner sees. */
export const GoalReview: React.FC<{
  base: string
  goal: CycleGoal
  ownerName: string
  onDone: () => void
}> = ({ base, goal, ownerName, onDone }) => {
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [busy, setBusy] = useState<'approve' | 'return' | null>(null)

  const act = async (action: 'approve' | 'return') => {
    if (action === 'return' && !comment.trim()) {
      setError('Add a short note so they know what to change.')
      return
    }
    setBusy(action)
    try {
      if (action === 'approve') {
        await approveGoal(base, goal.id, goal.version)
        notify('success', `${firstNameOf(ownerName)}'s goal is approved.`)
      } else {
        await returnGoal(base, goal, comment.trim())
        notify('success', `Sent back to ${firstNameOf(ownerName)} for changes.`)
      }
      setComment('')
      onDone()
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save your decision.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className={styles.review}>
      <TextArea
        title="Comment (required if you ask for changes)"
        name={`comment-${goal.id}`}
        rows={2}
        maxLength={500}
        placeholder={`Add a short note for ${firstNameOf(ownerName)}`}
        value={comment}
        error={error}
        onChange={(event) => {
          setComment(event.target.value)
          setError(undefined)
        }}
      />
      <div className={styles.actions}>
        <Button
          variant="outline"
          loading={busy === 'return'}
          disabled={busy !== null}
          onClick={() => void act('return')}>
          Ask for changes
        </Button>
        <Button
          variant="ink"
          loading={busy === 'approve'}
          disabled={busy !== null}
          onClick={() => void act('approve')}>
          Approve goal
        </Button>
      </div>
    </div>
  )
}
