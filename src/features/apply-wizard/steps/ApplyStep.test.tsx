import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ApplyWizardEntry from '../ApplyWizardEntry'
import ApplyStep from './ApplyStep'

const { applyMock } = vi.hoisted(() => ({ applyMock: vi.fn() }))

vi.mock('@/redux/api/talent', () => ({
  useApplyToJobMutation: () => [applyMock, { isLoading: false }],
  useIndividualJobQuery: () => ({
    data: { data: { job: { id: 'job-1', title: 'Support Agent' } } },
    isLoading: false,
  }),
}))

vi.mock('@/features/pre-assessment/hooks', () => ({
  usePreAssessment: () => ({
    assessment: { score: 80, isPrescreeningScoreValid: true },
    isLoading: false,
  }),
}))

vi.mock('@/features/pre-assessment/canApply', () => ({
  canApplyToJobs: () => true,
}))

vi.mock('@/features/auth/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: null, token: null }),
}))

vi.mock('@/features/profile/hooks/useProfile', () => ({
  useProfile: () => ({ profile: null, isLoading: true }),
}))

vi.mock('@/components/features/jobs/JobDetailsView', () => ({
  JobDetailsView: ({ action }: { action: React.ReactNode }) => <>{action}</>,
}))

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/apply/:jobId" element={<ApplyWizardEntry />} />
        <Route path="/apply/:jobId/details" element={<ApplyStep />} />
        <Route path="*" element={<p>Sent</p>} />
      </Routes>
    </MemoryRouter>,
  )

describe('the source on an apply link', () => {
  beforeEach(() => {
    localStorage.clear()
    applyMock.mockReset()
    applyMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({ data: { application: { id: 'application-1' } } }),
    })
  })

  it('is remembered from the link and sent with the application, then forgotten', async () => {
    renderAt('/apply/job-1?source=scout')
    expect(localStorage.getItem('apply-source:job-1')).toBe('scout')
    cleanup()
    renderAt('/apply/job-1/details')

    fireEvent.click(
      screen.getByRole('button', { name: 'Apply for this position' }),
    )
    await waitFor(() =>
      expect(applyMock).toHaveBeenCalledWith({
        jobId: 'job-1',
        source: 'scout',
      }),
    )
    await waitFor(() =>
      expect(localStorage.getItem('apply-source:job-1')).toBeNull(),
    )
  })

  it('sends no source when the link had none', async () => {
    renderAt('/apply/job-1/details')
    fireEvent.click(
      screen.getByRole('button', { name: 'Apply for this position' }),
    )
    await waitFor(() =>
      expect(applyMock).toHaveBeenCalledWith({
        jobId: 'job-1',
        source: undefined,
      }),
    )
  })
})
