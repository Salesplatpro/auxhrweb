import { render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CoachedPersonPage, CoachingList } from './Coaching'

const mocks = vi.hoisted(() => ({
  fetchCoaching: vi.fn(),
  fetchCoachedPerson: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/adviceService', async (original) => ({
  ...(await original<object>()),
  fetchCoaching: mocks.fetchCoaching,
  fetchCoachedPerson: mocks.fetchCoachedPerson,
}))

const renderAt = (path: string) =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/coaching" element={<CoachingList />} />
          <Route path="/coaching/:staffId" element={<CoachedPersonPage />} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

describe('Coaching', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the people the coach can read now', async () => {
    mocks.fetchCoaching.mockResolvedValue([
      { staffId: 's-1', fullName: 'Bola Boss', scope: 'goals', until: null },
    ])
    renderAt('/coaching')
    expect(await screen.findByText('Bola Boss')).toBeTruthy()
  })

  it('says so when nobody is left to coach', async () => {
    mocks.fetchCoaching.mockResolvedValue([])
    renderAt('/coaching')
    expect(await screen.findByText('Nobody to coach right now')).toBeTruthy()
  })

  it('shows goals only, with no reports section, when HR allowed goals only', async () => {
    mocks.fetchCoachedPerson.mockResolvedValue({
      staffId: 's-1',
      fullName: 'Bola Boss',
      scope: 'goals',
      goals: [
        { id: 'g-1', title: 'Grow revenue', progress: 40, dueOn: '2027-03-31' },
      ],
      reports: null,
    })
    renderAt('/coaching/s-1')
    expect(await screen.findByText('Grow revenue')).toBeTruthy()
    expect(screen.queryByText('Weekly reports')).toBeNull()
  })

  it('explains when access has ended', async () => {
    mocks.fetchCoachedPerson.mockRejectedValue({ response: { status: 404 } })
    renderAt('/coaching/s-1')
    expect(await screen.findByText("You can't read this person")).toBeTruthy()
  })
})
