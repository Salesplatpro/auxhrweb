import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GoalApprovals } from './GoalApprovals'

const mocks = vi.hoisted(() => ({
  data: null as unknown,
  mutate: vi.fn(),
  approve: vi.fn(),
  returnGoal: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/useGoals', () => ({
  useTeamGoals: () => ({ data: mocks.data, mutate: mocks.mutate }),
}))
vi.mock('@/features/people/services/peopleService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  approveGoal: mocks.approve,
}))
vi.mock('@/features/people/services/goalService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  returnGoal: mocks.returnGoal,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const item = (
  id: string,
  staffId: string,
  fullName: string,
  title: string,
) => ({
  staff: { id: staffId, fullName, jobTitle: 'Product Designer' },
  goal: {
    id,
    staffId,
    ownerName: fullName,
    cycleId: 'c-1',
    framework: 'okr',
    scope: 'self',
    title,
    description: null,
    perspective: null,
    initiative: null,
    measures: [
      {
        id: `${id}-kr`,
        title: 'Cut hand-off time from 5 days to 2',
        measure: null,
        unit: 'days',
        startValue: 5,
        targetValue: 2,
        currentValue: 5,
        weight: null,
        source: 'entered',
        sourceProvider: null,
        sourceLabel: null,
        sourceSyncedAt: null,
        sourceConfig: null,
        sourceNote: null,
        sourceStale: false,
        attainment: 0,
      },
    ],
    parentGoal: {
      id: 'p',
      title: 'Make design hand-off painless',
      ownerName: 'Tunde Bakare',
    },
    companyPriority: null,
    dueOn: '2027-03-31',
    reportFrequency: null,
    visibility: 'public',
    companyValues: [],
    status: 'submitted',
    progress: 0,
    version: 3,
    source: 'manual',
    submittedAt: '2026-11-24T10:00:00Z',
    approvedAt: null,
    approvedByName: null,
    returnedAt: null,
    returnNote: null,
    returnedByName: null,
    changeRequestedAt: null,
    changeRequestNote: null,
    completedAt: null,
    createdAt: '2026-11-24T10:00:00Z',
  },
})

beforeEach(() => {
  vi.clearAllMocks()
  mocks.data = {
    items: [
      item('g-1', 's-1', 'Ifeoma Nnadi', 'Cut design hand-off time'),
      item('g-2', 's-2', 'Kunle Afolabi', 'Prepare the UI kit'),
    ],
    waiting: 2,
    people: 2,
  }
})

describe('GoalApprovals', () => {
  it('opens the first goal and needs a comment to send it back', async () => {
    mocks.returnGoal.mockResolvedValue({})
    render(<GoalApprovals managerStaffId="m-1" />)
    expect(screen.getByText('2 goals from 2 people')).toBeTruthy()
    expect(
      screen.getByText(
        'Linked to: Make design hand-off painless, owned by Tunde Bakare',
      ),
    ).toBeTruthy()
    fireEvent.click(screen.getByText('Ask for changes'))
    expect(
      screen.getByText('Add a short note so they know what to change.'),
    ).toBeTruthy()
    expect(mocks.returnGoal).not.toHaveBeenCalled()
    fireEvent.change(
      screen.getByPlaceholderText('Add a short note for Ifeoma'),
      {
        target: { value: 'Make the target 3 days' },
      },
    )
    fireEvent.click(screen.getByText('Ask for changes'))
    await waitFor(() =>
      expect(mocks.returnGoal).toHaveBeenCalledWith(
        '/my-work/m-1/team/s-1',
        expect.objectContaining({ id: 'g-1', version: 3 }),
        'Make the target 3 days',
      ),
    )
  })

  it('approves another goal after opening it', async () => {
    mocks.approve.mockResolvedValue({})
    render(<GoalApprovals managerStaffId="m-1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    fireEvent.click(screen.getByText('Approve goal'))
    await waitFor(() =>
      expect(mocks.approve).toHaveBeenCalledWith(
        '/my-work/m-1/team/s-2',
        'g-2',
        3,
      ),
    )
  })

  it('stays hidden when nothing is waiting', () => {
    mocks.data = { items: [], waiting: 0, people: 0 }
    const { container } = render(<GoalApprovals managerStaffId="m-1" />)
    expect(container.textContent).toBe('')
  })
})
