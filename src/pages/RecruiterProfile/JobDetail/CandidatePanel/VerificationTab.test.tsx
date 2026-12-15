import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ChecksOverview } from '@/features/checks/types'

import { VerificationTab } from './VerificationTab'

const { fetchChecksMock } = vi.hoisted(() => ({ fetchChecksMock: vi.fn() }))

vi.mock('@/features/checks/checksService', () => ({
  checksKey: (id: string) => `/checks/applications/${id}`,
  fetchChecks: fetchChecksMock,
  fetchCheckHistory: vi.fn(),
  fetchIdNumber: vi.fn(),
  requestConsent: vi.fn(),
}))

const overview = (consent: ChecksOverview['consent']): ChecksOverview => ({
  applicationId: 'app-1',
  candidateName: 'Chidi Okafor',
  consent,
  overallStatus: 'none',
  criminalAvailable: false,
  ownerName: 'Philip Kosana',
  checksDone: 0,
  checksOrdered: 0,
  lastUpdate: null,
  trail: [],
  checks: [],
})

const Where = () => {
  const location = useLocation()
  return <p>At {`${location.pathname}${location.search}`}</p>
}

const renderTab = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={['/panel']}>
        <Routes>
          <Route
            path="/panel"
            element={
              <VerificationTab
                applicationId="app-1"
                candidateName="Chidi Okafor"
              />
            }
          />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
})

describe('VerificationTab', () => {
  it('opens the paid order page for the chosen check', async () => {
    fetchChecksMock.mockResolvedValue(overview('not_requested'))
    renderTab()
    const orders = await screen.findAllByRole('button', { name: 'Order' })
    fireEvent.click(orders[0]!)

    expect(
      await screen.findByText(
        'At /recruiterDashboard/checks/app-1/order?type=identity',
      ),
    ).toBeTruthy()
  })

  it('links to the verification summary', async () => {
    fetchChecksMock.mockResolvedValue(overview('agreed'))
    renderTab()
    fireEvent.click(
      await screen.findByRole('link', {
        name: 'Open the verification summary',
      }),
    )
    expect(
      await screen.findByText('At /recruiterDashboard/checks/app-1'),
    ).toBeTruthy()
  })

  it('cannot order once the candidate declined', async () => {
    fetchChecksMock.mockResolvedValue(overview('declined'))
    renderTab()
    const orders = await screen.findAllByRole('button', { name: 'Order' })
    expect(
      orders.every((button) => (button as HTMLButtonElement).disabled),
    ).toBe(true)
  })
})
