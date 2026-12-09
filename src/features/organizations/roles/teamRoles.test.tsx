import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { recruiterNavSections } from '@/components/features/recruiter/SideBar/sidebarData'
import RequirePermission from '@/components/routing/RequirePermission'
import { TeamRoles } from '@/pages/RecruiterProfile/Company/TeamRoles'

import { jobFormToPayload } from '../../../pages/RecruiterProfile/PostJobs/utils/jobFormValues'
import { RolePermissions } from '../types'

const mocks = vi.hoisted(() => ({
  fetchRoles: vi.fn(),
  createRole: vi.fn(),
  fetchMyPermissions: vi.fn(),
  profile: {
    id: 'u-owner',
    activeOrganizationId: 'org-1',
  } as Record<string, unknown>,
}))

vi.mock(
  '@/features/organizations/services/organizationService',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    fetchRoles: mocks.fetchRoles,
    createRole: mocks.createRole,
    fetchMyPermissions: mocks.fetchMyPermissions,
  }),
)
vi.mock('@/features/profile/hooks/useProfile', () => ({
  useProfile: () => ({ profile: mocks.profile, isLoading: false }),
}))
vi.mock('@/features/organizations/hooks/useMyOrganizations', () => ({
  useMyOrganizations: () => ({
    organizations: [{ id: 'org-1', ownerId: 'u-owner' }],
  }),
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const level = (
  jobs: string,
  candidates: string,
  peopleData: string,
  pay: string,
  performance: string,
  billing: string,
) =>
  ({
    jobs,
    candidates,
    peopleData,
    pay,
    performance,
    billing,
  } as RolePermissions)

const ROLES = {
  roles: [
    {
      key: 'owner',
      name: 'Owner',
      description: 'Everything.',
      custom: false,
      permissions: level('all', 'all', 'all', 'all', 'all', 'all'),
      people: 1,
    },
    {
      key: 'hiring_manager',
      name: 'Hiring manager',
      description: 'Own jobs.',
      custom: false,
      permissions: level('own', 'own', 'none', 'none', 'team', 'none'),
      people: 12,
    },
  ],
  levels: {
    jobs: ['all', 'own', 'none'],
    candidates: ['all', 'own', 'none'],
    peopleData: ['all', 'department', 'none'],
    pay: ['all', 'department', 'read', 'none'],
    performance: ['all', 'department', 'team', 'summary', 'none'],
    billing: ['all', 'none'],
  },
}

const renderWithSwr = (ui: React.ReactElement) =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>{ui}</MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.profile = { id: 'u-owner', activeOrganizationId: 'org-1' }
  mocks.fetchRoles.mockResolvedValue(ROLES)
})

describe('Team roles and permissions', () => {
  it('shows each role with its levels in words', async () => {
    renderWithSwr(<TeamRoles />)
    expect(await screen.findByText('Hiring manager')).toBeTruthy()
    expect(screen.getAllByText('Own jobs')).toHaveLength(2)
    expect(screen.getByText('Own team')).toBeTruthy()
    expect(screen.getByText('12')).toBeTruthy()
    expect(screen.getByText('A person can only have one role')).toBeTruthy()
  })

  it('adds a role from the drawer', async () => {
    mocks.createRole.mockResolvedValue({})
    renderWithSwr(<TeamRoles />)
    await screen.findByText('Hiring manager')
    fireEvent.click(screen.getByRole('button', { name: 'Add a role' }))
    fireEvent.change(screen.getByLabelText(/Role name/), {
      target: { value: 'Talent partner' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add role' }))
    await waitFor(() =>
      expect(mocks.createRole).toHaveBeenCalledWith('org-1', {
        name: 'Talent partner',
        permissions: level('own', 'own', 'none', 'none', 'none', 'none'),
      }),
    )
  })

  it('tells anyone but the owner that only the owner sees this', () => {
    mocks.profile = { id: 'u-other', activeOrganizationId: 'org-1' }
    renderWithSwr(<TeamRoles />)
    expect(
      screen.getByText("Only the company's owner can see this"),
    ).toBeTruthy()
    expect(mocks.fetchRoles).not.toHaveBeenCalled()
  })
})

describe('RequirePermission', () => {
  const renderGuard = () =>
    renderWithSwr(
      <Routes>
        <Route element={<RequirePermission area="jobs" />}>
          <Route index element={<p>Hiring content</p>} />
        </Route>
      </Routes>,
    )

  it('opens the pages when the role includes the area', async () => {
    mocks.fetchMyPermissions.mockResolvedValue({
      role: { key: 'recruiter', name: 'Recruiter', custom: false },
      isOwner: false,
      permissions: level('all', 'all', 'none', 'none', 'none', 'none'),
    })
    renderGuard()
    expect(await screen.findByText('Hiring content')).toBeTruthy()
  })

  it('explains when the role leaves the area out', async () => {
    mocks.fetchMyPermissions.mockResolvedValue({
      role: { key: 'finance_viewer', name: 'Finance viewer', custom: false },
      isOwner: false,
      permissions: level('none', 'none', 'none', 'read', 'none', 'all'),
    })
    renderGuard()
    expect(
      await screen.findByText("Your role doesn't include jobs"),
    ).toBeTruthy()
    expect(screen.queryByText('Hiring content')).toBeNull()
  })
})

describe('sidebar by role', () => {
  const labels = (sections: ReturnType<typeof recruiterNavSections>) =>
    sections.map((section) => [
      section.label,
      section.items.map((item) => item.name),
    ])

  it('drops hiring and shows only Pay to a finance viewer', () => {
    expect(
      labels(
        recruiterNavSections({}, false, false, {
          hiring: false,
          payList: true,
          summary: false,
        }),
      ).slice(0, 1),
    ).toEqual([['People', ['Pay']]])
  })

  it('shows the quarterly review to an executive', () => {
    const sections = recruiterNavSections({}, false, false, {
      hiring: false,
      payList: false,
      summary: true,
    })
    expect(labels(sections)[0]).toEqual(['People', ['Quarterly review']])
  })
})

describe('job form hiring manager', () => {
  const base = {
    jobBrief: '',
    role: 'r',
    requirements: '',
    minSalary: '1',
    maxSalary: '',
    compensationPeriod: 'yearly',
    currency: 'NGN',
    workMode: [],
    experienceLevel: '',
    location: { country: '', state: '', city: '' },
    skills: [],
    goals: [],
    department: '',
    employmentType: 'full_time',
    closesAt: '',
    shareOptions: false,
  } as unknown as Parameters<typeof jobFormToPayload>[0]

  it('leaves the hiring manager out until a job loads one or someone picks one', () => {
    expect(jobFormToPayload(base)).not.toHaveProperty('hiringManagerUserId')
    expect(
      jobFormToPayload({ ...base, hiringManagerUserId: '' }),
    ).toMatchObject({
      hiringManagerUserId: null,
    })
    expect(
      jobFormToPayload({ ...base, hiringManagerUserId: 'u-2' }),
    ).toMatchObject({
      hiringManagerUserId: 'u-2',
    })
  })
})
