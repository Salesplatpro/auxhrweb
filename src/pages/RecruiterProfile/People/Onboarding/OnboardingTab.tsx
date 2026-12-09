import React from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui'
import { Spinner } from '@/components/ui/Spinner'
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { OutcomesPanel } from '@/features/people/components/onboarding/OutcomesPanel'
import { usePlan } from '@/features/people/hooks/useOnboarding'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { OnboardingPlan } from '@/features/people/onboardingTypes'
import { peoplePaths } from '@/features/people/paths'
import { hrOnboardingBase } from '@/features/people/services/onboardingService'

import { ChecklistTab } from '../ChecklistTab'
import type { EmployeeTabProps } from '../employeeTabs'

/** E1: the outcomes the hire confirmed, their reviews, and the setup tasks. */
export const OnboardingTab: React.FC<EmployeeTabProps> = (props) => {
  const { staff, organizationId, canEdit } = props
  const navigate = useNavigate()
  const { isDepartmentAdmin } = usePeopleAccess()
  const base = hrOnboardingBase(organizationId, staff.id)
  const { plan, canStart, isLoading, mutate } = usePlan(base)
  const readOnly = !canEdit || staff.status === 'ended'

  const onPlan = (next: OnboardingPlan) =>
    mutate({ plan: next, canStart: false }, { revalidate: false })

  return (
    <div className={styles.stack}>
      {isLoading ? (
        <Spinner />
      ) : plan ? (
        <OutcomesPanel
          plan={plan}
          base={base}
          readOnly={readOnly}
          onPlan={onPlan}
          onEditPlan={() => navigate(peoplePaths.onboardingPlan(staff.id))}
          onOpenReview={(day) =>
            navigate(peoplePaths.onboardingReview(staff.id, day))
          }
        />
      ) : (
        canStart &&
        !readOnly && (
          <div>
            <Button
              variant="outline"
              onClick={() => navigate(peoplePaths.onboardingPlan(staff.id))}>
              Start an onboarding plan
            </Button>
          </div>
        )
      )}
      <ChecklistTab {...props} canEdit={canEdit && !isDepartmentAdmin} />
    </div>
  )
}
