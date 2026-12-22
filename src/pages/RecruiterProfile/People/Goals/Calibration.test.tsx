import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { CalibrationView } from '@/features/people/calibrationTypes'

import { Calibration } from './Calibration'

const mocks = vi.hoisted(() => ({
  fetchCalibration: vi.fn(),
  fetchChanges: vi.fn(),
  fetchManagerPeople: vi.fn(),
  lockRatings: vi.fn(),
  changeRating: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/calibrationService', async (original) => ({
  ...(await original<object>()),
  fetchCalibration: mocks.fetchCalibration,
  fetchChanges: mocks.fetchChanges,
  fetchManagerPeople: mocks.fetchManagerPeople,
  lockRatings: mocks.lockRatings,
  changeRating: mocks.changeRating,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const view: CalibrationView = {
  status: 'open',
  locked: false,
  lockedAt: null,
  lockedByName: null,
  canChange: true,
  scope: { departmentId: null, name: 'All departments' },
  departments: [{ id: 'd-eng', name: 'Engineering' }],
  expected: 412,
  rated: 398,
  missing: 14,
  average: 3.4,
  companyAverage: 3.4,
  topShare: 41,
  companyTopShare: 41,
  changes: 0,
  distribution: [
    { level: 5, name: 'Outstanding', percent: 6, guide: 5 },
    { level: 4, name: 'Strong', percent: 35, guide: 30 },
    { level: 3, name: 'On track', percent: 44, guide: 45 },
    { level: 2, name: 'Needs support', percent: 12, guide: 15 },
    { level: 1, name: 'Not yet there', percent: 3, guide: 5 },
  ],
  managers: [
    {
      managerId: 'm-1',
      name: 'Yusuf Danjuma',
      people: 12,
      average: 4.1,
      topShare: 67,
      flagged: true,
      note: 'Rated higher than the comparison average by 0.7',
    },
    {
      managerId: 'm-2',
      name: 'Adaeze Eze',
      people: 74,
      average: 3.2,
      topShare: 28,
      flagged: false,
      note: 'In line with the comparison average',
    },
  ],
  comparison: null,
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={['/people/goal-cycles/c-1/calibration']}>
        <Routes>
          <Route
            path="/people/goal-cycles/:cycleId/calibration"
            element={<Calibration />}
          />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.fetchCalibration.mockResolvedValue(view)
  mocks.fetchChanges.mockResolvedValue({ changes: [], total: 0 })
  mocks.fetchManagerPeople.mockResolvedValue({ people: [], total: 0 })
})

describe('Calibration', () => {
  it('shows the counts, the spread against the guide and which teams to look at', async () => {
    renderPage()

    expect(await screen.findByText('398 of 412')).toBeTruthy()
    expect(screen.getByText('14 reviews still missing')).toBeTruthy()
    expect(screen.getByText('4, Strong')).toBeTruthy()
    expect(screen.getByText('Yusuf Danjuma')).toBeTruthy()
    expect(screen.getByText('Review')).toBeTruthy()
    expect(screen.getByText('Fine')).toBeTruthy()
  })

  it('locks the ratings after a confirm', async () => {
    mocks.lockRatings.mockResolvedValue({})
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Lock ratings' }))
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Lock ratings' })).at(-1)!,
    )

    await waitFor(() =>
      expect(mocks.lockRatings).toHaveBeenCalledWith(
        '/organizations/o-1/goal-cycles/c-1/calibration',
      ),
    )
  })

  it('hides every change once the ratings can no longer change', async () => {
    mocks.fetchCalibration.mockResolvedValue({
      ...view,
      canChange: false,
      locked: true,
      lockedByName: 'Philip Kosana',
    })
    renderPage()

    expect(await screen.findByText('Locked by Philip Kosana')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Lock ratings' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Change a rating' })).toBeNull()
  })

  it('changes a rating from a manager row with a reason', async () => {
    mocks.fetchManagerPeople.mockResolvedValue({
      total: 1,
      people: [
        {
          staffId: 's-1',
          fullName: 'Dayo Alabi',
          rating: 5,
          ratingName: 'Outstanding',
          changed: false,
        },
      ],
    })
    renderPage()
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Change a rating' }))[0]!,
    )

    expect(await screen.findByText(/Yusuf Danjuma's team/)).toBeTruthy()
    expect(
      (screen.getByRole('button', { name: 'Save change' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
  })
})
