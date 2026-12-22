import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type {
  Feedback360Results,
  My360,
  RequestForm,
} from '@/features/people/feedback360Types'

import { Feedback360Tab } from './Feedback360Tab'

const mocks = vi.hoisted(() => ({
  fetchRequests: vi.fn(),
  fetchRequestForm: vi.fn(),
  saveDraft: vi.fn(),
  sendAnswers: vi.fn(),
  fetchMy360: vi.fn(),
  searchCandidates: vi.fn(),
  choosePeers: vi.fn(),
  askFor360: vi.fn(),
  fetchResults: vi.fn(),
  writeThemes: vi.fn(),
}))

vi.mock('@/features/people/services/feedback360Service', async (original) => ({
  ...(await original<object>()),
  ...mocks,
}))

const form: RequestForm = {
  id: 'r-1',
  cycleName: 'Q4 360',
  answersDueOn: '2026-12-30',
  subjectName: 'Mo Manager',
  relation: 'direct_report',
  state: 'not_started',
  answered: 0,
  total: 6,
  canEdit: true,
  answers: { ratings: {}, comments: {} },
  questions: {
    rated: [
      { key: 'priorities', text: 'Shares clear priorities' },
      { key: 'listens', text: 'Listens and acts on feedback' },
    ],
    comments: [{ key: 'keep', text: 'What should they keep doing?' }],
  },
}

const my360: My360 = {
  rounds: [
    {
      cycleId: 'c-1',
      name: 'Q4 360',
      phase: 'open',
      answersDueOn: '2026-12-30',
      resultsOn: '2027-01-10',
      source: 'required',
      selfSent: false,
      peers: [],
      canChoosePeers: true,
      resultsReady: false,
    },
  ],
  askable: [],
  rules: { peersMin: 3, peersMax: 5 },
}

const results: Feedback360Results = {
  cycle: { id: 'c-1', name: 'Q4 360' },
  minGroup: 3,
  themes: null,
  themesState: 'too_few',
  groups: [
    {
      relation: 'peer',
      label: 'Peers',
      asked: 3,
      sent: 2,
      visible: false,
      reason: 'Only 2 answered. Results show from 3 answers.',
      averages: [],
    },
  ],
}

const renderTab = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <Feedback360Tab staffId="s-1" />
    </SWRConfig>,
  )

describe('Feedback360Tab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchRequests.mockResolvedValue([
      {
        id: 'r-1',
        cycleName: 'Q4 360',
        answersDueOn: '2026-12-30',
        subjectName: 'Mo Manager',
        relation: 'direct_report',
        state: 'not_started',
        answered: 0,
      },
    ])
    mocks.fetchRequestForm.mockResolvedValue(form)
    mocks.fetchMy360.mockResolvedValue(my360)
    mocks.searchCandidates.mockResolvedValue([
      { staffId: 'p-1', fullName: 'Peer One', jobTitle: null },
    ])
    mocks.saveDraft.mockResolvedValue({})
    mocks.sendAnswers.mockResolvedValue({})
    mocks.choosePeers.mockResolvedValue({})
  })

  it('keeps Send off until every rating is given, and says the answers are anonymous', async () => {
    renderTab()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Give feedback' }),
    )
    expect(await screen.findByText(/Your answers are anonymous/)).toBeTruthy()
    const send = screen.getByRole('button', { name: 'Send feedback' })
    expect((send as HTMLButtonElement).disabled).toBe(true)
    const fives = screen.getAllByRole('button', { name: '5' })
    fives.forEach((five) => fireEvent.click(five))
    expect((send as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    await waitFor(() =>
      expect(mocks.saveDraft).toHaveBeenCalledWith('s-1', 'r-1', {
        ratings: { priorities: 5, listens: 5 },
        comments: {},
      }),
    )
  })

  it('needs three peers before asking them', async () => {
    renderTab()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Choose your peers' }),
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Peer One' }))
    const ask = screen.getByRole('button', { name: 'Ask these peers' })
    expect((ask as HTMLButtonElement).disabled).toBe(true)
    expect(mocks.choosePeers).not.toHaveBeenCalled()
  })

  it('shows a group that is too small with its reason and no numbers', async () => {
    mocks.fetchMy360.mockResolvedValue({
      ...my360,
      rounds: [
        { ...my360.rounds[0], resultsReady: true, canChoosePeers: false },
      ],
    })
    mocks.fetchResults.mockResolvedValue(results)
    renderTab()
    fireEvent.click(await screen.findByRole('button', { name: 'View results' }))
    expect(
      await screen.findByText('Only 2 answered. Results show from 3 answers.'),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: /themes/ })).toBeNull()
  })
})
