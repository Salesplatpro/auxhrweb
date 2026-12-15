import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LadderState, LevelRow } from '@/features/people/structureTypes'

import { Levels } from './Levels'

const mocks = vi.hoisted(() => ({
  ladder: null as unknown,
  mutate: vi.fn(),
  saveLadder: vi.fn(),
  approve: vi.fn(),
  reject: vi.fn(),
  acknowledge: vi.fn(),
}))

vi.mock('@/features/people/hooks/useStructure', () => ({
  useLadder: () => ({
    ladder: mocks.ladder,
    isLoading: false,
    hasError: false,
    mutate: mocks.mutate,
  }),
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/structureService', () => ({
  saveLadder: mocks.saveLadder,
  approveLadderChange: mocks.approve,
  rejectLadderChange: mocks.reject,
  acknowledgeExpertBuilder: mocks.acknowledge,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const level = (
  id: string,
  name: string,
  extra: Partial<LevelRow> = {},
): LevelRow => ({
  id,
  name,
  rank: 1,
  canHaveReports: true,
  goalScope: 'team',
  fullBranchVisibility: true,
  aiAdvice: true,
  roleCount: 0,
  peopleCount: 0,
  ...extra,
})

const state = (extra: Partial<LadderState> = {}): LadderState => ({
  levels: [
    level('a', 'Executive', { aiAdvice: false, roleCount: 1 }),
    level('b', 'Staff'),
  ],
  defaults: [],
  ladderVersion: 3,
  isDefault: true,
  isOwner: true,
  expertAcknowledgedAt: null,
  pendingChange: null,
  ...extra,
})

const show = () =>
  render(
    <MemoryRouter>
      <Levels />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.mutate.mockResolvedValue(undefined)
})

describe('Levels', () => {
  it('saves the whole ladder at once with the version it opened', async () => {
    mocks.ladder = state()
    mocks.saveLadder.mockResolvedValue({ ...state(), applied: true })
    show()
    expect(
      screen.getByText(
        'You are starting from the default five levels. Rename, reorder or change any setting before you save.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('No AI advice')).toBeTruthy()
    const save = screen.getByRole('button', {
      name: 'Save levels',
    }) as HTMLButtonElement
    expect(save.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Level name, rank 2'), {
      target: { value: 'Team member' },
    })
    fireEvent.click(save)
    await waitFor(() => expect(mocks.saveLadder).toHaveBeenCalled())
    expect(mocks.saveLadder).toHaveBeenCalledWith('o-1', {
      ladderVersion: 3,
      levels: [
        expect.objectContaining({
          id: 'a',
          name: 'Executive',
          aiAdvice: false,
        }),
        expect.objectContaining({ id: 'b', name: 'Team member' }),
      ],
    })
  })

  it('shows the owner a waiting change and needs a reason to reject it', async () => {
    mocks.ladder = state({
      isDefault: false,
      pendingChange: {
        id: 'c-1',
        requestedByName: 'Halima Bello',
        createdAt: '2026-11-25T09:40:00Z',
        summary: [{ kind: 'renamed', text: 'Lead becomes Team lead' }],
        proposed: [],
      },
    })
    mocks.reject.mockResolvedValue(state({ isDefault: false }))
    show()
    expect(screen.getByText('Lead becomes Team lead')).toBeTruthy()
    expect(screen.getByText('Waiting for owner')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Reject change' }))
    expect(
      screen.getByText(
        'Add a short note to say why you are rejecting the change.',
      ),
    ).toBeTruthy()
    expect(mocks.reject).not.toHaveBeenCalled()

    fireEvent.change(screen.getByPlaceholderText('Add a short note'), {
      target: { value: 'Keep Lead' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reject change' }))
    await waitFor(() =>
      expect(mocks.reject).toHaveBeenCalledWith('o-1', 'c-1', 'Keep Lead'),
    )
  })

  it('opens the builder only after the expert box is ticked', async () => {
    mocks.ladder = state()
    mocks.acknowledge.mockResolvedValue(state())
    show()
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Build from scratch' })[0]!,
    )
    const open = screen.getByRole('button', {
      name: 'Open the builder',
    }) as HTMLButtonElement
    expect(open.disabled).toBe(true)
    expect(
      screen.getByText('The button below stays off until you tick the box.'),
    ).toBeTruthy()
    fireEvent.click(
      screen.getByLabelText(
        'I confirm that I am an expert in organisational structuring, and I understand that AuxHR does not check this.',
      ),
    )
    fireEvent.click(open)
    await waitFor(() => expect(mocks.acknowledge).toHaveBeenCalledWith('o-1'))
  })
})
