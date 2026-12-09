import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { OrgBranch, OrgCard } from '@/features/people/structureTypes'

import { branchSummary, cardMeta, OrgChart } from './OrgChart'

const mocks = vi.hoisted(() => ({
  useOrgBranch: vi.fn(),
  navigate: vi.fn(),
}))

vi.mock('@/features/people/hooks/useStructure', () => ({
  useOrgBranch: mocks.useOrgBranch,
  useLadder: () => ({ ladder: null }),
  useRoles: () => ({ roles: [] }),
  useLinkableJobs: () => ({ jobs: [] }),
}))
vi.mock('@/features/people/hooks/useStaffData', () => ({
  useStaffOptions: () => ({ options: [] }),
}))
vi.mock('@/features/organizations/hooks/useCompanyDetails', () => ({
  useDepartmentList: () => ({ departments: [] }),
}))
vi.mock('@/features/profile/hooks/useProfile', () => ({
  useProfile: () => ({
    profile: { activeOrganization: { name: 'Kosana Tech Ltd' } },
  }),
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}))

const card = (id: string, extra: Partial<OrgCard> = {}): OrgCard => ({
  id,
  fullName: `Person ${id}`,
  jobTitle: 'Designer',
  department: null,
  roleTitle: null,
  levelName: 'Staff',
  levelRank: 5,
  managerId: null,
  managerLeft: false,
  dotted: false,
  directReports: 0,
  dottedReports: 0,
  dottedManagerName: null,
  teams: 0,
  peopleBelow: 0,
  ...extra,
})

const branches: Record<string, OrgBranch> = {
  top: {
    people: [
      card('ceo', { levelName: 'Executive', directReports: 1, peopleBelow: 2 }),
    ],
    total: 1,
    vacancies: [],
  },
  ceo: {
    people: [
      card('head', { directReports: 1, dottedReports: 1, peopleBelow: 1 }),
      card('helper', { dotted: true }),
    ],
    total: 2,
    vacancies: [
      {
        id: 'v-1',
        roleId: 'r-1',
        roleTitle: 'Product Design Lead',
        departmentId: null,
        departmentName: null,
        levelId: 'l-1',
        levelName: 'Team lead',
        levelRank: 4,
        reportsToId: 'ceo',
        reportsToName: 'Person ceo',
        job: {
          id: 'j-1',
          title: 'Product Design Lead',
          status: 'active',
          applicants: 3,
        },
        createdByName: 'Owner',
        createdAt: '2026-12-01T00:00:00Z',
      },
    ],
  },
}

beforeEach(() => {
  mocks.useOrgBranch.mockImplementation(
    (_org: string, query: { parentId?: string } | null) => ({
      branch: query ? branches[query.parentId ?? 'top'] ?? null : null,
      isLoading: false,
      hasError: false,
      mutate: vi.fn(),
    }),
  )
})

const showChart = () =>
  render(
    <MemoryRouter>
      <OrgChart />
    </MemoryRouter>,
  )

describe('OrgChart', () => {
  it('describes each card the way the chart does', () => {
    expect(cardMeta(card('a', { directReports: 3 }), null)).toBe('3 reports')
    expect(
      cardMeta(card('a', { directReports: 1, dottedReports: 1 }), null),
    ).toBe('1 report, 1 dotted')
    expect(cardMeta(card('a', { dotted: true }), 'Chidi Eze')).toBe(
      'Dotted line to Chidi Eze',
    )
    expect(
      branchSummary(
        card('a', { directReports: 6, peopleBelow: 412, teams: 6 }),
      ),
    ).toBe('412 people, 6 teams')
    expect(
      branchSummary(card('a', { directReports: 2, peopleBelow: 2 })),
    ).toBeNull()
  })

  it('loads the top of the chart and opens a branch on demand', () => {
    showChart()
    expect(
      screen.getByText(
        'Everyone in Kosana Tech Ltd, drawn from the reporting lines you saved.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Person ceo')).toBeTruthy()
    expect(screen.queryByText('Person head')).toBeNull()

    fireEvent.click(
      screen.getByRole('button', { name: 'Show the people under Person ceo' }),
    )
    expect(screen.getByText('Person head')).toBeTruthy()
    expect(screen.getByText('1 report, 1 dotted')).toBeTruthy()
    expect(screen.getByText('Dotted line to Person ceo')).toBeTruthy()
    expect(screen.getByText('Product Design Lead, 3 applicants')).toBeTruthy()
    expect(screen.getByText('Vacant')).toBeTruthy()
  })

  it('hides dotted-line people when the toggle is off', () => {
    showChart()
    fireEvent.click(
      screen.getByRole('button', { name: 'Show the people under Person ceo' }),
    )
    fireEvent.click(
      screen.getByRole('switch', { name: 'Show dotted-line managers' }),
    )
    expect(screen.queryByText('Person helper')).toBeNull()
    expect(screen.getByText('Person head')).toBeTruthy()
  })

  it('links each person to their role and reporting line page', () => {
    showChart()
    expect(
      screen.getByRole('link', { name: 'Person ceo' }).getAttribute('href'),
    ).toBe('/recruiterDashboard/people/employees/ceo/role-and-reporting-line')
  })
})
