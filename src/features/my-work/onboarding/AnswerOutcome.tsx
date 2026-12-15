import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSWRConfig } from 'swr'

import { Button } from '@/components/ui'
import { NoteComposer } from '@/features/people/components/onboarding/NoteThread'
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { usePlanChange } from '@/features/people/hooks/useOnboarding'
import { useMyWork } from '@/features/people/hooks/useStaffData'
import { OnboardingPlan } from '@/features/people/onboardingTypes'
import {
  acknowledgeOutcome,
  myPlanKey,
} from '@/features/people/services/onboardingService'

/** The record the plan pages are for: `?staff=`, else the first with a plan. */
export const usePlanRecord = () => {
  const [searchParams] = useSearchParams()
  const { records, isLoading, hasError } = useMyWork()
  const wanted = searchParams.get('staff')
  const record =
    records.find((item) => item.staffId === wanted) ??
    records.find((item) => item.onboarding) ??
    records[0] ??
    null
  return { record, isLoading, hasError }
}

/** Puts the plan a change returned straight into the cache. */
export const useMyPlanUpdate = (staffId: string) => {
  const { mutate } = useSWRConfig()
  return (plan: OnboardingPlan) =>
    mutate(myPlanKey(staffId), plan, { revalidate: false })
}

interface AnswerOutcomeProps {
  staffId: string
  outcomeId: string
  versionId: string
  managerFirstName: string
}

/** ON-ACK-01: Understood, or I need clarity with a question the manager answers. */
export const AnswerOutcome: React.FC<AnswerOutcomeProps> = ({
  staffId,
  outcomeId,
  versionId,
  managerFirstName,
}) => {
  const [asking, setAsking] = useState(false)
  const { run, isSaving } = usePlanChange(useMyPlanUpdate(staffId))

  const answer = (kind: 'understood' | 'clarity', note?: string) =>
    run(
      () =>
        acknowledgeOutcome(staffId, outcomeId, {
          versionId,
          answer: kind,
          ...(note ? { note } : {}),
        }),
      'We could not save your answer.',
      kind === 'understood'
        ? 'Saved as understood'
        : `Your question was sent to ${managerFirstName}`,
    )

  if (asking) {
    return (
      <NoteComposer
        name={`question-${versionId}`}
        label={`Your question for ${managerFirstName}`}
        withTag={false}
        submitLabel="Send question"
        onSubmit={async (text) => !!(await answer('clarity', text))}
        onCancel={() => setAsking(false)}
      />
    )
  }
  return (
    <div className={styles.row}>
      <Button
        size="sm"
        variant="ink"
        loading={isSaving}
        onClick={() => void answer('understood')}>
        Understood
      </Button>
      <Button size="sm" variant="outline" onClick={() => setAsking(true)}>
        I need clarity
      </Button>
    </div>
  )
}
