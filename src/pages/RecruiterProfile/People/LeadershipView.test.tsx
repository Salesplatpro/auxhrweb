import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LeadershipView as View } from '@/features/people/types'

import { LeadershipView } from './LeadershipView'

const mocks = vi.hoisted(() => ({
  fetchLeadershipView: vi.fn(),
  saveLeadershipDigest: vi.fn(),
  exportRowsToCsv: vi.fn(),
}))

vi.mock('@/features/people/services/peopleService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchLeadershipView: mocks.fetchLeadershipView,
  saveLeadershipDigest: mocks.saveLeadershipDigest,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/utils/exportRowsToCsv', () => ({
  exportRowsToCsv: mocks.exportRowsToCsv,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const view: View = {
  quarter: '2027-Q1',
  week: 8,
  weeks: 13,
  weekStart: '2027-02-22',
  cards: {
    goalsOnTrack: { percent: 71, onTrack: 5, approved: 7 },
    reportsOnTime: { percent: 65, sent: 13, expected: 20 },
    goalsWaiting: { count: 3, oldestDays: 9 },
    heavyWorkload: { count: 4, mostIn: 'Operations' },
  },
  departments: [
    {
      departmentId: 'd-1',
      name: 'Operations',
      people: 8,
      reportsOnTime: 42,
      goalProgress: 58,
      heavyWorkload: 2,
    },
    {
      departmentId: 'd-2',
      name: 'Design',
      people: 4,
      reportsOnTime: null,
      goalProgress: null,
      heavyWorkload: 0,
    },
  ],
  lookFirst: 'Operations has the lowest on-time report rate (42%).',
  digest: null,
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <LeadershipView />
      </SWRConfig>
    </MemoryRouter>,
  )

describe('LeadershipView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchLeadershipView.mockResolvedValue(view)
  })

  it('shows the cards, each department and what to look at first', async () => {
    renderPage()
    expect(
      await screen.findByText('Q1 2027, week 8 of 13.', { exact: false }),
    ).toBeTruthy()
    expect(screen.getByText('13 of 20 this week')).toBeTruthy()
    expect(screen.getByText('Oldest has waited 9 days')).toBeTruthy()
    expect(screen.getByText('Mostly in Operations')).toBeTruthy()
    expect(screen.getByText('25%')).toBeTruthy()
    expect(screen.getByText('Not due')).toBeTruthy()
    expect(screen.getByText(view.lookFirst!)).toBeTruthy()
  })

  it('exports the department table', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Export' }))
    expect(mocks.exportRowsToCsv).toHaveBeenCalledWith(
      [
        'Department',
        'People',
        'Reports on time',
        'Goal progress',
        'Heavy workload',
      ],
      [
        ['Operations', '8', '42%', '58%', '25%'],
        ['Design', '4', 'Not due', 'No goals', '0%'],
      ],
      expect.stringMatching(/^performance-by-department-.*\.csv$/),
    )
  })

  it('schedules the weekly email on the chosen day', async () => {
    mocks.saveLeadershipDigest.mockResolvedValue({ digest: { weekday: 3 } })
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'No weekly email' }),
    )
    fireEvent.click(screen.getByText('Every Wednesday'))
    await waitFor(() =>
      expect(mocks.saveLeadershipDigest).toHaveBeenCalledWith('o-1', 3),
    )
    expect(
      await screen.findByRole('button', { name: 'Every Wednesday' }),
    ).toBeTruthy()
  })
})
