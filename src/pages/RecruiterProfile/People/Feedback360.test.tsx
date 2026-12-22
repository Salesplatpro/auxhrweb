import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Feedback360Setup } from '@/features/people/feedback360Types'

import { Feedback360 } from './Feedback360'

const mocks = vi.hoisted(() => ({
  fetchSetup: vi.fn(),
  fetchProgress: vi.fn(),
  createRound: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/people/services/feedback360Service', async (original) => ({
  ...(await original<object>()),
  fetchSetup: mocks.fetchSetup,
  fetchProgress: mocks.fetchProgress,
  createRound: mocks.createRound,
}))

const setup: Feedback360Setup = {
  cycles: [
    {
      id: 'c-1',
      name: 'Q4 360',
      opensOn: '2026-12-01',
      answersDueOn: '2026-12-20',
      resultsOn: '2026-12-31',
      phase: 'closed',
      people: 2,
      asked: 5,
      sent: 3,
    },
  ],
  rules: {
    anonymous: true,
    minGroup: 3,
    peers: { min: 3, max: 5 },
    directReports: { max: 5 },
    maxComment: 1000,
    questions: [
      { key: 'priorities', text: 'Shares clear priorities', kind: 'rating' },
      { key: 'keep', text: 'What should they keep doing?', kind: 'comment' },
    ],
  },
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <Feedback360 />
      </MemoryRouter>
    </SWRConfig>,
  )

describe('Feedback360', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchSetup.mockResolvedValue(setup)
    mocks.fetchProgress.mockResolvedValue({
      total: 1,
      rows: [
        {
          staffId: 's-1',
          fullName: 'Mo Manager',
          source: 'required',
          selfSent: true,
          managerSent: false,
          peersChosen: 3,
          peersSent: 2,
          reportsAsked: 1,
          reportsSent: 1,
        },
      ],
    })
    mocks.createRound.mockResolvedValue({})
  })

  it('states the anonymity rule and shows progress as counts only', async () => {
    renderPage()
    expect(
      await screen.findByText(/once 3 of them have sent answers/),
    ).toBeTruthy()
    expect(await screen.findByText('Mo Manager')).toBeTruthy()
    expect(screen.getByText('2 of 3 sent')).toBeTruthy()
    expect(screen.getByText('Closed, results not shared')).toBeTruthy()
  })

  it('starts a round once it has a name and three dates', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Start a round' }),
    )
    const start = screen.getByRole('button', { name: 'Start round' })
    expect((start as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Round name'), {
      target: { value: 'Q1 360' },
    })
    fireEvent.change(screen.getByLabelText('Requests go out'), {
      target: { value: '2027-01-05' },
    })
    fireEvent.change(screen.getByLabelText('Answers due'), {
      target: { value: '2027-01-20' },
    })
    fireEvent.change(screen.getByLabelText('Results shared'), {
      target: { value: '2027-01-31' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Start round' }))
    await waitFor(() =>
      expect(mocks.createRound).toHaveBeenCalledWith('o-1', {
        name: 'Q1 360',
        opensOn: '2027-01-05',
        answersDueOn: '2027-01-20',
        resultsOn: '2027-01-31',
      }),
    )
  })
})
