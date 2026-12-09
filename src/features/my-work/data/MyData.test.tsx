import { fireEvent, render, screen, within } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MyData as MyDataView } from '@/features/people/myDataTypes'

import { MyData } from './MyData'

const { useMyDataMock, fetchExportMock, downloadMock } = vi.hoisted(() => ({
  useMyDataMock: vi.fn(),
  fetchExportMock: vi.fn(),
  downloadMock: vi.fn(),
}))

vi.mock('@/features/people/hooks/useMyData', () => ({
  useMyData: useMyDataMock,
}))

vi.mock('@/features/people/services/myDataService', () => ({
  fetchMyDataExport: fetchExportMock,
}))

vi.mock('@/utils/downloadBlob', () => ({
  downloadBlobResponse: downloadMock,
}))

const DATA: MyDataView = {
  categories: [
    {
      key: 'goals',
      items: 4,
      lastUpdated: '2026-11-25T10:00:00.000Z',
      readers: ['You', 'Amaka Obi', 'Tunde Bakare', 'HR'],
    },
    {
      key: 'quarterly_reviews',
      items: 1,
      lastUpdated: '2026-10-05T10:00:00.000Z',
      readers: ['You', 'Amaka Obi', 'HR'],
    },
    {
      key: 'role',
      items: 0,
      lastUpdated: null,
      readers: ['You', 'your managers', 'HR'],
    },
  ],
  reads: [
    {
      id: 'r-1',
      createdAt: '2026-12-08T13:14:00.000Z',
      actorName: 'Halima Bello',
      actorRole: 'hr',
      detail: 'Weekly report, week 48',
    },
  ],
  role: {
    jobTitle: 'Product Designer',
    roleTitle: 'Lead Product Designer',
    levelName: 'Lead',
    department: 'Design',
    lines: [
      {
        type: 'primary',
        managerName: 'Amaka Obi',
        startsOn: '2025-02-02',
        endsOn: null,
      },
    ],
  },
  reviews: [
    {
      id: 'q-1',
      cycleName: 'Q4 2026',
      authorName: 'Amaka Obi',
      sentAt: '2026-10-05T10:00:00.000Z',
      summary: 'A strong quarter.',
      focus: 'Mentor one designer.',
      goals: [{ title: 'Ship the design system', score: 4, comment: 'Done' }],
    },
  ],
}

const renderPage = (onOpenTab = vi.fn()) => {
  render(
    <MyData
      staffId="s-1"
      companyName="Kosana Tech Ltd"
      onOpenTab={onOpenTab}
    />,
  )
  return onOpenTab
}

beforeEach(() => {
  vi.clearAllMocks()
  useMyDataMock.mockReturnValue({
    data: DATA,
    isLoading: false,
    hasError: false,
  })
})

describe('MyData', () => {
  it('lists what is held and who can read it', () => {
    renderPage()

    const table = screen.getByRole('table', { name: 'What is held' })
    const goals = within(table).getByText('Goals').closest('tr')!
    expect(
      within(goals).getByText('You, Amaka Obi, Tunde Bakare, and HR'),
    ).toBeTruthy()
    const role = within(table)
      .getByText('Role, level and reporting line')
      .closest('tr')!
    expect(within(role).getByText('Never')).toBeTruthy()
  })

  it('shows who else opened the data, with their role', () => {
    renderPage()

    const reads = screen.getByRole('table', { name: 'Who opened your data' })
    expect(within(reads).getByText('Halima Bello, HR')).toBeTruthy()
    expect(within(reads).getByText('Weekly report, week 48')).toBeTruthy()
  })

  it('opens goals on their tab and reviews in a drawer', () => {
    const onOpenTab = renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Open Goals' }))
    expect(onOpenTab).toHaveBeenCalledWith('goals')

    fireEvent.click(
      screen.getByRole('button', { name: 'Open Quarterly reviews' }),
    )
    expect(screen.getByText('A strong quarter.')).toBeTruthy()
    expect(screen.getByText('4 of 5')).toBeTruthy()
  })

  it('downloads everything as one file', async () => {
    fetchExportMock.mockResolvedValue({ goals: [] })
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Download my data' }))

    await vi.waitFor(() => expect(downloadMock).toHaveBeenCalled())
    expect(fetchExportMock).toHaveBeenCalledWith('s-1')
    expect(downloadMock.mock.calls[0]?.[2]).toMatch(/^my-data-.*\.json$/)
  })

  it('says so when nobody else has opened the data', () => {
    useMyDataMock.mockReturnValue({
      data: { ...DATA, reads: [] },
      isLoading: false,
      hasError: false,
    })
    renderPage()

    expect(
      screen.getByText('Nobody else has opened your data in the last 30 days.'),
    ).toBeTruthy()
  })
})
