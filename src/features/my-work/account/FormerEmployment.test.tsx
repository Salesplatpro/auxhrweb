import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { FormerRecord } from './accountService'
import { FormerEmployment } from './FormerEmployment'

const { fetchMock, documentMock, summaryMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  documentMock: vi.fn(),
  summaryMock: vi.fn(),
}))

vi.mock('./accountService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchFormerRecords: fetchMock,
  downloadFormerDocument: documentMock,
  downloadPerformanceSummary: summaryMock,
}))

vi.mock('@/utils/downloadBlob', () => ({ downloadBlobResponse: vi.fn() }))

const RECORD: FormerRecord = {
  staffId: 'staff-1',
  companyName: 'Kosana Tech Ltd',
  jobTitle: 'Product Designer',
  startDate: '2026-03-04',
  endDate: '2026-11-30',
  retentionMonths: 12,
  keptUntil: '2027-11-30',
  erased: false,
  documents: [
    { id: 'd-1', title: 'Offer letter', signedAt: '2026-03-04T10:00:00.000Z' },
  ],
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <FormerEmployment />
      </SWRConfig>
    </MemoryRouter>,
  )

const file = { data: new Blob(['%PDF']), headers: {} }

beforeEach(() => {
  vi.clearAllMocks()
  documentMock.mockResolvedValue(file)
  summaryMock.mockResolvedValue(file)
})

describe('FormerEmployment', () => {
  it('lets a leaver download documents and the performance summary, and shows what is kept', async () => {
    fetchMock.mockResolvedValue([RECORD])
    renderPage()
    expect(
      await screen.findByText('My employment at Kosana Tech Ltd'),
    ).toBeTruthy()
    expect(screen.getByText('12 months')).toBeTruthy()
    expect(screen.getByText('Private')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Offer letter' }))
    await waitFor(() => expect(documentMock).toHaveBeenCalledWith('d-1'))
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))
    await waitFor(() => expect(summaryMock).toHaveBeenCalledWith('staff-1'))
  })

  it('says the record was erased and offers no summary', async () => {
    fetchMock.mockResolvedValue([{ ...RECORD, erased: true }])
    renderPage()
    expect(await screen.findByText('Erased')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()
  })

  it('explains an empty list', async () => {
    fetchMock.mockResolvedValue([])
    renderPage()
    expect(await screen.findByText('No former employment')).toBeTruthy()
  })
})
