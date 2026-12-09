import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { NoteComposer } from '@/features/people/components/onboarding/NoteThread'
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { useMyPlan, usePlanChange } from '@/features/people/hooks/useOnboarding'
import {
  OnboardingPlan,
  PlanChange,
  PlanVersion,
  VersionKind,
} from '@/features/people/onboardingTypes'
import { myPlanPath, myWorkPath } from '@/features/people/paths'
import {
  addNote,
  myPlanKey,
} from '@/features/people/services/onboardingService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { firstNameOf } from '@/features/people/utils/nameParts'

import { AnswerOutcome, useMyPlanUpdate, usePlanRecord } from './AnswerOutcome'

const KIND_LABELS: Record<VersionKind, string> = {
  initial: 'Sent',
  changed: 'Changed',
  added: 'Added',
  withdrawn: 'Withdrawn',
  extended: 'Extended',
}

const wordingOf = (change: PlanChange['after']) =>
  `${change.title}. ${change.measure}`

const ChangeCard: React.FC<{
  change: PlanChange
  version: number
  staffId: string
  manager: string
  plan: OnboardingPlan
}> = ({ change, version, staffId, manager, plan }) => {
  const outcome = plan.outcomes.find((item) => item.id === change.outcomeId)
  const answered = change.answer?.versionId === change.versionId
  const needsAnswer =
    change.kind !== 'withdrawn' &&
    !answered &&
    outcome?.current?.id === change.versionId &&
    !plan.closedAt
  return (
    <div className={styles.card}>
      <div className={styles.row}>
        <Pill
          size="sm"
          tone={change.kind === 'withdrawn' ? 'neutral' : 'brand'}>
          {KIND_LABELS[change.kind]}
        </Pill>
        <span className={styles.strong}>Day {change.after.dueDay} outcome</span>
      </div>
      <div className={styles.compare}>
        <div className={styles.note}>
          <span className={styles.small}>Before</span>
          <p className={styles.text}>
            {change.before
              ? wordingOf(change.before)
              : `Not in version ${version - 1}`}
          </p>
        </div>
        <div className={styles.note}>
          <span className={styles.small}>After</span>
          <p className={styles.text}>
            {change.kind === 'withdrawn'
              ? 'Removed from your plan. Nothing to confirm.'
              : wordingOf(change.after)}
          </p>
        </div>
      </div>
      {needsAnswer ? (
        <AnswerOutcome
          staffId={staffId}
          outcomeId={change.outcomeId}
          versionId={change.versionId}
          managerFirstName={manager}
        />
      ) : (
        answered && (
          <span className={styles.small}>
            {change.answer!.answer === 'understood'
              ? `You confirmed on ${formatDateOnly(change.answer!.at)}`
              : `You asked a question on ${formatDateOnly(change.answer!.at)}`}
          </span>
        )
      )}
    </div>
  )
}

const ChangesView: React.FC<{ plan: OnboardingPlan; staffId: string }> = ({
  plan,
  staffId,
}) => {
  const { run } = usePlanChange(useMyPlanUpdate(staffId))
  const [questionRound, setQuestionRound] = useState(0)
  const versions = plan.versions.filter((version) => version.planVersion > 1)
  const latest: PlanVersion | undefined =
    versions.find((version) => !version.confirmed) ??
    versions[versions.length - 1]
  if (!latest) {
    return (
      <EmptyState
        title="Your plan has not changed"
        description="If it changes, you will see what changed and why here."
      />
    )
  }
  const author = firstNameOf(latest.authorName)
  const manager = firstNameOf(plan.managerName ?? latest.authorName)
  const changedIds = new Set(latest.changes.map((change) => change.outcomeId))
  const unchanged = plan.outcomes.filter(
    (outcome) => !outcome.withdrawnAt && !changedIds.has(outcome.id),
  )

  return (
    <>
      <PageHero
        compact
        title="What changed in my plan"
        lead={`${latest.authorName} updated your plan on ${formatDateOnly(
          latest.createdAt,
        )}. Please read each change and confirm it.`}
      />
      {!latest.confirmed && (
        <Alert variant="warning">
          Version {latest.planVersion} is waiting for your answer. Reviews will
          only use outcomes you have confirmed.
        </Alert>
      )}
      <div className={styles.split}>
        <div className={styles.stack}>
          {latest.reason && (
            <PagePanel title={`Why ${author} made this change`}>
              <p className={styles.text}>{latest.reason}</p>
            </PagePanel>
          )}
          <PagePanel title="Changes">
            <div className={styles.stack}>
              {latest.changes.map((change) => (
                <ChangeCard
                  key={change.versionId}
                  change={change}
                  version={latest.planVersion}
                  staffId={staffId}
                  manager={manager}
                  plan={plan}
                />
              ))}
            </div>
          </PagePanel>
          {unchanged.length > 0 && (
            <PagePanel title="Not changed">
              <p className={styles.muted}>
                These stay as you confirmed them:{' '}
                {unchanged.map((outcome) => outcome.title).join(', ')}.
              </p>
            </PagePanel>
          )}
          {!plan.closedAt && (
            <PagePanel
              title="Need to ask something?"
              hint={`Write your question for ${manager}. It stays on your plan until it is answered.`}>
              <NoteComposer
                key={questionRound}
                name="change-question"
                label="Your question"
                withTag={false}
                submitLabel="Send question"
                onSubmit={async (text) =>
                  !!(await run(
                    () =>
                      addNote(myPlanKey(staffId), {
                        outcomeId: null,
                        tag: 'need_help',
                        text,
                      }),
                    'We could not send your question.',
                    `Your question was sent to ${manager}`,
                  ))
                }
                onCancel={() => setQuestionRound((round) => round + 1)}
              />
            </PagePanel>
          )}
        </div>
        <PagePanel title="Version history">
          <ul className={styles.list}>
            {[...plan.versions].reverse().map((version) => (
              <li key={version.planVersion}>
                <div className={styles.cell}>
                  <span className={styles.strong}>
                    Version {version.planVersion}
                  </span>
                  <span className={styles.small}>
                    {formatDateOnly(version.createdAt)}, by {version.authorName}
                  </span>
                </div>
                <span className={styles.small}>
                  {version.confirmed
                    ? `You confirmed on ${formatDateOnly(version.confirmedAt)}`
                    : 'Waiting for you'}
                </span>
              </li>
            ))}
          </ul>
        </PagePanel>
      </div>
    </>
  )
}

const Loader: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { plan, isLoading, isNotSent } = useMyPlan(staffId)
  if (isLoading) return <Spinner />
  if (!plan) {
    return (
      <EmptyState
        title={
          isNotSent
            ? 'Your plan is not ready yet'
            : 'We could not load your plan'
        }
        description="Check back once your manager sends it."
      />
    )
  }
  return <ChangesView plan={plan} staffId={staffId} />
}

/** N4: what changed in the plan and why, confirmed one change at a time. */
export const WhatChanged = () => {
  const { record, isLoading } = usePlanRecord()
  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'My work', to: myWorkPath },
          {
            label: 'My first 90 days',
            to: record ? `${myPlanPath}?staff=${record.staffId}` : myPlanPath,
          },
          { label: 'What changed' },
        ]}
      />
      {isLoading ? (
        <Spinner />
      ) : record ? (
        <Loader key={record.staffId} staffId={record.staffId} />
      ) : (
        <EmptyState title="Nothing here yet" description="You have no plan." />
      )}
    </PageShell>
  )
}
