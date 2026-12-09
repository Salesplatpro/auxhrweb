import React, { useState } from 'react'

import { Select } from '@/components/forms/Select'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'

import { usePlanChange } from '../../hooks/useOnboarding'
import {
  OnboardingPlan,
  OutcomeStatus,
  PlanOutcome,
} from '../../onboardingTypes'
import {
  addNote,
  editNote,
  setOutcomeStatus,
} from '../../services/onboardingService'
import { formatDateOnly } from '../../utils/formatDate'
import { plural } from '../../utils/ladder'
import { firstNameOf } from '../../utils/nameParts'
import {
  answerOf,
  answerPill,
  daysSince,
  dueDayLabel,
  groupByDueDay,
  LIST_STATUS,
  OUTCOME_STATUS,
  OUTCOME_STATUS_OPTIONS,
  reviewName,
  slotLine,
  slotTone,
} from '../../utils/onboardingLabels'
import { NoteThread } from './NoteThread'
import styles from './Onboarding.module.scss'

const countNotes = (outcome: PlanOutcome) =>
  outcome.notes.reduce((sum, note) => sum + 1 + note.replies.length, 0)

const answerLine = (outcome: PlanOutcome, first: string) => {
  const answer = answerOf(outcome)
  if (answer === 'understood' && outcome.answer) {
    return `Understood by ${first} on ${formatDateOnly(outcome.answer.at)}`
  }
  if (answer === 'clarity' && outcome.answer) {
    return `Question waiting ${plural(daysSince(outcome.answer.at), 'day')}`
  }
  return 'Not answered yet'
}

interface RowProps {
  outcome: PlanOutcome
  first: string
  base: string
  readOnly: boolean
  onPlan: (plan: OnboardingPlan) => Promise<unknown>
}

const OutcomeRow: React.FC<RowProps> = ({
  outcome,
  first,
  base,
  readOnly,
  onPlan,
}) => {
  const [open, setOpen] = useState(false)
  const { run } = usePlanChange(onPlan)
  const pill = answerPill(outcome)
  const status = OUTCOME_STATUS[outcome.status]
  const notes = countNotes(outcome)

  const saveStatus = (value: OutcomeStatus) =>
    void run(
      () => setOutcomeStatus(base, outcome.id, value, null),
      'We could not save the status.',
      'Status saved',
    )

  return (
    <li>
      <div className={styles.cell}>
        <span className={styles.strong}>{outcome.title}</span>
        <span className={styles.small}>{answerLine(outcome, first)}</span>
        {outcome.proposedStatus && (
          <span className={styles.small}>
            {first} says {OUTCOME_STATUS[outcome.proposedStatus].label}. Waiting
            for you to confirm.
          </span>
        )}
      </div>
      <div className={styles.row}>
        <Pill size="sm" tone={pill.tone}>
          {pill.label}
        </Pill>
        {outcome.inForce && (
          <Pill size="sm" tone={status.tone}>
            {status.label}
          </Pill>
        )}
        {!readOnly && outcome.proposedStatus && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => saveStatus(outcome.proposedStatus!)}>
            Confirm {OUTCOME_STATUS[outcome.proposedStatus].label}
          </Button>
        )}
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => setOpen((value) => !value)}>
          {open ? 'Hide notes' : `Notes (${notes})`}
        </button>
      </div>
      {open && (
        <div className={styles.expanded}>
          {!readOnly && outcome.inForce && (
            <Select
              label="Status"
              name={`status-${outcome.id}`}
              options={OUTCOME_STATUS_OPTIONS}
              value={outcome.status}
              onChange={(value) => saveStatus(value as OutcomeStatus)}
            />
          )}
          <NoteThread
            notes={outcome.notes}
            outcomeId={outcome.id}
            asTalent={false}
            readOnly={readOnly}
            onAdd={async (input) =>
              !!(await run(
                () => addNote(base, input),
                'We could not add the note.',
              ))
            }
            onEdit={async (noteId, text) =>
              !!(await run(
                () => editNote(base, noteId, text),
                'We could not save the note.',
              ))
            }
          />
        </div>
      )}
    </li>
  )
}

interface OutcomesPanelProps {
  plan: OnboardingPlan
  base: string
  readOnly: boolean
  onPlan: (plan: OnboardingPlan) => Promise<unknown>
  onEditPlan: () => void
  onOpenReview: (day: number) => void
}

/** E1: what the hire has confirmed, their questions, and the reviews. */
export const OutcomesPanel: React.FC<OutcomesPanelProps> = ({
  plan,
  base,
  readOnly,
  onPlan,
  onEditPlan,
  onOpenReview,
}) => {
  const first = firstNameOf(plan.staffName)
  const outcomes = plan.outcomes.filter((outcome) => !outcome.withdrawnAt)
  const nextReview = plan.checkins.find((slot) => slot.status !== 'done')
  const status =
    plan.flags.length === 0
      ? null
      : LIST_STATUS[
          plan.flags.some((flag) => flag.severity === 'off_track')
            ? 'off_track'
            : 'at_risk'
        ]

  return (
    <div className={styles.stack}>
      <PagePanel
        title="Expected outcomes"
        hint={
          plan.sentAt
            ? `What ${first} has confirmed. Reviews use only confirmed outcomes.`
            : `The plan is not sent yet. ${first} sees nothing until you send it.`
        }
        action={
          !readOnly && (
            <div className={styles.row}>
              <Button size="sm" variant="outline" onClick={onEditPlan}>
                {plan.sentAt ? 'Edit plan' : 'Review and send'}
              </Button>
              {plan.sentAt && nextReview && (
                <Button
                  size="sm"
                  variant="ink"
                  onClick={() => onOpenReview(nextReview.day)}>
                  Add review
                </Button>
              )}
            </div>
          )
        }>
        <div className={styles.stack}>
          <div className={styles.row}>
            <Pill size="sm" tone="neutral">
              Day {Math.max(plan.day, 0)} of {plan.lengthDays}
            </Pill>
            {plan.sentAt && (
              <Pill size="sm" tone="neutral">
                Plan version {plan.version}
              </Pill>
            )}
            <Pill size="sm" tone="neutral">
              {plan.counts.confirmed} of {plan.counts.outcomes} confirmed
            </Pill>
            {status && (
              <Pill size="sm" tone={status.tone}>
                {status.label}
              </Pill>
            )}
          </div>
          {plan.flags.map((flag) => (
            <p key={flag.rule} className={styles.small}>
              {flag.text}
            </p>
          ))}
          {outcomes.length === 0 ? (
            <p className={styles.muted}>No outcomes yet.</p>
          ) : (
            groupByDueDay(outcomes).map(({ dueDay, rows }) => (
              <section key={dueDay} className={styles.group}>
                <p className={styles.strong}>{dueDayLabel(dueDay)}</p>
                <ul className={styles.list}>
                  {rows.map((outcome) => (
                    <OutcomeRow
                      key={outcome.id}
                      outcome={outcome}
                      first={first}
                      base={base}
                      readOnly={readOnly || !!plan.closedAt}
                      onPlan={onPlan}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </PagePanel>
      {plan.sentAt && (
        <PagePanel title="Reviews">
          <ul className={styles.list}>
            {plan.checkins.map((slot) => (
              <li key={slot.day}>
                <div className={styles.cell}>
                  <span className={styles.strong}>{reviewName(slot.day)}</span>
                  <span className={styles.small}>
                    {slot.sharedAt
                      ? `Shared ${formatDateOnly(slot.sharedAt)} by ${
                          slot.authorName ?? 'someone'
                        }${slot.writtenAsHr ? ', written as HR' : ''}`
                      : slot.hasDraft
                      ? 'Draft saved'
                      : slotLine(slot)}
                  </span>
                </div>
                <div className={styles.row}>
                  <Pill size="sm" tone={slotTone(slot)}>
                    {slotLine(slot)}
                  </Pill>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenReview(slot.day)}>
                    {slot.sharedAt || readOnly ? 'Open' : 'Write review'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </PagePanel>
      )}
    </div>
  )
}
