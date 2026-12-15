import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuthStore } from '@/features/auth/store/useAuthStore'
import { usePermissions } from '@/features/organizations/hooks/usePermissions'
import { initiatePaidCheckout } from '@/features/pricing/services/checkoutService'
import {
  BillingInterval,
  DEFAULT_BILLING_PLAN_KEY,
  isSubscriptionPlan,
  PricingPlan,
} from '@/features/pricing/types'
import { paths } from '@/paths'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

const MY_JOB_POSTS_PATH = '/recruiterDashboard/myJobPosts'

export const NO_BILLING_ACCESS =
  'Only people with billing access can change the plan. Ask your company owner.'

const loginPathForCheckout = (planKey: string, interval: BillingInterval) =>
  `/login?next=${encodeURIComponent(
    `/recruiterDashboard/plan?checkout=${planKey}&interval=${interval}`,
  )}`

/** Every checkout leaves the app for Paystack's page and comes back to /payment/verify. */
export const goToCheckout = (link?: string | null) => {
  if (!link) throw new Error('No checkout link returned')
  window.location.assign(link)
}

/**
 * Plan checkout from the public pricing page, the dashboard plan page and a resumed checkout
 * after login. Pay per Use has no checkout: it is billed when a job is posted.
 */
export const useCheckout = () => {
  const [checkingOutPlanKey, setCheckingOutPlanKey] = useState<string | null>(
    null,
  )
  const navigate = useNavigate()
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
  const userRole = useAuthStore((state) => state.user?.userRole)
  const isRecruiter = isLoggedIn && userRole === 'recruiter'
  const { can } = usePermissions()
  const canBuy = can('billing')

  const startCheckout = useCallback(
    async (planKey: string, interval: BillingInterval) => {
      if (!isRecruiter) {
        navigate(loginPathForCheckout(planKey, interval))
        return
      }
      if (!canBuy) {
        notify('error', NO_BILLING_ACCESS)
        return
      }
      setCheckingOutPlanKey(planKey)
      try {
        const response = await initiatePaidCheckout(planKey, interval)
        goToCheckout(response.data?.link)
      } catch (error) {
        notify(
          'error',
          getErrorMessage(error, 'Could not start checkout. Please try again.'),
        )
        setCheckingOutPlanKey(null)
      }
    },
    [isRecruiter, canBuy, navigate],
  )

  const selectPlan = async (
    plan: PricingPlan,
    interval: BillingInterval,
    options: { inDashboard?: boolean } = {},
  ) => {
    if (plan.key === DEFAULT_BILLING_PLAN_KEY) {
      if (options.inDashboard || isRecruiter) {
        notify(
          'info',
          'Pay per Use is billed when you post a job — no monthly subscription.',
        )
        navigate(MY_JOB_POSTS_PATH)
        return
      }
      navigate(`/${paths.register}`)
      return
    }

    if (!isSubscriptionPlan(plan)) {
      notify('error', 'This plan is not available for checkout.')
      return
    }

    const checkoutInterval: BillingInterval =
      interval === 'annually' && plan.yearlyAmountNgn == null
        ? 'monthly'
        : interval
    await startCheckout(plan.key, checkoutInterval)
  }

  return { startCheckout, selectPlan, checkingOutPlanKey, canBuy }
}
