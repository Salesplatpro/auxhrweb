import React from 'react'

import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { OutcomesPanel } from '@/features/people/components/onboarding/OutcomesPanel'
import { usePlan } from '@/features/people/hooks/useOnboarding'
import {
  OnboardingPlan,
  TeamOnboarding,
} from '@/features/people/onboardingTypes'
import { LIST_STATUS } from '@/features/people/utils/onboardingLabels'

/** E3: "Day 12, at risk" on a My team row. */
export const OnboardingChip: React.FC<{ onboarding: TeamOnboarding }> = ({
  onboarding,
}) => {
  const status = LIST_STATUS[onboarding.status]
  return (
    <Pill size="sm" tone={status.tone}>
      {onboarding.day >= 1
        ? `Day ${onboarding.day}, ${status.label.toLowerCase()}`
        : `Starts soon, ${status.label.toLowerCase()}`}
    </Pill>
  )
}

interface TeamOnboardingPanelProps {
  base: string
  onEditPlan: () => void
  onOpenReview: (day: number) => void
}

/** The manager's view of a report's plan, from My team. */
export const TeamOnboardingPanel: React.FC<TeamOnboardingPanelProps> = ({
  base,
  onEditPlan,
  onOpenReview,
}) => {
  const { plan, isLoading, mutate } = usePlan(base)
  if (isLoading) return <Spinner />
  if (!plan) return null
  return (
    <OutcomesPanel
      plan={plan}
      base={base}
      readOnly={false}
      onPlan={(next: OnboardingPlan) =>
        mutate({ plan: next, canStart: false }, { revalidate: false })
      }
      onEditPlan={onEditPlan}
      onOpenReview={onOpenReview}
    />
  )
}
