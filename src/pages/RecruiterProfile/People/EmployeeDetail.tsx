import React, { useState } from 'react'
import { BsThreeDots } from 'react-icons/bs'
import { HiOutlineEnvelope } from 'react-icons/hi2'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import { PageHero } from '@/components/layout/PageHero'
import { PageShell } from '@/components/layout/PageShell'
import { Avatar, Button, EmptyState, Tabs } from '@/components/ui'
import { Dropdown } from '@/components/ui/Dropdown'
import { Spinner } from '@/components/ui/Spinner'
import { NoPeopleAccess } from '@/features/people/components/NoPeopleAccess'
import { StaffStatusBadge } from '@/features/people/components/StaffStatusBadge'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useStaffActions } from '@/features/people/hooks/useStaffActions'
import { useStaffMember } from '@/features/people/hooks/useStaffData'
import { peoplePaths } from '@/features/people/paths'
import { formatDateOnly, toDateOnly } from '@/features/people/utils/formatDate'
import { nameParts } from '@/features/people/utils/nameParts'
import {
  canSendInvite,
  inviteActionLabel,
} from '@/features/people/utils/staffInvite'

import styles from './EmployeeDetail.module.scss'
import { employeeTabsFor } from './employeeTabs'
import { EndEmploymentDialog } from './EndEmploymentDialog'
import { EraseRecordsDialog } from './EraseRecordsDialog'
import { InviteBanner } from './InviteBanner'

export const EmployeeDetail = () => {
  const { staffId } = useParams<{ staffId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    organizationId,
    isOwner,
    canManagePeople: canEdit,
    isDepartmentAdmin,
    isLoading: isLoadingAccess,
  } = usePeopleAccess()
  const canManageCompany = canEdit && !isDepartmentAdmin
  const { staff, isLoading, hasError, isForbidden } = useStaffMember(
    organizationId,
    staffId,
  )
  const { sendInvite, isSaving } = useStaffActions(organizationId)
  const [endOpen, setEndOpen] = useState(false)
  const [eraseOpen, setEraseOpen] = useState(false)

  if (isForbidden) return <NoPeopleAccess />
  if (isLoading || isLoadingAccess) return <Spinner fullPage />
  if (hasError || !staff || !organizationId) {
    return (
      <PageShell>
        <EmptyState
          title="We couldn't find this employee"
          description="They may have been added to a different company, or the link is wrong."
          action={
            <Link to={peoplePaths.employees}>
              <Button variant="outline">Back to employees</Button>
            </Link>
          }
        />
      </PageShell>
    )
  }

  const tabs = employeeTabsFor({ isOwner, canManagePeople: canEdit })
  const activeTab =
    tabs.find((tab) => tab.key === searchParams.get('tab')) ?? tabs[0]!
  const isEnded = staff.status === 'ended'

  const meta = [
    { label: 'Job title', value: staff.jobTitle },
    { label: 'Department', value: staff.department ?? '—' },
    { label: 'Manager', value: staff.managerName ?? '—' },
    { label: 'Start date', value: formatDateOnly(staff.startDate) },
    ...(isEnded
      ? [{ label: 'Last day', value: formatDateOnly(staff.endDate) }]
      : []),
    ...(staff.erasedAt
      ? [
          {
            label: 'Records erased',
            value: formatDateOnly(toDateOnly(new Date(staff.erasedAt))),
          },
        ]
      : []),
    {
      label: 'Hired through',
      value: staff.hiredThroughAuxhr ? 'AuxHR' : 'Outside',
    },
    { label: 'Executive', value: staff.isExecutive ? 'Yes' : 'No' },
    ...(staff.invite.invitedByName
      ? [{ label: 'Invited by', value: staff.invite.invitedByName }]
      : []),
  ]

  return (
    <PageShell wide>
      <PageHero
        compact
        kicker={
          <Link to={peoplePaths.employees} className={styles.back}>
            ← Employees
          </Link>
        }
        identity={<Avatar {...nameParts(staff.fullName)} size="lg" />}
        title={staff.fullName}
        lead={`${staff.jobTitle} · ${staff.email}`}
        pills={<StaffStatusBadge status={staff.status} />}
        meta={meta}
        actions={
          isEnded
            ? canManageCompany &&
              !staff.erasedAt && (
                <Dropdown
                  triggerClassName={styles.moreTrigger}
                  trigger={<BsThreeDots aria-label="More actions" />}
                  items={[
                    {
                      label: 'Erase records',
                      onClick: () => setEraseOpen(true),
                    },
                  ]}
                />
              )
            : canManageCompany && (
                <>
                  {canSendInvite(staff) && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<HiOutlineEnvelope aria-hidden />}
                      loading={isSaving}
                      onClick={() => void sendInvite(staff.id)}>
                      {inviteActionLabel(staff)}
                    </Button>
                  )}
                  <Dropdown
                    triggerClassName={styles.moreTrigger}
                    trigger={<BsThreeDots aria-label="More actions" />}
                    items={[
                      {
                        label: 'End employment',
                        onClick: () => setEndOpen(true),
                      },
                    ]}
                  />
                </>
              )
        }
      />

      {canManageCompany && <InviteBanner staff={staff} />}

      <Tabs
        tabs={tabs.map(({ key, label }) => ({ key, label }))}
        activeKey={activeTab.key}
        onChange={(key) => setSearchParams({ tab: key }, { replace: true })}
      />

      <activeTab.Component
        staff={staff}
        organizationId={organizationId}
        canEdit={
          ['performance', 'onboarding'].includes(activeTab.key)
            ? canEdit
            : canManageCompany
        }
        isOwner={isOwner}
      />

      <EndEmploymentDialog
        staff={endOpen ? staff : null}
        organizationId={organizationId}
        onClose={() => setEndOpen(false)}
      />

      <EraseRecordsDialog
        staff={eraseOpen ? staff : null}
        organizationId={organizationId}
        onClose={() => setEraseOpen(false)}
      />
    </PageShell>
  )
}
