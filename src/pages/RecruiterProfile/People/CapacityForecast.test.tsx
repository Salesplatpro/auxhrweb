import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { CapacityForecast as Forecast } from '@/features/people/capacityTypes'

import { CapacityForecast } from './CapacityForecast'

const mocks = vi.hoisted(() => ({
  fetchCapacityForecast: vi.fn(),
  exportRowsToCsv: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/capacityService', async (original) => ({
  ...(await original<object>()),
  fetchCapacityForecast: mocks.fetchCapacityForecast,
}))
vi.mock('@/utils/exportRowsToCsv', () => ({
  exportRowsToCsv: mocks.exportRowsToCsv,
}))

const forecast: Forecast = {
  from: '2026-11-30',
  to: '2027-01-24',
  teams: [
    {
      team: 'Engineering',
      people: 32,
      capacity: 'stretched',
      reason: '9 goals fall due in 8 weeks, 2 open roles unfilled',
    },
    {
      team: 'Sales',
      people: 24,
      capacity: 'available',
      reason: 'Few goals fall due in the next 8 weeks',
    },
  ],
  inputs: [
    {
      key: 'workload',
      label: 'Workload answers in weekly reports',
      detail: 'Light, About right or Heavy, last 12 weeks',
      count: 480,
    },
    {
      key: 'leave',
      label: 'Approved leave',
      detail: 'Weekdays of leave in the next 8 weeks, from the leave records',
      count: 35,
    },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.fetchCapacityForecast.mockResolvedValue(forecast)
})

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <CapacityForecast />
      </MemoryRouter>
    </SWRConfig>,
  )

describe('CapacityForecast', () => {
  it('shows each team with its capacity and main reason', async () => {
    renderPage()

    expect(await screen.findByText('Engineering')).toBeTruthy()
    expect(screen.getByText('Stretched')).toBeTruthy()
    expect(
      screen.getByText('9 goals fall due in 8 weeks, 2 open roles unfilled'),
    ).toBeTruthy()
    expect(screen.getByText('Available')).toBeTruthy()
  })

  it('lists every input it used with its count', async () => {
    renderPage()

    expect(
      await screen.findByText('Workload answers in weekly reports'),
    ).toBeTruthy()
    expect(screen.getByText(/Approved leave/)).toBeTruthy()
    expect(screen.getByText(/: 480/)).toBeTruthy()
    expect(screen.getByText(/: 35/)).toBeTruthy()
  })

  it('downloads the table', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))

    expect(mocks.exportRowsToCsv).toHaveBeenCalledWith(
      ['Team', 'People', 'Capacity', 'Main reason'],
      expect.arrayContaining([
        ['Sales', '24', 'Available', 'Few goals fall due in the next 8 weeks'],
      ]),
      'capacity-forecast-2026-11-30.csv',
    )
  })
})
