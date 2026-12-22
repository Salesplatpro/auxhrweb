import React, { useState } from 'react'

import { TextInput } from '@/components/forms/TextInput'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import styles from '@/features/people/components/goals/Goals.module.scss'
import { CycleGoal, KeyResult } from '@/features/people/goalTypes'
import {
  saveSourceNote,
  updateKeyResult,
} from '@/features/people/services/goalService'
import { measureNow } from '@/features/people/utils/cycleGoalForm'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import {
  GOAL_STATUS,
  PERSPECTIVE_LABELS,
} from '@/features/people/utils/goalFrameworks'
import { formatTimeAgo } from '@/utils/calculateDaysFromCreation'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

const statusLine = (goal: CycleGoal, approverName: string | null) => {
  const sent = goal.submittedAt ? formatDateOnly(goal.submittedAt) : null
  if (goal.status === 'approved') {
    return `Approved by ${
      goal.approvedByName ?? 'your manager'
    } on ${formatDateOnly(goal.approvedAt)}`
  }
  if (goal.status === 'submitted') {
    return `Submitted ${sent}, waiting for ${approverName ?? 'HR'}`
  }
  if (goal.status === 'returned') return sent ? `Submitted ${sent}` : null
  return 'Not sent yet'
}

const sourceLine = (measure: KeyResult) => {
  if (measure.source !== 'connected') return 'Entered by you'
  const tool = measure.sourceLabel ?? 'a connected tool'
  if (!measure.sourceSyncedAt)
    return `Waiting for the first number from ${tool}`
  const line = `From ${tool}, ${formatTimeAgo(measure.sourceSyncedAt)}`
  return measure.sourceStale
    ? `${line}. ${tool} did not answer on the last refresh, so this is its last number.`
    : line
}

export type GoalAction = 'edit' | 'submit' | 'withdraw' | 'delete' | 'history'

/** One goal on My goals. Its numbers can be updated once it is approved. */
export const GoalCard: React.FC<{
  staffId: string
  goal: CycleGoal
  approverName: string | null
  busy: boolean
  extra?: React.ReactNode
  onAction: (action: GoalAction, goal: CycleGoal) => void
  onUpdated: (goal: CycleGoal) => void
}> = ({ staffId, goal, approverName, busy, extra, onAction, onUpdated }) => {
  const [editing, setEditing] = useState<KeyResult | null>(null)
  const [value, setValue] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [noting, setNoting] = useState<KeyResult | null>(null)
  const [sourceNote, setSourceNote] = useState('')
  const approved = goal.status === 'approved'
  const open = approved && !goal.completedAt
  const status = goal.completedAt
    ? { label: 'Complete', tone: 'success' as const }
    : GOAL_STATUS[goal.status]

  const startUpdate = (measure: KeyResult) => {
    setEditing(measure)
    setValue(String(measure.currentValue))
    setNote('')
  }

  const saveValue = async () => {
    if (!editing) return
    const number = Number(value.trim().replace(/,/g, ''))
    if (!value.trim() || !Number.isFinite(number)) {
      notify('error', 'Enter the number as digits.')
      return
    }
    setSaving(true)
    try {
      const updated = await updateKeyResult(
        staffId,
        goal.id,
        editing.id,
        number,
        note.trim() || null,
      )
      setEditing(null)
      onUpdated(updated)
      notify('success', 'Progress saved.')
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save the number.'))
    } finally {
      setSaving(false)
    }
  }

  const startNote = (measure: KeyResult) => {
    setNoting(measure)
    setSourceNote(measure.sourceNote ?? '')
  }

  const saveNote = async () => {
    if (!noting) return
    setSaving(true)
    try {
      const updated = await saveSourceNote(
        staffId,
        goal.id,
        noting.id,
        sourceNote.trim() || null,
      )
      setNoting(null)
      onUpdated(updated)
      notify('success', 'Note saved.')
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save the note.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className={styles.goal} aria-label={goal.title}>
      <header className={styles.goalHead}>
        <span className={styles.goalTitle}>
          <span className={styles.strong}>{goal.title}</span>
          <span className={styles.muted}>
            {[
              statusLine(goal, approverName),
              goal.perspective ? PERSPECTIVE_LABELS[goal.perspective] : null,
              goal.visibility === 'private' ? 'Private' : null,
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </span>
        <span className={styles.goalStatus}>
          <Pill tone={status.tone} size="sm">
            {status.label}
          </Pill>
          {approved && (
            <span className={styles.strong}>{goal.progress}% overall</span>
          )}
          {goal.rollUp && (
            <span className={styles.muted}>
              Rolled up from {goal.rolledUpFrom}{' '}
              {goal.rolledUpFrom === 1 ? 'goal' : 'goals'}
            </span>
          )}
        </span>
      </header>

      {goal.status === 'returned' && goal.returnNote && (
        <p className={styles.returned}>
          {goal.returnedByName ?? 'Your manager'} asked for changes:{' '}
          {goal.returnNote}
        </p>
      )}
      {goal.changeRequestNote && (
        <p className={styles.muted}>
          You asked for a change: {goal.changeRequestNote}
        </p>
      )}

      <ul className={styles.measures}>
        {goal.measures.map((measure) => (
          <li key={measure.id} className={styles.measure}>
            <span className={styles.goalTitle}>
              <span>{measure.title}</span>
              {approved && (
                <span className={styles.muted}>{sourceLine(measure)}</span>
              )}
              {measure.source === 'connected' && measure.sourceNote && (
                <span className={styles.muted}>Note: {measure.sourceNote}</span>
              )}
            </span>
            <span className={styles.measureNow}>{measureNow(measure)}</span>
            {open && !goal.rollUp && measure.source === 'entered' && (
              <Button
                variant="ghost"
                size="sm"
                disabled={!!editing}
                onClick={() => startUpdate(measure)}>
                Update
              </Button>
            )}
            {open && measure.source === 'connected' && (
              <Button
                variant="ghost"
                size="sm"
                disabled={!!noting}
                onClick={() => startNote(measure)}>
                {measure.sourceNote ? 'Edit note' : 'Add a note'}
              </Button>
            )}
          </li>
        ))}
      </ul>

      {editing && (
        <div className={styles.update}>
          <span className={styles.strong}>Update: {editing.title}</span>
          <div className={styles.numbers}>
            <TextInput
              title={`${editing.measure ?? editing.title} now`}
              label={`${editing.measure ?? editing.title} now`}
              name={`value-${editing.id}`}
              inputMode="decimal"
              value={value}
              endAdornment={editing.unit ?? undefined}
              onChange={(event) => setValue(event.target.value)}
            />
            <TextInput
              title="Comment (optional)"
              label="Comment (optional)"
              name={`note-${editing.id}`}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          <div className={styles.actions}>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              variant="ink"
              loading={saving}
              onClick={() => void saveValue()}>
              Save progress
            </Button>
          </div>
        </div>
      )}

      {noting && (
        <div className={styles.update}>
          <span className={styles.strong}>Note: {noting.title}</span>
          <span className={styles.muted}>
            The number comes from {noting.sourceLabel ?? 'a connected tool'} and
            can&apos;t be typed over. Say what is behind it.
          </span>
          <TextInput
            title="Note"
            label="Note"
            name={`source-note-${noting.id}`}
            maxLength={500}
            value={sourceNote}
            onChange={(event) => setSourceNote(event.target.value)}
          />
          <div className={styles.actions}>
            <Button variant="outline" onClick={() => setNoting(null)}>
              Cancel
            </Button>
            <Button
              variant="ink"
              loading={saving}
              onClick={() => void saveNote()}>
              Save note
            </Button>
          </div>
        </div>
      )}

      <footer className={styles.actions}>
        {goal.status === 'draft' && (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onAction('delete', goal)}>
              Delete
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onAction('edit', goal)}>
              Edit
            </Button>
            <Button
              variant="ink"
              size="sm"
              disabled={busy}
              onClick={() => onAction('submit', goal)}>
              Submit for approval
            </Button>
          </>
        )}
        {goal.status === 'submitted' && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onAction('edit', goal)}>
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onAction('withdraw', goal)}>
              Withdraw
            </Button>
          </>
        )}
        {goal.status === 'returned' && (
          <Button
            variant="ink"
            size="sm"
            disabled={busy}
            onClick={() => onAction('edit', goal)}>
            Edit and resubmit
          </Button>
        )}
        {approved && extra}
        {approved && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAction('history', goal)}>
            History and changes
          </Button>
        )}
      </footer>
    </article>
  )
}
