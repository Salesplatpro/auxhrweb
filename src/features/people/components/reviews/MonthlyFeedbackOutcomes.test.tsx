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

import { FeedbackForm } from '@/features/people/reviewTypes'

import { MonthlyFeedbackForm } from './MonthlyFeedbackForm'

const mocks = vi.hoisted(() => ({
  fetchFeedbackForm: vi.fn(),
  saveFeedbackDraft: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/reviewService', async (original) => ({
  ...(await original<object>()),
  fetchFeedbackForm: mocks.fetchFeedbackForm,
  saveFeedbackDraft: mocks.saveFeedbackDraft,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const form: FeedbackForm = {
  month: '2026-12',
  months: ['2026-12'],
  questions: [{ key: 'quality', label: 'Quality of work' }],
  entry: null,
  draft: null,
  trend: [],
  outcomes: [
    { outcomeId: 'o-1', versionId: 'v-1', title: 'Ship one small design' },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('MonthlyFeedbackForm onboarding outcomes', () => {
  it('rates the outcomes due this period alongside the scores', async () => {
    mocks.fetchFeedbackForm.mockResolvedValue(form)
    mocks.saveFeedbackDraft.mockResolvedValue({ savedAt: '2026-12-09' })
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <MonthlyFeedbackForm base="/base" fullName="Ada Obi" onBack={vi.fn()} />
      </SWRConfig>,
    )

    expect(await screen.findByText('Outcomes for this period')).toBeTruthy()
    fireEvent.click(
      within(
        screen.getByRole('group', { name: 'Ship one small design' }),
      ).getByRole('button', { name: 'Partly met' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))

    await waitFor(() =>
      expect(mocks.saveFeedbackDraft).toHaveBeenCalledWith(
        '/base',
        '2026-12',
        expect.objectContaining({
          outcomeResults: [{ outcomeId: 'o-1', result: 'partly' }],
        }),
      ),
    )
  })
})
