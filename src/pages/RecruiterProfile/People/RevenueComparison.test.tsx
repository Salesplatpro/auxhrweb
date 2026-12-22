import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { RevenueComparison as Comparison } from '@/features/people/revenueTypes'

import { RevenueComparison } from './RevenueComparison'

const mocks = vi.hoisted(() => ({
  fetchRevenueComparison: vi.fn(),
  requestRevenueRecommendations: vi.fn(),
  exportRowsToCsv: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/revenueService', async (original) => ({
  ...(await original<object>()),
  fetchRevenueComparison: mocks.fetchRevenueComparison,
  requestRevenueRecommendations: mocks.requestRevenueRecommendations,
}))
vi.mock('@/utils/exportRowsToCsv', () => ({
  exportRowsToCsv: mocks.exportRowsToCsv,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const available: Comparison = {
  available: true,
  quarter: '2026-Q4',
  currency: 'NGN',
  revenueGoal: 1000,
  revenueSoFar: 700,
  version: 1,
  revenuePercent: 70,
  suppliedByName: 'Philip Kosana',
  suppliedAt: '2026-12-01T10:00:00.000Z',
  attainment: 74,
  gap: 4,
  departments: [
    {
      department: 'Sales',
      people: 24,
      attainment: 81,
      gap: 11,
      status: 'ahead',
    },
    {
      department: 'Marketing',
      people: 11,
      attainment: 58,
      gap: -12,
      status: 'behind',
    },
    {
      department: 'Legal',
      people: 2,
      attainment: null,
      gap: null,
      status: null,
    },
  ],
  recommendations: null,
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <RevenueComparison />
      </MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.fetchRevenueComparison.mockResolvedValue(available)
})

describe('RevenueComparison', () => {
  it('says the comparison is unavailable and asks for a figure', async () => {
    mocks.fetchRevenueComparison.mockResolvedValue({
      available: false,
      quarter: '2026-Q4',
    })
    renderPage()

    expect(
      await screen.findByText('The comparison is not available yet'),
    ).toBeTruthy()
    expect(screen.getByText('Revenue goal')).toBeTruthy()
    expect(screen.queryByText('By department')).toBeNull()
  })

  it('shows each department against revenue and who supplied the figure', async () => {
    renderPage()

    expect(await screen.findByText('70%')).toBeTruthy()
    expect(screen.getByText(/supplied by Philip Kosana/)).toBeTruthy()
    expect(screen.getByText('11 points ahead')).toBeTruthy()
    expect(screen.getByText('12 points behind')).toBeTruthy()
    expect(screen.getByText('Ahead')).toBeTruthy()
    expect(screen.getByText('Behind')).toBeTruthy()
    expect(screen.getAllByText('Too few people to show')).toHaveLength(1)
  })

  it('downloads the department table', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))

    expect(mocks.exportRowsToCsv).toHaveBeenCalledWith(
      ['Department', 'KPI attainment %', 'Points against revenue', 'Status'],
      expect.arrayContaining([['Sales', '81', '11', 'Ahead']]),
      'revenue-comparison-2026-Q4.csv',
    )
  })

  it('writes recommendations, labelled as AI advice, and shows when they are old', async () => {
    mocks.requestRevenueRecommendations.mockResolvedValue({})
    mocks.fetchRevenueComparison
      .mockResolvedValueOnce(available)
      .mockResolvedValue({
        ...available,
        recommendations: {
          items: [
            { title: 'Review Marketing goals', detail: '12 points behind.' },
          ],
          current: false,
          at: '2026-12-02T10:00:00.000Z',
        },
      })
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Write recommendations' }),
    )

    expect(await screen.findByText('Review Marketing goals')).toBeTruthy()
    expect(screen.getByText('AI advice')).toBeTruthy()
    expect(
      screen.getByText('The figures have changed since this was written.'),
    ).toBeTruthy()
    await waitFor(() =>
      expect(mocks.requestRevenueRecommendations).toHaveBeenCalledWith(
        'o-1',
        expect.stringMatching(/^\d{4}-Q[1-4]$/),
      ),
    )
  })
})
