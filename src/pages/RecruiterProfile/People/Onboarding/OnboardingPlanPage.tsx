import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { PageShell } from '@/components/layout/PageShell'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { PlanBuilder } from '@/features/people/components/onboarding/PlanBuilder'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import { hrOnboardingBase } from '@/features/people/services/onboardingService'

export const onboardingTabPath = (staffId: string) =>
  `${peoplePaths.employee(staffId)}?tab=onboarding`

/** N2 for HR, under the employee's record. */
export const OnboardingPlanPage = () => {
  const { staffId = '' } = useParams()
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()

  if (!organizationId) return null
  return (
    <PageShell wide>
      <PlanBuilder
        base={hrOnboardingBase(organizationId, staffId)}
        breadcrumb={(name) => (
          <Breadcrumb
            items={[
              { label: 'People', to: peoplePaths.employees },
              { label: 'Employees', to: peoplePaths.employees },
              {
                label: name ?? 'Employee',
                to: onboardingTabPath(staffId),
              },
              { label: 'Onboarding plan' },
            ]}
          />
        )}
        onDone={() => navigate(onboardingTabPath(staffId))}
      />
    </PageShell>
  )
}
