import { fireEvent, render, screen, within } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GoalTree as Tree } from '@/features/people/goalTypes'

import { GoalTree } from './GoalTree'

const mocks = vi.hoisted(() => ({
  tree: null as unknown,
  exportCsv: vi.fn(),
}))

vi.mock('@/features/people/hooks/useGoals', () => ({
  useGoalCycles: () => ({ cycles: [], isLoading: false }),
  useGoalCycle: () => ({
    cycle: {
      id: 'c-1',
      name: 'Q1 2027',
      framework: 'okr',
      overrides: [
        { departmentId: 'd-1', departmentName: 'Sales', framework: 'kpi' },
      ],
    },
  }),
  useGoalTree: () => ({
    tree: mocks.tree,
    isLoading: false,
    hasError: false,
    mutate: vi.fn(),
  }),
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/organizations/hooks/useCompanyDetails', () => ({
  useDepartmentList: () => ({ departments: [], isLoading: false }),
}))
vi.mock('@/utils/exportRowsToCsv', () => ({ exportRowsToCsv: mocks.exportCsv }))

const tree: Tree = {
  cycle: {
    id: 'c-1',
    name: 'Q1 2027',
    startsOn: '2027-01-01',
    endsOn: '2027-03-31',
    day: 54,
    days: 90,
  },
  stats: {
    total: 2,
    companyAndDepartment: 1,
    teamAndPersonal: 1,
    approved: 1,
    waiting: 1,
    onTrack: 100,
    atRisk: 0,
    behind: 0,
    averageProgress: 54,
  },
  rows: [
    {
      id: 'g-1',
      title: 'Reach 120 paying customers',
      scope: 'company',
      depth: 0,
      parentGoalId: null,
      ownerId: 's-1',
      ownerName: 'Philip Kosana',
      framework: 'okr',
      progress: 54,
      status: 'approved',
      track: 'on_track',
    },
    {
      id: 'g-2',
      title: 'Book 40 demos every month',
      scope: 'team',
      depth: 1,
      parentGoalId: 'g-1',
      ownerId: 's-2',
      ownerName: 'Seyi Ola',
      framework: 'kpi',
      progress: 0,
      status: 'submitted',
      track: null,
    },
  ],
  truncated: false,
}

const show = () =>
  render(
    <MemoryRouter initialEntries={['/c-1/tree']}>
      <Routes>
        <Route path="/:cycleId/tree" element={<GoalTree />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.tree = tree
})

describe('GoalTree', () => {
  it('shows each goal under its parent with the cycle numbers', () => {
    show()
    expect(screen.getByText('Reach 120 paying customers')).toBeTruthy()
    const table = within(screen.getByRole('table', { name: 'Goal tree' }))
    expect(table.getByText('On track')).toBeTruthy()
    expect(table.getByText('Waiting for approval')).toBeTruthy()
    expect(screen.getByText('Day 54 of 90')).toBeTruthy()
    expect(
      screen.getByText('1 company and department, 1 team and personal'),
    ).toBeTruthy()
    expect(
      screen.getByText(
        /Sales uses KPI for this cycle\. Everyone else uses OKR/,
      ),
    ).toBeTruthy()
  })

  it('exports the tree with each goal’s parent', () => {
    show()
    fireEvent.click(screen.getByText('Export'))
    const [, rows] = mocks.exportCsv.mock.calls[0]!
    expect(rows[1]).toEqual([
      'Team',
      'Book 40 demos every month',
      'Reach 120 paying customers',
      'Seyi Ola',
      'KPI',
      '0%',
      'Waiting for approval',
    ])
  })
})
