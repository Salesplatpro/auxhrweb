import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { RecordCheck } from '@/features/people/onboardingTypes'
import type { StaffMember } from '@/features/people/types'
import { toDateOnly, todayDateOnly } from '@/features/people/utils/formatDate'

import { EndEmploymentDialog } from '../EndEmploymentDialog'
import { EndEmploymentRecord } from './EndEmploymentRecord'
import { OnboardingList } from './OnboardingList'

const mocks = vi.hoisted(() => ({
  fetchRecordCheck: vi.fn(),
  previewClosingSummary: vi.fn(),
  fetchOnboardingList: vi.fn(),
  endEmployment: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/onboardingService', async (original) => ({
  ...(await original<object>()),
  fetchRecordCheck: mocks.fetchRecordCheck,
  previewClosingSummary: mocks.previewClosingSummary,
  fetchOnboardingList: mocks.fetchOnboardingList,
}))
vi.mock('@/features/people/hooks/useStaffActions', () => ({
  useStaffActions: () => ({
    endEmployment: mocks.endEmployment,
    isSaving: false,
  }),
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({
    organizationId: 'org-1',
    isDepartmentAdmin: false,
  }),
}))
vi.mock('@/features/people/hooks/useStaffData', async (original) => ({
  ...(await original<object>()),
  useStaffMember: () => ({ staff }),
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const daysAgo = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return toDateOnly(date)
}

const staff = {
  id: 's-1',
  fullName: 'Ada Obi',
  startDate: daysAgo(40),
  endingOn: null,
  endReason: null,
} as unknown as StaffMember

const record: RecordCheck = {
  applies: true,
  reasonRequired: true,
  staffName: 'Ada Obi',
  day: 41,
  lengthDays: 90,
  planVersion: 1,
  latestVersionConfirmedAt: '2026-11-28T09:00:00Z',
  confirmed: 1,
  outcomes: 1,
  notMet: 1,
  reviews: [],
  openQuestions: 0,
  notes: { total: 0, challenges: 0, latestChallenge: null },
  outcomeRecords: [
    {
      outcomeId: 'o-1',
      title: 'Ship one small design to review',
      dueDay: 30,
      confirmedAt: '2026-11-28T09:00:00Z',
      lastResult: null,
      changedAfterConfirm: false,
    },
  ],
  warnings: [],
  reasons: [],
}

const wrap = (element: React.ReactElement, path = '/') =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.endEmployment.mockResolvedValue({ id: 's-1' })
  mocks.previewClosingSummary.mockResolvedValue('Your employment ends.')
})

describe('EndEmploymentDialog inside the first 90 days', () => {
  it('keeps End employment off until a reason is chosen', async () => {
    mocks.fetchRecordCheck.mockResolvedValue(record)
    wrap(
      <EndEmploymentDialog
        staff={staff}
        organizationId="org-1"
        onClose={vi.fn()}
      />,
    )

    expect(await screen.findByText('Reason (required)')).toBeTruthy()
    expect(screen.getByText('Review record')).toBeTruthy()
    const end = screen.getByRole('button', { name: 'End employment' })
    expect((end as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByText('Choose a reason'))
    fireEvent.click(screen.getByText('Conduct'))
    fireEvent.click(screen.getByRole('button', { name: 'End employment' }))
    await waitFor(() =>
      expect(mocks.endEmployment).toHaveBeenCalledWith(
        's-1',
        todayDateOnly(),
        'conduct',
      ),
    )
  })
})

describe('EndEmploymentRecord', () => {
  it('records the confirmed outcome that was not met', async () => {
    mocks.fetchRecordCheck.mockResolvedValue(record)
    wrap(
      <Routes>
        <Route path="/end/:staffId" element={<EndEmploymentRecord />} />
        <Route path="*" element={<p>Employee page</p>} />
      </Routes>,
      '/end/s-1',
    )

    expect(await screen.findByText('Record check')).toBeTruthy()
    fireEvent.click(screen.getByText('Choose a reason'))
    fireEvent.click(screen.getByText('Outcomes not met'))
    const end = screen.getByRole('button', { name: 'End employment' })
    expect((end as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByLabelText('Ship one small design to review'))
    expect(await screen.findByText('Your employment ends.')).toBeTruthy()
    expect(mocks.previewClosingSummary).toHaveBeenLastCalledWith(
      'org-1',
      's-1',
      {
        endDate: todayDateOnly(),
        reason: 'outcomes_not_met',
        unmetOutcomeIds: ['o-1'],
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'End employment' }))
    await waitFor(() =>
      expect(mocks.endEmployment).toHaveBeenCalledWith(
        's-1',
        todayDateOnly(),
        'outcomes_not_met',
        { unmetOutcomeIds: ['o-1'], note: null },
      ),
    )
    expect(await screen.findByText('Employee page')).toBeTruthy()
  })
})

describe('OnboardingList', () => {
  it('shows why each person is flagged', async () => {
    mocks.fetchOnboardingList.mockResolvedValue({
      stats: { inOnboarding: 1, notSent: 0, waiting: 0, atRisk: 1 },
      counts: { all: 1, attention: 1, at_risk: 1, not_sent: 0 },
      total: 1,
      rows: [
        {
          planId: 'p-1',
          staffId: 's-1',
          name: 'Ada Obi',
          jobTitle: 'Product Designer',
          managerName: 'Tunde Bakare',
          day: 12,
          lengthDays: 90,
          startDate: daysAgo(11),
          state: 'active',
          status: 'at_risk',
          why: 'A question has waited 6 days for the manager.',
          flags: [],
          counts: {
            outcomes: 4,
            confirmed: 3,
            answered: 4,
            questionsWaiting: 1,
            changes: 0,
          },
          lastReview: { day: 7, rating: 'on_track' },
          nextCheckin: null,
        },
      ],
    })
    wrap(<OnboardingList />)

    expect(
      await screen.findAllByText(
        'A question has waited 6 days for the manager.',
      ),
    ).toBeTruthy()
    expect(screen.getAllByText('3 of 4').length).toBeGreaterThan(0)
    expect(screen.getByText('Needs attention 1')).toBeTruthy()
  })
})
