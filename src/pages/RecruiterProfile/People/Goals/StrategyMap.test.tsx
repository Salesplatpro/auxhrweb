import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { StrategyMap as Map } from '@/features/people/strategyMapTypes'

import { StrategyMap } from './StrategyMap'

const mocks = vi.hoisted(() => ({
  fetchStrategyMap: vi.fn(),
  checkConflicts: vi.fn(),
  dismissConflict: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/strategyMapService', async (original) => ({
  ...(await original<object>()),
  fetchStrategyMap: mocks.fetchStrategyMap,
  checkConflicts: mocks.checkConflicts,
  dismissConflict: mocks.dismissConflict,
}))

const map: Map = {
  cycle: { id: 'c-1', name: 'This quarter' },
  truncated: false,
  perspectives: [
    {
      key: 'financial',
      label: 'Financial',
      goals: [
        {
          id: 'g-1',
          title: 'Grow revenue',
          scope: 'company',
          ownerName: 'Bola Boss',
          progress: 40,
          track: 'on_track',
          parentGoalId: null,
        },
      ],
    },
    {
      key: 'customer',
      label: 'Customer',
      goals: [
        {
          id: 'g-2',
          title: 'Reach 120 customers',
          scope: 'department',
          ownerName: 'Mo Manager',
          progress: 10,
          track: 'behind',
          parentGoalId: 'g-1',
        },
      ],
    },
    { key: 'internal_process', label: 'Internal process', goals: [] },
    { key: 'learning_and_growth', label: 'Learning and growth', goals: [] },
  ],
  conflicts: [
    {
      id: 'f-1',
      reason: 'Booking deals needs more calls.',
      goals: [
        { id: 'g-2', title: 'Book 40 deals', ownerName: 'Mo Manager' },
        { id: 'g-3', title: 'Cut calls in half', ownerName: 'Ada Obi' },
      ],
    },
  ],
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={['/c-1']}>
        <Routes>
          <Route path="/:cycleId" element={<StrategyMap />} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

describe('StrategyMap', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchStrategyMap.mockResolvedValue(map)
    mocks.checkConflicts.mockResolvedValue({ checked: 3, flagged: 1 })
    mocks.dismissConflict.mockResolvedValue({})
  })

  it('shows goals by perspective, what each supports, and the flagged clash with its reason', async () => {
    renderPage()
    expect(await screen.findByText('Grow revenue')).toBeTruthy()
    expect(screen.getByText(/Supports: Grow revenue/)).toBeTruthy()
    expect(screen.getByText('Behind')).toBeTruthy()
    expect(screen.getByText('Book 40 deals and Cut calls in half')).toBeTruthy()
    expect(screen.getByText('Booking deals needs more calls.')).toBeTruthy()
  })

  it('checks for conflicts and dismisses a flag', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Check for conflicts' }),
    )
    await waitFor(() => expect(mocks.checkConflicts).toHaveBeenCalled())
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    await waitFor(() =>
      expect(mocks.dismissConflict).toHaveBeenCalledWith('o-1', 'f-1'),
    )
  })
})
