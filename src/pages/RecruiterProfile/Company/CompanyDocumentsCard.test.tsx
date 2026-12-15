import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CompanyDocument } from '@/features/people/companyPriorityTypes'

import { CompanyDocumentsCard } from './CompanyDocumentsCard'

const mocks = vi.hoisted(() => ({
  list: { canManage: true, documents: [] as unknown[] },
  share: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  navigate: vi.fn(),
}))

vi.mock('react-router-dom', async (importActual) => ({
  ...(await importActual<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}))
vi.mock('@/features/people/hooks/useCompanyPriorities', () => ({
  useCompanyDocuments: () => ({
    ...mocks.list,
    isLoading: false,
    hasError: false,
  }),
  shareCompanyPriorities: mocks.share,
}))
vi.mock('@/features/people/services/companyPriorityService', () => ({
  uploadCompanyDocument: mocks.upload,
  removeCompanyDocument: mocks.remove,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: vi.fn() }))

const document = (
  id: string,
  fileName: string,
  extra: Partial<CompanyDocument> = {},
): CompanyDocument => ({
  id,
  fileName,
  fileSize: 1000,
  mimeType: 'application/pdf',
  documentType: 'pitch_deck',
  addedByName: 'Philip Kosana',
  createdAt: '2026-11-12T10:00:00Z',
  ...extra,
})

const show = () =>
  render(
    <MemoryRouter>
      <CompanyDocumentsCard organizationId="o-1" />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.share.mockResolvedValue(undefined)
})

describe('CompanyDocumentsCard', () => {
  it('lists each document with its type, who added it and when', () => {
    mocks.list = {
      canManage: true,
      documents: [document('d-1', 'Investor pitch deck.pdf')],
    }
    show()
    expect(screen.getByText('Investor pitch deck.pdf')).toBeTruthy()
    expect(screen.getByText('Pitch deck')).toBeTruthy()
    expect(screen.getByText('Philip Kosana')).toBeTruthy()
    fireEvent.click(screen.getByText('Review proposed priorities'))
    expect(mocks.navigate).toHaveBeenCalledWith(
      '/recruiterDashboard/people/company-profile/priorities',
    )
  })

  it('uploads a document and shares the new list with the priorities page', async () => {
    mocks.list = { canManage: true, documents: [] }
    const next = { canManage: true, version: 2, documents: [], priorities: [] }
    mocks.upload.mockResolvedValue(next)
    show()
    const file = new File(['x'], 'Annual report 2025.pdf', {
      type: 'application/pdf',
    })
    fireEvent.change(
      screen.getByLabelText('Upload a company profile document'),
      { target: { files: [file] } },
    )
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledWith('o-1', file))
    expect(mocks.share).toHaveBeenCalledWith('o-1', next)
  })

  it('asks before removing a document', async () => {
    mocks.list = {
      canManage: true,
      documents: [document('d-1', 'Vision and mission.docx')],
    }
    mocks.remove.mockResolvedValue({
      canManage: true,
      version: 3,
      documents: [],
      priorities: [],
    })
    show()
    fireEvent.click(screen.getByText('Remove'))
    expect(screen.getByText('Remove Vision and mission.docx?')).toBeTruthy()
    fireEvent.click(screen.getAllByText('Remove').at(-1)!)
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith('o-1', 'd-1'))
  })

  it('shows the list without any controls to people who cannot manage people', () => {
    mocks.list = {
      canManage: false,
      documents: [document('d-1', 'Company profile 2026.pdf')],
    }
    show()
    expect(screen.getByText('Company profile 2026.pdf')).toBeTruthy()
    expect(screen.queryByText('Upload document')).toBeNull()
    expect(screen.queryByText('Remove')).toBeNull()
    expect(screen.queryByText('Review proposed priorities')).toBeNull()
    expect(
      screen.getByText('Only HR and executives can add or remove documents.'),
    ).toBeTruthy()
  })
})
