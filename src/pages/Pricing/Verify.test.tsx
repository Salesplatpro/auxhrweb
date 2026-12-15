import { render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import VerifyPaymentPage from './Verify'

const { verifyMock, notifyMock } = vi.hoisted(() => ({
  verifyMock: vi.fn(),
  notifyMock: vi.fn(),
}))

vi.mock('@/features/pricing/services/checkoutService', () => ({
  verifyPaidCheckout: verifyMock,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: notifyMock }))
vi.mock('@/features/profile/hooks/useProfile', () => ({
  useProfile: () => ({ mutate: vi.fn() }),
}))
vi.mock('react-redux', () => ({ useDispatch: () => vi.fn() }))
vi.mock('../RecruiterProfile/MyJobPosts/useJobPayment', () => ({
  useJobPayment: () => ({ payForJob: vi.fn(), payingJobId: null }),
}))

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/payment/verify?reference=ref-1']}>
      <Routes>
        <Route path="/payment/verify" element={<VerifyPaymentPage />} />
        <Route
          path="/recruiterDashboard/checks/:applicationId"
          element={<p>Verification summary</p>}
        />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
})

describe('VerifyPaymentPage', () => {
  it('sends a paid checks order to the candidate summary', async () => {
    verifyMock.mockResolvedValue({
      status: true,
      message: 'ok',
      data: { jobId: null, applicationId: 'app-1' },
    })
    renderPage()

    expect(await screen.findByText('Verification summary')).toBeTruthy()
    expect(verifyMock).toHaveBeenCalledWith('ref-1')
    expect(notifyMock).toHaveBeenCalledWith(
      'success',
      'Payment verified. Your checks are paid for.',
    )
  })
})
