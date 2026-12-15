import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ChecksOverview, OpenCheck } from './types'
import { VerificationSummaryPage } from './VerificationSummaryPage'

const { fetchChecksMock, downloadMock } = vi.hoisted(() => ({
  fetchChecksMock: vi.fn(),
  downloadMock: vi.fn(),
}))

vi.mock('./checksService', () => ({
  checksKey: (id: string) => `/checks/applications/${id}`,
  fetchChecks: fetchChecksMock,
  downloadVerificationRecord: downloadMock,
}))

const check = (overrides: Partial<OpenCheck>): OpenCheck => ({
  id: 'c1',
  applicationId: 'app-1',
  type: 'identity',
  restricted: false,
  status: 'passed',
  resultText: 'Name and ID number match',
  confirmedBy: null,
  confirmedOn: null,
  note: null,
  nameOnId: null,
  nameGiven: null,
  completedAt: '2026-11-18T10:00:00Z',
  source: 'auxhr',
  orderedById: 'u1',
  createdAt: '2026-11-15T09:05:00Z',
  updatedAt: '2026-11-18T10:00:00Z',
  ...overrides,
})

const overview: ChecksOverview = {
  applicationId: 'app-1',
  candidateName: 'Chidi Okafor',
  consent: 'agreed',
  overallStatus: 'flagged',
  criminalAvailable: false,
  ownerName: 'Philip Kosana',
  checksDone: 2,
  checksOrdered: 3,
  lastUpdate: '2026-11-21T11:20:00Z',
  trail: [
    {
      id: 'consent',
      kind: 'consent_given',
      checkType: null,
      source: null,
      detail: null,
      actorName: 'Chidi Okafor',
      createdAt: '2026-11-14T15:12:00Z',
    },
    {
      id: 'e1',
      kind: 'ordered',
      checkType: 'identity',
      source: 'auxhr',
      detail: null,
      actorName: 'Philip Kosana',
      createdAt: '2026-11-15T09:05:00Z',
    },
  ],
  checks: [
    check({}),
    check({
      id: 'c2',
      type: 'education',
      status: 'pending',
      resultText: null,
      completedAt: null,
      source: 'manual',
    }),
    check({
      id: 'c3',
      type: 'social',
      status: 'flagged',
      resultText: 'One result could be about someone else',
      source: 'public',
    }),
  ],
}

const renderPage = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={['/checks/app-1']}>
        <Routes>
          <Route
            path="/checks/:applicationId"
            element={<VerificationSummaryPage />}
          />
          <Route path="*" element={<p>Order page</p>} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  fetchChecksMock.mockResolvedValue(overview)
  downloadMock.mockResolvedValue(undefined)
})

describe('VerificationSummaryPage', () => {
  it('shows the counts, every check row and where each result came from', async () => {
    renderPage()
    expect(await screen.findByText('2 of 3')).toBeTruthy()
    expect(screen.getByText('1 still running')).toBeTruthy()

    const table = screen.getByRole('table', { name: 'Checks' })
    expect(within(table).getByText('Public sources')).toBeTruthy()
    expect(
      within(table).getByText('One result could be about someone else'),
    ).toBeTruthy()
    expect(within(table).getByText('Waiting for a result')).toBeTruthy()
    expect(within(table).getAllByText('Not run')).toHaveLength(2)
  })

  it('lists the audit trail with the provider', async () => {
    renderPage()
    expect(
      await screen.findByText('Consent given by Chidi Okafor'),
    ).toBeTruthy()
    expect(
      screen.getByText('Identity check ordered by Philip Kosana'),
    ).toBeTruthy()
    expect(screen.getByText('Provider: AuxHR identity workflow')).toBeTruthy()
  })

  it('downloads the record and links to another order', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Download record' }),
    )
    await waitFor(() => expect(downloadMock).toHaveBeenCalledWith('app-1'))

    fireEvent.click(screen.getByRole('button', { name: 'Order another check' }))
    expect(await screen.findByText('Order page')).toBeTruthy()
  })
})
