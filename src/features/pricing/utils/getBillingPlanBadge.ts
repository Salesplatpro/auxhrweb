import { isPayPerUsePlan } from '../types'
import { getPlanDisplayName } from './getPlanDisplayName'

export const getBillingPlanBadge = (billingPlan?: string | null) => {
  if (isPayPerUsePlan(billingPlan)) {
    return {
      status: getPlanDisplayName(billingPlan),
      backgroundColor: '#f1f6fd',
      color: '#4279cb',
    }
  }

  return {
    status: getPlanDisplayName(billingPlan),
    backgroundColor: '#e8f1fc',
    color: '#2441ab',
  }
}
