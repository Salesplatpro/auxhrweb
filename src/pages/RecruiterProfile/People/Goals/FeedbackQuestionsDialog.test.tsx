import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { FeedbackQuestionsDialog } from './FeedbackQuestionsDialog'

const mocks = vi.hoisted(() => ({
  fetchFeedbackQuestions: vi.fn(),
  saveFeedbackQuestions: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/reviewService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchFeedbackQuestions: mocks.fetchFeedbackQuestions,
  saveFeedbackQuestions: mocks.saveFeedbackQuestions,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const QUESTIONS = [
  { key: 'quality', label: 'Quality of work' },
  { key: 'teamwork', label: 'Teamwork and communication' },
]

beforeEach(() => {
  vi.clearAllMocks()
})

describe('FeedbackQuestionsDialog', () => {
  it('removes and adds questions, then saves them in order', async () => {
    mocks.fetchFeedbackQuestions.mockResolvedValue({ questions: QUESTIONS })
    mocks.saveFeedbackQuestions.mockResolvedValue({ questions: QUESTIONS })
    const onClose = vi.fn()
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <FeedbackQuestionsDialog organizationId="o-1" open onClose={onClose} />
      </SWRConfig>,
    )
    expect(await screen.findByText('Teamwork and communication')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[1]!)
    const add = screen.getByRole('button', { name: 'Add' })
    fireEvent.change(screen.getByLabelText('New question'), {
      target: { value: 'quality of work ' },
    })
    expect((add as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('New question'), {
      target: { value: 'Customer care ' },
    })
    fireEvent.click(add)
    fireEvent.click(screen.getByRole('button', { name: 'Save questions' }))
    await waitFor(() =>
      expect(mocks.saveFeedbackQuestions).toHaveBeenCalledWith(
        '/organizations/o-1/feedback-questions',
        [
          { key: 'quality', label: 'Quality of work' },
          { key: null, label: 'Customer care' },
        ],
      ),
    )
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })
})
