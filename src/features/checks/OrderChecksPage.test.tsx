import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { OrderChecksPage } from './OrderChecksPage'
import type { OrderOptions } from './types'

const { fetchOrderOptionsMock, payAndOrderChecksMock, goToCheckoutMock } =
  vi.hoisted(() => ({
    fetchOrderOptionsMock: vi.fn(),
    payAndOrderChecksMock: vi.fn(),
    goToCheckoutMock: vi.fn(),
  }))

vi.mock('./checksService', () => ({
  orderOptionsKey: (id: string) => `/checks/applications/${id}/order`,
  fetchOrderOptions: fetchOrderOptionsMock,
  payAndOrderChecks: payAndOrderChecksMock,
}))

vi.mock('@/features/billing/hooks/useCheckout', () => ({
  goToCheckout: goToCheckoutMock,
}))

const options = (overrides: Partial<OrderOptions> = {}): OrderOptions => ({
  applicationId: 'app-1',
  candidateName: 'Chidi Okafor',
  jobTitle: 'Sales Manager',
  consent: 'not_requested',
  checks: [
    {
      type: 'identity',
      label: 'Identity',
      ordered: false,
      available: true,
      needsExtraConsent: false,
    },
    {
      type: 'employment',
      label: 'Employment history',
      ordered: true,
      available: true,
      needsExtraConsent: false,
    },
    {
      type: 'education',
      label: 'Education',
      ordered: false,
      available: true,
      needsExtraConsent: false,
    },
    {
      type: 'criminal',
      label: 'Criminal record',
      ordered: false,
      available: false,
      needsExtraConsent: true,
    },
    {
      type: 'social',
      label: 'Social search',
      ordered: false,
      available: true,
      needsExtraConsent: false,
    },
  ],
  sources: [
    {
      key: 'auxhr',
      name: 'AuxHR identity workflow',
      description: 'The candidate uploads an ID.',
      connected: true,
    },
    {
      key: 'identitypass',
      name: 'IdentityPass',
      description: 'Checks run through your IdentityPass account.',
      connected: false,
    },
  ],
  selectedSource: 'auxhr',
  ...overrides,
})

const renderPage = (search = '') =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={[`/checks/app-1/order${search}`]}>
        <Routes>
          <Route
            path="/checks/:applicationId/order"
            element={<OrderChecksPage />}
          />
          <Route path="*" element={<p>Summary page</p>} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

const payButton = () => screen.getByRole('button', { name: 'Pay and order' })

beforeEach(() => {
  vi.clearAllMocks()
  fetchOrderOptionsMock.mockResolvedValue(options())
  payAndOrderChecksMock.mockResolvedValue({
    link: 'https://paystack.test/pay',
    reference: 'ref',
    mode: 'live',
  })
})

describe('OrderChecksPage', () => {
  it('starts with the check from the link and pays through checkout', async () => {
    renderPage('?type=identity')
    expect(await screen.findByText('Chidi Okafor, Sales Manager')).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: /^Identity/ })).toHaveProperty(
      'checked',
      true,
    )

    fireEvent.click(screen.getByRole('checkbox', { name: /^Social search/ }))
    fireEvent.click(payButton())

    await waitFor(() =>
      expect(payAndOrderChecksMock).toHaveBeenCalledWith(
        'app-1',
        ['identity', 'social'],
        'auxhr',
      ),
    )
    expect(goToCheckoutMock).toHaveBeenCalledWith('https://paystack.test/pay')
  })

  it('keeps ordered and unavailable checks out of reach', async () => {
    renderPage()
    expect(await screen.findByText('Already ordered')).toBeTruthy()
    expect(
      screen.getByRole('checkbox', { name: /^Employment history/ }),
    ).toHaveProperty('disabled', true)
    expect(
      screen.getByRole('checkbox', { name: /^Criminal record/ }),
    ).toHaveProperty('disabled', true)
    expect(payButton()).toHaveProperty('disabled', true)
  })

  it('blocks paying for identity through a source that is not connected', async () => {
    renderPage('?type=identity')
    await screen.findByText('Chidi Okafor, Sales Manager')
    fireEvent.click(screen.getByRole('radio', { name: /IdentityPass/ }))

    expect(screen.getByRole('alert').textContent).toBe(
      'IdentityPass is not connected. Choose another source.',
    )
    expect(payButton()).toHaveProperty('disabled', true)
  })

  it('tells the recruiter consent is asked for after paying', async () => {
    renderPage()
    expect(
      await screen.findByText(
        'An email asks Chidi for consent after you pay. The checks start once they agree.',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Not sent yet')).toBeTruthy()
  })

  it('cannot order once the candidate declined', async () => {
    fetchOrderOptionsMock.mockResolvedValue(options({ consent: 'declined' }))
    renderPage('?type=identity')
    expect(await screen.findByText('Declined')).toBeTruthy()
    expect(payButton()).toHaveProperty('disabled', true)
  })
})
