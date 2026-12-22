import { render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AiEfficiency } from './AiEfficiency'

const mocks = vi.hoisted(() => ({ fetchAiEfficiency: vi.fn() }))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock(
  '@/features/people/services/efficiencyReportService',
  async (original) => ({
    ...(await original<object>()),
    fetchAiEfficiency: mocks.fetchAiEfficiency,
  }),
)

describe('AiEfficiency', () => {
  beforeEach(() => {
    mocks.fetchAiEfficiency.mockResolvedValue({
      from: '2027-01-01',
      to: '2027-03-31',
      hoursSaved: 12.5,
      reportsWithoutReminder: { count: 40, total: 50 },
      adviceHelpful: { helpful: 30, answered: 45 },
      adviceDismissed: 15,
      uses: [
        {
          key: 'advice',
          label: 'Weekly advice for staff',
          used: 120,
          kept: 30,
          keptLabel: 'marked helpful',
          minutesSaved: 600,
        },
        {
          key: 'revenue',
          label: 'Revenue recommendations',
          used: 2,
          kept: null,
          keptLabel: null,
          minutesSaved: 40,
        },
      ],
    })
  })

  it('shows the cards and the uses, and says time saved is an estimate', async () => {
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <MemoryRouter>
          <AiEfficiency />
        </MemoryRouter>
      </SWRConfig>,
    )
    expect(await screen.findByText('about 12.5')).toBeTruthy()
    expect(screen.getByText('40 of 50')).toBeTruthy()
    expect(screen.getByText('30 of 45')).toBeTruthy()
    expect(screen.getByText('30 marked helpful')).toBeTruthy()
    expect(screen.getByText('Not rated')).toBeTruthy()
    expect(screen.getByText(/Time saved is an estimate/)).toBeTruthy()
  })
})
