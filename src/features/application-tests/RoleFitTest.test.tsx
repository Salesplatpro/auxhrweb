import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TEST_KINDS } from './kinds'
import { RoleFitTest } from './RoleFitTest'
import { useApplicationTestsStore } from './store'

const { attemptMock, submitMock } = vi.hoisted(() => ({
  attemptMock: vi.fn(),
  submitMock: vi.fn(),
}))

vi.mock('@/redux/api/talent', () => ({
  useRoleFitAttemptQuery: () => attemptMock(),
  useSubmitRoleFitAnswersMutation: () => [submitMock, { isLoading: false }],
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const MINUTE_MS = 60 * 1000

const attempt = (endsAt: string) => ({
  data: {
    attemptId: 'a1',
    attemptNumber: 1,
    startedAt: new Date(Date.now() - MINUTE_MS).toISOString(),
    endsAt,
    timeLimitMinutes: 20,
    questions: [
      {
        id: 'q1',
        skill: 'Forecasting',
        kind: 'multiple_choice',
        question: 'Which deal closes first?',
        options: ['A1', 'B1', 'C1', 'D1'],
        minutes: 2,
      },
      {
        id: 'q2',
        skill: 'Negotiation',
        kind: 'short_answer',
        question: 'A buyer asks for 15 percent off.',
        options: [],
        minutes: 5,
      },
    ],
  },
  error: undefined,
  isLoading: false,
  refetch: vi.fn(),
})

const renderTest = (onFinished = vi.fn()) => {
  render(
    <RoleFitTest
      jobId="job1"
      config={TEST_KINDS['role-fit']}
      context="Sales Manager · Acme"
      draftKey="ada:app1:role-fit"
      onFinished={onFinished}
    />,
  )
  return onFinished
}

beforeEach(() => {
  useApplicationTestsStore.setState({ drafts: {} })
  submitMock.mockReturnValue({
    unwrap: () => Promise.resolve({ outcome: 'passed', retryAt: null }),
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('RoleFitTest', () => {
  it('shows the time left and sends both kinds of answer', async () => {
    attemptMock.mockReturnValue(
      attempt(new Date(Date.now() + 10 * MINUTE_MS).toISOString()),
    )
    const onFinished = renderTest()

    expect(screen.getByRole('timer').textContent).toMatch(
      /Time left (9:5\d|10:00)/,
    )
    fireEvent.click(screen.getByRole('radio', { name: /B1/ }))
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Offer 5 percent for a two-year deal' },
    })
    fireEvent.click(screen.getByRole('button', { name: /submit/i }))

    await waitFor(() => expect(onFinished).toHaveBeenCalledWith(2, 2))
    expect(submitMock).toHaveBeenCalledWith({
      jobId: 'job1',
      answers: { q1: 1, q2: 'Offer 5 percent for a two-year deal' },
    })
  })

  it('sends what was answered by itself when time runs out', async () => {
    useApplicationTestsStore.setState({
      drafts: { 'ada:app1:role-fit': { answers: { q1: 2 }, index: 0 } },
    })
    attemptMock.mockReturnValue(
      attempt(new Date(Date.now() - 1000).toISOString()),
    )
    const onFinished = renderTest()

    await waitFor(() => expect(onFinished).toHaveBeenCalledWith(1, 2))
    expect(submitMock).toHaveBeenCalledTimes(1)
    expect(submitMock).toHaveBeenCalledWith({
      jobId: 'job1',
      answers: { q1: 2 },
    })
  })
})
