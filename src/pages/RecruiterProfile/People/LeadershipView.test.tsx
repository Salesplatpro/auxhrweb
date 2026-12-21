import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LeadershipView as View } from '@/features/people/types'

import { LeadershipView } from './LeadershipView'

const mocks = vi.hoisted(() => ({
  fetchLeadershipView: vi.fn(),
  saveLeadershipDigest: vi.fn(),
  exportRowsToCsv: vi.fn(),
  capabilities: [] as string[],
}))

vi.mock('@/features/people/services/peopleService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchLeadershipView: mocks.fetchLeadershipView,
  saveLeadershipDigest: mocks.saveLeadershipDigest,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({
    organizationId: 'o-1',
    capabilities: mocks.capabilities,
  }),
}))
vi.mock('@/utils/exportRowsToCsv', () => ({
  exportRowsToCsv: mocks.exportRowsToCsv,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const view: View = {
  department: null,
  quarter: '2027-Q1',
  week: 8,
  weeks: 13,
  weekStart: '2027-02-22',
  cards: {
    goalsOnTrack: { percent: 71, onTrack: 5, approved: 7, trend: null },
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

const renderPage = (path = '/people/leadership') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <Routes>
          <Route path="/people/leadership" element={<LeadershipView />} />
          <Route
            path="/people/leadership/:departmentId"
            element={<LeadershipView />}
          />
        </Routes>
      </SWRConfig>
    </MemoryRouter>,
  )

describe('LeadershipView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.capabilities = []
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

  it('shows the change since last month only when there is one', async () => {
    renderPage()
    expect(await screen.findByText('5 of 7 approved goals')).toBeTruthy()
    expect(screen.queryByText(/since last month/)).toBeNull()
  })

  it('shows goals on track up 4 points since last month', async () => {
    mocks.fetchLeadershipView.mockResolvedValue({
      ...view,
      cards: {
        ...view.cards,
        goalsOnTrack: { ...view.cards.goalsOnTrack, trend: 4 },
      },
    })
    renderPage()
    expect(await screen.findByText('points since last month')).toBeTruthy()
    expect(screen.getByText('+4')).toBeTruthy()
  })

  it('links each named department to its own view', async () => {
    renderPage()
    const link = await screen.findByRole('link', { name: 'Operations' })
    expect(link.getAttribute('href')).toBe(
      '/recruiterDashboard/people/leadership/d-1',
    )
  })

  it('shows one department with a link to its report status', async () => {
    mocks.capabilities = ['reports']
    mocks.fetchLeadershipView.mockResolvedValue({
      ...view,
      department: { id: 'd-1', name: 'Operations' },
      departments: [view.departments[0]!],
      lookFirst: null,
    })
    renderPage('/people/leadership/d-1')

    const link = await screen.findByRole('link', {
      name: 'See report status for Operations',
    })
    expect(link.getAttribute('href')).toBe(
      '/recruiterDashboard/people/weekly-reports?departmentId=d-1',
    )
    expect(mocks.fetchLeadershipView).toHaveBeenCalledWith('o-1', 'd-1')
    expect(screen.getByText('13 of 20 this week')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Export' })).toBeNull()
    expect(screen.queryByText('Departments')).toBeNull()
  })

  it('hides the report status link from someone without weekly reports', async () => {
    mocks.fetchLeadershipView.mockResolvedValue({
      ...view,
      department: { id: 'd-1', name: 'Operations' },
    })
    renderPage('/people/leadership/d-1')

    expect(await screen.findByText('13 of 20 this week')).toBeTruthy()
    expect(
      screen.queryByRole('link', { name: 'See report status for Operations' }),
    ).toBeNull()
  })
})
