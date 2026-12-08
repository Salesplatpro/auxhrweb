import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GoalCycle } from '@/features/people/goalTypes'

import { GoalCycles } from './GoalCycles'

const mocks = vi.hoisted(() => ({
  cycles: [] as unknown[],
  mutate: vi.fn(),
  copy: vi.fn(),
  remove: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/useGoals', () => ({
  useGoalCycles: () => ({
    cycles: mocks.cycles,
    isLoading: false,
    hasError: false,
    mutate: mocks.mutate,
  }),
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/goalService', () => ({
  copyGoalCycle: mocks.copy,
  deleteGoalCycle: mocks.remove,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const cycle = (extra: Partial<GoalCycle>): GoalCycle => ({
  id: 'c-1',
  name: 'Q4 2026',
  startsOn: '2026-10-01',
  endsOn: '2026-12-31',
  framework: 'okr',
  wholeCompany: true,
  status: 'active',
  finished: true,
  departments: [],
  overrides: [
    { departmentId: 'd-1', departmentName: 'Sales', framework: 'kpi' },
  ],
  recommendation: null,
  version: 3,
  copiedFromId: null,
  createdByName: 'Halima Bello',
  startedAt: '2026-10-01T08:00:00Z',
  closedAt: null,
  ...extra,
})

const show = () =>
  render(
    <MemoryRouter initialEntries={['/cycles']}>
      <Routes>
        <Route path="/cycles" element={<GoalCycles />} />
        <Route
          path="/recruiterDashboard/people/goal-cycles/:cycleId/edit"
          element={<p>Editing the copy</p>}
        />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.cycles = [
    cycle({}),
    cycle({ id: 'c-2', name: 'Q1 2027', status: 'draft', finished: false }),
  ]
})

describe('GoalCycles', () => {
  it('offers to copy only a finished cycle and to delete only a draft', () => {
    show()
    expect(screen.getAllByRole('button', { name: 'Copy' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(1)
    expect(screen.getAllByText('OKR, Sales uses KPI')).toHaveLength(2)
  })

  it('copies a finished cycle with new dates and opens the copy', async () => {
    mocks.copy.mockResolvedValue(cycle({ id: 'c-9', name: 'Q1 2027' }))
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(screen.getByText('Template: OKR')).toBeTruthy()
    expect(screen.getByText('Sales uses KPI')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Cycle name'), {
      target: { value: 'Q1 2027' },
    })
    fireEvent.change(screen.getByLabelText('Starts on'), {
      target: { value: '2027-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Ends on'), {
      target: { value: '2027-03-31' },
    })
    fireEvent.click(screen.getByText('Create cycle'))
    await waitFor(() =>
      expect(screen.getByText('Editing the copy')).toBeTruthy(),
    )
    expect(mocks.copy).toHaveBeenCalledWith('o-1', 'c-1', {
      name: 'Q1 2027',
      startsOn: '2027-01-01',
      endsOn: '2027-03-31',
    })
  })
})
