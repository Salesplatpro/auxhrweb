import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ReviewSetup as Setup } from '@/features/people/reviewTypes'

import { ReviewSetup } from './ReviewSetup'

const mocks = vi.hoisted(() => ({
  fetchReviewSetup: vi.fn(),
  saveReviewSetup: vi.fn(),
  moveReview: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/reviewService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchReviewSetup: mocks.fetchReviewSetup,
  saveReviewSetup: mocks.saveReviewSetup,
  moveReview: mocks.moveReview,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const KEY = '/organizations/o-1/goal-cycles/c-1/review'

const draft: Setup = {
  goalCycle: {
    id: 'c-1',
    name: 'Q4 2026 KPI',
    startsOn: '2026-10-01',
    endsOn: '2026-12-31',
    status: 'active',
  },
  review: null,
  departments: [{ id: 'd-ops', name: 'Operations' }],
  ratingScale: [
    { level: 5, name: 'Outstanding', meaning: 'Far beyond the goals' },
    { level: 3, name: 'On track', meaning: 'Meets the goals' },
  ],
  included: 12,
  leftOut: 2,
  missingManager: 1,
  withApprovedGoals: 10,
  progress: { selfSubmitted: 0, sentToHr: 0, released: 0 },
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={['/c-1/review']}>
        <Routes>
          <Route path="/:cycleId/review" element={<ReviewSetup />} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ReviewSetup', () => {
  it('shows the checks and blocks opening while someone has no manager', async () => {
    mocks.fetchReviewSetup.mockResolvedValue(draft)
    renderPage()
    expect(
      await screen.findByText('Set up the Q4 2026 KPI review'),
    ).toBeTruthy()
    expect(screen.getByText('1 missing')).toBeTruthy()
    expect(screen.getByText('2 missing')).toBeTruthy()
    expect(screen.getByText('Outstanding')).toBeTruthy()
    const open = screen.getByRole('button', { name: 'Open the review' })
    expect((open as HTMLButtonElement).disabled).toBe(true)
  })

  it('saves the draft before opening, then offers the release', async () => {
    const ready = { ...draft, missingManager: 0 }
    const opened: Setup = {
      ...ready,
      review: {
        id: 'r-1',
        goalCycleId: 'c-1',
        selfOpensOn: '2027-01-05',
        managerDueOn: '2027-01-16',
        talksFrom: '2027-01-19',
        talksTo: '2027-01-30',
        status: 'open',
        questions: [],
      },
    }
    mocks.fetchReviewSetup.mockResolvedValue(ready)
    mocks.saveReviewSetup.mockResolvedValue(ready)
    mocks.moveReview.mockResolvedValue(opened)
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Open the review' }),
    )
    await waitFor(() =>
      expect(mocks.moveReview).toHaveBeenCalledWith(KEY, 'open'),
    )
    expect(mocks.saveReviewSetup).toHaveBeenCalledWith(
      KEY,
      expect.objectContaining({ questions: [] }),
    )
    expect(
      await screen.findByRole('button', { name: 'Release reviews to staff' }),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Save draft' })).toBeNull()
  })
})
