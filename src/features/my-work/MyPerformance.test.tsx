import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  DevelopmentItem,
  MyPerformance as MyPerformanceData,
} from '@/features/people/types'

import { MyPerformance } from './MyPerformance'

const mocks = vi.hoisted(() => ({
  fetchMyPerformance: vi.fn(),
  setMyGoalProgress: vi.fn(),
  setMyDevelopmentDone: vi.fn(),
  setMyDevelopmentProgress: vi.fn(),
  addMyDevelopmentItem: vi.fn(),
  fetchDevelopmentChanges: vi.fn(),
  fetchMyReport: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/peopleService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...mocks,
}))

vi.mock(
  '@/features/people/services/efficiencyReportService',
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    fetchMyReport: mocks.fetchMyReport,
  }),
)

vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const WEEK = '2026-11-02'

const base: MyPerformanceData = {
  staffId: 's-1',
  isExecutive: false,
  currentWeek: WEEK,
  jobDescription: null,
  goals: [],
  reports: { items: [], total: 0 },
  development: [],
  feedback: [],
  completionRequests: [],
}

const planItem = (
  overrides: Partial<DevelopmentItem> = {},
): DevelopmentItem => ({
  id: 'd-1',
  weakArea: 'SQL',
  action: 'Course',
  dueOn: null,
  yearGoal: 'Write reports alone',
  status: 'open',
  state: 'not_started',
  source: 'manual',
  progress: 0,
  agreedByName: null,
  agreedAt: null,
  waitingForManager: false,
  version: 1,
  ...overrides,
})

const renderPage = (overrides: Partial<MyPerformanceData> = {}) => {
  mocks.fetchMyPerformance.mockResolvedValue({ ...base, ...overrides })
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MyPerformance staffId="s-1" />
    </SWRConfig>,
  )
}

describe('MyPerformance', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchDevelopmentChanges.mockResolvedValue([])
    mocks.fetchMyReport.mockResolvedValue(null)
  })

  it('shows a skill with its goal, state and who has agreed, and saves progress', async () => {
    mocks.setMyDevelopmentProgress.mockResolvedValue(
      planItem({ progress: 60, state: 'in_progress' }),
    )
    renderPage({
      development: [
        planItem({
          agreedByName: 'Amaka Obi',
          agreedAt: '2027-01-12T09:00:00.000Z',
        }),
      ],
    })
    expect(await screen.findByText('Not started')).toBeTruthy()
    expect(
      screen.getByText('Goal for the year: Write reports alone'),
    ).toBeTruthy()
    expect(screen.getByText(/Agreed with Amaka Obi on/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Percent done on SQL'), {
      target: { value: '60' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(mocks.setMyDevelopmentProgress).toHaveBeenCalledWith(
        's-1',
        'd-1',
        60,
      ),
    )
    expect(await screen.findByText('In progress')).toBeTruthy()
  })

  it('says a skill the employee added is waiting for the manager', async () => {
    renderPage({ development: [planItem({ waitingForManager: true })] })
    expect(
      await screen.findByText('Waiting for your manager to agree'),
    ).toBeTruthy()
  })

  it('shows a shared efficiency report with who reviewed it, and nothing when none is shared', async () => {
    mocks.fetchMyReport.mockResolvedValue({
      quarter: '2027-Q1',
      snapshot: {
        quarter: '2027-Q1',
        score: 82,
        partial: false,
        parts: [
          { key: 'goals', weight: 0.5, value: 80 },
          { key: 'reports', weight: 0.25, value: 90 },
          { key: 'rating', weight: 0.25, value: 80 },
        ],
        goals: 3,
        reports: 10,
        feedback: [{ month: '2027-01', rating: 4 }],
      },
      recommendations: [{ text: 'Plan on Mondays', suggested: true }],
      reviewedByName: 'Amaka Obi',
      reviewedAt: '2027-04-02T09:00:00.000Z',
      sharedAt: '2027-04-02T09:00:00.000Z',
      reply: null,
      replyAt: null,
    })
    renderPage()
    expect(await screen.findByText('My efficiency report')).toBeTruthy()
    expect(screen.getByText(/Reviewed by Amaka Obi on/)).toBeTruthy()
    expect(screen.getByText('82 / 100')).toBeTruthy()
    expect(screen.getByText('Suggested')).toBeTruthy()
  })

  it('shows no efficiency report until the manager shares one', async () => {
    renderPage()
    await screen.findByText('My development plan')
    expect(screen.queryByText('My efficiency report')).toBeNull()
  })

  it('shows the changes to the plan', async () => {
    mocks.fetchDevelopmentChanges.mockResolvedValue([
      {
        id: 'c-1',
        itemId: 'd-1',
        skill: 'SQL',
        kind: 'edited',
        summary: 'Changed the learning',
        changedByName: 'Amaka Obi',
        createdAt: '2027-01-12T09:00:00.000Z',
      },
    ])
    renderPage({ development: [planItem()] })
    expect(await screen.findByText(/Changed the learning/)).toBeTruthy()
  })

  it('saves goal progress only for a whole number from 0 to 99', async () => {
    mocks.setMyGoalProgress.mockResolvedValue({
      id: 'g-1',
      title: 'Ship it',
      keyResults: [],
      target: null,
      dueOn: '2099-01-01',
      progress: 99,
      status: 'approved',
      source: 'manual',
      version: 1,
      approvedByName: 'Mo',
      approvedAt: 'now',
    })
    renderPage({
      goals: [
        {
          id: 'g-1',
          title: 'Ship it',
          keyResults: [],
          target: null,
          dueOn: '2099-01-01',
          progress: 40,
          status: 'approved',
          source: 'manual',
          version: 1,
          approvedByName: 'Mo',
          approvedAt: 'now',
          completedAt: null,
          completedByName: null,
          reportFrequency: null,
        },
      ],
    })
    fireEvent.click(
      await screen.findByRole('button', { name: 'Update progress' }),
    )
    const input = await screen.findByLabelText('Percent done on Ship it')
    const save = screen.getByRole('button', { name: 'Save' })
    expect((save as HTMLButtonElement).disabled).toBe(true)
    for (const bad of ['100', '101', '-1', '5.5', '']) {
      fireEvent.change(input, { target: { value: bad } })
      expect((save as HTMLButtonElement).disabled).toBe(true)
    }
    fireEvent.change(input, { target: { value: '99' } })
    fireEvent.click(save)
    await waitFor(() =>
      expect(mocks.setMyGoalProgress).toHaveBeenCalledWith('s-1', 'g-1', 99),
    )
    expect(
      (
        await screen.findByRole('progressbar', {
          name: 'Progress on Ship it',
        })
      ).getAttribute('aria-valuenow'),
    ).toBe('99')
  })

  it('lets the employee tick off a plan item and read their feedback', async () => {
    mocks.setMyDevelopmentDone.mockResolvedValue(
      planItem({ status: 'done', state: 'done' }),
    )
    renderPage({
      development: [planItem()],
      feedback: [
        {
          id: 'f-1',
          month: '2026-10',
          rating: 4,
          notes: 'Solid month',
          byName: 'Mo',
          version: 1,
          updatedAt: '',
        },
      ],
    })
    expect(await screen.findByText('Solid month')).toBeTruthy()
    expect(screen.getByText('2026-10: 4 / 5')).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox'))
    await waitFor(() =>
      expect(mocks.setMyDevelopmentDone).toHaveBeenCalledWith(
        's-1',
        'd-1',
        true,
      ),
    )
  })

  it('explains a load failure', async () => {
    mocks.fetchMyPerformance.mockRejectedValue(new Error('down'))
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <MyPerformance staffId="s-1" />
      </SWRConfig>,
    )
    expect(
      await screen.findByText("Couldn't load your goals and reports"),
    ).toBeTruthy()
  })
})
