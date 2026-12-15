import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { PageShell } from '@/components/layout/PageShell'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { CheckinReview } from '@/features/people/components/onboarding/CheckinReview'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import { hrOnboardingBase } from '@/features/people/services/onboardingService'
import { reviewName } from '@/features/people/utils/onboardingLabels'

import { onboardingTabPath } from './OnboardingPlanPage'

/** N5 for HR. HR may write it when the manager can't, and it is marked as written by HR. */
export const OnboardingReviewPage = () => {
  const { staffId = '', day = '' } = useParams()
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()
  const reviewDay = Number(day)

  if (!organizationId || !Number.isInteger(reviewDay)) return null
  return (
    <PageShell wide>
      <CheckinReview
        key={reviewDay}
        base={hrOnboardingBase(organizationId, staffId)}
        day={reviewDay}
        breadcrumb={(name) => (
          <Breadcrumb
            items={[
              { label: 'People', to: peoplePaths.employees },
              { label: 'Employees', to: peoplePaths.employees },
              {
                label: name ?? 'Employee',
                to: onboardingTabPath(staffId),
              },
              { label: reviewName(reviewDay) },
            ]}
          />
        )}
        onDayChange={(next) =>
          navigate(peoplePaths.onboardingReview(staffId, next), {
            replace: true,
          })
        }
        onDone={() => navigate(onboardingTabPath(staffId))}
      />
    </PageShell>
  )
}
