import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AiOutlinePlus } from 'react-icons/ai'
import { BsBuilding } from 'react-icons/bs'
import { FiEdit2, FiTrash2 } from 'react-icons/fi'
import { useLocation, useNavigate } from 'react-router-dom'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { ONBOARDING_PATHS } from '@/features/onboarding/paths'
import { useDeleteOrganization } from '@/features/organizations/hooks/useDeleteOrganization'
import { useMyOrganizations } from '@/features/organizations/hooks/useMyOrganizations'
import { useOrganizationUsage } from '@/features/organizations/hooks/useOrganizationUsage'
import { useSwitchOrganization } from '@/features/organizations/hooks/useSwitchOrganization'
import { Organization } from '@/features/organizations/types'
import { isPublicEmailDomain } from '@/features/organizations/utils/emailDomain'
import { getOrganizationStatusBadge } from '@/features/organizations/utils/getOrganizationStatusBadge'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useProfile } from '@/features/profile/hooks/useProfile'

import { AccessCodePanel } from './AccessCodePanel'
import styles from './Company.module.scss'
import {
  AboutCompanyCard,
  CompanyHeaderCard,
  DepartmentsCard,
  JobFeedCard,
  PlanCard,
} from './CompanyCards'
import { CompanyDocumentsCard } from './CompanyDocumentsCard'
import { CompanyLogo } from './CompanyLogo'
import { CompanyMembersPanel } from './CompanyMembersPanel'
import { EditCompanyDrawer } from './EditCompanyDrawer'
import { InviteTeamPanel } from './InviteTeamPanel'
import { JoinCompanyModal } from './JoinCompanyModal'
import { PendingJoinRequests } from './PendingJoinRequests'
import { ReferenceQuestionsCard } from './ReferenceQuestionsCard'

const titleCase = (value?: string | null) => {
  if (!value) return '—'
  return value.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())
}

const Company = () => {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { organizations, isLoading } = useMyOrganizations()
  const { switchOrganization, isSwitching } = useSwitchOrganization()
  const { deleteOrganization, isDeleting } = useDeleteOrganization()

  const [pendingDelete, setPendingDelete] = useState<Organization | null>(null)
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false)
  const [editing, setEditing] = useState<Organization | null>(null)

  const activeOrg =
    organizations.find((org) => org.id === profile?.activeOrganizationId) ??
    profile?.activeOrganization ??
    null

  const ownedOrganizations = useMemo(
    () => organizations.filter((org) => org.ownerId === profile?.id),
    [organizations, profile?.id],
  )

  const joinReviewOrg = useMemo(() => {
    const verifiedOwned = ownedOrganizations.filter(
      (org) =>
        org.status === 'verified' &&
        org.email &&
        !isPublicEmailDomain(org.email),
    )
    if (activeOrg && verifiedOwned.some((org) => org.id === activeOrg.id)) {
      return activeOrg
    }
    return verifiedOwned[0] ?? null
  }, [ownedOrganizations, activeOrg])

  const teamOrg = useMemo(() => {
    if (
      activeOrg &&
      ownedOrganizations.some((org) => org.id === activeOrg.id)
    ) {
      return activeOrg
    }
    return ownedOrganizations[0] ?? null
  }, [ownedOrganizations, activeOrg])

  const isCompanyCreator = Boolean(
    teamOrg && profile?.id && teamOrg.ownerId === profile.id,
  )

  const { canManagePeople } = usePeopleAccess()
  const { usage } = useOrganizationUsage(isCompanyCreator ? teamOrg?.id : null)
  const seatsMeter = usage?.meters.find((meter) => meter.key === 'team_members')
  const seats = seatsMeter
    ? { used: seatsMeter.used, limit: seatsMeter.limit }
    : null

  const inviteRef = useRef<HTMLDivElement>(null)
  const scrollToInvite = () =>
    inviteRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const { hash } = useLocation()
  const canInvite = isCompanyCreator && !!teamOrg
  useEffect(() => {
    if (hash === '#invite' && canInvite) scrollToInvite()
  }, [hash, canInvite])

  const companyActions = (
    <div className={styles.companyActions}>
      <Button
        variant="outline"
        size="sm"
        onClick={() => navigate(ONBOARDING_PATHS.company)}>
        <AiOutlinePlus size={14} />
        Create company
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsJoinModalOpen(true)}>
        <BsBuilding size={14} />
        Join company
      </Button>
    </div>
  )

  const handleDelete = async () => {
    if (!pendingDelete) return
    const removed = await deleteOrganization(pendingDelete.id)
    if (removed) {
      setPendingDelete(null)
    }
  }

  return (
    <PageShell>
      {activeOrg ? (
        <CompanyHeaderCard
          organization={activeOrg}
          canEdit={activeOrg.ownerId === profile?.id}
          onEdit={() => setEditing(activeOrg)}
        />
      ) : (
        <PageHero
          identity={<CompanyLogo name="Company" size="lg" onDark />}
          title="No active company"
          lead="Create a company or join a verified team to start posting jobs under your brand."
          actions={companyActions}
        />
      )}

      {activeOrg && (
        <div className={styles.overview}>
          <div className={styles.mainColumn}>
            <AboutCompanyCard organization={activeOrg} />
            <DepartmentsCard
              organization={activeOrg}
              canEdit={canManagePeople}
              canAssignHeads={activeOrg.ownerId === profile?.id}
            />
            <ReferenceQuestionsCard organizationId={activeOrg.id} />
            {isCompanyCreator && teamOrg && (
              <CompanyMembersPanel
                organization={teamOrg}
                seats={seats}
                onInvite={scrollToInvite}
              />
            )}
            <CompanyDocumentsCard organizationId={activeOrg.id} />
          </div>
          <div className={styles.sideColumn}>
            <JobFeedCard
              organization={activeOrg}
              canEdit={activeOrg.ownerId === profile?.id}
            />
            {activeOrg.ownerId === profile?.id && (
              <PagePanel
                title="Team roles"
                hint="Decide who can see and change what."
                actionTo="/recruiterDashboard/company/roles"
                actionLabel="Open">
                <p className={styles.muted}>
                  Each person has one role. Only you can change roles.
                </p>
              </PagePanel>
            )}
            {activeOrg.ownerId === profile?.id && (
              <PagePanel
                title="Activity log"
                hint="See who changed what in your company."
                actionTo="/recruiterDashboard/company/activity"
                actionLabel="Open">
                <p className={styles.muted}>
                  Only you, as the owner, can see it.
                </p>
              </PagePanel>
            )}
            <PlanCard organization={activeOrg} />
          </div>
        </div>
      )}

      {isCompanyCreator && teamOrg && (
        <>
          <div ref={inviteRef}>
            <InviteTeamPanel organization={teamOrg} />
          </div>
          <AccessCodePanel organization={teamOrg} />
        </>
      )}

      {joinReviewOrg && <PendingJoinRequests organization={joinReviewOrg} />}

      <PagePanel
        title="Your companies"
        hint="Switch to the company you want jobs to belong to, then post or edit as usual."
        action={activeOrg ? companyActions : undefined}>
        {isLoading ? (
          <Spinner />
        ) : organizations.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>
              <BsBuilding size={24} />
            </div>
            <p className={styles.emptyTitle}>No companies yet</p>
            <p className={styles.emptyCopy}>
              Add your first company or join a verified team with a matching
              corporate email so job posts, applications, and candidate messages
              sit under the right brand.
            </p>
            <div className={styles.emptyActions}>
              <Button onClick={() => navigate(ONBOARDING_PATHS.company)}>
                Create company
              </Button>
              <Button
                variant="secondary"
                onClick={() => setIsJoinModalOpen(true)}>
                Join company
              </Button>
            </div>
          </div>
        ) : (
          <div className={styles.list}>
            {organizations.map((org) => {
              const isActive = org.id === profile?.activeOrganizationId
              const isOwner = org.ownerId === profile?.id
              return (
                <article
                  key={org.id}
                  className={`${styles.card} ${
                    isActive ? styles.cardActive : ''
                  }`}>
                  <div className={styles.cardMain}>
                    <CompanyLogo name={org.name} logoUrl={org.logoUrl} />
                    <div className={styles.cardBody}>
                      <div className={styles.nameRow}>
                        <h3 className={styles.name}>{org.name}</h3>
                        {isActive && (
                          <span className={styles.activeChip}>Working as</span>
                        )}
                        {!isOwner && (
                          <span className={styles.memberChip}>Team member</span>
                        )}
                        <StatusBadge
                          status={titleCase(org.status)}
                          {...getOrganizationStatusBadge(org.status)}
                        />
                      </div>
                      <p className={styles.meta}>
                        {org.industry || 'Industry not set'}
                        {org.address ? ` · ${org.address}` : ''}
                      </p>
                      <div className={styles.facts}>
                        {org.email && <span>{org.email}</span>}
                        {org.website && <span>{org.website}</span>}
                        {org.phone && <span>{org.phone}</span>}
                      </div>
                    </div>
                  </div>
                  <div className={styles.cardActions}>
                    {!isActive && (
                      <button
                        type="button"
                        className={styles.switchBtn}
                        disabled={isSwitching}
                        onClick={() => switchOrganization(org.id)}>
                        Work as this company
                      </button>
                    )}
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          className={styles.editBtn}
                          onClick={() => setEditing(org)}>
                          <FiEdit2 size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className={styles.deleteBtn}
                          onClick={() => setPendingDelete(org)}>
                          <FiTrash2 size={14} />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </PagePanel>

      {editing && (
        <EditCompanyDrawer
          open
          organization={editing}
          onClose={() => setEditing(null)}
        />
      )}

      <JoinCompanyModal
        open={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        variant="danger"
        title={`Delete ${pendingDelete?.name ?? 'company'}?`}
        message="This permanently deletes the company along with every job posted under it, all applications, assessments and messages on those jobs, and the company's scout campaigns. Any active paid plan is cancelled. Recruiters on the team keep their accounts. This cannot be undone."
        confirmLabel="Delete company"
        isConfirming={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </PageShell>
  )
}

export default Company
