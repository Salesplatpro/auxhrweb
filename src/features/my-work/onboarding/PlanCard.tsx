import React from 'react'
import { Link } from 'react-router-dom'

import { PagePanel } from '@/components/layout/PagePanel'
import { Pill } from '@/components/ui/Pill'
import { PlanSummary } from '@/features/people/onboardingTypes'
import { myPlanPath } from '@/features/people/paths'

import styles from '../MyWork.module.scss'

/** E2: the hire's plan on My work, in place of the First week card. */
export const PlanCard: React.FC<{ summary: PlanSummary; staffId: string }> = ({
  summary,
  staffId,
}) => {
  const toAnswer = summary.counts.outcomes - summary.counts.answered
  return (
    <PagePanel
      title="My first 90 days"
      hint={`Day ${Math.max(summary.day, 0)} of ${summary.lengthDays}. ${
        summary.counts.confirmed
      } of ${summary.counts.outcomes} outcomes confirmed.`}
      action={
        toAnswer > 0 ? (
          <Pill size="sm" tone="warning">
            {toAnswer} {toAnswer === 1 ? 'needs' : 'need'} your answer
          </Pill>
        ) : undefined
      }>
      <Link to={`${myPlanPath}?staff=${staffId}`} className={styles.signLink}>
        Open my plan
      </Link>
    </PagePanel>
  )
}
