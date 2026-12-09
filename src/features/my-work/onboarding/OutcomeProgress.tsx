import React, { useState } from 'react'

import { Select } from '@/components/forms/Select'
import { PagePanel } from '@/components/layout/PagePanel'
import { Pill } from '@/components/ui/Pill'
import { NoteComposer } from '@/features/people/components/onboarding/NoteThread'
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { useMyPlan, usePlanChange } from '@/features/people/hooks/useOnboarding'
import { OutcomeStatus, PlanOutcome } from '@/features/people/onboardingTypes'
import {
  addNote,
  myPlanKey,
  proposeOutcomeStatus,
} from '@/features/people/services/onboardingService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { firstNameOf } from '@/features/people/utils/nameParts'
import {
  answerOf,
  NOTE_TAGS,
  OUTCOME_STATUS_OPTIONS,
} from '@/features/people/utils/onboardingLabels'

import { useMyPlanUpdate } from './AnswerOutcome'

const latestOwnNote = (outcome: PlanOutcome) =>
  [...outcome.notes].reverse().find((note) => note.authorRole === 'talent')

const OutcomeLine: React.FC<{
  outcome: PlanOutcome
  staffId: string
  manager: string
}> = ({ outcome, staffId, manager }) => {
  const [adding, setAdding] = useState(false)
  const { run } = usePlanChange(useMyPlanUpdate(staffId))
  const note = latestOwnNote(outcome)
  return (
    <section className={styles.group}>
      <div className={styles.between}>
        <span className={styles.strong}>{outcome.title}</span>
        <Select
          label="Status"
          name={`report-status-${outcome.id}`}
          options={OUTCOME_STATUS_OPTIONS}
          value={outcome.proposedStatus ?? outcome.status}
          onChange={(value) =>
            void run(
              () =>
                proposeOutcomeStatus(
                  staffId,
                  outcome.id,
                  value as OutcomeStatus,
                ),
              'We could not send the status.',
              `Status sent to ${manager}`,
            )
          }
        />
      </div>
      {note && (
        <div className={styles.note}>
          <div className={styles.row}>
            {note.tag && (
              <Pill size="sm" tone={NOTE_TAGS[note.tag].tone}>
                {NOTE_TAGS[note.tag].label}
              </Pill>
            )}
            <span className={styles.small}>
              {formatDateOnly(note.createdAt)}
            </span>
          </div>
          <p className={styles.text}>{note.text}</p>
        </div>
      )}
      {adding ? (
        <NoteComposer
          name={`report-note-${outcome.id}`}
          label="Your note"
          withTag
          submitLabel="Add note"
          onSubmit={async (text, tag) =>
            !!(await run(
              () =>
                addNote(myPlanKey(staffId), {
                  outcomeId: outcome.id,
                  tag,
                  text,
                }),
              'We could not add the note.',
            ))
          }
          onCancel={() => setAdding(false)}
        />
      ) : (
        <div>
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => setAdding(true)}>
            + Add a note
          </button>
        </div>
      )}
    </section>
  )
}

/** E5: the hire updates their onboarding outcomes from the weekly report (ON-TRK-04). */
export const OutcomeProgress: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { plan } = useMyPlan(staffId)
  if (!plan || plan.closedAt) return null
  const confirmed = plan.outcomes.filter(
    (outcome) => !outcome.withdrawnAt && answerOf(outcome) === 'understood',
  )
  if (confirmed.length === 0) return null
  const manager = firstNameOf(plan.managerName ?? 'your manager')
  return (
    <PagePanel
      title="Progress on my outcomes"
      hint={`Your status and notes go to ${manager} on your plan.`}>
      <div className={styles.stack}>
        {confirmed.map((outcome) => (
          <OutcomeLine
            key={outcome.id}
            outcome={outcome}
            staffId={staffId}
            manager={manager}
          />
        ))}
      </div>
    </PagePanel>
  )
}
