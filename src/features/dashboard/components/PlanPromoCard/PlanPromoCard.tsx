import React from 'react'

import { SidebarPromoCard } from '@/components/layout/sidebar/SidebarPromoCard/SidebarPromoCard'
import { useEntitlements } from '@/features/billing/hooks/useEntitlements'
import { usePricingCatalog } from '@/features/pricing/hooks/usePricingCatalog'
import { getPlanDisplayName } from '@/features/pricing/utils/getPlanDisplayName'

const PLAN_PATH = '/recruiterDashboard/plan'

type PlanPromoCardProps = {
  onNavigate?: () => void
}

export const PlanPromoCard = ({ onNavigate }: PlanPromoCardProps) => {
  const { organizationId, billingPlan, meter } = useEntitlements()
  const { catalog } = usePricingCatalog()

  if (!organizationId) return null

  const planName = getPlanDisplayName(billingPlan, catalog)
  const slots = meter('job_listings')
  const limit = slots?.limit ?? null
  const used = slots?.used ?? 0

  return (
    <SidebarPromoCard
      title={`${planName} plan`}
      body={
        limit === null
          ? 'Unlimited job posts.'
          : `${used} of ${limit} job post slots used.`
      }
      progress={
        limit === null ? undefined : limit > 0 ? (used / limit) * 100 : 100
      }
      actionLabel="Upgrade Plan"
      actionTo={PLAN_PATH}
      onAction={onNavigate}
    />
  )
}
