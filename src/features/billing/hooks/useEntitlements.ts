import { useOrganizationUsage } from '@/features/organizations/hooks/useOrganizationUsage'
import { UsageMeter } from '@/features/organizations/types'
import { getActiveOrganizationBilling } from '@/features/pricing/utils/getActiveOrganizationBilling'
import { useProfile } from '@/features/profile/hooks/useProfile'

/**
 * What the active company's plan allows. The usage endpoint is the source, because it applies a
 * lapsed plan before answering; the profile only fills in while it loads.
 */
export const useEntitlements = () => {
  const { profile } = useProfile()
  const organizationId = profile?.activeOrganizationId ?? null
  const { usage, isLoading, refresh } = useOrganizationUsage(organizationId)
  const fallback = getActiveOrganizationBilling(profile)

  const meter = (key: string): UsageMeter | undefined =>
    usage?.meters.find((item) => item.key === key)

  const atLimit = (key: string): boolean => {
    const found = meter(key)
    return found?.limit != null && found.used >= found.limit
  }

  const includes = (flag: string): boolean =>
    usage?.flags.find((item) => item.key === flag)?.included ?? false

  const lacks = (flag: string): boolean => usage !== null && !includes(flag)

  return {
    organizationId,
    billingPlan: usage?.billingPlan ?? fallback.billingPlan,
    billingInterval: usage?.billingInterval ?? fallback.billingInterval,
    billingStatus: usage?.billingStatus ?? fallback.billingStatus,
    billingPeriodEnd: usage?.billingPeriodEnd ?? fallback.billingPeriodEnd,
    usage,
    isLoading,
    refresh,
    meter,
    atLimit,
    includes,
    lacks,
  }
}
