import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MyReview } from '@/features/people/reviewTypes'

import { SelfReviewCard } from './SelfReviewCard'

const mocks = vi.hoisted(() => ({
  fetchMyReview: vi.fn(),
  submitSelfReview: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/reviewService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchMyReview: mocks.fetchMyReview,
  submitSelfReview: mocks.submitSelfReview,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const open: MyReview = {
  review: {
    goalCycleName: 'Q4 2026 KPI',
    selfOpensOn: '2026-12-01',
    managerDueOn: '2027-01-16',
    talksFrom: '2027-01-19',
    talksTo: '2027-01-30',
    status: 'open',
    canWrite: true,
  },
  questions: [{ id: 'q-1', text: 'Which close step slowed you down most?' }],
  selfReview: null,
  managerReview: null,
}

const renderCard = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <SelfReviewCard staffId="s-1" />
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
})

describe('SelfReviewCard', () => {
  it('shows nothing when no review covers the person', async () => {
    mocks.fetchMyReview.mockResolvedValue({
      review: null,
      questions: [],
      selfReview: null,
      managerReview: null,
    })
    const { container } = renderCard()
    await waitFor(() => expect(mocks.fetchMyReview).toHaveBeenCalled())
    expect(container.textContent).toBe('')
  })

  it('needs the text and every department question before sending', async () => {
    mocks.fetchMyReview.mockResolvedValue(open)
    mocks.submitSelfReview.mockResolvedValue({
      ...open,
      review: { ...open.review!, canWrite: false },
      selfReview: {
        text: 'A steady quarter.',
        answers: [
          {
            questionId: 'q-1',
            question: 'Which close step slowed you down most?',
            answer: 'Bank statements.',
          },
        ],
        submittedAt: '2026-12-21T09:00:00.000Z',
      },
    })
    renderCard()
    const send = await screen.findByRole('button', { name: 'Send self-review' })
    fireEvent.change(screen.getByLabelText('How did your quarter go?'), {
      target: { value: 'A steady quarter.' },
    })
    expect((send as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(
      screen.getByLabelText('Which close step slowed you down most?'),
      { target: { value: 'Bank statements.' } },
    )
    fireEvent.click(send)
    await waitFor(() =>
      expect(mocks.submitSelfReview).toHaveBeenCalledWith('s-1', {
        text: 'A steady quarter.',
        answers: [{ questionId: 'q-1', answer: 'Bank statements.' }],
      }),
    )
    expect(await screen.findByText('Bank statements.')).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Send self-review' }),
    ).toBeNull()
  })

  it('shows the manager review once HR released it', async () => {
    mocks.fetchMyReview.mockResolvedValue({
      ...open,
      review: { ...open.review!, status: 'released', canWrite: false },
      managerReview: {
        summary: 'Owned the close.',
        focus: '',
        rating: 4,
        ratingName: 'Strong',
        authorName: 'Mo Manager',
        sentAt: '2027-01-10T09:00:00.000Z',
      },
    })
    renderCard()
    expect(await screen.findByText('Strong')).toBeTruthy()
    expect(screen.getByText('Owned the close.')).toBeTruthy()
  })
})
