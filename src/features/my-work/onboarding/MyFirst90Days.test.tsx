import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  outcome,
  plan,
  version,
} from '@/features/people/components/onboarding/fixtures'
import { MyWorkRecord } from '@/features/people/types'

import { MyFirst90Days } from './MyFirst90Days'

const mocks = vi.hoisted(() => ({
  fetchMyWork: vi.fn(),
  fetchMyPlan: vi.fn(),
  acknowledgeOutcome: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/peopleService', async (original) => ({
  ...(await original<object>()),
  fetchMyWork: mocks.fetchMyWork,
}))
vi.mock('@/features/people/services/onboardingService', async (original) => ({
  ...(await original<object>()),
  fetchMyPlan: mocks.fetchMyPlan,
  acknowledgeOutcome: mocks.acknowledgeOutcome,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const record = {
  staffId: 's-1',
  companyName: 'Kosana',
  companyLogoUrl: null,
  jobTitle: 'Product Designer',
  managerName: 'Tunde Bakare',
  startDate: '2026-12-03',
  documentsToSign: [],
  signedDocuments: [],
  hasTeam: false,
  isExecutive: false,
  tasks: [],
  completionRequests: [],
} as MyWorkRecord

const sentPlan = plan({
  sentAt: '2026-11-27T09:00:00Z',
  sentByName: 'Tunde Bakare',
  version: 1,
  state: 'awaiting',
  outcomes: [outcome({ current: version() })],
})

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <MyFirst90Days />
      </MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.fetchMyWork.mockResolvedValue([record])
})

describe('MyFirst90Days', () => {
  it('saves Understood against the wording the hire was sent', async () => {
    mocks.fetchMyPlan.mockResolvedValue(sentPlan)
    mocks.acknowledgeOutcome.mockResolvedValue(sentPlan)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Understood' }))
    await waitFor(() =>
      expect(mocks.acknowledgeOutcome).toHaveBeenCalledWith('s-1', 'o-1', {
        versionId: 'v-1',
        answer: 'understood',
      }),
    )
  })

  it('needs a question before asking for clarity', async () => {
    mocks.fetchMyPlan.mockResolvedValue(sentPlan)
    mocks.acknowledgeOutcome.mockResolvedValue(sentPlan)
    renderPage()

    fireEvent.click(
      await screen.findByRole('button', { name: 'I need clarity' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Send question' }))
    expect(screen.getByText('Write the note first')).toBeTruthy()
    expect(mocks.acknowledgeOutcome).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Your question for Tunde'), {
      target: { value: 'How big is one design?' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send question' }))
    await waitFor(() =>
      expect(mocks.acknowledgeOutcome).toHaveBeenCalledWith('s-1', 'o-1', {
        versionId: 'v-1',
        answer: 'clarity',
        note: 'How big is one design?',
      }),
    )
  })

  it('says the plan is not ready until it is sent', async () => {
    mocks.fetchMyPlan.mockRejectedValue(
      Object.assign(new Error('Not found'), {
        isAxiosError: true,
        response: { status: 404 },
      }),
    )
    renderPage()
    expect(await screen.findByText('Your plan is not ready yet')).toBeTruthy()
  })
})
