import React, { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

import { PageHero } from '@/components/layout/PageHero'
import { PageShell } from '@/components/layout/PageShell'
import { Spinner } from '@/components/ui/Spinner'
import { useCheckout } from '@/features/billing/hooks/useCheckout'
import { useEntitlements } from '@/features/billing/hooks/useEntitlements'
import { PlanHistory } from '@/features/pricing/components/PlanHistory'
import { PlanUsage } from '@/features/pricing/components/PlanUsage'
import { PricingContent } from '@/features/pricing/components/PricingContent'
import {
  BillingInterval,
  isSubscriptionPlanKey,
} from '@/features/pricing/types'
import { useProfile } from '@/features/profile/hooks/useProfile'

const RecruiterPlanPage: React.FC = () => {
  const { profile, isLoading } = useProfile()
  const [params] = useSearchParams()
  const { startCheckout, checkingOutPlanKey } = useCheckout()
  const startedRef = useRef(false)

  const checkout = params.get('checkout')
  const interval = (
    params.get('interval') === 'annually' ? 'annually' : 'monthly'
  ) as BillingInterval

  const billing = useEntitlements()
  const currentPlan = billing.billingPlan

  useEffect(() => {
    if (startedRef.current) return
    if (!checkout || !profile || !isSubscriptionPlanKey(checkout)) return
    if (currentPlan === checkout) return
    startedRef.current = true
    void startCheckout(checkout, interval)
  }, [checkout, interval, profile, currentPlan, startCheckout])

  if (isLoading || checkingOutPlanKey) return <Spinner fullPage />

  return (
    <PageShell wide>
      <PageHero
        compact
        title="Your plan"
        lead="See how you are using Auxhr, and upgrade anytime."
      />
      <PlanUsage
        interval={billing.billingInterval}
        planKey={currentPlan}
        billingStatus={billing.billingStatus}
        billingPeriodEnd={billing.billingPeriodEnd}
      />
      <PlanHistory />
      <PricingContent variant="dashboard" currentPlan={currentPlan} />
    </PageShell>
  )
}

export default RecruiterPlanPage
