import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AdviceSettings as Settings } from '@/features/people/adviceTypes'

import { AdviceSettings } from './AdviceSettings'

const mocks = vi.hoisted(() => ({
  fetchAdviceSettings: vi.fn(),
  removeAdviceCoach: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/adviceService', async (original) => ({
  ...(await original<object>()),
  fetchAdviceSettings: mocks.fetchAdviceSettings,
  removeAdviceCoach: mocks.removeAdviceCoach,
}))

const settings: Settings = {
  levels: [
    { id: 'l-1', name: 'Entry', people: 4, aiAdvice: false },
    { id: 'l-2', name: 'Senior', people: 9, aiAdvice: true },
  ],
  coaches: [
    {
      id: 'c-1',
      staffId: 's-1',
      executiveName: 'Bola Boss',
      coachName: 'Cora Coach',
      scope: 'goals',
      since: '2026-12-01',
      until: null,
      active: true,
    },
  ],
  executives: [{ staffId: 's-1', fullName: 'Bola Boss' }],
  members: [{ memberId: 'm-1', name: 'Cora Coach' }],
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <AdviceSettings />
      </MemoryRouter>
    </SWRConfig>,
  )

describe('AdviceSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchAdviceSettings.mockResolvedValue(settings)
    mocks.removeAdviceCoach.mockResolvedValue({})
  })

  it('shows each level as on or off, and the coaches with what they can read', async () => {
    renderPage()
    expect(await screen.findByText('Senior')).toBeTruthy()
    expect(screen.getByText('On')).toBeTruthy()
    expect(screen.getByText('Off')).toBeTruthy()
    expect(screen.getByText('Cora Coach')).toBeTruthy()
    expect(screen.getByText('Goals only')).toBeTruthy()
    expect(screen.getByText('No end date')).toBeTruthy()
  })

  it('removes a coach after confirming', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }))
    expect(screen.getByText('Remove Cora Coach?')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' }).pop()!)
    await waitFor(() =>
      expect(mocks.removeAdviceCoach).toHaveBeenCalledWith('o-1', 'c-1'),
    )
  })

  it('needs an executive, a coach and a start date before adding', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Add a coach' }))
    const add = screen.getByRole('button', { name: 'Add coach' })
    expect((add as HTMLButtonElement).disabled).toBe(true)
  })
})
