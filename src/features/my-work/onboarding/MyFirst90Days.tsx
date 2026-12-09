import React, { useState } from 'react'
import { Link } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { NoteThread } from '@/features/people/components/onboarding/NoteThread'
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { useMyPlan, usePlanChange } from '@/features/people/hooks/useOnboarding'
import {
  CheckinSlot,
  OnboardingPlan,
  OutcomeStatus,
  PlanOutcome,
} from '@/features/people/onboardingTypes'
import { myPlanChangesPath, myWorkPath } from '@/features/people/paths'
import {
  addNote,
  editNote,
  myPlanKey,
  proposeOutcomeStatus,
  replyToCheckin,
} from '@/features/people/services/onboardingService'
import { MyWorkRecord } from '@/features/people/types'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { plural } from '@/features/people/utils/ladder'
import { firstNameOf } from '@/features/people/utils/nameParts'
import {
  answerOf,
  dueDayLabel,
  groupByDueDay,
  OUTCOME_STATUS,
  OUTCOME_STATUS_OPTIONS,
  RATING,
  RESULT,
  reviewName,
  slotLine,
  slotTone,
} from '@/features/people/utils/onboardingLabels'

import { AnswerOutcome, useMyPlanUpdate, usePlanRecord } from './AnswerOutcome'
import { SetupTasks } from './SetupTasks'

interface OutcomeProps {
  outcome: PlanOutcome
  staffId: string
  manager: string
  readOnly: boolean
}

const OutcomeCard: React.FC<OutcomeProps> = ({
  outcome,
  staffId,
  manager,
  readOnly,
}) => {
  const onPlan = useMyPlanUpdate(staffId)
  const { run } = usePlanChange(onPlan)
  const base = myPlanKey(staffId)
  const answer = answerOf(outcome)
  const wording = outcome.current!
  const status = outcome.proposedStatus ?? outcome.status

  return (
    <div className={styles.card}>
      <div className={styles.cell}>
        <span className={styles.strong}>{wording.title}</span>
        <span className={styles.small}>
          How we will know: {wording.measure}
        </span>
      </div>
      {answer === null ? (
        <div className={styles.tight}>
          <span className={styles.small}>Not answered yet</span>
          {!readOnly && (
            <AnswerOutcome
              staffId={staffId}
              outcomeId={outcome.id}
              versionId={wording.id}
              managerFirstName={manager}
            />
          )}
        </div>
      ) : (
        <div className={styles.row}>
          <Pill
            size="sm"
            tone={answer === 'understood' ? 'success' : 'warning'}>
            {answer === 'understood' ? 'Understood' : 'I need clarity'}
          </Pill>
          {answer === 'understood' && (
            <Pill size="sm" tone={OUTCOME_STATUS[status].tone}>
              {OUTCOME_STATUS[status].label}
            </Pill>
          )}
          {outcome.proposedStatus && (
            <span className={styles.small}>
              Waiting for {manager} to confirm
            </span>
          )}
        </div>
      )}
      {answer === 'clarity' && !readOnly && (
        <div className={styles.tight}>
          <span className={styles.small}>
            When your question is answered, choose again.
          </span>
          <AnswerOutcome
            staffId={staffId}
            outcomeId={outcome.id}
            versionId={wording.id}
            managerFirstName={manager}
          />
        </div>
      )}
      {answer === 'understood' && !readOnly && (
        <Select
          label="How is it going?"
          name={`status-${outcome.id}`}
          options={OUTCOME_STATUS_OPTIONS}
          value={status}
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
      )}
      <NoteThread
        notes={outcome.notes}
        outcomeId={outcome.id}
        asTalent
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
  )
}

const ReplyForm: React.FC<{ staffId: string; day: number }> = ({
  staffId,
  day,
}) => {
  const { run, isSaving } = usePlanChange(useMyPlanUpdate(staffId))
  const [reply, setReply] = useState('')
  const [knows, setKnows] = useState<'yes' | 'no' | null>(null)
  const [showErrors, setShowErrors] = useState(false)

  const send = () => {
    setShowErrors(true)
    if (!reply.trim() || !knows) return
    void run(
      () =>
        replyToCheckin(staffId, day, {
          reply: reply.trim(),
          knowsExpectations: knows === 'yes',
        }),
      'We could not send your reply.',
      'Reply sent',
    )
  }

  return (
    <div className={styles.tight}>
      <p className={styles.strong}>Do you know what is expected of you?</p>
      <SegmentedControl
        label="Do you know what is expected of you?"
        options={[
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ]}
        value={knows ? [knows] : []}
        onChange={([value]) => value && setKnows(value as 'yes' | 'no')}
      />
      {showErrors && !knows && (
        <p className={styles.small} role="alert">
          Answer yes or no.
        </p>
      )}
      <TextArea
        title="Your reply"
        name={`reply-${day}`}
        value={reply}
        maxLength={2000}
        error={showErrors && !reply.trim() ? 'Write your reply' : undefined}
        onChange={(event) => setReply(event.target.value)}
      />
      <div>
        <Button size="sm" variant="ink" loading={isSaving} onClick={send}>
          Send reply
        </Button>
      </div>
    </div>
  )
}

const ReviewItem: React.FC<{ slot: CheckinSlot; staffId: string }> = ({
  slot,
  staffId,
}) => {
  const review = slot.review!
  return (
    <section className={styles.group}>
      <div className={styles.between}>
        <div className={styles.cell}>
          <span className={styles.strong}>{reviewName(slot.day)}</span>
          <span className={styles.small}>
            Shared {formatDateOnly(slot.sharedAt)} by {slot.authorName}
            {slot.writtenAsHr ? ', written as HR' : ''}
          </span>
        </div>
        {slot.rating && (
          <Pill size="sm" tone={RATING[slot.rating].tone}>
            {RATING[slot.rating].label}
          </Pill>
        )}
      </div>
      <ul className={styles.list}>
        {review.lines.map((line) => (
          <li key={line.outcomeId}>
            <div className={styles.cell}>
              <span>{line.title}</span>
              {line.note && <span className={styles.small}>{line.note}</span>}
            </div>
            <Pill size="sm" tone={RESULT[line.result].tone}>
              {RESULT[line.result].label}
            </Pill>
          </li>
        ))}
      </ul>
      <dl className={styles.facts}>
        {review.wentWell && (
          <div>
            <dt>What went well</dt>
            <dd>{review.wentWell}</dd>
          </div>
        )}
        {review.toImprove && (
          <div>
            <dt>What needs to improve</dt>
            <dd>{review.toImprove}</dd>
          </div>
        )}
        {review.support && (
          <div>
            <dt>Support you will get</dt>
            <dd>{review.support}</dd>
          </div>
        )}
      </dl>
      {review.reply ? (
        <div className={styles.note}>
          <span className={styles.strong}>Your reply</span>
          <p className={styles.text}>{review.reply}</p>
        </div>
      ) : (
        <ReplyForm staffId={staffId} day={slot.day} />
      )}
    </section>
  )
}

const PlanView: React.FC<{ plan: OnboardingPlan; record: MyWorkRecord }> = ({
  plan,
  record,
}) => {
  const staffId = record.staffId
  const manager = firstNameOf(plan.managerName ?? 'your manager')
  const { run } = usePlanChange(useMyPlanUpdate(staffId))
  const [addingNote, setAddingNote] = useState(false)
  const base = myPlanKey(staffId)
  const readOnly = !!plan.closedAt
  const outcomes = plan.outcomes.filter((o) => !o.withdrawnAt && o.current)
  const waiting = plan.versions.find(
    (version) => version.planVersion > 1 && !version.confirmed,
  )
  const shared = plan.checkins.filter((slot) => slot.review)

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'My work', to: myWorkPath },
          { label: 'My first 90 days' },
        ]}
      />
      <PageHero
        compact
        title="My first 90 days"
        lead={`Sent by ${
          plan.sentByName ?? plan.managerName ?? 'your manager'
        } on ${formatDateOnly(
          plan.sentAt,
        )}. Please answer on each outcome so we are clear on what is expected.`}
        actions={
          !readOnly && (
            <Button variant="outline" pill onClick={() => setAddingNote(true)}>
              Add a note
            </Button>
          )
        }
      />
      {waiting && (
        <Alert
          variant="warning"
          title={`Version ${waiting.planVersion} is waiting for your answer`}>
          Your plan changed. Reviews only use outcomes you have confirmed.{' '}
          <Link to={`${myPlanChangesPath}?staff=${staffId}`}>
            See what changed
          </Link>
        </Alert>
      )}
      <StatGrid columns={4}>
        <StatCard
          label="Day"
          value={`${Math.max(plan.day, 0)} of ${plan.lengthDays}`}
        />
        <StatCard label="Plan version" value={plan.version} />
        <StatCard
          label="Outcomes confirmed"
          value={`${plan.counts.confirmed} of ${plan.counts.outcomes}`}
        />
        <StatCard
          label={`Waiting for ${manager}`}
          value={plural(plan.counts.questionsWaiting, 'question')}
        />
      </StatGrid>
      <PagePanel title="Check-ins">
        <ul className={styles.list}>
          {plan.checkins.map((slot) => (
            <li key={slot.day}>
              <span className={styles.strong}>{reviewName(slot.day)}</span>
              <Pill size="sm" tone={slotTone(slot)}>
                {slotLine(slot)}
              </Pill>
            </li>
          ))}
        </ul>
      </PagePanel>
      <div className={styles.split}>
        <div className={styles.stack}>
          <PagePanel
            title="What is expected of me"
            hint="Answer Understood if it is clear. Choose I need clarity to ask a question.">
            <div className={styles.stack}>
              {groupByDueDay(outcomes).map(({ dueDay, rows }) => (
                <section key={dueDay} className={styles.group}>
                  <div>
                    <p className={styles.strong}>{dueDayLabel(dueDay)}</p>
                    <p className={styles.small}>
                      due {formatDateOnly(rows[0]!.dueOn)}
                    </p>
                  </div>
                  {rows.map((outcome) => (
                    <OutcomeCard
                      key={outcome.id}
                      outcome={outcome}
                      staffId={staffId}
                      manager={manager}
                      readOnly={readOnly}
                    />
                  ))}
                </section>
              ))}
            </div>
          </PagePanel>
          {shared.length > 0 && (
            <PagePanel title="My reviews">
              <div className={styles.stack}>
                {shared.map((slot) => (
                  <ReviewItem key={slot.day} slot={slot} staffId={staffId} />
                ))}
              </div>
            </PagePanel>
          )}
          {(addingNote || plan.planNotes.length > 0) && (
            <PagePanel title="My notes">
              <NoteThread
                key={addingNote ? 'adding' : 'idle'}
                notes={plan.planNotes}
                outcomeId={null}
                asTalent
                readOnly={readOnly}
                startOpen={addingNote}
                onAdd={async (input) => {
                  const saved = !!(await run(
                    () => addNote(base, input),
                    'We could not add the note.',
                  ))
                  if (saved) setAddingNote(false)
                  return saved
                }}
                onEdit={async (noteId, text) =>
                  !!(await run(
                    () => editNote(base, noteId, text),
                    'We could not save the note.',
                  ))
                }
              />
            </PagePanel>
          )}
        </div>
        <div className={styles.stack}>
          <SetupTasks record={record} title="My setup tasks" />
          <PagePanel title="Plan history">
            <ul className={styles.list}>
              {[...plan.versions].reverse().map((version) => (
                <li key={version.planVersion}>
                  <div className={styles.cell}>
                    <span className={styles.strong}>
                      Version {version.planVersion}
                    </span>
                    <span className={styles.small}>
                      {version.planVersion === 1 ? 'Sent' : 'Changed'}{' '}
                      {formatDateOnly(version.createdAt)} by{' '}
                      {version.authorName}.
                    </span>
                  </div>
                  <Pill
                    size="sm"
                    tone={version.confirmed ? 'success' : 'warning'}>
                    {version.confirmed ? 'Confirmed' : 'Waiting for you'}
                  </Pill>
                </li>
              ))}
            </ul>
            <p className={styles.small}>
              If your plan changes, you will see what changed and why, and you
              will be asked to confirm it again.
            </p>
            {plan.versions.length > 1 && (
              <Link to={`${myPlanChangesPath}?staff=${staffId}`}>
                See what changed
              </Link>
            )}
          </PagePanel>
        </div>
      </div>
    </>
  )
}

const PlanLoader: React.FC<{ record: MyWorkRecord }> = ({ record }) => {
  const { plan, isLoading, hasError, isNotSent } = useMyPlan(record.staffId)
  if (isLoading) return <Spinner />
  if (plan) return <PlanView plan={plan} record={record} />
  return (
    <EmptyState
      title={
        isNotSent ? 'Your plan is not ready yet' : 'We could not load your plan'
      }
      description={
        isNotSent || !hasError
          ? 'Your manager is preparing it. You will get an email when it is sent.'
          : 'Check your connection and try again.'
      }
    />
  )
}

/** N3: the hire's own plan, outcomes, notes and reviews. */
export const MyFirst90Days = () => {
  const { record, isLoading } = usePlanRecord()
  return (
    <PageShell wide>
      {isLoading ? (
        <Spinner />
      ) : record ? (
        <PlanLoader key={record.staffId} record={record} />
      ) : (
        <EmptyState
          title="Nothing here yet"
          description="Your plan appears here once your company adds you as staff."
        />
      )}
    </PageShell>
  )
}
