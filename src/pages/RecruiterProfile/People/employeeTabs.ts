import type { ComponentType } from 'react'

import type { StaffMember } from '@/features/people/types'

import { ActivityTab } from './ActivityTab'
import { DetailsTab } from './DetailsTab'
import { DocumentsTab } from './DocumentsTab'
import { OnboardingTab } from './Onboarding/OnboardingTab'
import { PayTab } from './PayTab'
import { PerformanceTab } from './PerformanceTab'

export interface EmployeeTabProps {
  staff: StaffMember
  organizationId: string
  /** Left out or false means read-only, so a tab can't offer a change the server would refuse. */
  canEdit?: boolean
  isOwner?: boolean
}

interface EmployeeTab {
  key: string
  label: string
  access?: 'owner' | 'peopleManager'
  Component: ComponentType<EmployeeTabProps>
}

const EMPLOYEE_TABS: EmployeeTab[] = [
  { key: 'details', label: 'Details', Component: DetailsTab },
  { key: 'pay', label: 'Pay', access: 'peopleManager', Component: PayTab },
  {
    key: 'documents',
    label: 'Documents',
    access: 'owner',
    Component: DocumentsTab,
  },
  { key: 'onboarding', label: 'Onboarding', Component: OnboardingTab },
  { key: 'performance', label: 'Performance', Component: PerformanceTab },
  { key: 'activity', label: 'Activity', Component: ActivityTab },
]

export const employeeTabsFor = ({
  isOwner,
  canManagePeople,
}: {
  isOwner: boolean
  canManagePeople: boolean
}): EmployeeTab[] =>
  EMPLOYEE_TABS.filter(
    (tab) =>
      !tab.access ||
      (tab.access === 'owner' ? isOwner : isOwner || canManagePeople),
  )
