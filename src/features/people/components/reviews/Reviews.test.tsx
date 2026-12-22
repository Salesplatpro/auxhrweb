import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CycleReviewForm, FeedbackForm } from '@/features/people/reviewTypes'

import { MonthlyFeedbackForm } from './MonthlyFeedbackForm'
import { QuarterlyReviewForm } from './QuarterlyReviewForm'

const mocks = vi.hoisted(() => ({
  fetchFeedbackForm: vi.fn(),
  saveFeedbackDraft: vi.fn(),
  sendFeedback: vi.fn(),
  fetchCycleReviewForm: vi.fn(),
  saveCycleReviewDraft: vi.fn(),
  sendCycleReview: vi.fn(),
  addDottedComment: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/reviewService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchFeedbackForm: mocks.fetchFeedbackForm,
  saveFeedbackDraft: mocks.saveFeedbackDraft,
  sendFeedback: mocks.sendFeedback,
  fetchCycleReviewForm: mocks.fetchCycleReviewForm,
  saveCycleReviewDraft: mocks.saveCycleReviewDraft,
  sendCycleReview: mocks.sendCycleReview,
  addDottedComment: mocks.addDottedComment,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const wrap = (element: React.ReactElement) =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {element}
    </SWRConfig>,
  )

const feedbackForm: FeedbackForm = {
  month: '2026-11',
  months: ['2026-10', '2026-11', '2026-12'],
  questions: [
    { key: 'quality', label: 'Quality of work' },
    { key: 'teamwork', label: 'Teamwork and communication' },
    { key: 'ownership', label: 'Ownership of goals' },
  ],
  entry: null,
  draft: null,
  trend: [
    { month: '2026-06', average: 3.4 },
    { month: '2026-11', average: 4 },
  ],
}

const choose = (group: string, value: string) =>
  fireEvent.click(
    within(screen.getByRole('group', { name: group })).getByRole('button', {
      name: value,
    }),
  )

beforeEach(() => {
  vi.clearAllMocks()
})

describe('MonthlyFeedbackForm', () => {
  it('needs all three scores and a note before sending, then sends to the chosen month', async () => {
    mocks.fetchFeedbackForm.mockResolvedValue(feedbackForm)
    mocks.sendFeedback.mockResolvedValue({})
    wrap(
      <MonthlyFeedbackForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )

    expect(
      await screen.findByText('Monthly feedback, Ifeoma Nnadi'),
    ).toBeTruthy()
    expect(screen.getByText('Up 0.6 since Jun.')).toBeTruthy()
    const send = screen.getByRole('button', { name: 'Send feedback' })
    choose('Quality of work', '4')
    choose('Teamwork and communication', '3')
    expect((send as HTMLButtonElement).disabled).toBe(true)
    choose('Ownership of goals', '5')
    fireEvent.change(screen.getByLabelText('What went well'), {
      target: { value: 'Calm hand-offs' },
    })
    expect((send as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(send)
    await waitFor(() =>
      expect(mocks.sendFeedback).toHaveBeenCalledWith('/base', '2026-11', {
        scores: { quality: 4, teamwork: 3, ownership: 5 },
        wentWell: 'Calm hand-offs',
        toImprove: '',
      }),
    )
  })

  it('saves a draft and loads another month', async () => {
    mocks.fetchFeedbackForm.mockResolvedValue(feedbackForm)
    mocks.saveFeedbackDraft.mockResolvedValue({
      savedAt: new Date().toISOString(),
    })
    wrap(
      <MonthlyFeedbackForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    await screen.findByText('Monthly feedback, Ifeoma Nnadi')
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    expect(await screen.findByText(/Draft saved/)).toBeTruthy()
    expect(mocks.saveFeedbackDraft).toHaveBeenCalledWith(
      '/base',
      '2026-11',
      expect.objectContaining({ wentWell: '' }),
    )

    choose('Month', 'Oct')
    await waitFor(() =>
      expect(mocks.fetchFeedbackForm).toHaveBeenLastCalledWith(
        '/base/monthly-feedback?month=2026-10',
      ),
    )
  })

  it('shows sent feedback as final', async () => {
    mocks.fetchFeedbackForm.mockResolvedValue({
      ...feedbackForm,
      entry: {
        id: 'f-1',
        month: '2026-11',
        rating: 4,
        notes: '',
        scores: { quality: 4, teamwork: 3, ownership: 5 },
        wentWell: 'Calm hand-offs',
        toImprove: null,
        byName: 'Amaka Obi',
        version: 1,
        updatedAt: '',
      },
    })
    wrap(
      <MonthlyFeedbackForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    expect(await screen.findByText('Feedback sent')).toBeTruthy()
    expect(screen.getByText('Calm hand-offs')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Send feedback' })).toBeNull()
  })
})

const reviewForm: CycleReviewForm = {
  cycle: {
    id: 'c-1',
    name: 'Q1 2027 OKR',
    startsOn: '2027-01-01',
    endsOn: '2027-03-31',
  },
  goals: [
    {
      goalId: 'g-1',
      title: 'Publish the hand-off checklist',
      status: 'approved',
      progress: 55,
      selfScore: null,
    },
  ],
  review: null,
  draft: {
    content: {
      goals: [{ goalId: 'g-1', score: 4, comment: 'Good checklist' }],
      summary: '',
      focus: '',
    },
    savedAt: new Date().toISOString(),
    savedByName: 'Amaka Obi',
  },
}

describe('QuarterlyReviewForm', () => {
  it('starts from the draft and needs a summary before sending', async () => {
    mocks.fetchCycleReviewForm.mockResolvedValue(reviewForm)
    mocks.sendCycleReview.mockResolvedValue({})
    wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    expect(
      await screen.findByText('Quarterly review, Ifeoma Nnadi'),
    ).toBeTruthy()
    expect(screen.getByText('Not sent yet')).toBeTruthy()
    expect(
      screen.getByText(/55% progress. Ifeoma has not scored this goal./),
    ).toBeTruthy()
    expect(
      (
        screen.getByLabelText(
          'Your comment on Publish the hand-off checklist',
        ) as HTMLInputElement
      ).value,
    ).toBe('Good checklist')
    const send = screen.getByRole('button', { name: 'Send review' })
    expect((send as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Summary of the quarter'), {
      target: { value: 'A strong quarter' },
    })
    fireEvent.click(send)
    await waitFor(() =>
      expect(mocks.sendCycleReview).toHaveBeenCalledWith('/base', 'c-1', {
        goals: [{ goalId: 'g-1', score: 4, comment: 'Good checklist' }],
        summary: 'A strong quarter',
        focus: '',
      }),
    )
  })

  it('says there is nothing to review without a cycle, and shows a sent review as final', async () => {
    mocks.fetchCycleReviewForm.mockResolvedValueOnce({
      cycle: null,
      goals: [],
      review: null,
      draft: null,
    })
    const first = wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    expect(
      await screen.findByText(/so there is nothing to review yet/),
    ).toBeTruthy()
    first.unmount()

    mocks.fetchCycleReviewForm.mockResolvedValueOnce({
      ...reviewForm,
      draft: null,
      review: {
        id: 'r-1',
        goals: [
          {
            goalId: 'g-1',
            title: 'Publish the hand-off checklist',
            progress: 55,
            selfScore: null,
            score: 4,
            comment: 'Good checklist',
          },
        ],
        summary: 'A strong quarter',
        focus: '',
        authorName: 'Amaka Obi',
        sentAt: '2027-03-30T10:00:00.000Z',
      },
    })
    wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    expect(await screen.findByText('A strong quarter')).toBeTruthy()
    expect(screen.getByText('Sent')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Send review' })).toBeNull()
  })

  it('offers an optional overall rating from the scale and names it on a sent review', async () => {
    const ratingScale = [
      { level: 4, name: 'Strong', meaning: 'Above the goals most of the time' },
      { level: 3, name: 'On track', meaning: 'Meets the goals' },
    ]
    mocks.fetchCycleReviewForm.mockResolvedValueOnce({
      ...reviewForm,
      ratingScale,
    })
    const editing = wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    expect(await screen.findByText('Overall rating (optional)')).toBeTruthy()
    editing.unmount()

    mocks.fetchCycleReviewForm.mockResolvedValueOnce({
      ...reviewForm,
      ratingScale,
      draft: null,
      review: {
        id: 'r-1',
        goals: [],
        summary: 'A strong quarter',
        focus: '',
        rating: 4,
        authorName: 'Amaka Obi',
        sentAt: '2027-03-30T10:00:00.000Z',
      },
    })
    wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    expect(
      await screen.findByText('4, Strong. Above the goals most of the time'),
    ).toBeTruthy()
  })
})

describe('QuarterlyReviewForm in an HR review cycle', () => {
  const inCycle: CycleReviewForm = {
    ...reviewForm,
    ratingScale: [
      { level: 4, name: 'Strong', meaning: 'Above the goals most of the time' },
    ],
    reviewCycle: {
      id: 'rc-1',
      managerDueOn: '2027-04-10',
      talksFrom: '2027-04-12',
      talksTo: '2027-04-20',
      status: 'open',
    },
    selfReview: {
      text: 'A steady quarter.',
      answers: [],
      submittedAt: '2027-04-02T09:00:00.000Z',
    },
    weeksReported: { sent: 11, weeks: 13 },
    dottedComments: [
      {
        authorName: 'Bola Boss',
        comment: 'Helped with the audit.',
        createdAt: '2027-04-03T09:00:00.000Z',
      },
    ],
    canComment: false,
  }

  it('shows what the manager reads first and needs a rating before sending to HR', async () => {
    mocks.fetchCycleReviewForm.mockResolvedValueOnce(inCycle)
    const unrated = wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    expect(await screen.findByText('A steady quarter.')).toBeTruthy()
    expect(
      screen.getByText('Weekly reports sent: 11 of 13 weeks.'),
    ).toBeTruthy()
    expect(screen.getByText('Helped with the audit.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Summary of the quarter'), {
      target: { value: 'A strong quarter' },
    })
    const send = screen.getByRole('button', { name: 'Send to HR' })
    expect((send as HTMLButtonElement).disabled).toBe(true)
    unrated.unmount()

    mocks.fetchCycleReviewForm.mockResolvedValueOnce({
      ...inCycle,
      draft: {
        ...reviewForm.draft!,
        content: {
          ...reviewForm.draft!.content,
          summary: 'A strong quarter',
          rating: 4,
        },
      },
    })
    mocks.sendCycleReview.mockResolvedValue({})
    wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Send to HR' }))
    await waitFor(() =>
      expect(mocks.sendCycleReview).toHaveBeenCalledWith(
        '/base',
        'c-1',
        expect.objectContaining({ rating: 4 }),
      ),
    )
    expect(mocks.notify).toHaveBeenCalledWith('success', 'Review sent to HR.')
  })

  it('lets a dotted-line manager comment instead of writing the review', async () => {
    mocks.fetchCycleReviewForm.mockResolvedValue({
      ...inCycle,
      draft: null,
      dottedComments: [],
      canComment: true,
    })
    mocks.addDottedComment.mockResolvedValue({
      ...inCycle,
      draft: null,
      canComment: true,
    })
    wrap(
      <QuarterlyReviewForm
        base="/base"
        fullName="Ifeoma Nnadi"
        onBack={vi.fn()}
      />,
    )
    fireEvent.change(
      await screen.findByLabelText('Your comment for the manager'),
      { target: { value: 'Helped with the audit.' } },
    )
    expect(screen.queryByRole('button', { name: 'Send to HR' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Add comment' }))
    await waitFor(() =>
      expect(mocks.addDottedComment).toHaveBeenCalledWith(
        '/base',
        'c-1',
        'Helped with the audit.',
      ),
    )
    expect(await screen.findByText('Helped with the audit.')).toBeTruthy()
  })
})
